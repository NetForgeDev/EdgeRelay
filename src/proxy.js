async function handleWebSocketProxy(request, env) {
    const url = new URL(request.url);
    const pathSegments = url.pathname.replace(/^\/+/, '').split('/');
    if (!pathSegments[0]) return new Response('Bad Request: Invalid URL path.', { status: 400 });

    const firstSeg = pathSegments[0];
    const encodedTarget = pathSegments[1] || pathSegments[0];
    const additionalPath = pathSegments.length > 2 ? pathSegments.slice(2).join('/') : '';

    if (env?.KV) {
        let config = null;
        try { config = await getConfig(env, false, PROXY_CACHE_TTL); } catch {}
        if (config) {
            const clientIp = request.headers.get('CF-Connecting-IP') || '';
            const checkAuth = async (cfg) => {
                const hasManagedTok = (cfg.proxyTokens || []).some(t => cleanStr(t.token));
                const hasSubAuth = hasManagedTok || (cfg.subscriptions || []).some(s => s.enabled !== false && ['token', 'custom', 'global'].includes(s.proxyAuthMode));
                const mustVerify = !!cfg.enableProxyAuth || (hasSubAuth && firstSeg.length >= 21);
                if (!mustVerify) return true;
                return pathSegments.length >= 2 && (await verifyWsSegment(firstSeg, encodedTarget, cfg, clientIp));
            };
            let allowed = await checkAuth(config);
            if (!allowed && (Date.now() - lastForceRefresh >= FORCE_REFRESH_COOLDOWN)) {
                lastForceRefresh = Date.now();
                try {
                    const fresh = await getConfig(env, true, PROXY_CACHE_TTL);
                    if (fresh) allowed = await checkAuth(fresh);
                } catch {}
            }
            if (!allowed) return new Response('Forbidden', { status: 403 });
        }
    }
    let decoded;
    try {
        decoded = Base64.decode(encodedTarget);
    } catch {
        return new Response('Bad Request: Invalid encoded target.', { status: 400 });
    }

    const firstSlash = decoded.indexOf('/');
    const addressPart = firstSlash === -1 ? decoded : decoded.substring(0, firstSlash);
    let targetPath = firstSlash !== -1 ? decoded.substring(firstSlash) : '/';

    const parsed = parseServerAddressAndPort(addressPart);
    const host = parsed ? parsed.addr : addressPart.replace(/[\[\]]/g, '');
    const port = parsed ? parsed.port : '';

    const newUrl = new URL(`https://${formatHostForUri(host)}`);
    if (port) newUrl.port = port;
    if (additionalPath) targetPath = targetPath.replace(/\/+$/, '') + '/' + additionalPath;
    newUrl.pathname = targetPath;
    return fetch(new Request(newUrl, request));
}
