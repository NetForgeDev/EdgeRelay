const Base64 = {
    encode: (str) => btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p) => String.fromCharCode('0x' + p))),
    decode: (str) => {
        let normalized = String(str).trim().replace(/-/g, '+').replace(/_/g, '/');
        while (normalized.length % 4) normalized += '=';
        return decodeURIComponent(atob(normalized).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
    }
};

const isIpv4 = (str) => str ? /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?:\/[0-9]{1,2})?$/.test(str.trim()) : false;
const isIpv6 = (str) => {
    if (!str) return false;
    const clean = str.trim().replace(/[\[\]]/g, '').split('/')[0];
    return clean.includes(':') && /^[0-9a-fA-F:]+$/.test(clean);
};
const isIpOrCidr = (str) => isIpv4(str) || isIpv6(str);
const formatHostForUri = (addr) => !addr ? '' : (addr.includes(':') ? `[${addr.replace(/[\[\]]/g, '')}]` : addr);

function formatShortAddress(addr) {
    if (!addr) return '';
    const clean = addr.trim().replace(/[\[\]]/g, '');
    const parts = isIpv6(clean) ? clean.split(':').filter(Boolean) : (isIpv4(clean) ? clean.split('.') : null);
    if (parts?.length >= 2) return `${parts[0]}...${parts[parts.length - 1]}`;
    return clean.length > 12 ? `${clean.slice(0, 4)}...${clean.slice(-4)}` : clean;
}

function normalizePath(path, fallback = '/sub') {
    let p = (path || fallback).trim();
    if (!p.startsWith('/')) p = '/' + p;
    if (p.length > 1) p = p.replace(/\/+$/, '');
    return p;
}

