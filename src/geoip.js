function countryCodeToFlag(cc) {
    const code = String(cc || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return '';
    return String.fromCodePoint(0x1F1E6 + code.charCodeAt(0) - 65, 0x1F1E6 + code.charCodeAt(1) - 65);
}

function countryCodeToName(cc) {
    const code = String(cc || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return '';
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; }
    catch { return code; }
}

function startsWithFlagEmoji(str) {
    const cp = String(str || '').trim().codePointAt(0) || 0;
    return cp >= 0x1F1E6 && cp <= 0x1F1FF;
}

async function resolveHostToIp(host, budget = null) {
    const clean = cleanStr(host).replace(/[\[\]]/g, '');
    if (!clean) return '';
    if (isIpv4(clean) || isIpv6(clean)) return clean;
    for (const qType of ['A', 'AAAA']) {
        if (budget && budget.left <= 0) return '';
        if (budget) budget.left--;
        try {
            const r = await fetchWithTimeout(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(clean)}&type=${qType}`, 2500, {
                headers: { 'Accept': 'application/dns-json' }
            });
            if (!r.ok) continue;
            const j = await r.json();
            const want = qType === 'A' ? 1 : 28;
            const ans = (j.Answer || []).find(a => a.type === want && a.data);
            if (ans) return cleanStr(ans.data).replace(/[\[\]]/g, '');
        } catch {}
    }
    return '';
}

function pickDotPath(obj, dotPath) {
    if (!obj || !dotPath) return undefined;
    return dotPath.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function parseProviderHeaders(raw) {
    const h = {};
    const txt = cleanStr(raw);
    if (!txt) return h;
    if (txt.startsWith('{')) {
        try {
            const obj = JSON.parse(txt);
            Object.entries(obj).forEach(([k, v]) => { if (k && v !== undefined && v !== null) h[String(k).trim()] = String(v); });
            return h;
        } catch {}
    }
    txt.split(/[\r\n]+/).forEach(line => {
        const idx = line.indexOf(':');
        if (idx > 0) h[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    });
    return h;
}

function extractGeoResult(obj, provider, fallbackIp = '') {
    if (!obj || typeof obj !== 'object') return null;
    if (obj.success === false || obj.error === true || obj.status === 'fail' || obj.status === 'error') return null;

    const rawCc = provider?.codeField
        ? pickDotPath(obj, provider.codeField)
        : (obj.country_code || obj.countryCode || obj.country_iso || obj.iso_code || obj.location?.country_code || obj.location?.countryCode ||
           (typeof obj.country === 'string' && /^[A-Za-z]{2}$/.test(obj.country.trim()) ? obj.country : ''));
    const cc = cleanStr(rawCc).toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return null;

    const rawName = provider?.countryField
        ? pickDotPath(obj, provider.countryField)
        : ((typeof obj.country === 'string' && !/^[A-Za-z]{2}$/.test(obj.country.trim()) ? obj.country : '') ||
           obj.country_name || obj.countryName || obj.name || obj.location?.country || '');
    const countryName = cleanStr(rawName) || countryCodeToName(cc);

    const rawIp = provider?.ipField
        ? pickDotPath(obj, provider.ipField)
        : (obj.ip || obj.query || fallbackIp || '');
    const ip = cleanStr(rawIp).replace(/[\[\]]/g, '') || fallbackIp || '';

    const rawFlag = provider?.flagField
        ? pickDotPath(obj, provider.flagField)
        : (typeof obj.flag === 'string' ? obj.flag : obj.flag?.emoji);
    const flag = cleanStr(rawFlag) || countryCodeToFlag(cc);

    return { ip, countryCode: cc, countryName, flag };
}

function buildProviderUrl(templateUrl, ip, rawHost) {
    let url = cleanStr(templateUrl);
    if (!url) return '';
    const encIp = encodeURIComponent(ip || rawHost || '');
    const encQuery = encodeURIComponent(rawHost || ip || '');
    if (url.includes('{ip}') || url.includes('{query}') || url.includes('{host}')) {
        return url.replace(/\{ip\}/gi, encIp).replace(/\{query\}|\{host\}/gi, encQuery);
    }
    if (url.endsWith('=') || url.endsWith('/')) return url + encIp;
    return url + '/' + encIp;
}

async function queryGeoProvider(provider, pendingItems, ipByHost, budget = null) {
    const found = {};
    if (!provider?.url || !pendingItems.length) return found;
    const timeout = provider.timeoutMs || 3500;
    const customHeaders = parseProviderHeaders(provider.headers);

    if (provider.type === 'batch_countryis' || provider.type === 'batch_ipapi') {
        const uniqueIps = [...new Set(pendingItems.map(h => ipByHost.get(h)).filter(Boolean))];
        for (let i = 0; i < uniqueIps.length; i += 100) {
            if (budget && budget.left <= 0) break;
            if (budget) budget.left--;
            const chunk = uniqueIps.slice(i, i + 100);
            try {
                const resp = await fetchWithTimeout(provider.url, timeout, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', ...customHeaders },
                    body: JSON.stringify(chunk)
                });
                if (!resp.ok) break;
                const arr = await resp.json();
                if (!Array.isArray(arr)) break;
                const byIp = {};
                arr.forEach(item => {
                    const parsed = extractGeoResult(item, provider, item?.ip || item?.query || '');
                    if (parsed?.ip) byIp[parsed.ip] = parsed;
                });
                pendingItems.forEach(h => {
                    const ip = ipByHost.get(h);
                    if (ip && byIp[ip]) found[h] = byIp[ip];
                });
            } catch { break; }
        }
        return found;
    }

    const usesRawQuery = /\{query\}|\{host\}/i.test(provider.url) && !/\{ip\}/i.test(provider.url);
    const keyMap = new Map();
    for (const h of pendingItems) {
        const ip = ipByHost.get(h);
        const target = usesRawQuery ? h : ip;
        if (!target) continue;
        if (!keyMap.has(target)) keyMap.set(target, []);
        keyMap.get(target).push({ host: h, ip: ip || '' });
    }

    const targets = [...keyMap.keys()];
    for (let i = 0; i < targets.length; i += 10) {
        if (budget && budget.left <= 0) break;
        const maxChunk = budget ? Math.min(10, budget.left) : 10;
        const chunk = targets.slice(i, i + maxChunk);
        if (budget) budget.left -= chunk.length;
        let abortProvider = false;
        await Promise.all(chunk.map(async target => {
            const url = buildProviderUrl(provider.url, target, target);
            const init = {
                method: provider.type === 'single_post' ? 'POST' : 'GET',
                headers: { 'Accept': 'application/json', ...customHeaders }
            };
            if (provider.type === 'single_post') {
                init.headers['Content-Type'] = 'application/json';
                init.body = provider.postBody
                    ? provider.postBody.replace(/\{ip\}|\{query\}|\{host\}/gi, target)
                    : JSON.stringify({ ip: target, query: target });
            }
            try {
                const resp = await fetchWithTimeout(url, timeout, init);
                if (resp.status === 429 || resp.status >= 500) { abortProvider = true; return; }
                if (!resp.ok) return;
                const json = await resp.json();
                const parsed = extractGeoResult(json, provider, target);
                if (parsed) {
                    keyMap.get(target).forEach(({ host, ip }) => {
                        found[host] = { ...parsed, ip: parsed.ip || ip || target };
                    });
                }
            } catch {}
        }));
        if (abortProvider) break;
    }
    return found;
}

async function lookupGeoBatch(env, ctx, rawHosts, config = DEFAULT_CONFIG, maxBudget = 38, pendingOut = null, cacheOnly = false) {
    const hosts = [...new Set((rawHosts || []).map(h => cleanStr(h).replace(/[\[\]]/g, '')).filter(Boolean))].slice(0, 150);
    const out = {};
    if (!hosts.length) return out;

    const now = Date.now();
    const TTL_MS = 7 * 24 * 60 * 60 * 1000;
    let cache = {};
    try { cache = JSON.parse((await env.KV.get('geo_cache_map')) || '{}') || {}; } catch { cache = {}; }

    let cacheDirty = false;
    const needResolve = [];
    for (const h of hosts) {
        const hit = cache[h.toLowerCase()];
        if (hit && hit.cc && (now - (hit.ts || 0) < TTL_MS)) {
            out[h] = { host: h, ip: hit.ip || h, countryCode: hit.cc, countryName: hit.country || countryCodeToName(hit.cc), flag: hit.flag || countryCodeToFlag(hit.cc) };
        } else {
            needResolve.push(h);
        }
    }
    if (!needResolve.length || cacheOnly) return out;

    const providers = (config?.geoProviders?.length ? config.geoProviders : DEFAULT_GEO_PROVIDERS).filter(p => p.enabled !== false && p.url);
    const needsDoH = providers.some(p => p.type === 'batch_countryis' || p.type === 'batch_ipapi' || !(/\{query\}|\{host\}/i.test(p.url) && !/\{ip\}/i.test(p.url)));
    const hasSingleProvider = providers.some(p => p.type === 'single_get' || p.type === 'single_post');
    const budget = { left: maxBudget };

    const domainOnlyCount = needResolve.filter(h => !isIpv4(h) && !isIpv6(h)).length;
    const maxBatchHosts = needsDoH ? (hasSingleProvider ? Math.floor(budget.left / 2) : budget.left) : budget.left;
    const resolveNow = domainOnlyCount > maxBatchHosts ? needResolve.slice(0, Math.max(1, maxBatchHosts)) : needResolve;
    const deferred = needResolve.slice(resolveNow.length);

    const resolvedPairs = needsDoH
        ? await Promise.all(resolveNow.map(async h => ({ host: h, ip: await resolveHostToIp(h, budget) })))
        : resolveNow.map(h => ({ host: h, ip: (isIpv4(h) || isIpv6(h)) ? h : '' }));

    const ipByHost = new Map();
    const pending = [];
    for (const { host, ip } of resolvedPairs) {
        ipByHost.set(host, ip);
        if (ip) {
            const ipHit = cache[ip.toLowerCase()];
            if (ipHit && ipHit.cc && (now - (ipHit.ts || 0) < TTL_MS)) {
                cache[host.toLowerCase()] = { ip, cc: ipHit.cc, country: ipHit.country, flag: ipHit.flag, ts: now };
                cacheDirty = true;
                out[host] = { host, ip, countryCode: ipHit.cc, countryName: ipHit.country || countryCodeToName(ipHit.cc), flag: ipHit.flag || countryCodeToFlag(ipHit.cc) };
                continue;
            }
        }
        pending.push(host);
    }

    const foundAll = {};
    for (const provider of providers) {
        if (budget.left <= 0) break;
        const stillMissing = pending.filter(h => !foundAll[h]);
        if (!stillMissing.length) break;
        const partial = await queryGeoProvider(provider, stillMissing, ipByHost, budget);
        Object.assign(foundAll, partial);
    }

    for (const h of pending) {
        const ip = ipByHost.get(h) || '';
        const res = foundAll[h];
        if (res?.countryCode) {
            const finalIp = res.ip || ip;
            const rec = { ip: finalIp, cc: res.countryCode, country: res.countryName, flag: res.flag, ts: now };
            cache[h.toLowerCase()] = rec;
            if (finalIp) cache[finalIp.toLowerCase()] = rec;
            cacheDirty = true;
            out[h] = { host: h, ip: finalIp, countryCode: res.countryCode, countryName: res.countryName, flag: res.flag };
        } else {
            out[h] = { host: h, ip, countryCode: '', countryName: '', flag: '' };
            if (pendingOut && budget.left <= 0) pendingOut.add(h);
        }
    }
    if (pendingOut) deferred.forEach(h => pendingOut.add(h));

    if (cacheDirty) {
        const entries = Object.entries(cache).filter(([, v]) => v && (now - (v.ts || 0) < TTL_MS));
        entries.sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0));
        await env.KV.put('geo_cache_map', JSON.stringify(Object.fromEntries(entries.slice(0, 500))));
    }
    return out;
}
