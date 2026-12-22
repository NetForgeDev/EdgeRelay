/**
 * EdgeRelay — Cloudflare Workers & Pages WebSocket Relay & Subscription Engine
 * Copyright (C) 2026 NetForgeDev (https://github.com/NetForgeDev/EdgeRelay)
 * Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0)
 */
const APP_VERSION = 'v3.11.0';
const GITHUB_REPO_URL = 'https://github.com/NetForgeDev/EdgeRelay';
const GITHUB_LATEST_RELEASE_API = 'https://api.github.com/repos/NetForgeDev/EdgeRelay/releases/latest';
const UPDATE_CACHE_KEY = 'gh_update_cache';
const UPDATE_CACHE_TTL = 14400;

const DEFAULT_CS_VALUE = 'TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256:TLS_AES_128_GCM_SHA256:TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384:TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384:TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256:TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256:TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256:TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256:TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA:TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA:TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA256:TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256';
const DEFAULT_FM_V1 = '{"tcp": [{"type": "fragment", "settings": {"packets": "tlshello", "lengths": ["5", "94", "1"], "delays": ["0"], "maxSplit": "0"}},{"type": "fragment", "settings": {"packets": "1-1", "lengths": ["109", "1"], "delays": ["1"], "maxSplit": "355"}}]}';
const DEFAULT_FM_V2 = '{"tcp": [{"type": "fragment", "settings": {"packets": "tlshello", "lengths": ["0", "104", "1"], "delays": ["0"], "maxSplit": "0"}},{"type": "fragment", "settings": {"packets": "1-1", "lengths": ["114", "1"], "delays": ["1"], "maxSplit": "11"}}]}';

const BASE_SUB_DEFAULTS = {
    coreType: 'singbox',
    outputFormat: 'plain',
    autoFallback: 'xray_plain',
    autoDualCore: 'xray',
    singboxFullMode: 'auto',
    profileWebPageUrl: '',
    supportUrl: '',
    includeCustomServers: true,
    includeSubLinks: true,
    dedupeServers: true,
    subPrefixMode: 'index',
    allowedTransports: ['ws'],
    genModes: ['ip_tls'],
    extraServers: '',
    fragmentMode: 'none',
    fragmentFallbackDelay: '450ms',
    fnfCsId: '',
    fnfFmId: '',
    dialMode: '',
    dialModeV6: '',
    fpMode: 'random_list',
    fpCustom: '',
    alpnMode: 'random_list',
    alpnCustom: '',
    allowInsecure: true,
    randomizeSniPrefix: true,
    randomizeHeaders: true,
    headerKey: '',
    headerValue: '',
    headersMode: 'random',
    packetEncoding: 'xudp',
    earlyDataLength: '',
    earlyDataName: '',
    echConfig: '',
    echDns: '',
    echSingboxMode: 'modern',
    echKeepOriginal: false,
    ipPoolMode: 'global',
    customIpList: [],
    domainsMode: 'global',
    customDomainsWorker: [],
    customDomainsPages: [],
    portsMode: 'global',
    customPortsTLS: [],
    customPortsNoTLS: [],
    customServerMode: 'all',
    selectedCustomServers: [],
    subLinksMode: 'all',
    selectedSubLinks: [],
    proxyAuthMode: 'inherit',
    proxyTokenId: ''
};

const toStrArray = (v) => Array.isArray(v)
    ? v.map(cleanStr).filter(Boolean)
    : cleanStr(v).split(/[,\r\n]+/).map(x => x.trim()).filter(Boolean);

const toPortArray = (v) => (Array.isArray(v) ? v : cleanStr(v).split(/[,\r\n]+/))
    .map(x => parseInt(x, 10)).filter(n => n > 0 && n <= 65535);

