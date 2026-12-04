async function handleAdminPanel(request, env, ctx, config, adminPath) {
    const url = new URL(request.url);
    const reqPath = normalizePath(url.pathname, '/');
    const relativePath = reqPath.substring(adminPath.length) || '/';
    const isHttps = url.protocol === 'https:';

    if (relativePath === '/login' && request.method === 'POST') {
        try {
            const { password } = await request.json();
            if (password !== config.adminPassword) {
                return new Response('Invalid password', { status: 401 });
            }
            const cookie = await createSessionCookie(config.adminPassword, isHttps);
            return new Response(JSON.stringify({ ok: true }), {
                status: 200,
                headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie }
            });
        } catch (e) {
            return new Response(`Error: ${e.message}`, { status: 500 });
        }
    }

    if (relativePath === '/logout' && request.method === 'POST') {
        return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'Set-Cookie': `cf_sub_auth=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps ? '; Secure' : ''}`
            }
        });
    }

    if (relativePath === '/session' && request.method === 'GET') {
        const authed = await isAuthenticated(request, config);
        return new Response(JSON.stringify({ authenticated: authed }), {
            headers: { 'Content-Type': 'application/json' }
        });
    }

    if (relativePath === '/config') {
        if (!(await isAuthenticated(request, config))) {
            return new Response('Unauthorized', { status: 401 });
        }
        if (request.method === 'GET') {
            const { adminPassword, ...safeConfig } = config;
            return new Response(JSON.stringify(safeConfig), { headers: { 'Content-Type': 'application/json' } });
        }
        if (request.method === 'POST') {
            try {
                const body = await request.json();
                const { password, newAdminPassword, ...newConfig } = body;

                const updatedConfig = {
                    ...config,
                    ...newConfig,
                    adminPath: normalizePath(newConfig.adminPath || config.adminPath, '/panel')
                };

                ['ipList', 'domainsWorker', 'domainsPages', 'defaultSublink', 'sublinkNames', 'customServers', 'alpnList', 'fpList', 'portListTLS', 'portListNoTLS', 'csPresets', 'fmPresets', 'subscriptions', 'geoProviders'].forEach(key => {
                    if (newConfig[key] === undefined) updatedConfig[key] = config[key];
                });

                updatedConfig.subscriptions = (updatedConfig.subscriptions || []).map(normalizeSubscription);
                updatedConfig.geoProviders = (updatedConfig.geoProviders || []).map(normalizeGeoProvider);
                if (!updatedConfig.sublinkNames || typeof updatedConfig.sublinkNames !== 'object' || Array.isArray(updatedConfig.sublinkNames)) {
                    updatedConfig.sublinkNames = {};
                }

                let nextCookie = null;
                if (cleanStr(newAdminPassword)) {
                    updatedConfig.adminPassword = cleanStr(newAdminPassword);
                    nextCookie = await createSessionCookie(updatedConfig.adminPassword, isHttps);
                }

                await env.KV.put('worker_config', Base64.encode(JSON.stringify(updatedConfig)));
                cachedConfig = updatedConfig;
                lastCacheFetch = Date.now();

                const headers = { 'Content-Type': 'application/json' };
                if (nextCookie) headers['Set-Cookie'] = nextCookie;
                return new Response(JSON.stringify({ ok: true, adminPath: updatedConfig.adminPath }), { status: 200, headers });
            } catch (e) {
                return new Response(`Error updating config: ${e.message}`, { status: 500 });
            }
        }
    }

    if (relativePath === '/preview' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) {
            return new Response('Unauthorized', { status: 401 });
        }
        try {
            const { subscription, draftConfig } = await request.json();
            const mergedConfig = draftConfig ? { ...config, ...draftConfig, adminPassword: config.adminPassword } : config;
            const normSub = normalizeSubscription(subscription);
            const generated = await buildSubscriptionContent(request, env, ctx, mergedConfig, normSub);
            return new Response(JSON.stringify(generated), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/clear-cache' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) {
            return new Response('Unauthorized', { status: 401 });
        }
        try {
            let cleared = 0;
            const list = await env.KV.list({ prefix: 'sub_cache:' });
            await Promise.all(list.keys.map(k => { cleared++; return env.KV.delete(k.name); }));
            return new Response(JSON.stringify({ ok: true, cleared }), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/check-update' && request.method === 'GET') {
        if (!(await isAuthenticated(request, config))) {
            return new Response('Unauthorized', { status: 401 });
        }
        const force = url.searchParams.get('force') === '1';
        let cached = null;
        try {
            const raw = await env.KV.get(UPDATE_CACHE_KEY);
            if (raw) cached = JSON.parse(raw);
        } catch {}

        if (cached && (!force || (Date.now() - (cached.fetchedAt || 0) < 60000))) {
            if (cached.rateLimited && !cached.data) {
                return new Response(JSON.stringify({ currentVersion: APP_VERSION, updateAvailable: false, rateLimited: true, cached: true }), {
                    headers: { 'Content-Type': 'application/json' }
                });
            }
            if (cached.data) {
                return new Response(JSON.stringify({
                    ...cached.data,
                    currentVersion: APP_VERSION,
                    updateAvailable: compareVersions(cached.data.tagName, APP_VERSION) > 0,
                    cached: true
                }), { headers: { 'Content-Type': 'application/json' } });
            }
        }

        try {
            const resp = await fetchWithTimeout(GITHUB_LATEST_RELEASE_API, 4000, {
                headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'EdgeRelay/' + APP_VERSION }
            });

            if (!resp.ok) {
                if (resp.status === 403 || resp.status === 429) {
                    ctx.waitUntil(env.KV.put(UPDATE_CACHE_KEY, JSON.stringify({
                        fetchedAt: Date.now(),
                        rateLimited: true,
                        data: cached?.data || null
                    }), { expirationTtl: 900 }));
                }
                if (cached?.data) {
                    return new Response(JSON.stringify({
                        ...cached.data,
                        currentVersion: APP_VERSION,
                        updateAvailable: compareVersions(cached.data.tagName, APP_VERSION) > 0,
                        cached: true
                    }), { headers: { 'Content-Type': 'application/json' } });
                }
                return new Response(JSON.stringify({
                    currentVersion: APP_VERSION,
                    updateAvailable: false,
                    rateLimited: resp.status === 403 || resp.status === 429,
                    error: 'GitHub API returned HTTP ' + resp.status
                }), { headers: { 'Content-Type': 'application/json' } });
            }

            const rel = await resp.json();
            const data = {
                tagName: cleanStr(rel.tag_name),
                name: cleanStr(rel.name) || cleanStr(rel.tag_name),
                body: rel.body || '',
                htmlUrl: cleanStr(rel.html_url) || `${GITHUB_REPO_URL}/releases/latest`,
                publishedAt: cleanStr(rel.published_at),
                assets: Array.isArray(rel.assets)
                    ? rel.assets.slice(0, 6).map(a => ({ name: cleanStr(a.name), url: cleanStr(a.browser_download_url) }))
                    : []
            };

            ctx.waitUntil(env.KV.put(UPDATE_CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), data }), { expirationTtl: UPDATE_CACHE_TTL }));
            return new Response(JSON.stringify({
                ...data,
                currentVersion: APP_VERSION,
                updateAvailable: compareVersions(data.tagName, APP_VERSION) > 0,
                cached: false
            }), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({
                currentVersion: APP_VERSION,
                updateAvailable: false,
                error: e.message
            }), { headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/backups') {
        if (!(await isAuthenticated(request, config))) {
            return new Response('Unauthorized', { status: 401 });
        }
        const readBackups = async () => {
            try {
                const raw = await env.KV.get('edgerelay_backups');
                const arr = raw ? JSON.parse(raw) : [];
                return Array.isArray(arr) ? arr : [];
            } catch { return []; }
        };

        if (request.method === 'GET') {
            const list = await readBackups();
            const meta = list.map(({ id, name, createdAt, version, summary }) => ({ id, name, createdAt, version, summary }));
            return new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } });
        }

        if (request.method === 'POST') {
            try {
                const { name, draftConfig } = await request.json();
                const src = draftConfig ? { ...config, ...draftConfig } : config;
                const { adminPassword, ...safeCfg } = src;
                const list = await readBackups();
                const snap = {
                    id: 'bk_' + generateRandomToken(8),
                    name: cleanStr(name) || ('Snapshot ' + new Date().toISOString().slice(0, 16).replace('T', ' ')),
                    createdAt: new Date().toISOString(),
                    version: APP_VERSION,
                    summary: {
                        subs: (safeCfg.subscriptions || []).length,
                        sources: (safeCfg.customServers || []).length + (safeCfg.defaultSublink || []).length,
                        ips: (safeCfg.ipList || []).length
                    },
                    config: safeCfg
                };
                list.unshift(snap);
                const trimmed = list.slice(0, 10);
                await env.KV.put('edgerelay_backups', JSON.stringify(trimmed));
                const { config: _omit, ...snapMeta } = snap;
                return new Response(JSON.stringify({ ok: true, snapshot: snapMeta }), { headers: { 'Content-Type': 'application/json' } });
            } catch (e) {
                return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
            }
        }

        if (request.method === 'DELETE') {
            const id = url.searchParams.get('id');
            const list = (await readBackups()).filter(b => b.id !== id);
            await env.KV.put('edgerelay_backups', JSON.stringify(list));
            return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/backups/download' && request.method === 'GET') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        const id = url.searchParams.get('id');
        try {
            const list = JSON.parse((await env.KV.get('edgerelay_backups')) || '[]');
            const found = list.find(b => b.id === id);
            if (!found) return new Response('Not found', { status: 404 });
            return new Response(JSON.stringify({ app: 'EdgeRelay', version: found.version || APP_VERSION, exportedAt: found.createdAt, config: found.config }, null, 2), {
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (e) { return new Response(e.message, { status: 500 }); }
    }

    if (relativePath === '/backups/restore' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const { id } = await request.json();
            const list = JSON.parse((await env.KV.get('edgerelay_backups')) || '[]');
            const found = list.find(b => b.id === id);
            if (!found?.config) return new Response('Snapshot not found', { status: 404 });
            const restored = migrateLegacyConfig({ ...DEFAULT_CONFIG, ...found.config, adminPassword: config.adminPassword }).config;
            await env.KV.put('worker_config', Base64.encode(JSON.stringify(restored)));
            cachedConfig = restored;
            lastCacheFetch = Date.now();
            const { adminPassword, ...safeConfig } = restored;
            return new Response(JSON.stringify({ ok: true, config: safeConfig, adminPath: restored.adminPath }), {
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (e) { return new Response(e.message, { status: 500 }); }
    }

    if (relativePath === '/geo-lookup' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const { hosts, draftProviders, cacheOnly } = await request.json();
            const effCfg = Array.isArray(draftProviders) ? { ...config, geoProviders: draftProviders.map(normalizeGeoProvider) } : config;
            const results = await lookupGeoBatch(env, ctx, Array.isArray(hosts) ? hosts : [], effCfg, 38, null, !!cacheOnly);
            return new Response(JSON.stringify({ results }), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/geo-test' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const { provider, target } = await request.json();
            const norm = normalizeGeoProvider(provider);
            if (!norm.url) return new Response(JSON.stringify({ ok: false, error: 'Provider URL is required' }), { headers: { 'Content-Type': 'application/json' } });
            const testHost = cleanStr(target) || '8.8.8.8';
            const started = Date.now();
            const resolvedIp = await resolveHostToIp(testHost);
            const ipByHost = new Map([[testHost, resolvedIp || testHost]]);
            const resMap = await queryGeoProvider(norm, [testHost], ipByHost);
            const ms = Date.now() - started;
            const hit = resMap[testHost] || null;
            return new Response(JSON.stringify({ ok: !!hit, ms, target: testHost, resolvedIp, result: hit }), {
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (e) {
            return new Response(JSON.stringify({ ok: false, error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/clear-geo-cache' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            await env.KV.delete('geo_cache_map');
            return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/convert' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const { rawInput, options, draftConfig } = await request.json();
            const mergedConfig = draftConfig ? { ...config, ...draftConfig, adminPassword: config.adminPassword } : config;
            const optSub = normalizeSubscription({ ...(options || {}), name: 'Quick Convert', path: '/convert', includeCustomServers: false, includeSubLinks: false });
            const parsedDirect = parseConfigSource(rawInput);
            const rawTunnelable = [...parsedDirect.tunnelable];
            let skippedCount = parsedDirect.skippedCount;
            let fetchedSubsCount = 0;
            let failedSubsCount = 0;

            const uniqueSubLinks = [...new Set(parsedDirect.subLinks)].slice(0, 15);
            if (uniqueSubLinks.length) {
                const fetched = await Promise.all(uniqueSubLinks.map(async (subLink) => {
                    const cacheKey = `sub_cache:${Base64.encode(subLink)}`;
                    try {
                        const cached = await env.KV.get(cacheKey);
                        if (cached) return cached;
                    } catch {}
                    try {
                        const resp = await fetchWithTimeout(subLink, 2500);
                        if (!resp.ok) return null;
                        const txt = await resp.text();
                        ctx.waitUntil(env.KV.put(cacheKey, txt, { expirationTtl: 900 }));
                        return txt;
                    } catch { return null; }
                }));
                for (const body of fetched) {
                    if (!body) { failedSubsCount++; continue; }
                    fetchedSubsCount++;
                    const subRes = parseConfigSource(body);
                    rawTunnelable.push(...subRes.tunnelable);
                    skippedCount += subRes.skippedCount;
                }
            }

            const dedupe = options?.dedupe !== false;
            const seenServers = new Set();
            const tunnelable = [];
            let dedupedCount = 0;
            for (const item of rawTunnelable) {
                const { parsed, type } = item;
                const uuid = type === 'trojan' ? parsed.password : parsed.id;
                const dupKey = `${uuid}|${parsed.host || parsed.add || ''}|${parsed.path || ''}|${parsed.tls}`.toLowerCase();
                if (dedupe && seenServers.has(dupKey)) { dedupedCount++; continue; }
                seenServers.add(dupKey);
                tunnelable.push(item);
            }

            const { ipv4List, ipv6List, domainList, fnfCsValue, fnfFmValue } = resolveSubResources(mergedConfig, optSub);
            const autoFlag = options?.autoFlag !== false;
            const originHosts = tunnelable.map(item => cleanStr(item.parsed.add) || cleanStr(item.parsed.host));
            const pendingGeoSet = new Set();
            const geoBudget = Math.max(8, 38 - uniqueSubLinks.length);
            const geoMap = autoFlag && tunnelable.length ? await lookupGeoBatch(env, ctx, originHosts, mergedConfig, geoBudget, pendingGeoSet) : {};

            const allVariants = [];
            const variantMeta = [];
            let counter = 1;
            for (const item of tunnelable) {
                const { parsed, type } = item;
                const originHost = cleanStr(parsed.add) || cleanStr(parsed.host);
                const geo = geoMap[originHost.replace(/[\[\]]/g, '')] || null;
                const rawName = (type === 'vmess' ? parsed.ps : (parsed.name || parsed.password)) || '';
                const flagPrefix = (autoFlag && geo?.flag && !startsWithFlagEmoji(rawName)) ? `${geo.flag} ` : '';
                const finalBaseName = `${flagPrefix}${rawName}`.trim();
                if (type === 'vmess') parsed.ps = `⚡ [${counter}] ${finalBaseName}`;
                else parsed.name = `⚡ [${counter}] ${finalBaseName}`;

                const variants = await generateServerVariants(parsed, type, optSub, ipv4List, ipv6List, domainList, mergedConfig, '', url.hostname, fnfCsValue, fnfFmValue);
                if (variants.length) {
                    variants.forEach(v => { allVariants.push(v); variantMeta.push({ geo, originHost }); });
                    counter++;
                }
            }

            const { isSingbox, hasDnsBlock, plainText } = formatVariantsOutput(allVariants, optSub);
            const plainAll = allVariants.length ? plainText : '';
            const items = allVariants.map((v, i) => {
                const uri = toStandardUri(v);
                const plain = isSingbox ? JSON.stringify(toSingboxOutbound(v, hasDnsBlock), null, 2) : uri;
                return { tag: v.tag, protocol: v.serverType, server: v.server, port: v.port, tls: v.tlsEnabled, plain, base64: Base64.encode(plain), uri, originHost: variantMeta[i].originHost, geo: variantMeta[i].geo };
            });

            return new Response(JSON.stringify({
                tunnelableCount: tunnelable.length,
                skippedCount,
                dedupedCount,
                fetchedSubsCount,
                failedSubsCount,
                pendingGeoHosts: [...pendingGeoSet],
                convertedCount: allVariants.length,
                coreType: isSingbox ? 'singbox' : 'xray',
                plainAll,
                base64All: plainAll ? Base64.encode(plainAll) : '',
                items
            }), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    return new Response(getAdminPanelHtml(adminPath), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
