export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        if (request.headers.get('Upgrade') === 'websocket') return handleWebSocketProxy(request, env);
        if (!env.KV) return new Response("Server configuration error: KV Namespace 'KV' is not set up.", { status: 500 });

        let config;
        try { config = await getConfig(env); }
        catch (e) { return new Response(`Server error: ${e.message}`, { status: 500 }); }

        const reqPath = normalizePath(url.pathname, '/');
        const adminPath = normalizePath(config.adminPath, '/panel');

        if (reqPath === adminPath || reqPath.startsWith(adminPath + '/')) {
            return handleAdminPanel(request, env, ctx, config, adminPath);
        }

        const matchedSub = (config.subscriptions || []).find(s => s.enabled !== false && normalizePath(s.path, '/sub') === reqPath);
        if (matchedSub) {
            return handleSubscriptionRequest(request, env, ctx, config, matchedSub);
        }

        const targetHost = (config.defaultWebsite || 'https://www.w3schools.com').replace(/^https?:\/\//, '').replace(/\/+$/, '');
        url.hostname = targetHost;
        url.protocol = 'https:';
        return fetch(new Request(url, request));
    }
};