const DEFAULT_GEO_PROVIDERS = [
    {
        id: 'geo_countryis',
        name: 'Country.is (Batch)',
        enabled: true,
        type: 'batch_countryis',
        url: 'https://api.country.is/',
        headers: '',
        postBody: '',
        timeoutMs: 4000,
        ipField: '',
        codeField: '',
        countryField: '',
        flagField: ''
    },
    {
        id: 'geo_ipapi',
        name: 'ip-api.com (Batch)',
        enabled: true,
        type: 'batch_ipapi',
        url: 'http://ip-api.com/batch?fields=status,country,countryCode,query',
        headers: '',
        postBody: '',
        timeoutMs: 4000,
        ipField: '',
        codeField: '',
        countryField: '',
        flagField: ''
    },
    {
        id: 'geo_geojs',
        name: 'GeoJS (Single IP)',
        enabled: true,
        type: 'single_get',
        url: 'https://get.geojs.io/v1/ip/country/{ip}.json',
        headers: '',
        postBody: '',
        timeoutMs: 2500,
        ipField: '',
        codeField: '',
        countryField: '',
        flagField: ''
    }
];

const DEFAULT_TG_CONVERT_PREFS = {
    presetSubId: '',
    spoofUa: '',
    coreType: 'singbox',
    outputFormat: 'plain',
    fragmentMode: 'none',
    genModes: ['ip_tls'],
    dialMode: '',
    dialModeV6: '',
    allowedTransports: ['ws'],
    ipPoolMode: 'global',
    domainsMode: 'global',
    portsMode: 'global',
    proxyAuthMode: 'inherit',
    proxyTokenId: '',
    autoFlag: true,
    dedupe: true,
    allowInsecure: true,
    randomizeSniPrefix: true,
    randomizeHeaders: true
};

const DEFAULT_CONFIG = {
    adminPassword: '0000',
    ipList: ['104.21.32.1', '172.66.210.0/24', 'www.speedtest.net'],
    domainsWorker: [],
    domainsPages: [],
    defaultSublink: [],
    sublinkNames: {},
    sublinkDedupe: {},
    defaultSublinkSpoof: '',
    sublinkSpoof: {},
    customServers: [],
    alpnList: ['http/1.1', 'h2', 'h3'],
    fpList: ['chrome', 'firefox', 'safari', 'edge', 'ios', 'android', 'random'],
    portListTLS: [443, 8443, 2053, 2083, 2087, 2096],
    portListNoTLS: [80, 8080, 8880, 2052, 2082, 2086, 2095],
    defaultWebsite: 'https://www.w3schools.com',
    profileWebPageUrl: GITHUB_REPO_URL,
    supportUrl: GITHUB_REPO_URL,
    adminPath: '/panel',
    enableProxyAuth: false,
    defaultProxyTokenId: '',
    proxyTokens: [],
    telegramEnabled: false,
    telegramBotToken: '',
    telegramAllowedChatIds: [],
    telegramWebhookPath: '/tg-webhook',
    telegramWebhookSecret: '',
    telegramMiniAppAutoLogin: true,
    telegramConvertPrefs: structuredClone(DEFAULT_TG_CONVERT_PREFS),
    geoProviders: structuredClone(DEFAULT_GEO_PROVIDERS),
    csPresets: [
        { id: 'cs_default_1', name: 'Patterniha Default (TLS 1.3 + 1.2)', value: DEFAULT_CS_VALUE }
    ],
    fmPresets: [
        { id: 'fm_default_v1', name: 'Fragment v1', value: DEFAULT_FM_V1 },
        { id: 'fm_default_v2', name: 'Fragment v2', value: DEFAULT_FM_V2 }
    ],
    subscriptions: [
        { ...BASE_SUB_DEFAULTS, id: 'sub_default_singbox', name: 'Sing-box Clean', enabled: true, path: '/sub' },
        {
            ...BASE_SUB_DEFAULTS,
            id: 'sub_default_fnf',
            name: 'Xray F&F (PattNG / Throne)',
            enabled: true,
            path: '/fnf',
            coreType: 'xray',
            fragmentMode: 'fnf',
            fnfCsId: 'cs_default_1',
            fnfFmId: 'fm_default_v2',
            fpMode: 'unsafe',
            alpnMode: 'h3',
            allowInsecure: false,
            randomizeHeaders: false
        }
    ]
};