function normalizeDnsUrl(dnsStr) {
    let s = cleanStr(dnsStr);
    if (!s) return '';
    if (s.toLowerCase() === 'local') return 'local';
    s = s.replace(/^(udp|tcp|tls|https|http|h3|h2c|quic|dhcp|rcode)\/\//i, '$1://');
    if (!s.includes('://') && (isIpv4(s.split(':')[0]) || isIpv6(s.replace(/[\[\]]/g, '').split(':')[0]))) {
        s = 'udp://' + s;
    }
    return s;
}

function splitEchInput(echConfigRaw, echDnsRaw) {
    let domain = cleanStr(echConfigRaw);
    let dns = normalizeDnsUrl(echDnsRaw);

    if (domain && domain.includes('+') && !domain.includes('BEGIN ECH CONFIGS')) {
        const plusIdx = domain.indexOf('+');
        const left = domain.slice(0, plusIdx).trim();
        const right = normalizeDnsUrl(domain.slice(plusIdx + 1));
        domain = left;
        if (!dns && right) dns = right;
    } else if (domain && /^(udp|tcp|tls|https|h3|h2c|quic)(:\/\/|\/\/)/i.test(domain)) {
        if (!dns) dns = normalizeDnsUrl(domain);
        domain = '';
    }
    return { domain, dns };
}

function isStaticEchPayload(val) {
    if (!val) return false;
    if (val.includes('BEGIN ECH CONFIGS')) return true;
    return /^[A-Za-z0-9+/=]{28,}$/.test(val) && !val.includes('.');
}

function parseServerAddressAndPort(line) {
    if (!line?.trim()) return null;
    line = line.trim();
    if (line.startsWith('[')) {
        const closeB = line.indexOf(']');
        if (closeB !== -1) {
            const addr = line.substring(1, closeB).trim();
            const port = parseInt(line.substring(closeB + 1).replace(/^:/, '').trim(), 10);
            if (port > 0 && port <= 65535) return { addr, port };
        }
    }
    const lastColon = line.lastIndexOf(':');
    if (lastColon !== -1) {
        const addr = line.substring(0, lastColon).trim().replace(/[\[\]]/g, '');
        const port = parseInt(line.substring(lastColon + 1).trim(), 10);
        if (port > 0 && port <= 65535) return { addr, port };
    }
    return null;
}

function generateRandomToken(len = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const randomizeCase = (str) => (str || '').split('').map(c => Math.random() < 0.5 ? c.toUpperCase() : c.toLowerCase()).join('');

function randomizeSubdomain(domain) {
    if (!domain || isIpOrCidr(domain)) return domain;
    const parts = domain.split('.');
    parts[0] = generateRandomToken(Math.floor(Math.random() * 11) + 8).toLowerCase();
    return parts.join('.');
}

const isPagesDomain = (domain, cfg) => {
    if (!domain) return false;
    const d = domain.toLowerCase();
    return d.endsWith('.pages.dev') || !!cfg.domainsPages?.some(p => p.toLowerCase() === d);
};

const cleanStr = (val) => {
    if (val === null || val === undefined) return '';
    const s = String(val).trim();
    return (s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined') ? '' : s;
};

const addressSelector = {
    select(ipOrRangeOrDomain) {
        if (!ipOrRangeOrDomain) return null;
        const trimmed = ipOrRangeOrDomain.trim();

        if (isIpv4(trimmed)) {
            if (trimmed.includes('/')) {
                const [subnet, maskStr] = trimmed.split('/');
                const mask = parseInt(maskStr, 10);
                if (isNaN(mask) || mask < 0 || mask > 32) return subnet;
                const subnetLon = this.ip2lon(subnet);
                const numHosts = Math.pow(2, 32 - mask);
                let offset = Math.floor(Math.random() * numHosts);
                if (mask < 32 && numHosts > 2) offset = Math.max(1, Math.min(numHosts - 2, offset));
                return this.lon2ip(subnetLon | offset);
            }
            return trimmed;
        }

        if (isIpv6(trimmed)) {
            const cleanV6 = trimmed.replace(/[\[\]]/g, '');
            if (cleanV6.includes('/')) {
                const [subnetStr, maskStr] = cleanV6.split('/');
                const mask = parseInt(maskStr, 10);
                if (isNaN(mask) || mask < 0 || mask > 128) return subnetStr;
                const subnetBigInt = this.ipv6ToBigInt(subnetStr);
                if (subnetBigInt === null) return subnetStr;

                const hostBits = 128 - mask;
                if (hostBits === 0) return this.bigIntToIpv6(subnetBigInt);

                const networkMask = ((1n << BigInt(mask)) - 1n) << BigInt(hostBits);
                const offset = this.randomBigInt(hostBits);
                return this.bigIntToIpv6((subnetBigInt & networkMask) | offset);
            }
            return cleanV6;
        }
        return trimmed;
    },

    ip2lon: (addr) => addr.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0,
    lon2ip: (lon) => [lon >>> 24, (lon >> 16) & 255, (lon >> 8) & 255, lon & 255].join('.'),

    ipv6ToBigInt(ipStr) {
        const clean = ipStr.trim().replace(/[\[\]]/g, '');
        if (clean.split('::').length > 2) return null;
        let hextets = [];
        if (clean.includes('::')) {
            const [left, right] = clean.split('::');
            const leftParts = left ? left.split(':') : [];
            const rightParts = right ? right.split(':') : [];
            const missing = 8 - (leftParts.length + rightParts.length);
            if (missing < 1) return null;
            hextets = [...leftParts, ...Array(missing).fill('0'), ...rightParts];
        } else {
            hextets = clean.split(':');
        }
        if (hextets.length !== 8) return null;
        let val = 0n;
        for (const h of hextets) {
            if (!/^[0-9a-fA-F]{1,4}$/.test(h)) return null;
            val = (val << 16n) + BigInt(parseInt(h, 16));
        }
        return val;
    },

    bigIntToIpv6(val) {
        const hextets = [];
        for (let i = 0; i < 8; i++) {
            hextets.push(Number((val >> BigInt((7 - i) * 16)) & 0xffffn).toString(16));
        }
        return hextets.join(':');
    },

    randomBigInt(hostBits) {
        if (hostBits <= 0) return 0n;
        let randomVal = 0n, remaining = hostBits;
        while (remaining > 0) {
            const chunk = Math.min(remaining, 30);
            randomVal = (randomVal << BigInt(chunk)) | BigInt(Math.floor(Math.random() * (1 << chunk)));
            remaining -= chunk;
        }
        let offset = randomVal & ((1n << BigInt(hostBits)) - 1n);
        if (hostBits > 2 && offset === 0n) offset = 1n;
        return offset;
    }
};

function compareVersions(latest, current) {
    const parse = (v) => String(v || '').trim().replace(/^v/i, '').split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
    const a = parse(latest), b = parse(current);
    for (let i = 0; i < Math.max(a.length, b.length, 3); i++) {
        const x = a[i] || 0, y = b[i] || 0;
        if (x > y) return 1;
        if (x < y) return -1;
    }
    return 0;
}

async function fetchWithTimeout(url, timeout = 2500, options = {}) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(id);
        return res;
    } catch (e) {
        clearTimeout(id);
        throw e;
    }
}

async function checkLatestRelease(env, ctx, force = false) {
    let cached = null;
    try {
        const raw = await env.KV.get(UPDATE_CACHE_KEY);
        if (raw) cached = JSON.parse(raw);
    } catch {}

    if (cached && (!force || (Date.now() - (cached.fetchedAt || 0) < 60000))) {
        if (cached.rateLimited && !cached.data) {
            return { currentVersion: APP_VERSION, updateAvailable: false, rateLimited: true, cached: true };
        }
        if (cached.data) {
            return {
                ...cached.data,
                currentVersion: APP_VERSION,
                updateAvailable: compareVersions(cached.data.tagName, APP_VERSION) > 0,
                cached: true
            };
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
                return {
                    ...cached.data,
                    currentVersion: APP_VERSION,
                    updateAvailable: compareVersions(cached.data.tagName, APP_VERSION) > 0,
                    cached: true
                };
            }
            return {
                currentVersion: APP_VERSION,
                updateAvailable: false,
                rateLimited: resp.status === 403 || resp.status === 429,
                error: 'GitHub API returned HTTP ' + resp.status
            };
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
        return {
            ...data,
            currentVersion: APP_VERSION,
            updateAvailable: compareVersions(data.tagName, APP_VERSION) > 0,
            cached: false
        };
    } catch (e) {
        return { currentVersion: APP_VERSION, updateAvailable: false, error: e.message };
    }
}

function extractSubTitleFromHeaders(urlStr, headers = null) {
    try {
        const u = new URL(urlStr);
        if (u.hash && u.hash.length > 1) {
            const fromHash = cleanStr(decodeURIComponent(u.hash.slice(1)));
            if (fromHash) return fromHash;
        }
    } catch {}
    if (!headers) return '';

    const rawTitle = cleanStr(headers.get('profile-title'));
    if (rawTitle) {
        if (/^base64:/i.test(rawTitle)) {
            try {
                const dec = cleanStr(Base64.decode(rawTitle.slice(7).trim()));
                if (dec) return dec;
            } catch {}
        } else {
            return rawTitle;
        }
    }

    const disp = cleanStr(headers.get('content-disposition'));
    if (disp) {
        const utf8m = disp.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i);
        if (utf8m?.[1]) {
            try {
                const name = cleanStr(decodeURIComponent(utf8m[1].trim())).replace(/\.(txt|json|yaml|yml|conf)$/i, '');
                if (name && name.toLowerCase() !== 'subscription') return name;
            } catch {}
        }
        const plainM = disp.match(/filename\s*=\s*"?([^";\r\n]+)"?/i);
        if (plainM?.[1]) {
            const name = cleanStr(plainM[1]).replace(/\.(txt|json|yaml|yml|conf)$/i, '');
            if (name && name.toLowerCase() !== 'subscription') return name;
        }
    }
    return '';
}

