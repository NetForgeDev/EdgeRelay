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

    if (relativePath === '/telegram/miniapp-auth' && request.method === 'POST') {
        if (!config.telegramEnabled || !config.telegramBotToken || config.telegramMiniAppAutoLogin === false) {
            return new Response(JSON.stringify({ ok: false, reason: 'Mini App auto-login is disabled' }), {
                status: 403, headers: { 'Content-Type': 'application/json' }
            });
        }
        try {
            const { initData } = await request.json();
            const check = await verifyTelegramInitData(initData, config.telegramBotToken, config.telegramAllowedChatIds);
            if (!check.ok) {
                return new Response(JSON.stringify(check), { status: 401, headers: { 'Content-Type': 'application/json' } });
            }
            const cookie = await createSessionCookie(config.adminPassword, isHttps);
            return new Response(JSON.stringify({ ok: true }), {
                status: 200, headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie }
            });
        } catch (e) {
            return new Response(JSON.stringify({ ok: false, reason: e.message }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }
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

                ['ipList', 'domainsWorker', 'domainsPages', 'defaultSublink', 'sublinkNames', 'sublinkDedupe', 'sublinkSpoof', 'customServers', 'alpnList', 'fpList', 'portListTLS', 'portListNoTLS', 'csPresets', 'fmPresets', 'subscriptions', 'geoProviders', 'telegramAllowedChatIds', 'telegramConvertPrefs', 'proxyTokens'].forEach(key => {
                    if (newConfig[key] === undefined) updatedConfig[key] = config[key];
                });

                updatedConfig.subscriptions = (updatedConfig.subscriptions || []).map(normalizeSubscription);
                updatedConfig.geoProviders = (updatedConfig.geoProviders || []).map(normalizeGeoProvider);
                updatedConfig.proxyTokens = (updatedConfig.proxyTokens || []).map(normalizeProxyToken);
                updatedConfig.defaultProxyTokenId = cleanStr(updatedConfig.defaultProxyTokenId);
                delete updatedConfig.proxyAuthToken;
                updatedConfig.telegramEnabled = !!updatedConfig.telegramEnabled;
                updatedConfig.telegramBotToken = cleanStr(updatedConfig.telegramBotToken);
                updatedConfig.telegramAllowedChatIds = toStrArray(updatedConfig.telegramAllowedChatIds);
                updatedConfig.telegramWebhookPath = normalizePath(updatedConfig.telegramWebhookPath, '/tg-webhook');
                updatedConfig.telegramWebhookSecret = cleanStr(updatedConfig.telegramWebhookSecret);
                updatedConfig.telegramMiniAppAutoLogin = updatedConfig.telegramMiniAppAutoLogin !== false;
                updatedConfig.profileWebPageUrl = cleanStr(updatedConfig.profileWebPageUrl) || GITHUB_REPO_URL;
                updatedConfig.supportUrl = cleanStr(updatedConfig.supportUrl) || GITHUB_REPO_URL;
                if (!updatedConfig.sublinkNames || typeof updatedConfig.sublinkNames !== 'object' || Array.isArray(updatedConfig.sublinkNames)) {
                    updatedConfig.sublinkNames = {};
                }
                if (!updatedConfig.sublinkDedupe || typeof updatedConfig.sublinkDedupe !== 'object' || Array.isArray(updatedConfig.sublinkDedupe)) {
                    updatedConfig.sublinkDedupe = {};
                }
                updatedConfig.defaultSublinkSpoof = cleanStr(updatedConfig.defaultSublinkSpoof);
                if (!updatedConfig.sublinkSpoof || typeof updatedConfig.sublinkSpoof !== 'object' || Array.isArray(updatedConfig.sublinkSpoof)) {
                    updatedConfig.sublinkSpoof = {};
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
            const { subscription, draftConfig, previewUa } = await request.json();
            const mergedConfig = draftConfig ? { ...config, ...draftConfig, adminPassword: config.adminPassword } : config;
            const normSub = normalizeSubscription(subscription);
            const generated = await buildSubscriptionContent(request, env, ctx, mergedConfig, normSub, cleanStr(previewUa));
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
        const result = await checkLatestRelease(env, ctx, url.searchParams.get('force') === '1');
        return new Response(JSON.stringify(result), { headers: { 'Content-Type': 'application/json' } });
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

    if (relativePath === '/sublink-meta' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const { urls, cacheOnly, spoofUa, draftConfig } = await request.json();
            const effCfg = draftConfig ? { ...config, ...draftConfig, adminPassword: config.adminPassword } : config;
            const list = [...new Set((Array.isArray(urls) ? urls : []).map(cleanStr).filter(u => /^https?:\/\/\S+$/i.test(u)))].slice(0, 20);
            if (cacheOnly) {
                const map = await readSubMetaMap(env);
                const meta = {};
                list.forEach(u => { if (map[u]) meta[u] = map[u]; });
                return new Response(JSON.stringify({ meta, names: {} }), { headers: { 'Content-Type': 'application/json' } });
            }
            const results = await Promise.all(list.slice(0, 10).map(async (u) => [u, await detectSubLinkMeta(u, env, ctx, true, effCfg, spoofUa !== undefined ? spoofUa : null)]));
            const names = {}, meta = {};
            results.forEach(([u, r]) => {
                if (r.name) names[u] = r.name;
                if (r.name || r.userinfo) meta[u] = r;
            });
            return new Response(JSON.stringify({ names, meta }), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/sublink-inspect' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const { url: subUrl, options, draftConfig } = await request.json();
            const effCfg = draftConfig ? { ...config, ...draftConfig, adminPassword: config.adminPassword } : config;
            if (!/^https?:\/\/\S+$/i.test(cleanStr(subUrl))) {
                return new Response(JSON.stringify({ ok: false, error: 'Valid http/https URL is required' }), { headers: { 'Content-Type': 'application/json' } });
            }
            const report = await inspectSubLink(subUrl, options || {}, env, ctx, effCfg);
            return new Response(JSON.stringify(report), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ ok: false, error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/convert' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const { rawInput, options, draftConfig } = await request.json();
            const mergedConfig = draftConfig ? { ...config, ...draftConfig, adminPassword: config.adminPassword } : config;
            const result = await runQuickConvertPipeline(rawInput, options, env, ctx, mergedConfig, url.hostname);
            return new Response(JSON.stringify(result), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/telegram/set-webhook' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const body = await request.json().catch(() => ({}));
            const token = cleanStr(body.token) || cleanStr(config.telegramBotToken);
            if (!token) return new Response(JSON.stringify({ ok: false, error: 'Bot Token is required' }), { headers: { 'Content-Type': 'application/json' } });
            const whPath = normalizePath(body.webhookPath || config.telegramWebhookPath, '/tg-webhook');
            const whSecret = cleanStr(body.webhookSecret !== undefined ? body.webhookSecret : config.telegramWebhookSecret);
            const webhookUrl = `https://${url.host}${whPath}`;
            const res = await tgRegisterWebhook(token, webhookUrl, whSecret);
            return new Response(JSON.stringify({ ok: !!res?.ok, webhookUrl, description: res?.description || '' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (e) {
            return new Response(JSON.stringify({ ok: false, error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/telegram/remove-webhook' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const body = await request.json().catch(() => ({}));
            const token = cleanStr(body.token) || cleanStr(config.telegramBotToken);
            if (!token) return new Response(JSON.stringify({ ok: false, error: 'Bot Token is required' }), { headers: { 'Content-Type': 'application/json' } });
            const res = await tgDeleteWebhook(token);
            return new Response(JSON.stringify({ ok: !!res?.ok, description: res?.description || '' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (e) {
            return new Response(JSON.stringify({ ok: false, error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    if (relativePath === '/telegram/status' && request.method === 'POST') {
        if (!(await isAuthenticated(request, config))) return new Response('Unauthorized', { status: 401 });
        try {
            const body = await request.json().catch(() => ({}));
            const token = cleanStr(body.token) || cleanStr(config.telegramBotToken);
            if (!token) return new Response(JSON.stringify({ ok: false, error: 'Bot Token is required' }), { headers: { 'Content-Type': 'application/json' } });
            const status = await tgFetchStatus(token);
            return new Response(JSON.stringify(status), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) {
            return new Response(JSON.stringify({ ok: false, error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        }
    }

    return new Response(getAdminPanelHtml(adminPath), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