let cachedConfig = null, lastCacheFetch = 0, lastForceRefresh = 0;
const CACHE_TTL = 30000;
const PROXY_CACHE_TTL = 300000;
const FORCE_REFRESH_COOLDOWN = 30000;
const PLATFORMS = ['Windows', 'macOS', 'Android', 'iOS', 'Linux'];
const ALL_TLS_PORTS = [443, 8443, 2053, 2083, 2087, 2096];
const ALL_NOTLS_PORTS = [80, 8080, 8880, 2052, 2082, 2086, 2095];

function migrateOldMode(mode) {
    const map = {
        ip_tls_only: ['ip_tls'], ip_tls_notls: ['ip_tls', 'ip_notls'],
        domain_tls_only: ['domain_tls'], domain_tls_notls: ['domain_tls', 'domain_notls'],
        both_tls_only: ['ip_tls', 'domain_tls'], both_tls_notls: ['ip_tls', 'ip_notls', 'domain_tls', 'domain_notls']
    };
    return map[mode] || ['ip_tls'];
}

function normalizeProxyToken(t) {
    const exp = parseInt(t?.expiresAt, 10);
    const maxIps = parseInt(t?.maxIps, 10);
    return {
        id: cleanStr(t?.id) || ('tok_' + generateRandomToken(8)),
        name: cleanStr(t?.name) || 'Untitled Token',
        token: cleanStr(t?.token) || generateRandomToken(20),
        enabled: t?.enabled !== false,
        expiresAt: (exp > 0) ? exp : 0,
        maxIps: (maxIps > 0 && maxIps <= 1000) ? maxIps : 0,
        note: cleanStr(t?.note),
        createdAt: cleanStr(t?.createdAt) || new Date().toISOString()
    };
}

function normalizePoolMode(val, legacyDirect = false) {
    if (legacyDirect) return 'direct';
    return ['global', 'custom', 'direct'].includes(val) ? val : 'global';
}

const ALL_TRANSPORTS = ['ws', 'httpupgrade', 'xhttp', 'grpc', 'tcp'];
function normalizeTransports(arr) {
    const list = (Array.isArray(arr) ? arr : []).map(x => cleanStr(x).toLowerCase()).filter(x => ALL_TRANSPORTS.includes(x));
    return list.length ? [...new Set(list)] : ['ws'];
}