function parseSubscriptionUserinfo(headerVal) {
    const raw = cleanStr(headerVal);
    if (!raw) return null;
    const out = { upload: 0, download: 0, total: 0, expire: 0 };
    let found = false;
    raw.split(';').forEach(part => {
        const [k, v] = part.split('=').map(x => cleanStr(x).toLowerCase());
        const num = parseFloat(v);
        if (k in out && !isNaN(num) && num >= 0) {
            out[k] = Math.floor(num);
            found = true;
        }
    });
    if (!found || (out.upload === 0 && out.download === 0 && out.total === 0 && out.expire === 0)) return null;
    return out;
}

async function readSubMetaMap(env) {
    if (!env?.KV) return {};
    try {
        const raw = await env.KV.get('sub_meta_map');
        const map = raw ? JSON.parse(raw) : {};
        return (map && typeof map === 'object' && !Array.isArray(map)) ? map : {};
    } catch { return {}; }
}

const UA_SPOOF_PRESETS = {
    v2rayng: 'v2rayNG/1.10.16',
    v2rayn: 'v2rayN/7.12.0',
    singbox: 'sing-box/1.12.0',
    sfa: 'SFA/1.12.0',
    hiddify: 'HiddifyNext/2.5.7',
    karing: 'Karing/1.2.0',
    nekobox: 'NekoBox/Android/1.4.1',
    throne: 'Throne/1.1.2',
    happ: 'Happ/4.7.0',
    streisand: 'Streisand/1.10',
    shadowrocket: 'Shadowrocket/2.2.65',
    v2box: 'V2Box/10.0'
};