function normalizeSubscription(sub) {
    const fragmentMode = sub.fragmentMode || 'none';
    const coreType = sub.coreType === 'auto' ? 'auto' : (fragmentMode === 'fnf' ? 'xray' : (sub.coreType === 'xray' ? 'xray' : 'singbox'));
    const ech = splitEchInput(sub.echConfig, sub.echDns);
    const legacyDirect = sub.relayEnabled === false;
    return {
        ...BASE_SUB_DEFAULTS,
        id: sub.id || 'sub_' + generateRandomToken(6),
        name: cleanStr(sub.name) || 'Untitled Subscription',
        enabled: sub.enabled !== false,
        path: normalizePath(sub.path, '/sub'),
        coreType,
        outputFormat: sub.outputFormat === 'base64' ? 'base64' : 'plain',
        autoFallback: ['xray_plain', 'xray_base64', 'singbox'].includes(sub.autoFallback) ? sub.autoFallback : 'xray_plain',
        autoDualCore: sub.autoDualCore === 'singbox' ? 'singbox' : 'xray',
        singboxFullMode: ['auto', 'always', 'never'].includes(sub.singboxFullMode) ? sub.singboxFullMode : 'auto',
        profileWebPageUrl: cleanStr(sub.profileWebPageUrl),
        supportUrl: cleanStr(sub.supportUrl),
        includeCustomServers: sub.includeCustomServers !== false,
        includeSubLinks: sub.includeSubLinks !== false,
        dedupeServers: sub.dedupeServers !== false,
        subPrefixMode: sub.subPrefixMode === 'name' ? 'name' : 'index',
        allowedTransports: normalizeTransports(sub.allowedTransports),
        genModes: Array.isArray(sub.genModes) && sub.genModes.length ? sub.genModes : ['ip_tls'],
        extraServers: sub.extraServers || '',
        fragmentMode,
        fragmentFallbackDelay: cleanStr(sub.fragmentFallbackDelay) || '450ms',
        fnfCsId: cleanStr(sub.fnfCsId),
        fnfFmId: cleanStr(sub.fnfFmId),
        dialMode: cleanStr(sub.dialMode),
        dialModeV6: cleanStr(sub.dialModeV6),
        fpMode: cleanStr(sub.fpMode) || 'random_list',
        fpCustom: cleanStr(sub.fpCustom),
        alpnMode: cleanStr(sub.alpnMode) || 'random_list',
        alpnCustom: cleanStr(sub.alpnCustom),
        allowInsecure: sub.allowInsecure === 'original' ? 'original' : (sub.allowInsecure !== undefined ? !!sub.allowInsecure : true),
        randomizeSniPrefix: sub.randomizeSniPrefix !== undefined ? !!sub.randomizeSniPrefix : true,
        headersMode: ['random', 'custom', 'original', 'none'].includes(sub.headersMode)
            ? sub.headersMode
            : (sub.randomizeHeaders !== false ? 'random' : (cleanStr(sub.headerKey) ? 'custom' : 'none')),
        randomizeHeaders: (['random', 'custom', 'original', 'none'].includes(sub.headersMode) ? sub.headersMode === 'random' : (sub.randomizeHeaders !== false)),
        headerKey: cleanStr(sub.headerKey),
        headerValue: cleanStr(sub.headerValue),
        packetEncoding: cleanStr(sub.packetEncoding) || 'xudp',
        earlyDataLength: cleanStr(sub.earlyDataLength),
        earlyDataName: cleanStr(sub.earlyDataName),
        echConfig: ech.domain,
        echDns: ech.dns,
        echKeepOriginal: !!sub.echKeepOriginal,
        echSingboxMode: ['modern', 'legacy', 'outbound_only'].includes(sub.echSingboxMode) ? sub.echSingboxMode : 'modern',
        ipPoolMode: normalizePoolMode(sub.ipPoolMode, legacyDirect),
        customIpList: toStrArray(sub.customIpList),
        domainsMode: normalizePoolMode(sub.domainsMode, legacyDirect),
        customDomainsWorker: toStrArray(sub.customDomainsWorker),
        customDomainsPages: toStrArray(sub.customDomainsPages),
        portsMode: normalizePoolMode(sub.portsMode, legacyDirect),
        customPortsTLS: toPortArray(sub.customPortsTLS),
        customPortsNoTLS: toPortArray(sub.customPortsNoTLS),
        customServerMode: sub.customServerMode === 'selected' ? 'selected' : 'all',
        selectedCustomServers: toStrArray(sub.selectedCustomServers),
        subLinksMode: sub.subLinksMode === 'selected' ? 'selected' : 'all',
        selectedSubLinks: toStrArray(sub.selectedSubLinks),
        proxyAuthMode: ['inherit', 'disabled', 'token', 'global', 'custom'].includes(sub.proxyAuthMode) ? sub.proxyAuthMode : 'inherit',
        proxyTokenId: cleanStr(sub.proxyTokenId)
    };
}

function normalizeGeoProvider(p) {
    const allowedTypes = ['single_get', 'single_post', 'batch_countryis', 'batch_ipapi'];
    const t = parseInt(p?.timeoutMs, 10);
    return {
        id: cleanStr(p?.id) || ('geo_' + generateRandomToken(6)),
        name: cleanStr(p?.name) || 'Custom GeoIP API',
        enabled: p?.enabled !== false,
        type: allowedTypes.includes(p?.type) ? p.type : 'single_get',
        url: cleanStr(p?.url),
        headers: typeof p?.headers === 'string' ? p.headers.trim() : '',
        postBody: typeof p?.postBody === 'string' ? p.postBody.trim() : '',
        timeoutMs: (t >= 500 && t <= 15000) ? t : 3500,
        ipField: cleanStr(p?.ipField),
        codeField: cleanStr(p?.codeField),
        countryField: cleanStr(p?.countryField),
        flagField: cleanStr(p?.flagField)
    };
}

function migrateLegacyConfig(config) {
    let changed = false;

    if (!Array.isArray(config.csPresets)) {
        config.csPresets = structuredClone(DEFAULT_CONFIG.csPresets);
        changed = true;
    }
    if (!Array.isArray(config.geoProviders)) {
        config.geoProviders = structuredClone(DEFAULT_GEO_PROVIDERS);
        changed = true;
    } else {
        config.geoProviders = config.geoProviders.map(normalizeGeoProvider);
    }
    if (!config.sublinkNames || typeof config.sublinkNames !== 'object' || Array.isArray(config.sublinkNames)) {
        config.sublinkNames = {};
        changed = true;
    }
    if (!config.sublinkDedupe || typeof config.sublinkDedupe !== 'object' || Array.isArray(config.sublinkDedupe)) {
        config.sublinkDedupe = {};
        changed = true;
    }
    if (config.defaultSublinkSpoof === undefined) { config.defaultSublinkSpoof = ''; changed = true; }
    if (!config.sublinkSpoof || typeof config.sublinkSpoof !== 'object' || Array.isArray(config.sublinkSpoof)) {
        config.sublinkSpoof = {};
        changed = true;
    }
    if (!Array.isArray(config.fmPresets)) {
        config.fmPresets = structuredClone(DEFAULT_CONFIG.fmPresets);
        changed = true;
    } else if (config.fmPresets.length === 1 && config.fmPresets[0].id === 'fm_default_1') {
        config.fmPresets = structuredClone(DEFAULT_CONFIG.fmPresets);
        changed = true;
    }

    if (!Array.isArray(config.subscriptions)) {
        const subs = [];
        const customModes = config.customServerGenModes || (config.customServerGenerationMode ? migrateOldMode(config.customServerGenerationMode) : ['ip_tls']);
        const subModes = config.subscriptionLinkGenModes || (config.subscriptionLinkGenerationMode ? migrateOldMode(config.subscriptionLinkGenerationMode) : ['ip_tls']);
        const baseLegacy = { ...BASE_SUB_DEFAULTS };

        if (config.subscriptionPath) {
            subs.push({
                ...baseLegacy,
                id: 'sub_migrated_all',
                name: 'Combined Subscription',
                enabled: true,
                path: normalizePath(config.subscriptionPath, '/sub'),
                includeCustomServers: config.enableCustomServerGeneration !== false,
                includeSubLinks: config.enableSubscriptionLinkGeneration !== false,
                genModes: customModes,
                extraServers: [config.customExtraServer, config.subscriptionExtraServer].filter(Boolean).join('\n')
            });
        }
        if (config.customServersPath) {
            subs.push({
                ...baseLegacy,
                id: 'sub_migrated_custom',
                name: 'Custom Servers Only',
                enabled: config.enableCustomServerGeneration !== false,
                path: normalizePath(config.customServersPath, '/custom'),
                includeCustomServers: true,
                includeSubLinks: false,
                genModes: customModes,
                extraServers: config.customExtraServer || ''
            });
        }
        if (config.subLinksPath) {
            subs.push({
                ...baseLegacy,
                id: 'sub_migrated_links',
                name: 'External Links Only',
                enabled: config.enableSubscriptionLinkGeneration !== false,
                path: normalizePath(config.subLinksPath, '/links'),
                includeCustomServers: false,
                includeSubLinks: true,
                genModes: subModes,
                extraServers: config.subscriptionExtraServer || ''
            });
        }

        config.subscriptions = subs.length ? subs : structuredClone(DEFAULT_CONFIG.subscriptions);
        changed = true;
    }

    if (!Array.isArray(config.proxyTokens)) {
        config.proxyTokens = [];
        changed = true;
    } else {
        config.proxyTokens = config.proxyTokens.map(normalizeProxyToken);
    }

    if (cleanStr(config.proxyAuthToken)) {
        if (!config.proxyTokens.some(t => t.id === '__global__')) {
            config.proxyTokens.unshift(normalizeProxyToken({
                id: '__global__',
                name: 'Default Global Token',
                token: cleanStr(config.proxyAuthToken),
                enabled: true,
                expiresAt: 0,
                note: 'Migrated from Global Proxy Token'
            }));
        }
        if (!cleanStr(config.defaultProxyTokenId)) config.defaultProxyTokenId = '__global__';
        delete config.proxyAuthToken;
        changed = true;
    }
    if (config.defaultProxyTokenId === undefined) { config.defaultProxyTokenId = ''; changed = true; }
    if (config.defaultProxyTokenId && !config.proxyTokens.some(t => t.id === config.defaultProxyTokenId)) {
        config.defaultProxyTokenId = config.proxyTokens[0]?.id || '';
        changed = true;
    }
    if (config.enableProxyAuth && !config.defaultProxyTokenId && config.proxyTokens.length) {
        config.defaultProxyTokenId = config.proxyTokens[0].id;
        changed = true;
    }

    config.subscriptions = config.subscriptions.map(s => {
        if (s.fnfFmId === 'fm_default_1') {
            s.fnfFmId = 'fm_default_v2';
            changed = true;
        }
        const legacyTok = cleanStr(s.proxyAuthToken);
        const legacyExp = parseInt(s.expiresAt, 10) || 0;
        const norm = normalizeSubscription(s);
        if (norm.proxyAuthMode === 'custom' && legacyTok) {
            if (!config.proxyTokens.some(t => t.id === norm.id)) {
                config.proxyTokens.push(normalizeProxyToken({
                    id: norm.id,
                    name: `${norm.name} Token`,
                    token: legacyTok,
                    enabled: norm.enabled !== false,
                    expiresAt: legacyExp,
                    note: `Migrated from ${norm.path}`
                }));
            }
            norm.proxyAuthMode = 'token';
            norm.proxyTokenId = norm.id;
            changed = true;
        } else if (norm.proxyAuthMode === 'global') {
            norm.proxyAuthMode = config.defaultProxyTokenId ? 'token' : 'inherit';
            if (config.defaultProxyTokenId) norm.proxyTokenId = config.defaultProxyTokenId;
            changed = true;
        } else if (norm.proxyAuthMode === 'custom') {
            norm.proxyAuthMode = 'inherit';
            changed = true;
        }
        return norm;
    });

    if (config.telegramEnabled === undefined) { config.telegramEnabled = false; changed = true; }
    if (config.telegramBotToken === undefined) { config.telegramBotToken = ''; changed = true; }
    if (!Array.isArray(config.telegramAllowedChatIds)) {
        config.telegramAllowedChatIds = toStrArray(config.telegramAllowedChatIds);
        changed = true;
    }
    const normTgPath = normalizePath(config.telegramWebhookPath, '/tg-webhook');
    if (config.telegramWebhookPath !== normTgPath) { config.telegramWebhookPath = normTgPath; changed = true; }
    if (config.telegramWebhookSecret === undefined) { config.telegramWebhookSecret = ''; changed = true; }
    if (config.telegramMiniAppAutoLogin === undefined) { config.telegramMiniAppAutoLogin = true; changed = true; }
    if (config.profileWebPageUrl === undefined) { config.profileWebPageUrl = GITHUB_REPO_URL; changed = true; }
    if (config.supportUrl === undefined) { config.supportUrl = GITHUB_REPO_URL; changed = true; }
    if (!config.telegramConvertPrefs || typeof config.telegramConvertPrefs !== 'object' || Array.isArray(config.telegramConvertPrefs)) {
        config.telegramConvertPrefs = structuredClone(DEFAULT_TG_CONVERT_PREFS);
        changed = true;
    } else {
        const p = config.telegramConvertPrefs;
        config.telegramConvertPrefs = {
            ...DEFAULT_TG_CONVERT_PREFS,
            ...p,
            presetSubId: cleanStr(p.presetSubId),
            coreType: p.fragmentMode === 'fnf' ? 'xray' : (p.coreType === 'xray' ? 'xray' : 'singbox'),
            outputFormat: p.outputFormat === 'base64' ? 'base64' : 'plain',
            fragmentMode: ['none', 'tls_fragment', 'tls_record_fragment', 'fnf'].includes(p.fragmentMode) ? p.fragmentMode : 'none',
            dialMode: cleanStr(p.dialMode),
            dialModeV6: cleanStr(p.dialModeV6),
            genModes: Array.isArray(p.genModes) && p.genModes.length ? p.genModes : ['ip_tls'],
            allowedTransports: normalizeTransports(p.allowedTransports),
            ipPoolMode: normalizePoolMode(p.ipPoolMode, p.relayEnabled === false),
            domainsMode: normalizePoolMode(p.domainsMode, p.relayEnabled === false),
            portsMode: normalizePoolMode(p.portsMode, p.relayEnabled === false),
            proxyAuthMode: ['inherit', 'disabled', 'token'].includes(p.proxyAuthMode) ? p.proxyAuthMode : 'inherit',
            proxyTokenId: cleanStr(p.proxyTokenId),
            spoofUa: cleanStr(p.spoofUa),
            autoFlag: p.autoFlag !== false,
            dedupe: p.dedupe !== false,
            allowInsecure: p.allowInsecure !== false,
            randomizeSniPrefix: p.randomizeSniPrefix !== false,
            randomizeHeaders: p.randomizeHeaders !== false
        };
    }

    config.adminPath = normalizePath(config.adminPath, '/panel');
    return { config, changed };
}

async function getConfig(env, forceRefresh = false, maxAge = CACHE_TTL) {
    const now = Date.now();
    if (!forceRefresh && cachedConfig && (now - lastCacheFetch < maxAge)) return cachedConfig;

    let config, needsSave = false;
    const raw = (await env.KV.get('worker_config'))?.trim();

    if (raw) {
        try {
            config = JSON.parse(raw.startsWith('{') ? raw : Base64.decode(raw));
            if (raw.startsWith('{')) needsSave = true;
        } catch {
            config = structuredClone(DEFAULT_CONFIG);
            needsSave = true;
        }
    } else {
        config = structuredClone(DEFAULT_CONFIG);
        needsSave = true;
    }

    const migrated = migrateLegacyConfig(config);
    config = migrated.config;
    if (migrated.changed) needsSave = true;

    if (needsSave) await env.KV.put('worker_config', Base64.encode(JSON.stringify(config)));

    cachedConfig = config;
    lastCacheFetch = now;
    return config;
}

async function saveConfig(env, nextConfig) {
    const { config } = migrateLegacyConfig(nextConfig);
    await env.KV.put('worker_config', Base64.encode(JSON.stringify(config)));
    cachedConfig = config;
    lastCacheFetch = Date.now();
    return config;
}