function resolveSpoofUa(rawVal) {
    const s = cleanStr(rawVal);
    if (!s || s === '__none__') return '';
    const key = s.startsWith('preset:') ? s.slice(7).toLowerCase() : s.toLowerCase();
    return UA_SPOOF_PRESETS[key] || s;
}

function getSublinkEffectiveUa(urlStr, config, overrideUa = null) {
    if (overrideUa !== null && overrideUa !== undefined) return resolveSpoofUa(overrideUa);
    const map = config?.sublinkSpoof || {};
    if (urlStr in map) {
        const v = cleanStr(map[urlStr]);
        return v === '__none__' ? '' : (v ? resolveSpoofUa(v) : resolveSpoofUa(config?.defaultSublinkSpoof));
    }
    return resolveSpoofUa(config?.defaultSublinkSpoof);
}

function buildSubCacheKey(urlStr, ua = '') {
    return `sub_cache:${Base64.encode(ua ? `${urlStr}|${ua}` : urlStr)}`;
}

async function fetchSublinkRaw(urlStr, config, overrideUa = null, bypassCache = false, env = null, ctx = null, timeoutMs = 3000) {
    const cleanUrl = cleanStr(urlStr);
    const ua = getSublinkEffectiveUa(cleanUrl, config, overrideUa);
    const cacheKey = buildSubCacheKey(cleanUrl, ua);
    if (!bypassCache && env?.KV) {
        try {
            const cached = await env.KV.get(cacheKey);
            if (cached) return { ok: true, status: 200, text: cached, headers: null, ua, cached: true, ms: 0 };
        } catch {}
    }
    const headers = ua ? { 'User-Agent': ua } : {};
    const started = Date.now();
    const resp = await fetchWithTimeout(cleanUrl, timeoutMs, ua ? { headers } : {});
    const text = await resp.text().catch(() => '');
    const ms = Date.now() - started;
    if (resp.ok && text && env?.KV && ctx) {
        ctx.waitUntil(env.KV.put(cacheKey, text, { expirationTtl: 900 }));
    }
    return { ok: resp.ok, status: resp.status, text, headers: resp.headers, ua, cached: false, ms };
}

async function saveSubMetaEntries(env, updates) {
    if (!env?.KV || !updates || !Object.keys(updates).length) return;
    const now = Date.now();
    const TTL = 24 * 60 * 60 * 1000;
    const map = await readSubMetaMap(env);
    for (const [u, rec] of Object.entries(updates)) {
        if (u && rec) map[u] = { ...rec, ts: now };
    }
    const entries = Object.entries(map).filter(([, v]) => v && (now - (v.ts || 0) < TTL));
    entries.sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0));
    await env.KV.put('sub_meta_map', JSON.stringify(Object.fromEntries(entries.slice(0, 100))));
}

function persistSublinkMeta(res, urlStr, env, ctx) {
    if (!res?.headers || !env?.KV || !ctx) return;
    const userinfo = parseSubscriptionUserinfo(res.headers.get('subscription-userinfo'));
    const detectedName = extractSubTitleFromHeaders(urlStr, res.headers);
    if (userinfo || detectedName) ctx.waitUntil(saveSubMetaEntries(env, { [urlStr]: { name: detectedName, userinfo } }));
}

async function detectSubLinkMeta(urlStr, env = null, ctx = null, fetchUserinfo = true, config = null, overrideUa = null) {
    const cleanUrl = cleanStr(urlStr);
    if (!/^https?:\/\/\S+$/i.test(cleanUrl)) return { name: '', userinfo: null };
    const hashName = extractSubTitleFromHeaders(cleanUrl, null);
    if (hashName && !fetchUserinfo) return { name: hashName, userinfo: null };
    try {
        const res = await fetchSublinkRaw(cleanUrl, config, overrideUa, true, env, ctx, 3000);
        if (!res.ok) return { name: hashName, userinfo: null };
        const name = hashName || extractSubTitleFromHeaders(cleanUrl, res.headers);
        const userinfo = parseSubscriptionUserinfo(res.headers?.get('subscription-userinfo'));
        if (env?.KV && ctx && (userinfo || name)) ctx.waitUntil(saveSubMetaEntries(env, { [cleanUrl]: { name, userinfo } }));
        return { name, userinfo };
    } catch { return { name: hashName, userinfo: null }; }
}

async function detectSubLinkTitle(urlStr, env = null, ctx = null) {
    const res = await detectSubLinkMeta(urlStr, env, ctx, true);
    return res.name || '';
}
