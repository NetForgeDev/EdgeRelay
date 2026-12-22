// @edgerelay-module: src/config.js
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

// @edgerelay-module: src/utils.js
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

// @edgerelay-module: src/crypto.js
async function signHmac(message, secret) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        enc.encode('edgerelay-auth:' + secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
    return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

const B62_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const hmacKeyCache = new Map();
const tokenActiveIps = new Map();
const SOFT_IP_WINDOW_MS = 90000;

function checkSoftIpLimit(tokenId, maxIps, clientIp) {
    if (!maxIps || maxIps <= 0 || !clientIp) return true;
    const now = Date.now();
    let ipMap = tokenActiveIps.get(tokenId);
    if (!ipMap) {
        if (tokenActiveIps.size > 512) tokenActiveIps.clear();
        ipMap = new Map();
        tokenActiveIps.set(tokenId, ipMap);
    }
    for (const [ip, ts] of ipMap) {
        if (now - ts > SOFT_IP_WINDOW_MS) ipMap.delete(ip);
    }
    if (ipMap.has(clientIp)) {
        ipMap.set(clientIp, now);
        return true;
    }
    if (ipMap.size < maxIps) {
        ipMap.set(clientIp, now);
        return true;
    }
    return false;
}

function bytesToBase62(bytes) {
    let n = 0n;
    for (const b of bytes) n = (n << 8n) + BigInt(b);
    if (n === 0n) return '0';
    let out = '';
    while (n > 0n) { out = B62_CHARS[Number(n % 62n)] + out; n /= 62n; }
    return out;
}

function base62ToBytes(str) {
    if (!/^[0-9A-Za-z]+$/.test(str)) return null;
    let n = 0n;
    for (const ch of str) {
        const idx = B62_CHARS.indexOf(ch);
        if (idx < 0) return null;
        n = n * 62n + BigInt(idx);
    }
    const out = [];
    while (n > 0n) { out.unshift(Number(n & 0xFFn)); n >>= 8n; }
    return new Uint8Array(out);
}

async function subScopeTagBytes(subId) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(subId)));
    const b0 = digest[0], b1 = (digest[0] === 0 && digest[1] === 0) ? 1 : digest[1];
    return [b0, b1];
}

async function getWsHmacKey(secret) {
    let key = hmacKeyCache.get(secret);
    if (!key) {
        key = await crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode('er-ws-auth:' + secret),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['sign']
        );
        if (hmacKeyCache.size > 64) hmacKeyCache.clear();
        hmacKeyCache.set(secret, key);
    }
    return key;
}

async function computeWsHmac8(nonce, scopeTag, encodedTarget, secret) {
    const key = await getWsHmacKey(secret);
    const encTarget = new TextEncoder().encode(encodedTarget);
    const msg = new Uint8Array(8 + encTarget.length);
    msg.set(nonce, 0);
    msg[6] = scopeTag[0];
    msg[7] = scopeTag[1];
    msg.set(encTarget, 8);
    const mac = await crypto.subtle.sign('HMAC', key, msg);
    return new Uint8Array(mac, 0, 8);
}

function resolveActiveToken(sub, config) {
    const tokens = config.proxyTokens || [];
    const mode = sub?.proxyAuthMode || 'inherit';
    if (mode === 'disabled') return null;
    if (mode === 'token' && cleanStr(sub?.proxyTokenId)) {
        return tokens.find(t => t.id === sub.proxyTokenId) || null;
    }
    if (mode === 'inherit' && config.enableProxyAuth) {
        return tokens.find(t => t.id === config.defaultProxyTokenId) || tokens[0] || null;
    }
    return null;
}

async function resolveWsPathPrefix(sub, config, encodedTarget) {
    const tok = resolveActiveToken(sub, config);
    const secret = cleanStr(tok?.token);
    if (!secret) return generateRandomToken();
    const scopeTag = tok.id === '__global__' ? [0, 0] : await subScopeTagBytes(tok.id);

    const nonce = new Uint8Array(6);
    crypto.getRandomValues(nonce);
    if (nonce[0] === 0) nonce[0] = 1 + (nonce[1] % 254);
    const mask = new Uint8Array(await crypto.subtle.digest('SHA-256', nonce));
    const sig = await computeWsHmac8(nonce, scopeTag, encodedTarget, secret);
    const padLen = Math.floor(Math.random() * 6);
    const pad = new Uint8Array(padLen);
    if (padLen) crypto.getRandomValues(pad);

    const pkt = new Uint8Array(16 + padLen);
    pkt.set(nonce, 0);
    pkt[6] = scopeTag[0] ^ mask[0];
    pkt[7] = scopeTag[1] ^ mask[1];
    pkt.set(sig, 8);
    if (padLen) pkt.set(pad, 16);
    return bytesToBase62(pkt);
}

async function verifyWsSegment(firstSeg, encodedTarget, config, clientIp = '') {
    const pkt = base62ToBytes(String(firstSeg || ''));
    if (!pkt || pkt.length < 16 || pkt.length > 21) return false;
    const nonce = pkt.slice(0, 6);
    const mask = new Uint8Array(await crypto.subtle.digest('SHA-256', nonce));
    const scopeTag = [pkt[6] ^ mask[0], pkt[7] ^ mask[1]];
    const sig = pkt.slice(8, 16);
    const now = Date.now();

    const candidates = [];
    for (const tok of (config.proxyTokens || [])) {
        if (tok.enabled === false || !cleanStr(tok.token)) continue;
        if (tok.expiresAt > 0 && now > tok.expiresAt) continue;
        const t = tok.id === '__global__' ? [0, 0] : await subScopeTagBytes(tok.id);
        if (t[0] === scopeTag[0] && t[1] === scopeTag[1]) {
            candidates.push({ id: tok.id, secret: cleanStr(tok.token), maxIps: tok.maxIps || 0 });
        }
    }
    if (!candidates.length && scopeTag[0] === 0 && scopeTag[1] === 0 && cleanStr(config.proxyAuthToken)) {
        candidates.push({ id: '__global__', secret: cleanStr(config.proxyAuthToken), maxIps: 0 });
    }
    for (const c of candidates) {
        const expected = await computeWsHmac8(nonce, scopeTag, encodedTarget, c.secret);
        let diff = 0;
        for (let i = 0; i < 8; i++) diff |= sig[i] ^ expected[i];
        if (diff === 0) {
            return checkSoftIpLimit(c.id, c.maxIps, clientIp);
        }
    }
    return false;
}

async function createSessionCookie(password, isHttps) {
    const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
    const sig = await signHmac(String(exp), password);
    const val = `${exp}.${sig}`;
    return `cf_sub_auth=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${isHttps ? '; Secure' : ''}`;
}

async function isAuthenticated(request, config) {
    const cookieHeader = request.headers.get('Cookie') || '';
    const match = cookieHeader.match(/(?:^|;\s*)cf_sub_auth=([^;]+)/);
    if (!match) return false;
    const [expStr, sig] = match[1].split('.');
    const exp = parseInt(expStr, 10);
    if (!exp || !sig || Date.now() > exp) return false;
    const expected = await signHmac(expStr, config.adminPassword);
    return sig === expected;
}

async function verifyTelegramInitData(initData, botToken, allowedChatIds) {
    if (!initData || !botToken) return { ok: false, reason: 'Missing data or token' };
    const allowed = (allowedChatIds || []).map(x => String(x).trim()).filter(Boolean);
    if (!allowed.length) return { ok: false, reason: 'No Allowed Admin Chat IDs configured' };

    const params = new URLSearchParams(initData);
    const hash = cleanStr(params.get('hash')).toLowerCase();
    const authDate = parseInt(params.get('auth_date') || '0', 10);
    if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return { ok: false, reason: 'Invalid signature format' };
    if (!authDate || Math.abs(Math.floor(Date.now() / 1000) - authDate) > 86400) {
        return { ok: false, reason: 'Mini App session expired' };
    }

    const pairs = [];
    params.forEach((val, key) => { if (key !== 'hash') pairs.push([key, val]); });
    pairs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const checkString = pairs.map(([k, v]) => `${k}=${v}`).join('\n');

    const enc = new TextEncoder();
    const webAppKey = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const secretBytes = await crypto.subtle.sign('HMAC', webAppKey, enc.encode(botToken));
    const checkKey = await crypto.subtle.importKey('raw', secretBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sigBuf = await crypto.subtle.sign('HMAC', checkKey, enc.encode(checkString));
    const expected = Array.from(new Uint8Array(sigBuf)).map(b => b.toString(16).padStart(2, '0')).join('');

    let diff = 0;
    for (let i = 0; i < 64; i++) diff |= expected.charCodeAt(i) ^ hash.charCodeAt(i);
    if (diff !== 0) return { ok: false, reason: 'Signature verification failed' };

    let userId = '';
    try { userId = String(JSON.parse(params.get('user') || '{}').id || ''); } catch {}
    if (!userId || !allowed.includes(userId)) return { ok: false, reason: 'Unauthorized Telegram user' };
    return { ok: true, userId };
}

// @edgerelay-module: src/parsers.js
function normalizeTransportType(raw) {
    const t = cleanStr(raw).toLowerCase();
    if (t === 'splithttp') return 'xhttp';
    if (t === 'raw') return 'tcp';
    return ALL_TRANSPORTS.includes(t) ? t : '';
}

function extractEdFromPath(pathStr) {
    const s = cleanStr(pathStr);
    const qIdx = s.indexOf('?');
    if (qIdx === -1) return '';
    return cleanStr(new URLSearchParams(s.slice(qIdx + 1)).get('ed'));
}

function parsePipeHeaders(raw) {
    const h = {};
    const parts = cleanStr(raw).split('|');
    for (let i = 0; i + 1 < parts.length; i += 2) {
        const k = cleanStr(parts[i]), v = cleanStr(parts[i + 1]);
        if (k && k.toLowerCase() !== 'host' && v) h[k] = v;
    }
    return h;
}

function cleanParsedServer(obj) {
    if (!obj) return obj;
    ['host', 'add', 'sni', 'path', 'ps', 'address', 'password', 'name'].forEach(k => {
        if (obj[k] !== undefined) obj[k] = cleanStr(obj[k]);
    });
    return obj;
}

function decodeUriConfig(conf) {
    const proto = conf.startsWith('trojan://') ? 'trojan' : 'vless';
    const raw = conf.replace(`${proto}://`, '');
    const [mainPart, afterQ] = raw.split('?');
    const [queryPart, hashPart] = (afterQ || '').split('#');
    const atIdx = mainPart.indexOf('@');
    const cred = atIdx !== -1 ? mainPart.substring(0, atIdx) : '';
    const hostPort = atIdx !== -1 ? mainPart.substring(atIdx + 1) : mainPart;
    const parsedAddr = parseServerAddressAndPort(hostPort);

    const result = {
        protocol: proto,
        name: hashPart ? decodeURIComponent(hashPart) : '',
        id: proto === 'trojan' ? decodeURIComponent(cred) : cred,
        password: proto === 'trojan' ? decodeURIComponent(cred) : '',
        add: parsedAddr ? parsedAddr.addr : hostPort.replace(/[\[\]]/g, ''),
        port: parsedAddr ? String(parsedAddr.port) : ''
    };

    if (queryPart) {
        new URLSearchParams(queryPart).forEach((val, key) => {
            result[key] = ['path', 'serviceName', 'extra'].includes(key) ? decodeURIComponent(val) : val;
            if (key === 'security' || key === 'tls') result.tls = (val === 'tls' || val === '1');
            if (key === 'allowInsecure' || key === 'insecure') result.allowInsecure = (val === '1' || val === 'true');
            if (key === 'headers') result.origHeaders = parsePipeHeaders(val);
            if (key === 'ed' || key === 'max_early_data' || key === 'early_data_length') result.earlyDataLength = val;
            if (key === 'early_data_header_name') result.earlyDataName = val;
            if (key.toLowerCase() === 'dialmode') result.dialMode = val;
        });
    }
    result.transport = normalizeTransportType(result.type || 'tcp');
    result.address = result.add;
    if (!result.earlyDataLength && result.path) result.earlyDataLength = extractEdFromPath(result.path);
    return cleanParsedServer(result);
}

function recordParseSkip(stats, reason, tr = '') {
    if (!stats) return;
    stats[reason] = (stats[reason] || 0) + 1;
    if (reason === 'transport' && tr) stats.skipTransports[tr] = (stats.skipTransports[tr] || 0) + 1;
}

function extractOutboundFromJson(out, allowedSet = new Set(['ws']), stats = null) {
    if (!out || typeof out !== 'object') return { status: 'ignore' };
    if (out.type) {
        if (['direct', 'block', 'dns', 'selector', 'urltest'].includes(out.type)) return { status: 'ignore' };
        if (!['vless', 'vmess', 'trojan'].includes(out.type)) { recordParseSkip(stats, 'protocol'); return { status: 'skip' }; }
        if (out.tls?.reality?.enabled) { recordParseSkip(stats, 'reality'); return { status: 'skip' }; }
        const rawTr = cleanStr(out.transport?.type || 'tcp').toLowerCase();
        const tr = normalizeTransportType(rawTr);
        if (!tr || !allowedSet.has(tr)) { recordParseSkip(stats, 'transport', tr || rawTr); return { status: 'skip' }; }
        const rawH = out.transport?.headers || {};
        const origHeaders = Object.fromEntries(Object.entries(rawH).filter(([k]) => k.toLowerCase() !== 'host'));
        const parsed = {
            add: out.server, port: out.server_port, id: out.uuid || out.password, password: out.password,
            path: out.transport?.path || '',
            host: out.transport?.host || rawH.Host || rawH.host || '',
            serviceName: out.transport?.service_name || '',
            tls: out.tls?.enabled || false, sni: out.tls?.server_name || '',
            fp: out.tls?.utls?.fingerprint || '',
            alpn: Array.isArray(out.tls?.alpn) ? out.tls.alpn.join(',') : '',
            allowInsecure: !!out.tls?.insecure,
            ech: out.tls?.ech?.query_server_name || (Array.isArray(out.tls?.ech?.config) ? out.tls.ech.config.join('\n') : ''),
            packetEncoding: out.packet_encoding || '',
            earlyDataLength: out.transport?.max_early_data ? String(out.transport.max_early_data) : '',
            earlyDataName: out.transport?.early_data_header_name || '',
            dialMode: cleanStr(out.dialMode || out.dialmode || ''),
            origHeaders,
            net: tr, type: tr, transport: tr
        };
        if (out.type === 'vmess') parsed.ps = out.tag || '';
        else parsed.name = out.tag || '';
        return { status: 'ok', item: { parsed: cleanParsedServer(parsed), type: out.type } };
    }
    if (out.protocol) {
        if (['freedom', 'blackhole', 'dns', 'loopback'].includes(out.protocol)) return { status: 'ignore' };
        if (!['vless', 'vmess', 'trojan'].includes(out.protocol)) { recordParseSkip(stats, 'protocol'); return { status: 'skip' }; }
        const stream = out.streamSettings || {};
        if (stream.security === 'reality') { recordParseSkip(stats, 'reality'); return { status: 'skip' }; }
        const rawTr = cleanStr(stream.network || 'tcp').toLowerCase();
        const tr = normalizeTransportType(rawTr);
        if (!tr || !allowedSet.has(tr)) { recordParseSkip(stats, 'transport', tr || rawTr); return { status: 'skip' }; }
        const trSet = stream.wsSettings || stream.httpupgradeSettings || stream.xhttpSettings || stream.splithttpSettings || stream.grpcSettings || {};
        const tlsSet = stream.tlsSettings || {};
        const flat = out.settings?.address ? out.settings : null;
        const target = flat || (out.protocol === 'trojan' ? out.settings?.servers?.[0] : out.settings?.vnext?.[0]);
        const cred = flat
            ? (out.protocol === 'trojan' ? flat.password : (flat.id || flat.users?.[0]?.id))
            : (out.protocol === 'trojan' ? target?.password : target?.users?.[0]?.id);
        if (!target?.address || !target?.port || !cred) { recordParseSkip(stats, 'invalid'); return { status: 'skip' }; }
        const rawH = trSet.headers || {};
        const origHeaders = Object.fromEntries(Object.entries(rawH).filter(([k]) => k.toLowerCase() !== 'host'));
        const host = trSet.host || trSet.authority || rawH.Host || rawH.host || '';
        const parsed = {
            add: target.address, port: target.port, id: cred, password: out.protocol === 'trojan' ? cred : '',
            path: trSet.path || '', host,
            serviceName: trSet.serviceName || '',
            mode: trSet.mode || (trSet.multiMode ? 'multi' : ''),
            authority: trSet.authority || '',
            extra: trSet.extra ? (typeof trSet.extra === 'string' ? trSet.extra : JSON.stringify(trSet.extra)) : '',
            tls: stream.security === 'tls', sni: tlsSet.serverName || host || '',
            fp: tlsSet.fingerprint || '',
            alpn: Array.isArray(tlsSet.alpn) ? tlsSet.alpn.join(',') : '',
            allowInsecure: !!tlsSet.allowInsecure,
            ech: tlsSet.echConfigList || '',
            dialMode: cleanStr(out.dialMode || out.dialmode || stream.dialMode || ''),
            origHeaders,
            net: tr, type: tr, transport: tr
        };
        if (out.protocol === 'vmess') parsed.ps = out.tag || '';
        else parsed.name = out.tag || '';
        return { status: 'ok', item: { parsed: cleanParsedServer(parsed), type: out.protocol } };
    }
    return { status: 'ignore' };
}

function parseConfigSource(rawText, depth = 0, allowedTransports = ['ws'], stats = null) {
    const allowedSet = new Set((Array.isArray(allowedTransports) ? allowedTransports : ['ws']).map(normalizeTransportType).filter(Boolean));
    if (!allowedSet.size) allowedSet.add('ws');
    let text = String(rawText || '').trim();
    if (text && /^[A-Za-z0-9+/\-_=\s]+$/.test(text) && !text.includes('://') && !text.startsWith('{') && !text.startsWith('[')) {
        try {
            const decoded = Base64.decode(text);
            if (decoded.includes('://') || decoded.startsWith('{') || decoded.startsWith('[')) text = decoded.trim();
        } catch {}
    }

    const tunnelable = [];
    const subLinks = [];
    let skippedCount = 0;
    let isJsonInput = false;

    try {
        if (text.startsWith('{') || text.startsWith('[')) {
            const json = JSON.parse(text);
            const list = Array.isArray(json) ? json : (Array.isArray(json?.outbounds) ? json.outbounds : ((json?.type || json?.protocol) ? [json] : null));
            if (list) {
                isJsonInput = true;
                for (const out of list) {
                    const res = extractOutboundFromJson(out, allowedSet, stats);
                    if (res.status === 'ok') tunnelable.push(res.item);
                    else if (res.status === 'skip') skippedCount++;
                }
            }
        }
    } catch {}

    if (!isJsonInput && text) {
        for (const rawLine of text.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean)) {
            if (/^https?:\/\/\S+$/i.test(rawLine)) {
                subLinks.push(rawLine);
                continue;
            }
            const protoMatch = rawLine.match(/(vmess|vless|trojan):\/\/.+$/i);
            if (protoMatch) {
                const link = protoMatch[0].replace(/[`"'<>]+$/, '').trim();
                try {
                    let parsed, type;
                    if (link.toLowerCase().startsWith('vmess://')) {
                        parsed = cleanParsedServer(JSON.parse(Base64.decode(link.slice(8))));
                        type = 'vmess';
                        parsed.transport = normalizeTransportType(parsed.net || 'tcp');
                        if (parsed.transport === 'grpc' && !parsed.serviceName && parsed.path) parsed.serviceName = parsed.path;
                        if (parsed.headers && typeof parsed.headers === 'object') parsed.origHeaders = parsed.headers;
                        if (!parsed.earlyDataLength && parsed.path) parsed.earlyDataLength = extractEdFromPath(parsed.path);
                    } else {
                        parsed = decodeUriConfig(link);
                        type = parsed.protocol;
                    }
                    const rawTr = cleanStr(type === 'vmess' ? parsed.net : parsed.type || 'tcp').toLowerCase();
                    const tr = parsed.transport || normalizeTransportType(rawTr || 'tcp');
                    if (parsed.security === 'reality') { recordParseSkip(stats, 'reality'); skippedCount++; }
                    else if (!tr || !allowedSet.has(tr)) { recordParseSkip(stats, 'transport', tr || rawTr); skippedCount++; }
                    else { parsed.transport = tr; tunnelable.push({ parsed, type }); }
                } catch { recordParseSkip(stats, 'invalid'); skippedCount++; }
                continue;
            }
            if (depth < 2 && !rawLine.includes(' ') && /^[A-Za-z0-9+/\-_]{20,}={0,2}$/.test(rawLine)) {
                try {
                    const decoded = Base64.decode(rawLine);
                    if (decoded.includes('://') || decoded.startsWith('{') || decoded.startsWith('[')) {
                        const subRes = parseConfigSource(decoded, depth + 1, allowedTransports, stats);
                        tunnelable.push(...subRes.tunnelable);
                        subLinks.push(...subRes.subLinks);
                        skippedCount += subRes.skippedCount;
                        continue;
                    }
                } catch {}
            }
            if (/^[a-z0-9+.-]+:\/\//i.test(rawLine)) { recordParseSkip(stats, 'protocol'); skippedCount++; }
        }
    }
    return { tunnelable, skippedCount, subLinks };
}

// @edgerelay-module: src/geoip.js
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

// @edgerelay-module: src/generator.js
function buildSingboxDnsBlock(dnsUrl, mode) {
    const clean = normalizeDnsUrl(dnsUrl);
    if (!clean || mode === 'outbound_only') return null;

    if (mode === 'legacy') {
        const isPlainIp = isIpv4(clean.replace(/^udp:\/\//i, '').split(':')[0]);
        const servers = [{ tag: 'ech-dns', address: clean, detour: 'direct' }];
        if (clean !== 'local' && !isPlainIp && !clean.includes('1.1.1.1') && !clean.includes('8.8.8.8')) {
            servers[0].address_resolver = 'bootstrap-dns';
            servers.push({ tag: 'bootstrap-dns', address: 'udp://1.1.1.1', detour: 'direct' });
        }
        return { servers };
    }

    if (clean === 'local') {
        return { servers: [{ type: 'local', tag: 'ech-dns' }] };
    }

    let scheme = 'udp', host = clean, port = null, path = '';
    try {
        const u = new URL(clean);
        scheme = u.protocol.replace(':', '').toLowerCase();
        host = u.hostname.replace(/[\[\]]/g, '');
        port = u.port ? parseInt(u.port, 10) : null;
        path = u.pathname && u.pathname !== '/' ? u.pathname : '';
    } catch {
        const m = clean.match(/^([a-z0-9]+):\/\/(.+)$/i);
        if (m) {
            scheme = m[1].toLowerCase();
            host = m[2].split('/')[0];
        }
    }

    const supportedTypes = ['udp', 'tcp', 'tls', 'https', 'h3', 'quic'];
    const type = supportedTypes.includes(scheme) ? scheme : 'udp';
    const srv = { type, tag: 'ech-dns', server: host };
    if (port) srv.server_port = port;
    if (type === 'https' || type === 'h3') {
        srv.path = path || '/dns-query';
    }

    const servers = [srv];
    if (host && !isIpv4(host) && !isIpv6(host)) {
        srv.domain_resolver = 'bootstrap-dns';
        servers.push({ type: 'udp', tag: 'bootstrap-dns', server: '1.1.1.1', server_port: 53 });
    }
    return { servers };
}

function generateDpiBypassHeaders() {
    const randPlatform = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];
    const chromeVer = Math.floor(Math.random() * 10) + 120;
    const rIp = Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)).join('.');
    const pool = [
        { "Sec-CH-UA": `Not_A Brand;v=8, Chromium;v=${chromeVer}, Google Chrome;v=${chromeVer}` },
        { "Sec-CH-UA-Mobile": ['Android', 'iOS'].includes(randPlatform) ? '?1' : '?0' },
        { "Sec-CH-UA-Platform": randPlatform },
        { "X-Real-IP": rIp },
        { "X-Forwarded-Proto": "https" },
        { "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0" },
        { "Pragma": "no-cache" },
        { "Sec-Fetch-Dest": "empty" },
        { "Sec-Fetch-Mode": "websocket" },
        { "Sec-Fetch-Site": "same-origin" },
        { "DNT": "1" }
    ];
    const headers = {};
    const count = Math.floor(Math.random() * 3) + 2;
    const indices = new Set();
    while (indices.size < count) indices.add(Math.floor(Math.random() * pool.length));
    indices.forEach(idx => Object.assign(headers, pool[idx]));
    return headers;
}

function resolveFingerprint(sub, config, origFp = '') {
    if (sub.fpMode === 'original') return cleanStr(origFp);
    if (sub.fpMode === 'unsafe') return 'unsafe';
    if (sub.fpMode === 'none') return 'none';
    if (sub.fpMode === 'omit') return '';
    if (sub.fpMode === 'custom') return cleanStr(sub.fpCustom);
    if (sub.fpMode && sub.fpMode !== 'random_list') return sub.fpMode;
    const pool = config.fpList?.length ? config.fpList : DEFAULT_CONFIG.fpList;
    return pool[Math.floor(Math.random() * pool.length)];
}

function resolveAlpn(sub, config, origAlpn = '') {
    if (sub.alpnMode === 'original') return cleanStr(origAlpn);
    if (sub.alpnMode === 'none') return '';
    if (sub.alpnMode === 'custom') return cleanStr(sub.alpnCustom);
    if (sub.alpnMode && sub.alpnMode !== 'random_list') return sub.alpnMode;
    const pool = config.alpnList?.length ? config.alpnList : DEFAULT_CONFIG.alpnList;
    return pool[Math.floor(Math.random() * pool.length)];
}

function buildServerDescriptor({
    serverType, transport = 'ws', tag, server, port, uuidOrPassword, tlsEnabled, sni, host, path,
    serviceName = '', transportMode = '', xhttpExtra = '', grpcAuthority = '',
    fingerprint, alpn, fragmentMode, fragmentFallbackDelay, fnfCsValue, fnfFmValue,
    insecure, packetEncoding, earlyDataLength, earlyDataName,
    headersMode = 'random', origHeaders = null, headerKey, headerValue, echDomain, echDns, echSingboxMode, dialMode = ''
}) {
    const headers = {};
    if (cleanStr(host)) headers["Host"] = host.trim();
    if (headersMode === 'random') {
        Object.assign(headers, generateDpiBypassHeaders());
    } else if (headersMode === 'custom' && headerKey?.trim() && headerValue?.trim()) {
        headers[headerKey.trim()] = headerValue.trim();
    } else if (headersMode === 'original' && origHeaders && typeof origHeaders === 'object') {
        Object.entries(origHeaders).forEach(([k, val]) => {
            if (k && k.toLowerCase() !== 'host' && val !== undefined && val !== null && val !== '') headers[k] = String(val);
        });
    }
    return {
        serverType, transport: transport || 'ws', tag, server, port: parseInt(port, 10), uuidOrPassword, tlsEnabled, sni, host, path,
        serviceName: cleanStr(serviceName), transportMode: cleanStr(transportMode), xhttpExtra: cleanStr(xhttpExtra), grpcAuthority: cleanStr(grpcAuthority),
        fingerprint, alpn, fragmentMode, fragmentFallbackDelay,
        fnfCsValue: fnfCsValue || '', fnfFmValue: fnfFmValue || '',
        insecure: !!insecure, packetEncoding,
        earlyDataLength, earlyDataName,
        echDomain: cleanStr(echDomain), echDns: normalizeDnsUrl(echDns), echSingboxMode: echSingboxMode || 'modern', dialMode: cleanStr(dialMode),
        headers
    };
}

function toSingboxOutbound(v, hasDnsBlock = false) {
    const outbound = {
        type: v.serverType,
        tag: v.tag,
        server: v.server.replace(/[\[\]]/g, ''),
        server_port: v.port
    };

    if (v.serverType === 'trojan') outbound.password = v.uuidOrPassword;
    else {
        outbound.uuid = v.uuidOrPassword;
        if (v.serverType === 'vmess') outbound.security = 'auto';
        if (v.packetEncoding && v.packetEncoding !== 'none') outbound.packet_encoding = v.packetEncoding;
    }

    if (v.tlsEnabled) {
        outbound.tls = {
            enabled: true,
            server_name: v.sni,
            insecure: v.insecure
        };
        if (v.fingerprint && !['none', 'unsafe'].includes(v.fingerprint)) {
            outbound.tls.utls = { enabled: true, fingerprint: v.fingerprint };
        }
        if (v.alpn) outbound.tls.alpn = [v.alpn];
        if (v.fragmentMode === 'tls_fragment') {
            outbound.tls.fragment = true;
            outbound.tls.fragment_fallback_delay = v.fragmentFallbackDelay;
        } else if (v.fragmentMode === 'tls_record_fragment') {
            outbound.tls.record_fragment = true;
        }

        if (v.echDomain || v.echDns) {
            const echObj = { enabled: true };
            if (v.echDomain) {
                if (v.echDomain.includes('BEGIN ECH CONFIGS')) {
                    echObj.config = v.echDomain.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
                } else if (isStaticEchPayload(v.echDomain)) {
                    echObj.config = ['-----BEGIN ECH CONFIGS-----', v.echDomain, '-----END ECH CONFIGS-----'];
                } else {
                    echObj.query_server_name = v.echDomain;
                }
            }
            outbound.tls.ech = echObj;
            if (hasDnsBlock && v.echSingboxMode === 'modern') {
                outbound.domain_resolver = 'ech-dns';
            }
        }
    }

    const tr = v.transport || 'ws';
    if (tr === 'tcp') {
        return outbound;
    } else if (tr === 'grpc') {
        outbound.transport = { type: 'grpc', service_name: v.serviceName || '' };
    } else if (tr === 'httpupgrade') {
        outbound.transport = { type: 'httpupgrade', host: v.host || '', path: v.path || '/', headers: { ...v.headers } };
        delete outbound.transport.headers.Host;
    } else if (tr === 'xhttp') {
        outbound.transport = { type: 'xhttp', host: v.host || '', path: v.path || '/' };
        if (v.transportMode) outbound.transport.mode = v.transportMode;
    } else {
        outbound.transport = { type: 'ws', path: v.path, headers: { ...v.headers } };
        if (v.earlyDataLength) {
            const ed = parseInt(v.earlyDataLength, 10);
            if (ed > 0) outbound.transport.max_early_data = ed;
        }
        if (cleanStr(v.earlyDataName)) outbound.transport.early_data_header_name = v.earlyDataName.trim();
    }
    return outbound;
}

function buildXrayEchValue(v) {
    const dom = cleanStr(v.echDomain);
    const dns = normalizeDnsUrl(v.echDns);
    if (!dom && !dns) return '';
    if (isStaticEchPayload(dom)) return dom.replace(/-----BEGIN ECH CONFIGS-----|-----END ECH CONFIGS-----|\s+/g, '');
    if (dom && dns && dns !== 'local') return `${dom}+${dns}`;
    if (dns && dns !== 'local') return dns;
    if (dom) return `${dom}+udp://1.1.1.1`;
    return '';
}

function buildXrayUriParams(v) {
    const params = [];
    params.push(`security=${v.tlsEnabled ? 'tls' : 'none'}`);
    if (v.serverType === 'vless') params.push('encryption=none');
    const tr = v.transport || 'ws';
    params.push(`type=${encodeURIComponent(tr)}`);
    if (tr === 'grpc') {
        if (v.serviceName) params.push(`serviceName=${encodeURIComponent(v.serviceName)}`);
        if (v.grpcAuthority || v.host) params.push(`authority=${encodeURIComponent(v.grpcAuthority || v.host)}`);
        if (v.transportMode) params.push(`mode=${encodeURIComponent(v.transportMode)}`);
    } else if (tr !== 'tcp') {
        if (v.host) params.push(`host=${encodeURIComponent(v.host)}`);
        params.push(`path=${encodeURIComponent(v.path)}`);
        if (tr === 'xhttp') {
            if (v.transportMode) params.push(`mode=${encodeURIComponent(v.transportMode)}`);
            if (v.xhttpExtra) params.push(`extra=${encodeURIComponent(v.xhttpExtra)}`);
        }
    }

    if (v.tlsEnabled) {
        if (v.sni) params.push(`sni=${encodeURIComponent(v.sni)}`);
        if (v.alpn) params.push(`alpn=${encodeURIComponent(v.alpn)}`);
        if (v.fingerprint) params.push(`fp=${encodeURIComponent(v.fingerprint)}`);

        if (v.fragmentMode === 'fnf') {
            if (v.fnfCsValue) params.push(`cs=${encodeURIComponent(v.fnfCsValue)}`);
            if (v.fnfFmValue) params.push(`fm=${encodeURIComponent(v.fnfFmValue)}`);
        } else if (v.fragmentMode === 'tls_record_fragment') {
            params.push('tls_record_fragment=true', 'record_fragment=1', 'recordFragment=1', 'fragment=100-200,10-20,tlshello');
        } else if (v.fragmentMode === 'tls_fragment') {
            params.push('tls_fragment=true', 'fragment=100-200,10-20,tlshello');
            if (v.fragmentFallbackDelay) params.push(`fragment_fallback_delay=${encodeURIComponent(v.fragmentFallbackDelay)}`);
        }

        if (v.insecure) params.push('allowInsecure=1');
        const echVal = buildXrayEchValue(v);
        if (echVal) params.push(`ech=${encodeURIComponent(echVal)}`);
    }

    params.push('headerType=none');
    if (v.dialMode && (v.tlsEnabled || !/^decoy222/i.test(v.dialMode))) {
        params.push(`dialMode=${encodeURIComponent(v.dialMode)}`);
    }

    if (tr !== 'tcp' && v.headers) {
        const hPairs = Object.entries(v.headers)
            .filter(([k, val]) => k.toLowerCase() !== 'host' && val !== undefined && val !== null && val !== '')
            .map(([k, val]) => `${k}|${val}`);
        if (hPairs.length) params.push(`headers=${encodeURIComponent(hPairs.join('|')).replace(/%7C/g, '|')}`);
    }
    if (tr === 'ws' && v.earlyDataLength) {
        params.push(`max_early_data=${encodeURIComponent(v.earlyDataLength)}`, `ed=${encodeURIComponent(v.earlyDataLength)}`, `early_data_length=${encodeURIComponent(v.earlyDataLength)}`);
    }
    if (tr === 'ws' && v.earlyDataName) params.push(`early_data_header_name=${encodeURIComponent(v.earlyDataName)}`);
    if (v.serverType === 'vless' && v.packetEncoding && v.packetEncoding !== 'none') {
        params.push(`packetEncoding=${encodeURIComponent(v.packetEncoding)}`);
    }
    return params;
}

function toStandardUri(v) {
    const formattedHost = formatHostForUri(v.server);
    if (v.serverType === 'vless' || v.serverType === 'trojan') {
        return `${v.serverType}://${encodeURIComponent(v.uuidOrPassword)}@${formattedHost}:${v.port}?${buildXrayUriParams(v).join('&')}#${encodeURIComponent(v.tag)}`;
    }
    if (v.serverType === 'vmess') {
        const tr = v.transport || 'ws';
        const vmessObj = {
            v: "2", ps: v.tag, add: v.server.replace(/[\[\]]/g, ''), port: v.port, id: v.uuidOrPassword,
            aid: 0, scy: "auto", net: tr, type: tr === 'grpc' ? (v.transportMode || "gun") : "none",
            host: tr === 'tcp' ? "" : (tr === 'grpc' ? (v.grpcAuthority || v.host || "") : (v.host || "")),
            path: tr === 'tcp' ? "" : (tr === 'grpc' ? (v.serviceName || "") : (v.path || "/")),
            tls: v.tlsEnabled ? "tls" : ""
        };
        if (v.tlsEnabled) {
            if (v.sni) vmessObj.sni = v.sni;
            if (v.fingerprint) vmessObj.fp = v.fingerprint;
            if (v.alpn) vmessObj.alpn = v.alpn;
            if (v.fragmentMode === 'fnf') {
                if (v.fnfCsValue) vmessObj.cs = v.fnfCsValue;
                if (v.fnfFmValue) vmessObj.fm = v.fnfFmValue;
            } else if (v.fragmentMode === 'tls_record_fragment') {
                vmessObj.tls_record_fragment = true; vmessObj.record_fragment = true; vmessObj.recordFragment = true; vmessObj.fragment = "100-200,10-20,tlshello";
            } else if (v.fragmentMode === 'tls_fragment') {
                vmessObj.tls_fragment = true; vmessObj.fragment = "100-200,10-20,tlshello";
                if (v.fragmentFallbackDelay) vmessObj.fragment_fallback_delay = v.fragmentFallbackDelay;
            }
            const echVal = buildXrayEchValue(v);
            if (echVal) vmessObj.ech = echVal;
        }
        if (v.dialMode && (v.tlsEnabled || !/^decoy222/i.test(v.dialMode))) {
            vmessObj.dialMode = v.dialMode;
        }
        if (v.packetEncoding && v.packetEncoding !== 'none') {
            vmessObj.packetEncoding = v.packetEncoding; vmessObj.packet_encoding = v.packetEncoding;
        }
        if (tr === 'ws' && v.earlyDataLength) {
            const ed = parseInt(v.earlyDataLength, 10) || 2560;
            vmessObj.max_early_data = ed; vmessObj.ed = ed; vmessObj.early_data_length = ed;
        }
        if (tr === 'ws' && v.earlyDataName) vmessObj.early_data_header_name = v.earlyDataName;
        if (tr !== 'tcp' && v.headers) {
            const extraH = Object.fromEntries(Object.entries(v.headers).filter(([k]) => k.toLowerCase() !== 'host'));
            if (Object.keys(extraH).length) vmessObj.headers = extraH;
        }
        return 'vmess://' + Base64.encode(JSON.stringify(vmessObj));
    }
    return '';
}

function stripEdFromPath(pathStr) {
    const qIdx = pathStr.indexOf('?');
    if (qIdx === -1) return pathStr;
    const base = pathStr.slice(0, qIdx);
    const params = new URLSearchParams(pathStr.slice(qIdx + 1));
    params.delete('ed');
    const rest = params.toString();
    return rest ? `${base}?${rest}` : (base || '/');
}

async function generateServerVariants(parsedServer, serverType, sub, ipv4List, ipv6List, domainList, config, prefix, urlHostname, fnfCsValue, fnfFmValue) {
    const variants = [];
    const baseName = (serverType === 'vmess' ? parsedServer.ps : parsedServer.name || parsedServer.password).trim();
    const uuid = serverType === 'trojan' ? parsedServer.password : parsedServer.id;
    const getFullName = (s) => `${prefix ? `${prefix}${baseName ? ' ' : ''}` : ''}${baseName} ${s}`.trim();

    const isDirectIp = sub.ipPoolMode === 'direct';
    const isDirectDomain = sub.domainsMode === 'direct';
    const isDirectPort = sub.portsMode === 'direct';
    const transport = parsedServer.transport || normalizeTransportType(serverType === 'vmess' ? parsedServer.net : parsedServer.type) || 'ws';
    if (!isDirectDomain && transport !== 'ws') return variants;

    const origServer = cleanStr(parsedServer.add) || cleanStr(parsedServer.host);
    const origTls = ['tls', true, '1', 1].includes(parsedServer.tls) || cleanStr(parsedServer.security).toLowerCase() === 'tls';
    const origPort = parseInt(parsedServer.port, 10) || (origTls ? 443 : 80);
    const origHost = cleanStr(parsedServer.host);
    const origSni = cleanStr(parsedServer.sni) || origHost || origServer;
    const edLenRaw = cleanStr(sub.earlyDataLength);
    const edNameRaw = cleanStr(sub.earlyDataName);
    const wantOrigEdLen = edLenRaw.toLowerCase() === 'original';
    const effEdLen = wantOrigEdLen ? cleanStr(parsedServer.earlyDataLength) : (edLenRaw.toLowerCase() === 'none' ? '' : edLenRaw);
    const effEdName = edNameRaw.toLowerCase() === 'original' ? cleanStr(parsedServer.earlyDataName) : (edNameRaw.toLowerCase() === 'none' ? '' : edNameRaw);

    const origPathRaw = cleanStr(parsedServer.path);
    const origPathNorm = origPathRaw ? (origPathRaw.startsWith('/') ? origPathRaw : '/' + origPathRaw) : '/';
    const origPath = wantOrigEdLen ? origPathNorm : stripEdFromPath(origPathNorm);

    let finalPath = origPath;
    if (!isDirectDomain) {
        const addr = parsedServer.host || parsedServer.sni || parsedServer.add;
        let rawPath = `${addr}:${parsedServer.port}`;
        if (parsedServer.path && parsedServer.path !== '/') rawPath += `/${parsedServer.path.replace(/^\//, '')}`;
        const encodedRawPath = Base64.encode(rawPath);
        const pathPrefix = await resolveWsPathPrefix(sub, config, encodedRawPath);
        finalPath = `/${pathPrefix}/${encodedRawPath}`;
    }

    const useCustomDomains = sub.domainsMode === 'custom';
    const rawWorkerDomains = useCustomDomains ? (sub.customDomainsWorker || []) : (config.domainsWorker || []);
    const rawPagesDomains = useCustomDomains ? (sub.customDomainsPages || []) : (config.domainsPages || []);
    const isSubPagesDomain = (d) => {
        if (!d) return false;
        const low = d.toLowerCase();
        return low.endsWith('.pages.dev') || rawPagesDomains.some(p => p.toLowerCase() === low) || (!useCustomDomains && isPagesDomain(d, config));
    };
    const workerDomains = rawWorkerDomains.length ? rawWorkerDomains : (rawPagesDomains.length ? [] : [urlHostname]);
    const safeWorkerDomains = rawWorkerDomains.filter(d => !isSubPagesDomain(d));
    const hostNoTlsList = safeWorkerDomains.length ? safeWorkerDomains : (!rawPagesDomains.length && !isSubPagesDomain(urlHostname) ? [urlHostname] : []);
    const randomHostNoTls = () => hostNoTlsList.length ? hostNoTlsList[Math.floor(Math.random() * hostNoTlsList.length)] : null;
    const tlsDomains = [...workerDomains, ...rawPagesDomains];
    const randomSni = () => tlsDomains.length ? tlsDomains[Math.floor(Math.random() * tlsDomains.length)] : urlHostname;
    const randomDomain = () => domainList.length ? domainList[Math.floor(Math.random() * domainList.length)] : null;

    const activeTlsPorts = sub.portsMode === 'custom' && sub.customPortsTLS?.length ? sub.customPortsTLS : config.portListTLS;
    const activeNoTlsPorts = sub.portsMode === 'custom' && sub.customPortsNoTLS?.length ? sub.customPortsNoTLS : config.portListNoTLS;
    const tlsPorts = activeTlsPorts?.length ? activeTlsPorts : [443];
    const noTlsPorts = activeNoTlsPorts?.length ? activeNoTlsPorts : [80];
    const pickPort = (tls) => isDirectPort ? origPort : (tls ? tlsPorts[Math.floor(Math.random() * tlsPorts.length)] : noTlsPorts[Math.floor(Math.random() * noTlsPorts.length)]);

    const pickRouting = (tls) => {
        if (isDirectDomain) return { host: origHost, sni: tls ? origSni : '', rawSni: true };
        if (tls) {
            const d = randomSni();
            return { host: d, sni: sub.randomizeSniPrefix ? randomizeSubdomain(d) : d, rawSni: false };
        }
        const h = randomHostNoTls();
        return h ? { host: h, sni: '', rawSni: false } : null;
    };

    const activeModes = Array.isArray(sub.genModes) ? sub.genModes : [];
    const gen = {
        ipTls: activeModes.includes('ip_tls'), ipNoTls: activeModes.includes('ip_notls'),
        ipv6Tls: activeModes.includes('ipv6_tls'), ipv6NoTls: activeModes.includes('ipv6_notls'),
        domainTls: activeModes.includes('domain_tls'), domainNoTls: activeModes.includes('domain_notls')
    };

    const effInsecure = sub.allowInsecure === 'original' ? !!parsedServer.allowInsecure : !!sub.allowInsecure;
    const pktRaw = cleanStr(sub.packetEncoding);
    const effPacketEnc = pktRaw.toLowerCase() === 'original' ? cleanStr(parsedServer.packetEncoding) : (pktRaw.toLowerCase() === 'none' ? '' : pktRaw);
    const resolveDm = (raw) => {
        const s = cleanStr(raw), low = s.toLowerCase();
        if (!s || low === 'none') return '';
        return low === 'original' ? cleanStr(parsedServer.dialMode || parsedServer.dialmode) : s;
    };
    const effDialMode = resolveDm(sub.dialMode);
    const dmV6Raw = cleanStr(sub.dialModeV6);
    const effDialModeV6 = dmV6Raw ? resolveDm(dmV6Raw) : effDialMode;
    const origEchSplit = (sub.echKeepOriginal && parsedServer.ech) ? splitEchInput(parsedServer.ech, '') : null;
    const effEchDom = origEchSplit ? origEchSplit.domain : sub.echConfig;
    const effEchDns = origEchSplit ? origEchSplit.dns : sub.echDns;
    const effHeadersMode = sub.headersMode || (sub.randomizeHeaders ? 'random' : (cleanStr(sub.headerKey) ? 'custom' : 'none'));

    const addVariant = (tagSuffix, serverAddr, portNum, tlsEnabled) => {
        const route = pickRouting(tlsEnabled);
        if (!route || !serverAddr) return;
        const dirPrefix = isDirectDomain ? (transport !== 'ws' ? `Direct-${transport.toUpperCase()}-` : 'Direct-') : '';
        variants.push(buildServerDescriptor({
            serverType,
            transport,
            tag: getFullName(`[${dirPrefix}${tagSuffix}]`),
            server: serverAddr,
            port: portNum,
            uuidOrPassword: uuid,
            tlsEnabled,
            sni: tlsEnabled ? (route.rawSni ? route.sni : randomizeCase(route.sni)) : '',
            host: route.host,
            path: finalPath,
            serviceName: parsedServer.serviceName || '',
            transportMode: parsedServer.mode || '',
            xhttpExtra: parsedServer.extra || '',
            grpcAuthority: parsedServer.authority || '',
            fingerprint: tlsEnabled ? resolveFingerprint(sub, config, parsedServer.fp) : '',
            alpn: tlsEnabled ? resolveAlpn(sub, config, parsedServer.alpn) : '',
            fragmentMode: sub.fragmentMode,
            fragmentFallbackDelay: sub.fragmentFallbackDelay,
            fnfCsValue: tlsEnabled ? fnfCsValue : '',
            fnfFmValue: tlsEnabled ? fnfFmValue : '',
            insecure: effInsecure,
            packetEncoding: effPacketEnc,
            earlyDataLength: effEdLen,
            earlyDataName: effEdName,
            headersMode: effHeadersMode,
            origHeaders: parsedServer.origHeaders || null,
            headerKey: sub.headerKey,
            headerValue: sub.headerValue,
            echDomain: tlsEnabled ? effEchDom : '',
            echDns: tlsEnabled ? effEchDns : '',
            echSingboxMode: sub.echSingboxMode,
            dialMode: isIpv6(serverAddr) ? effDialModeV6 : effDialMode
        }));
    };

    if (isDirectIp) {
        if (origServer) {
            if (isDirectDomain) {
                addVariant(origTls ? 'TLS' : 'No-TLS', origServer, pickPort(origTls), origTls);
            } else {
                const wantTls = gen.ipTls || gen.ipv6Tls || gen.domainTls;
                const wantNoTls = gen.ipNoTls || gen.ipv6NoTls || gen.domainNoTls;
                if (wantTls || !wantNoTls) addVariant('TLS-OrigIP', origServer, pickPort(true), true);
                if (wantNoTls) addVariant('No-TLS-OrigIP', origServer, pickPort(false), false);
            }
        }
    } else {
        if (gen.ipTls && ipv4List.length) addVariant('TLS-IPv4', addressSelector.select(ipv4List[Math.floor(Math.random() * ipv4List.length)]), pickPort(true), true);
        if (gen.ipNoTls && ipv4List.length) addVariant('No-TLS-IPv4', addressSelector.select(ipv4List[Math.floor(Math.random() * ipv4List.length)]), pickPort(false), false);
        if (gen.ipv6Tls && ipv6List.length) addVariant('TLS-IPv6', addressSelector.select(ipv6List[Math.floor(Math.random() * ipv6List.length)]), pickPort(true), true);
        if (gen.ipv6NoTls && ipv6List.length) addVariant('No-TLS-IPv6', addressSelector.select(ipv6List[Math.floor(Math.random() * ipv6List.length)]), pickPort(false), false);
        const domTls = randomDomain();
        if (gen.domainTls && domTls) addVariant('TLS-Domain', domTls, pickPort(true), true);
        const domNoTls = randomDomain();
        if (gen.domainNoTls && domNoTls) addVariant('No-TLS-Domain', domNoTls, pickPort(false), false);
    }

    if (sub.extraServers) {
        for (const line of sub.extraServers.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean)) {
            const parsed = parseServerAddressAndPort(line);
            if (parsed) addVariant(`Extra-${formatShortAddress(parsed.addr)}`, parsed.addr, parsed.port, true);
        }
    }
    return variants;
}

function detectClientTarget(request, sub, overrideUa = '') {
    const url = new URL(request.url);
    const qTarget = cleanStr(url.searchParams.get('target')).toLowerCase();
    const isFnf = sub.fragmentMode === 'fnf';

    const make = (effectiveCore, isSingboxFull = false, forceFormat = null, clientLabel = '', forceFnf = false) => ({
        effectiveCore,
        isSingboxFull: effectiveCore === 'singbox' ? isSingboxFull : false,
        forceFormat,
        forceFnf,
        clientLabel
    });

    if (qTarget === 'singbox-full' || qTarget === 'sfa' || qTarget === 'sfi' || qTarget === 'sfm') return make('singbox', true, 'plain', 'Query: singbox-full');
    if (qTarget === 'singbox' || qTarget === 'sb') return make('singbox', sub.singboxFullMode === 'always', 'plain', 'Query: singbox');
    if (qTarget === 'xray' || qTarget === 'v2ray' || qTarget === 'uri') return make('xray', false, null, 'Query: xray');
    if (qTarget === 'fnf') return make('xray', false, 'plain', 'Query: fnf', true);
    if (qTarget === 'base64' || qTarget === 'b64') return make('xray', false, 'base64', 'Query: base64');

    if (sub.coreType !== 'auto') {
        const core = (isFnf || sub.coreType === 'xray') ? 'xray' : 'singbox';
        const fmt = qTarget === 'plain' ? 'plain' : null;
        return make(core, core === 'singbox' && sub.singboxFullMode === 'always', fmt, core);
    }

    const ua = cleanStr(overrideUa || request.headers.get('User-Agent')).toLowerCase();
    const fmt = qTarget === 'plain' ? 'plain' : null;
    if (ua.includes('hiddify')) return make('singbox', sub.singboxFullMode === 'always', fmt || 'plain', 'Hiddify');
    if (ua.includes('karing')) return make('singbox', sub.singboxFullMode === 'always', fmt || 'plain', 'Karing');
    if (/\b(sfa|sfi|sfm|sft)\b|sing-box/.test(ua)) return make('singbox', sub.singboxFullMode !== 'never', fmt || 'plain', 'Sing-box Official');
    if (/nekobox|nekoray|husi|exclave|singbox/.test(ua)) return make('singbox', sub.singboxFullMode === 'always', fmt || 'plain', 'Sing-box Client');
    if (/v2rayn|throne/.test(ua)) {
        const dual = (!isFnf && sub.autoDualCore === 'singbox') ? 'singbox' : 'xray';
        return make(dual, dual === 'singbox' && sub.singboxFullMode === 'always', dual === 'singbox' ? (fmt || 'plain') : fmt, 'Dual-Core (v2rayN/Throne)');
    }
    if (/v2rayng|pattng|pattn|mahsang|nikang|happ|streisand|shadowrocket|v2box|v2raytun|foxray|fairvpn|passwall|v2ray|xray/.test(ua)) {
        return make('xray', false, fmt, 'Xray / URI Client');
    }
    if (sub.autoFallback === 'singbox') return make('singbox', sub.singboxFullMode === 'always', fmt || 'plain', 'Fallback (Sing-box)');
    if (sub.autoFallback === 'xray_base64') return make('xray', false, fmt || 'base64', 'Fallback (Xray Base64)');
    return make('xray', false, fmt || 'plain', 'Fallback (Xray Plain)');
}

function wrapSingboxFullProfile(nodeOutbounds, dnsBlock, sub) {
    const legacy = sub.echSingboxMode === 'legacy';
    const tags = nodeOutbounds.map(o => o.tag);
    const hasEchDns = !!dnsBlock?.servers?.some(s => s.tag === 'ech-dns');
    const servers = [...(dnsBlock?.servers || [])];
    const hasTag = (t) => servers.some(s => s.tag === t);
    if (!hasTag('remote')) {
        servers.push(legacy
            ? { tag: 'remote', address: 'https://1.1.1.1/dns-query', detour: 'proxy' }
            : { type: 'https', tag: 'remote', server: '1.1.1.1', path: '/dns-query', detour: 'proxy', domain_resolver: 'local' });
    }
    if (!hasTag('local')) {
        servers.push(legacy ? { tag: 'local', address: 'local', detour: 'direct' } : { type: 'local', tag: 'local' });
    }
    const outbounds = [
        { type: 'selector', tag: 'proxy', outbounds: tags.length ? ['auto', ...tags, 'direct'] : ['direct'], default: tags.length ? 'auto' : 'direct' },
        ...(tags.length ? [{ type: 'urltest', tag: 'auto', outbounds: tags, url: 'https://www.gstatic.com/generate_204', interval: '5m' }] : []),
        ...nodeOutbounds,
        { type: 'direct', tag: 'direct' }
    ];
    const route = legacy
        ? { rules: [{ protocol: 'dns', outbound: 'dns-out' }, { ip_is_private: true, outbound: 'direct' }], final: 'proxy', auto_detect_interface: true }
        : { rules: [{ action: 'sniff' }, { protocol: 'dns', action: 'hijack-dns' }, { ip_is_private: true, outbound: 'direct' }], final: 'proxy', auto_detect_interface: true, default_domain_resolver: 'local' };
    if (legacy) outbounds.push({ type: 'dns', tag: 'dns-out' });
    return {
        log: { level: 'warn' },
        dns: { servers, final: hasEchDns ? 'ech-dns' : 'remote' },
        inbounds: [{ type: 'tun', tag: 'tun-in', address: ['172.18.0.1/30', 'fdfe:dcba:9876::1/126'], auto_route: true, strict_route: true }],
        outbounds,
        route
    };
}

function formatVariantsOutput(allVariants, sub, targetInfo = null) {
    const isSingbox = targetInfo
        ? targetInfo.effectiveCore === 'singbox'
        : (sub.coreType === 'singbox' && sub.fragmentMode !== 'fnf');
    const isFull = !!targetInfo?.isSingboxFull;
    const outFmt = targetInfo?.forceFormat || sub.outputFormat;
    let plainText = '', contentType = 'text/plain; charset=utf-8', hasDnsBlock = false;
    if (isSingbox) {
        const dnsBlock = buildSingboxDnsBlock(sub.echDns, sub.echSingboxMode);
        hasDnsBlock = !!(dnsBlock && allVariants.some(v => v.tlsEnabled && (v.echDomain || v.echDns)));
        const nodeOutbounds = allVariants.map(v => toSingboxOutbound(v, hasDnsBlock));
        if (isFull) {
            plainText = JSON.stringify(wrapSingboxFullProfile(nodeOutbounds, hasDnsBlock ? dnsBlock : null, sub), null, 2);
        } else {
            const outbounds = [...nodeOutbounds, { type: 'direct', tag: 'direct' }];
            plainText = JSON.stringify(hasDnsBlock ? { dns: dnsBlock, outbounds } : { outbounds }, null, 2);
        }
        if (outFmt === 'plain') contentType = 'application/json; charset=utf-8';
    } else {
        plainText = allVariants.map(toStandardUri).join('\n');
    }
    return { isSingbox, hasDnsBlock, plainText, contentType, outputFormat: outFmt };
}

function resolveSubResources(config, sub) {
    const activeIpPool = sub.ipPoolMode === 'custom' ? (sub.customIpList || []) : (config.ipList || []);
    return {
        ipv4List: activeIpPool.filter(isIpv4),
        ipv6List: activeIpPool.filter(isIpv6),
        domainList: activeIpPool.filter(item => !isIpv4(item) && !isIpv6(item)),
        fnfCsValue: sub.fragmentMode === 'fnf' && sub.fnfCsId ? (config.csPresets?.find(p => p.id === sub.fnfCsId)?.value || '') : '',
        fnfFmValue: sub.fragmentMode === 'fnf' && sub.fnfFmId ? (config.fmPresets?.find(p => p.id === sub.fnfFmId)?.value || '') : ''
    };
}

function makeServerDupKey(parsed, type) {
    const uuid = type === 'trojan' ? parsed.password : parsed.id;
    const addr = parsed.host || parsed.add || '';
    const port = cleanStr(parsed.port);
    const path = parsed.serviceName || parsed.path || '';
    const tr = parsed.transport || 'ws';
    return `${type}|${tr}|${uuid}|${addr}|${port}|${path}|${!!parsed.tls}`.toLowerCase();
}

async function buildSubscriptionContent(request, env, ctx, config, sub, previewUa = '') {
    const targetInfo = detectClientTarget(request, sub, previewUa);
    const effSub = (targetInfo.effectiveCore === 'singbox' && sub.fragmentMode === 'fnf')
        ? { ...sub, coreType: 'singbox', fragmentMode: 'tls_fragment' }
        : (targetInfo.forceFnf ? { ...sub, coreType: 'xray', fragmentMode: 'fnf' } : { ...sub, coreType: targetInfo.effectiveCore || sub.coreType });

    const allVariants = [];
    const url = new URL(request.url);
    const customSublink = url.searchParams.get('sublink');
    const { ipv4List, ipv6List, domainList, fnfCsValue, fnfFmValue } = resolveSubResources(config, effSub);
    let effTransports = effSub.domainsMode === 'direct' ? normalizeTransports(effSub.allowedTransports) : ['ws'];
    if (targetInfo.effectiveCore === 'singbox') {
        const sbSupported = effTransports.filter(tr => tr !== 'xhttp');
        effTransports = sbSupported.length ? sbSupported : ['ws'];
    }
    const effTrSet = new Set(effTransports);

    if (sub.includeCustomServers && config.customServers?.length) {
        const selSet = sub.customServerMode === 'selected' ? new Set((sub.selectedCustomServers || []).map(x => x.trim())) : null;
        const activeCustom = selSet ? config.customServers.filter(s => selSet.has(s.trim())) : config.customServers;
        let counter = 1;
        for (const serverLink of activeCustom) {
            try {
                let parsed, type;
                if (serverLink.startsWith('vmess://')) {
                    parsed = cleanParsedServer(JSON.parse(Base64.decode(serverLink.replace('vmess://', ''))));
                    type = 'vmess';
                    parsed.transport = normalizeTransportType(parsed.net || 'tcp');
                    if (parsed.transport === 'grpc' && !parsed.serviceName && parsed.path) parsed.serviceName = parsed.path;
                } else if (serverLink.startsWith('vless://') || serverLink.startsWith('trojan://')) {
                    parsed = decodeUriConfig(serverLink);
                    type = parsed.protocol;
                } else continue;

                const tr = parsed.transport || normalizeTransportType((type === 'vmess' ? parsed.net : parsed.type) || 'tcp');
                if (!tr || !effTrSet.has(tr)) continue;
                parsed.transport = tr;

                if (type === 'vmess') parsed.ps = `📝 [${counter}] ${parsed.ps}`;
                else parsed.name = `📝 [${counter}] ${parsed.name || parsed.password}`;

                const variants = await generateServerVariants(parsed, type, effSub, ipv4List, ipv6List, domainList, config, '', url.hostname, fnfCsValue, fnfFmValue);
                if (variants.length) { allVariants.push(...variants); counter++; }
            } catch (e) { console.error('Error processing custom server:', e); }
        }
    }

    if (sub.includeSubLinks || customSublink) {
        const subSet = sub.subLinksMode === 'selected' ? new Set((sub.selectedSubLinks || []).map(x => x.trim())) : null;
        const sublinksToFetch = sub.includeSubLinks
            ? (subSet ? (config.defaultSublink || []).filter(s => subSet.has(s.trim())) : [...(config.defaultSublink || [])])
            : [];
        if (customSublink) sublinksToFetch.push(customSublink);

        const fetchedResults = await Promise.all(sublinksToFetch.map(async (subLink) => {
            try {
                const res = await fetchSublinkRaw(subLink, config, null, false, env, ctx, 2500);
                if (!res.ok) return null;
                persistSublinkMeta(res, subLink, env, ctx);
                return { subLink, text: res.text };
            } catch { return null; }
        }));

        let subCounter = 1;
        const seenServers = new Set();
        const subDedupeOn = sub.dedupeServers !== false;
        const useSubName = sub.subPrefixMode === 'name';

        for (const result of fetchedResults) {
            if (!result) { subCounter++; continue; }
            const { tunnelable } = parseConfigSource(result.text, 0, effTransports);
            const linkDedupeOn = subDedupeOn && (config.sublinkDedupe?.[result.subLink] !== false);
            const subTag = (useSubName && cleanStr(config.sublinkNames?.[result.subLink]))
                ? cleanStr(config.sublinkNames[result.subLink])
                : String(subCounter);
            let serverCounter = 1;
            for (const item of tunnelable) {
                try {
                    const { parsed, type } = item;
                    if (linkDedupeOn) {
                        const dupKey = makeServerDupKey(parsed, type);
                        if (seenServers.has(dupKey)) continue;
                        seenServers.add(dupKey);
                    }

                    const prefix = `🔗 [${subTag}/${serverCounter}]`;
                    const baseName = type === 'vmess' ? parsed.ps : (parsed.name || parsed.password);
                    const variants = await generateServerVariants({ ...parsed, ps: baseName, name: baseName }, type, effSub, ipv4List, ipv6List, domainList, config, prefix, url.hostname, fnfCsValue, fnfFmValue);
                    if (variants.length) { allVariants.push(...variants); serverCounter++; }
                } catch (e) { console.error('Error processing config item:', e); }
            }
            subCounter++;
        }
    }

    const { plainText, contentType, outputFormat, isSingbox } = formatVariantsOutput(allVariants, effSub, targetInfo);
    const output = outputFormat === 'base64' ? Base64.encode(plainText) : plainText;
    return {
        output,
        plainText,
        count: allVariants.length,
        effectiveCore: isSingbox ? 'singbox' : 'xray',
        outputFormat,
        isSingboxFull: targetInfo.isSingboxFull,
        clientLabel: targetInfo.clientLabel,
        contentType: outputFormat === 'base64' ? 'text/plain; charset=utf-8' : contentType
    };
}

function resolveSubscriptionExpiry(sub, config) {
    const linkedTok = resolveActiveToken(sub, config);
    const effectiveExpiresAt = linkedTok?.expiresAt > 0 ? linkedTok.expiresAt : 0;
    const tokenDisabled = !!(linkedTok && linkedTok.enabled === false);
    const expired = effectiveExpiresAt > 0 && Date.now() > effectiveExpiresAt;
    return { linkedTok, effectiveExpiresAt, tokenDisabled, expired };
}

async function handleSubscriptionRequest(request, env, ctx, config, sub) {
    const { effectiveExpiresAt, tokenDisabled, expired } = resolveSubscriptionExpiry(sub, config);
    const headers = {
        'Profile-Web-Page-Url': cleanStr(sub.profileWebPageUrl) || cleanStr(config.profileWebPageUrl) || GITHUB_REPO_URL,
        'Support-Url': cleanStr(sub.supportUrl) || cleanStr(config.supportUrl) || GITHUB_REPO_URL
    };
    if (effectiveExpiresAt > 0) {
        headers['Subscription-Userinfo'] = `upload=0; download=0; total=0; expire=${Math.floor(effectiveExpiresAt / 1000)}`;
    }
    if (tokenDisabled || expired) {
        return new Response(expired ? 'Subscription expired' : 'Subscription access token disabled', { status: 403, headers });
    }

    const { output, contentType } = await buildSubscriptionContent(request, env, ctx, config, sub);
    const profileName = cleanStr(sub.name) || 'EdgeRelay';
    const asciiName = profileName.replace(/[^\x20-\x7E]/g, '').replace(/["\\/:*?<>|]+/g, '').trim()
        || (sub.path || '').replace(/^\/+/, '').replace(/[^\x20-\x7E]/g, '')
        || 'subscription';
    if (sub.coreType === 'auto') headers['Vary'] = 'User-Agent';
    return new Response(output, {
        headers: {
            ...headers,
            'Content-Type': contentType,
            'Profile-Title': 'base64:' + Base64.encode(profileName),
            'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(profileName)}`
        }
    });
}

function detectRawPayloadFormat(rawText) {
    let text = String(rawText || '').trim();
    if (!text) return 'empty';
    if (/^\s*(<!doctype|<html)/i.test(text)) return 'html_blocked';
    if (/^\s*(proxies|proxy-groups|port|mixed-port|rules)\s*:/m.test(text) && !text.includes('://')) return 'clash_yaml';
    let wasB64 = false;
    if (/^[A-Za-z0-9+/\-_=\s]+$/.test(text) && !text.includes('://') && !text.startsWith('{') && !text.startsWith('[')) {
        try {
            const dec = Base64.decode(text);
            if (dec.includes('://') || dec.startsWith('{') || dec.startsWith('[')) { text = dec.trim(); wasB64 = true; }
        } catch {}
    }
    if (text.startsWith('{') || text.startsWith('[')) {
        try {
            const j = JSON.parse(text);
            const arr = Array.isArray(j) ? j : (Array.isArray(j?.outbounds) ? j.outbounds : [j]);
            if (arr.some(o => o?.type)) return 'singbox_json';
            if (arr.some(o => o?.protocol)) return 'xray_json';
            return 'json_other';
        } catch {}
    }
    if (/(vmess|vless|trojan):\/\//i.test(text)) return wasB64 ? 'base64_uris' : 'raw_uris';
    return 'unknown';
}

async function inspectSubLink(urlStr, opts, env, ctx, config) {
    const cleanUrl = cleanStr(urlStr);
    const subProfile = opts?.subId ? (config.subscriptions || []).find(s => s.id === opts.subId) : null;
    const allowedTransports = subProfile
        ? (subProfile.domainsMode === 'direct' ? normalizeTransports(subProfile.allowedTransports) : ['ws'])
        : normalizeTransports(opts?.allowedTransports || ['ws']);
    const dedupeOn = subProfile
        ? (subProfile.dedupeServers !== false && config.sublinkDedupe?.[cleanUrl] !== false)
        : (opts?.dedupe !== false);
    const overrideUa = opts?.spoofUa !== undefined ? opts.spoofUa : null;

    const res = await fetchSublinkRaw(cleanUrl, config, overrideUa, true, env, ctx, 4000);
    const name = extractSubTitleFromHeaders(cleanUrl, res.headers) || cleanStr(config.sublinkNames?.[cleanUrl]);
    const userinfo = parseSubscriptionUserinfo(res.headers?.get('subscription-userinfo'));
    if (res.ok && (name || userinfo)) ctx.waitUntil(saveSubMetaEntries(env, { [cleanUrl]: { name, userinfo } }));

    if (!res.ok) {
        return { ok: false, status: res.status, ms: res.ms, ua: res.ua, format: 'http_error', name, userinfo, totalFound: 0, matchedCount: 0, uniqueCount: 0, dupCount: 0, skippedCount: 0 };
    }

    const format = detectRawPayloadFormat(res.text);
    const stats = { reality: 0, transport: 0, protocol: 0, invalid: 0, skipTransports: {} };
    const parsed = parseConfigSource(res.text, 0, allowedTransports, stats);
    const totalFound = parsed.tunnelable.length + parsed.skippedCount;
    const seen = new Set();
    const protocols = {}, transports = {};
    let dupCount = 0;

    for (const item of parsed.tunnelable) {
        const key = makeServerDupKey(item.parsed, item.type);
        if (dedupeOn && seen.has(key)) { dupCount++; continue; }
        seen.add(key);
        protocols[item.type] = (protocols[item.type] || 0) + 1;
        const tr = item.parsed.transport || 'ws';
        transports[tr] = (transports[tr] || 0) + 1;
    }

    return {
        ok: true,
        status: res.status,
        ms: res.ms,
        ua: res.ua,
        format,
        name,
        userinfo,
        allowedTransports,
        filterLabel: subProfile ? `${subProfile.name} (${subProfile.domainsMode === 'direct' ? 'Direct' : 'Relay'})` : allowedTransports.map(x => x.toUpperCase()).join(', '),
        totalFound,
        matchedCount: parsed.tunnelable.length,
        uniqueCount: parsed.tunnelable.length - dupCount,
        dupCount,
        skippedCount: parsed.skippedCount,
        skipped: stats,
        protocols,
        transports
    };
}

async function runQuickConvertPipeline(rawInput, options, env, ctx, config, urlHostname) {
    const optSub = normalizeSubscription({ ...(options || {}), name: 'Quick Convert', path: '/convert', includeCustomServers: false, includeSubLinks: false });
    const effTransports = optSub.domainsMode === 'direct' ? normalizeTransports(optSub.allowedTransports) : ['ws'];
    const parsedDirect = parseConfigSource(rawInput, 0, effTransports);
    const rawTunnelable = [...parsedDirect.tunnelable];
    let skippedCount = parsedDirect.skippedCount;
    let fetchedSubsCount = 0;
    let failedSubsCount = 0;

    const uniqueSubLinks = [...new Set(parsedDirect.subLinks)].slice(0, 15);
    if (uniqueSubLinks.length) {
        const overrideSpoof = cleanStr(options?.spoofUa) || null;
        const fetched = await Promise.all(uniqueSubLinks.map(async (subLink) => {
            try {
                const res = await fetchSublinkRaw(subLink, config, overrideSpoof, false, env, ctx, 2500);
                if (!res.ok) return null;
                persistSublinkMeta(res, subLink, env, ctx);
                return res.text;
            } catch { return null; }
        }));
        for (const body of fetched) {
            if (!body) { failedSubsCount++; continue; }
            fetchedSubsCount++;
            const subRes = parseConfigSource(body, 0, effTransports);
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
        const dupKey = makeServerDupKey(parsed, type);
        if (dedupe && seenServers.has(dupKey)) { dedupedCount++; continue; }
        seenServers.add(dupKey);
        tunnelable.push(item);
    }

    const { ipv4List, ipv6List, domainList, fnfCsValue, fnfFmValue } = resolveSubResources(config, optSub);
    const pickOriginHost = (p) => {
        const add = cleanStr(p.add), host = cleanStr(p.host) || cleanStr(p.sni);
        const isCfIp = /^(104\.(1[6-9]|2[0-9]|3[01])\.|172\.(6[4-9]|7[01])\.|162\.15[89]\.|188\.114\.|198\.41\.)/.test(add);
        if (add && (!host || (isIpOrCidr(add) && !isCfIp))) return add;
        return host || add;
    };
    const autoFlag = options?.autoFlag !== false;
    const originHosts = tunnelable.map(item => pickOriginHost(item.parsed));
    const pendingGeoSet = new Set();
    const geoBudget = Math.max(8, 38 - uniqueSubLinks.length);
    const geoMap = autoFlag && tunnelable.length ? await lookupGeoBatch(env, ctx, originHosts, config, geoBudget, pendingGeoSet) : {};

    const allVariants = [];
    const variantMeta = [];
    let counter = 1;
    for (const item of tunnelable) {
        const { parsed, type } = item;
        const originHost = pickOriginHost(parsed);
        const geo = geoMap[originHost.replace(/[\[\]]/g, '')] || null;
        const rawName = (type === 'vmess' ? parsed.ps : (parsed.name || parsed.password)) || '';
        const flagPrefix = (autoFlag && geo?.flag && !startsWithFlagEmoji(rawName)) ? `${geo.flag} ` : '';
        const finalBaseName = `${flagPrefix}${rawName}`.trim();
        if (type === 'vmess') parsed.ps = `⚡ [${counter}] ${finalBaseName}`;
        else parsed.name = `⚡ [${counter}] ${finalBaseName}`;

        const variants = await generateServerVariants(parsed, type, optSub, ipv4List, ipv6List, domainList, config, '', urlHostname, fnfCsValue, fnfFmValue);
        if (variants.length) {
            const srvIdx = counter;
            variants.forEach(v => { allVariants.push(v); variantMeta.push({ geo, originHost, serverIndex: srvIdx, baseName: rawName }); });
            counter++;
        }
    }

    const { isSingbox, hasDnsBlock, plainText } = formatVariantsOutput(allVariants, optSub);
    const plainAll = allVariants.length ? plainText : '';
    const items = allVariants.map((v, i) => {
        const uri = toStandardUri(v);
        const plain = isSingbox ? JSON.stringify(toSingboxOutbound(v, hasDnsBlock), null, 2) : uri;
        return { tag: v.tag, protocol: v.serverType, server: v.server, port: v.port, tls: v.tlsEnabled, plain, base64: Base64.encode(plain), uri, originHost: variantMeta[i].originHost, serverIndex: variantMeta[i].serverIndex, baseName: variantMeta[i].baseName, geo: variantMeta[i].geo };
    });

    return {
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
    };
}

// @edgerelay-module: src/ui/qr.js
const QR_ECC_L = [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
const QR_BLK_L = [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];

function qrRawModules(v) {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) {
        const n = Math.floor(v / 7) + 2;
        r -= (25 * n - 10) * n - 55;
        if (v >= 7) r -= 36;
    }
    return r;
}

function qrRsMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11D);
        z ^= ((y >>> i) & 1) * x;
    }
    return z;
}

function qrRsDivisor(deg) {
    const res = new Array(deg - 1).fill(0);
    res.push(1);
    let root = 1;
    for (let i = 0; i < deg; i++) {
        for (let j = 0; j < res.length; j++) {
            res[j] = qrRsMul(res[j], root);
            if (j + 1 < res.length) res[j] ^= res[j + 1];
        }
        root = qrRsMul(root, 0x02);
    }
    return res;
}

function qrRsRemainder(data, div) {
    const res = new Array(div.length).fill(0);
    for (let k = 0; k < data.length; k++) {
        const factor = data[k] ^ res.shift();
        res.push(0);
        for (let i = 0; i < div.length; i++) res[i] ^= qrRsMul(div[i], factor);
    }
    return res;
}

function qrPenalty(m, sz) {
    let score = 0;
    const pat = (h) => {
        const n = h[1];
        const ok = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n;
        return ((ok && h[0] >= n * 4 && h[6] >= n) ? 1 : 0) + ((ok && h[6] >= n * 4 && h[0] >= n) ? 1 : 0);
    };
    for (let dir = 0; dir < 2; dir++) {
        for (let a = 0; a < sz; a++) {
            let runC = false, runL = 0, hist = [0, 0, 0, 0, 0, 0, 0];
            for (let b = 0; b < sz; b++) {
                const c = dir ? m[b][a] : m[a][b];
                if (c === runC) {
                    runL++;
                    if (runL === 5) score += 3;
                    else if (runL > 5) score++;
                } else {
                    if (hist[0] === 0) runL += sz;
                    hist.pop(); hist.unshift(runL);
                    if (!runC) score += pat(hist) * 40;
                    runC = c; runL = 1;
                }
            }
            if (runC) { if (hist[0] === 0) runL += sz; hist.pop(); hist.unshift(runL); runL = 0; }
            runL += sz;
            if (hist[0] === 0) runL += sz;
            hist.pop(); hist.unshift(runL);
            score += pat(hist) * 40;
        }
    }
    let dark = 0;
    for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
            if (m[y][x]) dark++;
            if (x < sz - 1 && y < sz - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) score += 3;
        }
    }
    score += (Math.ceil(Math.abs(dark * 20 - sz * sz * 10) / (sz * sz)) - 1) * 10;
    return score;
}

function generateQrMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text || '')));
    let ver = 0, capBytes = 0;
    for (let v = 1; v <= 40; v++) {
        const dcw = Math.floor(qrRawModules(v) / 8) - QR_ECC_L[v] * QR_BLK_L[v];
        const needed = 4 + (v < 10 ? 8 : 16) + bytes.length * 8;
        if (needed <= dcw * 8) { ver = v; capBytes = dcw; break; }
    }
    if (!ver) throw new Error('Data too long for QR Code (max 2953 bytes)');

    const bb = [];
    const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1); };
    pushBits(4, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const capBits = capBytes * 8;
    pushBits(0, Math.min(4, capBits - bb.length));
    pushBits(0, (8 - (bb.length % 8)) % 8);
    for (let pad = 0xEC; bb.length < capBits; pad ^= 0xFD) pushBits(pad, 8);

    const dataCw = new Array(capBytes).fill(0);
    for (let i = 0; i < bb.length; i++) dataCw[i >>> 3] |= bb[i] << (7 - (i & 7));

    const numBlk = QR_BLK_L[ver], eccLen = QR_ECC_L[ver];
    const rawCw = Math.floor(qrRawModules(ver) / 8);
    const shortBlks = numBlk - (rawCw % numBlk), shortLen = Math.floor(rawCw / numBlk);
    const rsDiv = qrRsDivisor(eccLen), blocks = [];
    for (let i = 0, k = 0; i < numBlk; i++) {
        const d = dataCw.slice(k, k + shortLen - eccLen + (i < shortBlks ? 0 : 1));
        k += d.length;
        const ecc = qrRsRemainder(d, rsDiv);
        if (i < shortBlks) d.push(0);
        blocks.push(d.concat(ecc));
    }
    const allCw = [];
    for (let i = 0; i < blocks[0].length; i++) {
        for (let j = 0; j < numBlk; j++) {
            if (i !== shortLen - eccLen || j >= shortBlks) allCw.push(blocks[j][i]);
        }
    }

    const sz = ver * 4 + 17;
    const mod = Array.from({ length: sz }, () => new Array(sz).fill(false));
    const fn = Array.from({ length: sz }, () => new Array(sz).fill(false));
    const setFn = (x, y, dark) => { mod[y][x] = dark; fn[y][x] = true; };

    for (let i = 0; i < sz; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    [[3, 3], [sz - 4, 3], [3, sz - 4]].forEach(([cx, cy]) => {
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
            const x = cx + dx, y = cy + dy;
            if (x >= 0 && x < sz && y >= 0 && y < sz) {
                const dist = Math.max(Math.abs(dx), Math.abs(dy));
                setFn(x, y, dist !== 2 && dist !== 4);
            }
        }
    });
    if (ver >= 2) {
        const nAl = Math.floor(ver / 7) + 2;
        const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (nAl * 2 - 2)) * 2;
        const pos = [6];
        for (let p = sz - 7; pos.length < nAl; p -= step) pos.splice(1, 0, p);
        for (let i = 0; i < nAl; i++) for (let j = 0; j < nAl; j++) {
            if (!((i === 0 && j === 0) || (i === 0 && j === nAl - 1) || (i === nAl - 1 && j === 0))) {
                for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
                    setFn(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
                }
            }
        }
    }
    if (ver >= 7) {
        let rem = ver;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
        const vbits = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) {
            const c = ((vbits >>> i) & 1) !== 0, a = sz - 11 + (i % 3), b = Math.floor(i / 3);
            setFn(a, b, c); setFn(b, a, c);
        }
    }
    const drawFmt = (msk) => {
        const d = (1 << 3) | msk;
        let rem = d;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const bits = ((d << 10) | rem) ^ 0x5412;
        for (let i = 0; i <= 5; i++) setFn(8, i, ((bits >>> i) & 1) !== 0);
        setFn(8, 7, ((bits >>> 6) & 1) !== 0);
        setFn(8, 8, ((bits >>> 7) & 1) !== 0);
        setFn(7, 8, ((bits >>> 8) & 1) !== 0);
        for (let i = 9; i < 15; i++) setFn(14 - i, 8, ((bits >>> i) & 1) !== 0);
        for (let i = 0; i < 8; i++) setFn(sz - 1 - i, 8, ((bits >>> i) & 1) !== 0);
        for (let i = 8; i < 15; i++) setFn(8, sz - 15 + i, ((bits >>> i) & 1) !== 0);
        setFn(8, sz - 8, true);
    };
    drawFmt(0);

    let bitIdx = 0;
    for (let right = sz - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < sz; vert++) {
            for (let j = 0; j < 2; j++) {
                const x = right - j, y = ((right + 1) & 2) === 0 ? sz - 1 - vert : vert;
                if (!fn[y][x] && bitIdx < allCw.length * 8) {
                    mod[y][x] = ((allCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
                    bitIdx++;
                }
            }
        }
    }

    const applyMask = (msk) => {
        for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) {
            if (fn[y][x]) continue;
            let inv = false;
            if (msk === 0) inv = (x + y) % 2 === 0;
            else if (msk === 1) inv = y % 2 === 0;
            else if (msk === 2) inv = x % 3 === 0;
            else if (msk === 3) inv = (x + y) % 3 === 0;
            else if (msk === 4) inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
            else if (msk === 5) inv = (x * y) % 2 + (x * y) % 3 === 0;
            else if (msk === 6) inv = ((x * y) % 2 + (x * y) % 3) % 2 === 0;
            else inv = ((x + y) % 2 + (x * y) % 3) % 2 === 0;
            if (inv) mod[y][x] = !mod[y][x];
        }
    };
    let bestMask = 0, minPen = 1e9;
    for (let m = 0; m < 8; m++) {
        applyMask(m); drawFmt(m);
        const p = qrPenalty(mod, sz);
        if (p < minPen) { minPen = p; bestMask = m; }
        applyMask(m);
    }
    applyMask(bestMask);
    drawFmt(bestMask);
    return { size: sz, modules: mod };
}

function generateQrSvg(text) {
    const { size: sz, modules: mod } = generateQrMatrix(text);
    const b = 4, total = sz + b * 2;
    let path = '';
    for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) {
        if (mod[y][x]) path += 'M' + (x + b) + ',' + (y + b) + 'h1v1h-1z';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path d="' + path + '" fill="#0f172a"/></svg>';
}

// @edgerelay-module: src/telegram.js
const TG_API_BASE = 'https://api.telegram.org/bot';
const TG_STATE_TTL = 300;
const PNG_SIG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

let crc32Table = null;
function getCrc32Table() {
    if (crc32Table) return crc32Table;
    crc32Table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        crc32Table[i] = c >>> 0;
    }
    return crc32Table;
}

function pngCrc32(bytes) {
    const tbl = getCrc32Table();
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) crc = tbl[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    dv.setUint32(8 + data.length, pngCrc32(out.subarray(4, 8 + data.length)), false);
    return out;
}

function zlibStore(raw) {
    const maxBlk = 65535;
    const numBlk = Math.max(1, Math.ceil(raw.length / maxBlk));
    const out = new Uint8Array(2 + raw.length + numBlk * 5 + 4);
    out[0] = 0x78;
    out[1] = 0x01;
    let pos = 2;
    for (let off = 0; off < raw.length || off === 0; off += maxBlk) {
        const len = Math.min(maxBlk, raw.length - off);
        const isLast = (off + len) >= raw.length;
        out[pos++] = isLast ? 1 : 0;
        out[pos++] = len & 0xFF;
        out[pos++] = (len >> 8) & 0xFF;
        const nlen = (~len) & 0xFFFF;
        out[pos++] = nlen & 0xFF;
        out[pos++] = (nlen >> 8) & 0xFF;
        if (len > 0) {
            out.set(raw.subarray(off, off + len), pos);
            pos += len;
        }
        if (isLast) break;
    }
    let s1 = 1, s2 = 0;
    for (let i = 0; i < raw.length; i++) {
        s1 = (s1 + raw[i]) % 65521;
        s2 = (s2 + s1) % 65521;
    }
    new DataView(out.buffer).setUint32(pos, ((s2 << 16) | s1) >>> 0, false);
    return out;
}

function encodeQrPng(text) {
    const { size, modules } = generateQrMatrix(text);
    const border = 4;
    const grid = size + border * 2;
    const scale = Math.max(4, Math.min(10, Math.floor(320 / grid)));
    const width = grid * scale;
    const height = width;
    const rowBytes = Math.ceil(width / 8);
    const raw = new Uint8Array(height * (1 + rowBytes));

    for (let py = 0; py < height; py++) {
        const rowOff = py * (1 + rowBytes);
        const my = Math.floor(py / scale) - border;
        for (let px = 0; px < width; px++) {
            const mx = Math.floor(px / scale) - border;
            const isDark = mx >= 0 && mx < size && my >= 0 && my < size && modules[my][mx];
            if (!isDark) raw[rowOff + 1 + (px >> 3)] |= 1 << (7 - (px & 7));
        }
    }

    const ihdr = new Uint8Array(13);
    const idv = new DataView(ihdr.buffer);
    idv.setUint32(0, width, false);
    idv.setUint32(4, height, false);
    ihdr[8] = 1; // 1-bit grayscale
    const c1 = pngChunk('IHDR', ihdr);
    const c2 = pngChunk('IDAT', zlibStore(raw));
    const c3 = pngChunk('IEND', new Uint8Array(0));

    const png = new Uint8Array(PNG_SIG.length + c1.length + c2.length + c3.length);
    let p = 0;
    for (const part of [PNG_SIG, c1, c2, c3]) { png.set(part, p); p += part.length; }
    return png;
}

function tgEscapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function tgRandomSecret(len = 24) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const buf = new Uint8Array(len);
    crypto.getRandomValues(buf);
    let out = '';
    for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
    return out;
}

async function tgApi(token, method, payload = {}) {
    const resp = await fetchWithTimeout(`${TG_API_BASE}${token}/${method}`, 8000, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return resp.json().catch(() => ({ ok: false, description: `HTTP ${resp.status}` }));
}

async function tgApiMultipart(token, method, form) {
    const resp = await fetchWithTimeout(`${TG_API_BASE}${token}/${method}`, 10000, {
        method: 'POST',
        body: form
    });
    return resp.json().catch(() => ({ ok: false, description: `HTTP ${resp.status}` }));
}

const tgSend = (token, chatId, text, replyMarkup = null) => tgApi(token, 'sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {})
});

async function tgEdit(token, chatId, messageId, text, replyMarkup = null) {
    const res = await tgApi(token, 'editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {})
    });
    if (!res?.ok && /no text in the message|message to edit not found|can't be edited/i.test(res?.description || '')) {
        return tgSend(token, chatId, text, replyMarkup);
    }
    return res;
}

function tgConfirmView(text, confirmLabel, okCallback, cancelCallback) {
    return {
        text,
        kb: {
            inline_keyboard: [[
                { text: confirmLabel, callback_data: okCallback },
                { text: '✖ Cancel', callback_data: cancelCallback }
            ]]
        }
    };
}

const TG_GEN_MODE_ITEMS = [
    ['ip_tls', 'IPv4 TLS'], ['ip_notls', 'IPv4 No-TLS'],
    ['ipv6_tls', 'IPv6 TLS'], ['ipv6_notls', 'IPv6 No-TLS'],
    ['domain_tls', 'Domain TLS'], ['domain_notls', 'Domain No-TLS']
];
const TG_TRANSPORT_ITEMS = [['ws', 'WS'], ['httpupgrade', 'HTTPUpgrade'], ['xhttp', 'XHTTP'], ['grpc', 'gRPC'], ['tcp', 'TCP']];

const TG_DIAL_MODE_PRESETS = ['Decoy222.auto.chatgpt.com', 'oob.0', 'oob.0,0', 'ttl.10'];

function tgBuildDialModeView(curVal, setPrefix, custCb, backCb, title, isV6 = false) {
    const cur = cleanStr(curVal), low = cur.toLowerCase();
    const clearRow = isV6
        ? [{ text: `${!cur ? '✓ ' : ''}↺ Same as Default`, callback_data: `${setPrefix}off` }, { text: `${low === 'none' ? '✓ ' : ''}✖ Omit on IPv6`, callback_data: `${setPrefix}none` }]
        : [{ text: '✏️ Custom...', callback_data: custCb }, { text: '✖ Clear (None)', callback_data: `${setPrefix}off` }];
    const rows = [
        [{ text: `${cur === TG_DIAL_MODE_PRESETS[0] ? '✓ ' : ''}${TG_DIAL_MODE_PRESETS[0]}`, callback_data: `${setPrefix}${TG_DIAL_MODE_PRESETS[0]}` }],
        TG_DIAL_MODE_PRESETS.slice(1).map(p => ({ text: `${cur === p ? '✓ ' : ''}${p}`, callback_data: `${setPrefix}${p}` })),
        [{ text: `${low === 'original' ? '✓ ' : ''}🧬 Keep Original`, callback_data: `${setPrefix}original` }],
        clearRow,
        ...(isV6 ? [[{ text: '✏️ Custom...', callback_data: custCb }, { text: '« Back', callback_data: backCb }]] : [[{ text: '« Back', callback_data: backCb }]])
    ];
    const curLabel = !cur ? (isV6 ? 'Same as Default' : 'None (omitted)') : (low === 'none' ? 'Omit on IPv6' : cur);
    return {
        text:
            `<b>🎭 ${tgEscapeHtml(title)}</b>\n` +
            `Current: <code>${tgEscapeHtml(curLabel)}</code>\n\n` +
            `<i>Use <code>Decoy222.auto.chatgpt.com</code> for CDN/Worker (leave Final Mask empty) or <code>oob.0</code> for Cloudflare IPv6.</i>`,
        kb: { inline_keyboard: rows }
    };
}

function tgBuildToggleRows(items, activeSet, cbPrefix, cols = 2) {
    const rows = [];
    for (let i = 0; i < items.length; i += cols) {
        rows.push(items.slice(i, i + cols).map(([key, label]) => ({
            text: `${activeSet.has(key) ? '✅' : '⬜'} ${label}`,
            callback_data: `${cbPrefix}${key}`
        })));
    }
    return rows;
}

async function tgClearPromptMode(env, chatId) {
    const st = await tgGetState(env, chatId);
    if (st.mode) {
        delete st.mode;
        delete st.targetIdx;
        delete st.targetField;
        await tgSetState(env, chatId, st);
    }
}

function createTgCtx(cb, env, config) {
    const token = config.telegramBotToken;
    const chatId = String(cb.message?.chat?.id || '');
    const msgId = cb.message?.message_id;
    return {
        token, chatId, msgId, cbId: cb.id,
        send: (txt, kb = null) => tgSend(token, chatId, txt, kb),
        async done(txt = '', alert = false) { await tgAnswer(token, cb.id, txt, alert); return true; },
        async show(view, txt = '', alert = false) {
            await tgEdit(token, chatId, msgId, view.text, view.kb);
            await tgAnswer(token, cb.id, txt, alert);
            return true;
        },
        confirm(html, okLabel, okCb, cancelCb) {
            return this.show(tgConfirmView(html, okLabel, okCb, cancelCb));
        },
        async prompt(mode, html, cancelCb, extra = {}) {
            const st = await tgGetState(env, chatId);
            Object.assign(st, { mode, ...extra });
            await tgSetState(env, chatId, st);
            return this.show({ text: html, kb: { inline_keyboard: [[{ text: '✖ Cancel', callback_data: cancelCb }]] } });
        }
    };
}

const tgAnswer = (token, cbId, text = '', showAlert = false) => tgApi(token, 'answerCallbackQuery', {
    callback_query_id: cbId,
    ...(text ? { text } : {}),
    show_alert: showAlert
});

async function tgSendDocument(token, chatId, filename, content, mime, caption = '', replyMarkup = null) {
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('document', new Blob([content], { type: mime }), filename);
    if (caption) {
        form.append('caption', caption);
        form.append('parse_mode', 'HTML');
    }
    if (replyMarkup) form.append('reply_markup', JSON.stringify(replyMarkup));
    return tgApiMultipart(token, 'sendDocument', form);
}

async function tgSendPhoto(token, chatId, filename, pngBytes, caption = '', replyMarkup = null) {
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('photo', new Blob([pngBytes], { type: 'image/png' }), filename);
    if (caption) {
        form.append('caption', caption);
        form.append('parse_mode', 'HTML');
    }
    if (replyMarkup) form.append('reply_markup', JSON.stringify(replyMarkup));
    return tgApiMultipart(token, 'sendPhoto', form);
}

async function tgRegisterWebhook(token, webhookUrl, secretToken) {
    const res = await tgApi(token, 'setWebhook', {
        url: webhookUrl,
        ...(secretToken ? { secret_token: secretToken } : {}),
        allowed_updates: ['message', 'callback_query'],
        drop_pending_updates: true
    });
    if (res?.ok) {
        await Promise.all([
            tgApi(token, 'setMyCommands', {
                commands: [
                    { command: 'start', description: 'Open EdgeRelay Dashboard' },
                    { command: 'subs', description: 'Manage Subscriptions' },
                    { command: 'sources', description: 'Custom Servers & Sub Links' },
                    { command: 'network', description: 'IP Pool, Domains & Ports' },
                    { command: 'convert', description: 'Quick Convert WS Servers' },
                    { command: 'auth', description: 'Proxy Access Tokens' },
                    { command: 'tools', description: 'Cache, Snapshots & Updates' },
                    { command: 'cancel', description: 'Cancel current input prompt' }
                ]
            }).catch(() => {}),
            tgApi(token, 'setChatMenuButton', { menu_button: { type: 'commands' } }).catch(() => {})
        ]);
    }
    return res;
}

async function tgDeleteWebhook(token) {
    const res = await tgApi(token, 'deleteWebhook', { drop_pending_updates: true });
    await tgApi(token, 'setChatMenuButton', { menu_button: { type: 'default' } }).catch(() => {});
    return res;
}

async function tgFetchStatus(token) {
    const [me, hook] = await Promise.all([tgApi(token, 'getMe', {}), tgApi(token, 'getWebhookInfo', {})]);
    return {
        ok: !!(me?.ok && hook?.ok),
        bot: me?.ok ? { id: me.result.id, username: me.result.username, firstName: me.result.first_name } : null,
        webhook: hook?.ok ? {
            url: hook.result.url || '',
            pending: hook.result.pending_update_count || 0,
            lastError: hook.result.last_error_message || ''
        } : null,
        error: !me?.ok ? (me?.description || 'Invalid Bot Token') : (!hook?.ok ? (hook?.description || 'Webhook error') : '')
    };
}

async function tgGetState(env, chatId) {
    try {
        const raw = await env.KV.get(`tg_state:${chatId}`);
        return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
}

const tgSetState = (env, chatId, st) => env.KV.put(`tg_state:${chatId}`, JSON.stringify(st), { expirationTtl: TG_STATE_TTL });
const tgClearState = (env, chatId) => env.KV.delete(`tg_state:${chatId}`);

function tgBuildMainView(config, host) {
    const subs = config.subscriptions || [];
    const activeSubs = subs.filter(s => s.enabled !== false).length;
    const panelUrl = `https://${host}${normalizePath(config.adminPath, '/panel')}`;
    const text =
        `<b>⚡ EdgeRelay ${tgEscapeHtml(APP_VERSION)}</b>\n` +
        `───────────────────\n` +
        `📋 Subscriptions: <b>${activeSubs} / ${subs.length}</b> active\n` +
        `🔌 Sources: <b>${(config.customServers || []).length}</b> WS · <b>${(config.defaultSublink || []).length}</b> sub links\n` +
        `🌐 IP / Domain Pool: <b>${(config.ipList || []).length}</b>\n` +
        `🔐 Global Proxy Auth: <b>${config.enableProxyAuth ? 'ON' : 'OFF'}</b>\n\n` +
        `<i>Tip: Paste any WS link or subscription URL directly here for instant Quick Convert.</i>`;

    const kb = {
        inline_keyboard: [
            [{ text: '📋 Subscriptions', callback_data: 'subs:0' }, { text: '⚡ Quick Convert', callback_data: 'conv' }],
            [{ text: '🔌 Sources (WS & Links)', callback_data: 'src' }, { text: '🌐 Network & Pools', callback_data: 'net' }],
            [{ text: '🔐 Proxy Auth', callback_data: 'auth' }, { text: '🛠 Tools & Snapshots', callback_data: 'tools' }],
            [{ text: '🌐 Open Full Panel (Mini App)', web_app: { url: panelUrl } }]
        ]
    };
    return { text, kb };
}

function tgBuildSubsListView(config, page = 0) {
    const subs = config.subscriptions || [];
    if (!subs.length) {
        return {
            text: '<b>📋 Subscriptions</b>\n\nNo subscription profiles configured yet.',
            kb: { inline_keyboard: [[{ text: '➕ Create Subscription', callback_data: 'sub_new' }], [{ text: '🏠 Menu', callback_data: 'menu' }]] }
        };
    }
    const totalPages = Math.max(1, Math.ceil(subs.length / TG_PAGE_SIZE));
    const p = Math.max(0, Math.min(page, totalPages - 1));
    const slice = subs.slice(p * TG_PAGE_SIZE, (p + 1) * TG_PAGE_SIZE);
    const rows = slice.map((s, i) => {
        const idx = p * TG_PAGE_SIZE + i;
        const cTag = s.coreType === 'auto' ? 'Auto' : (s.coreType === 'xray' ? 'Xray' : 'SB');
        return [{
            text: `${s.enabled !== false ? '✅' : '⛔'} ${tgShort(s.name, 24)} (${cTag} · ${s.path})`,
            callback_data: `sub:${idx}`
        }];
    });
    rows.push(...tgPagerRow(p, totalPages, 'subs'));
    rows.push([{ text: '➕ Create Subscription', callback_data: 'sub_new' }, { text: '🏠 Menu', callback_data: 'menu' }]);
    return { text: `<b>📋 Subscriptions (${subs.length})</b>\nSelect a profile to manage, export, or generate QR:`, kb: { inline_keyboard: rows } };
}

function tgBuildSubDetailView(config, idx, host) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const page = Math.floor(idx / TG_PAGE_SIZE);
    const fullUrl = `https://${host}${sub.path}${sub.name ? '#' + encodeURIComponent(sub.name) : ''}`;
    const status = sub.enabled !== false ? '✅ Enabled' : '⛔ Disabled';
    const isFnf = sub.fragmentMode === 'fnf';
    const { linkedTok, effectiveExpiresAt, expired } = resolveSubscriptionExpiry(sub, config);
    const expStr = effectiveExpiresAt ? (expired ? '⛔ Expired' : `⏳ ${tgFormatExpiryShort(effectiveExpiresAt)}`) : '∞ Unlimited';
    const routeStr = `IP=${sub.ipPoolMode} · Dom=${sub.domainsMode === 'direct' ? 'Direct' : sub.domainsMode} · Port=${sub.portsMode}`;
    const tokStr = sub.proxyAuthMode === 'token' ? (linkedTok ? linkedTok.name : 'Missing') : (sub.proxyAuthMode || 'inherit');
    const text =
        `<b>📋 ${tgEscapeHtml(sub.name)}</b>\n` +
        `Status: <b>${status}</b> · Expiry: <b>${expStr}</b>\n` +
        `Core: <b>${sub.coreType === 'auto' ? 'Auto (Client UA)' : (sub.coreType === 'xray' ? 'Xray (URIs)' : 'Sing-box (JSON)')}</b> · Format: <b>${sub.coreType === 'auto' ? 'Adaptive' : sub.outputFormat}</b>\n` +
        `Pools: <code>${routeStr}</code>\n` +
        `Auth: <b>${tgEscapeHtml(tokStr)}</b> · Method: <b>${tgEscapeHtml(sub.fragmentMode || 'none')}</b>\n\n` +
        `🔗 <b>Subscription URL:</b>\n<code>${tgEscapeHtml(fullUrl)}</code>`;

    const kb = {
        inline_keyboard: [
            [
                { text: sub.enabled !== false ? '⛔ Disable' : '✅ Enable', callback_data: `subtog:${idx}` },
                { text: '📱 Send QR', callback_data: `subqr:${idx}` }
            ],
            [
                { text: '⚙️ Edit All Settings', callback_data: `se:${idx}` }
            ],
            [
                { text: '📄 Send File', callback_data: `subfile:${idx}` },
                { text: '⚡ Use for Convert', callback_data: `conv_set:${sub.id}` }
            ],
            [
                { text: sub.coreType === 'auto' ? '🔄 Core: Auto' : (isFnf ? '🔄 Core: Xray (F&F)' : `🔄 Core: ${sub.coreType === 'xray' ? 'Xray' : 'Sing-box'}`), callback_data: `subcore:${idx}` },
                { text: `📦 Format: ${sub.outputFormat === 'base64' ? 'Base64' : 'Plain'}`, callback_data: `subfmt:${idx}` }
            ],
            [
                { text: '📑 Duplicate', callback_data: `subdup:${idx}` },
                { text: '🗑 Delete', callback_data: `subdel:${idx}` }
            ],
            [{ text: '« Subscriptions', callback_data: `subs:${page}` }, { text: '🏠 Menu', callback_data: 'menu' }]
        ]
    };
    return { text, kb };
}

function tgGetConvertPrefs(config) {
    return { ...DEFAULT_TG_CONVERT_PREFS, ...(config.telegramConvertPrefs || {}) };
}

function tgFormatExpiryShort(expiresAt) {
    if (!expiresAt || expiresAt <= 0) return 'Unlimited';
    const diff = expiresAt - Date.now();
    if (diff <= 0) return 'Expired';
    if (diff < 86400000) return `${Math.ceil(diff / 3600000)}h left`;
    return `${Math.ceil(diff / 86400000)}d left`;
}

function tgResolveConvertOptions(config, forceAutoFlag = null) {
    const prefs = tgGetConvertPrefs(config);
    const presetSub = prefs.presetSubId ? (config.subscriptions || []).find(s => s.id === prefs.presetSubId) : null;
    const autoFlag = forceAutoFlag !== null ? forceAutoFlag : (prefs.autoFlag !== false);
    const spoofUa = cleanStr(prefs.spoofUa);
    const tokOverride = prefs.proxyAuthMode === 'token' && prefs.proxyTokenId
        ? { proxyAuthMode: 'token', proxyTokenId: prefs.proxyTokenId }
        : (prefs.proxyAuthMode && prefs.proxyAuthMode !== 'inherit' ? { proxyAuthMode: prefs.proxyAuthMode, proxyTokenId: '' } : {});
    if (presetSub) {
        const effCore = presetSub.coreType === 'auto'
            ? (presetSub.fragmentMode === 'fnf' ? 'xray' : (presetSub.autoFallback === 'singbox' ? 'singbox' : 'xray'))
            : presetSub.coreType;
        return {
            presetSub,
            prefs,
            options: { ...presetSub, coreType: effCore, ...tokOverride, spoofUa, autoFlag, dedupe: prefs.dedupe !== false, outputFormat: prefs.outputFormat || presetSub.outputFormat || 'plain' }
        };
    }
    const isFnf = prefs.fragmentMode === 'fnf';
    return {
        presetSub: null,
        prefs,
        options: {
            coreType: isFnf ? 'xray' : prefs.coreType,
            outputFormat: prefs.outputFormat,
            fragmentMode: prefs.fragmentMode,
            fnfCsId: isFnf ? (config.csPresets?.[0]?.id || '') : '',
            fnfFmId: isFnf ? (config.fmPresets?.[0]?.id || '') : '',
            dialMode: cleanStr(prefs.dialMode),
            dialModeV6: cleanStr(prefs.dialModeV6),
            fpMode: isFnf ? 'unsafe' : 'random_list',
            genModes: prefs.genModes?.length ? prefs.genModes : ['ip_tls'],
            allowedTransports: normalizeTransports(prefs.allowedTransports),
            ipPoolMode: prefs.ipPoolMode || 'global',
            domainsMode: prefs.domainsMode || 'global',
            portsMode: prefs.portsMode || 'global',
            proxyAuthMode: prefs.proxyAuthMode || 'inherit',
            proxyTokenId: prefs.proxyTokenId || '',
            spoofUa,
            autoFlag,
            dedupe: prefs.dedupe !== false,
            allowInsecure: prefs.allowInsecure !== false,
            randomizeSniPrefix: prefs.randomizeSniPrefix !== false,
            randomizeHeaders: prefs.randomizeHeaders !== false
        }
    };
}

function tgBuildConvertView(config, hasLast = false) {
    const { presetSub, prefs, options } = tgResolveConvertOptions(config);
    const presetTag = presetSub ? (presetSub.coreType === 'auto' ? 'Auto' : (presetSub.coreType === 'xray' ? 'Xray' : 'Sing-box')) : '';
    const modeName = presetSub
        ? `Sub Preset: ${presetSub.name} (${presetTag})`
        : `Custom (${options.coreType === 'xray' ? 'Xray' : 'Sing-box'} · ${options.fragmentMode})`;
    const tokObj = options.proxyAuthMode === 'token' ? (config.proxyTokens || []).find(t => t.id === options.proxyTokenId) : null;
    const tokName = options.domainsMode === 'direct' ? 'N/A (Direct)' : (tokObj ? `${tokObj.name} (${tgFormatExpiryShort(tokObj.expiresAt)})` : (options.proxyAuthMode || 'inherit'));
    const poolSummary = `IP=${options.ipPoolMode || 'global'} · Dom=${options.domainsMode === 'direct' ? 'Direct' : (options.domainsMode || 'global')} · Port=${options.portsMode || 'global'}`;
    const globSpoof = resolveSpoofUa(config.defaultSublinkSpoof);
    const spLabel = prefs.spoofUa === '__none__' ? 'Disabled' : (prefs.spoofUa ? resolveSpoofUa(prefs.spoofUa) : `Inherit (${globSpoof || 'None'})`);
    const text =
        `<b>⚡ Quick Convert (Saved)</b>\n` +
        `───────────────────\n` +
        `📌 Mode: <b>${tgEscapeHtml(modeName)}</b>\n` +
        `🌐 Pools: <code>${poolSummary}</code>\n` +
        `🔑 Token: <b>${tgEscapeHtml(tokName)}</b>\n` +
        `🎭 Sub Spoof: <code>${tgEscapeHtml(spLabel)}</code>\n` +
        `📦 Output: <b>${prefs.outputFormat === 'base64' ? 'Base64' : 'Plain'}</b> · ` +
        `🚩 Flag: <b>${prefs.autoFlag ? 'ON' : 'OFF'}</b> · ` +
        `🧹 Dedupe: <b>${prefs.dedupe ? 'ON' : 'OFF'}</b>\n\n` +
        `<i>Saved permanently — paste any link, subscription URL, Base64, or JSON anywhere in chat to convert instantly!</i>`;

    const rows = [
        ...(hasLast ? [[{ text: '🔄 Re-convert Last Input', callback_data: 'conv_rerun' }]] : []),
        [{ text: '📌 Select Preset', callback_data: 'conv_presets' }, { text: '⚙️ Custom Settings', callback_data: 'conv_cfg' }],
        [{ text: '🔑 Proxy Token', callback_data: 'conv_tok' }, { text: '🎭 Input Spoof UA', callback_data: 'conv_spoof' }],
        [
            { text: `📦 Output: ${prefs.outputFormat === 'base64' ? 'Base64' : 'Plain'}`, callback_data: 'conv_t:outputFormat' },
            { text: `🚩 Auto Flag: ${prefs.autoFlag ? 'ON' : 'OFF'}`, callback_data: 'conv_t:autoFlag' }
        ],
        [
            { text: `🧹 Dedupe: ${prefs.dedupe ? 'ON' : 'OFF'}`, callback_data: 'conv_t:dedupe' },
            { text: '🏠 Menu', callback_data: 'menu' }
        ]
    ];
    return { text, kb: { inline_keyboard: rows } };
}

function tgBuildConvertTokenView(config) {
    const prefs = tgGetConvertPrefs(config);
    const tokens = config.proxyTokens || [];
    const rows = [[
        { text: `${prefs.proxyAuthMode === 'inherit' ? '✓ ' : ''}Default (Global)`, callback_data: 'conv_tokset:inherit' },
        { text: `${prefs.proxyAuthMode === 'disabled' ? '✓ ' : ''}Open (No Token)`, callback_data: 'conv_tokset:disabled' }
    ]];
    tokens.slice(0, 10).forEach((t, i) => {
        const active = prefs.proxyAuthMode === 'token' && prefs.proxyTokenId === t.id;
        rows.push([{ text: `${active ? '✓ ' : ''}🔑 ${tgShort(t.name, 22)} (${t.enabled === false ? 'Off' : tgFormatExpiryShort(t.expiresAt)})`, callback_data: `conv_tokset:t:${i}` }]);
    });
    rows.push([{ text: '➕ New Timed Token', callback_data: 'tok_new' }, { text: '« Quick Convert', callback_data: 'conv' }]);
    return { text: '<b>🔑 Quick Convert — Proxy Token</b>\nSign converted WS servers with a time-limited or revocable token:', kb: { inline_keyboard: rows } };
}

function tgBuildConvertPresetsView(config) {
    const prefs = tgGetConvertPrefs(config);
    const subs = config.subscriptions || [];
    const rows = [[{ text: `${!prefs.presetSubId ? '✓ ' : ''}⚙️ Custom Settings`, callback_data: 'conv_set:custom' }]];
    subs.slice(0, 10).forEach(s => {
        const cTag = s.coreType === 'auto' ? 'Auto' : (s.coreType === 'xray' ? 'Xray' : 'SB');
        rows.push([{ text: `${prefs.presetSubId === s.id ? '✓ ' : ''}📋 ${tgShort(s.name, 26)} (${cTag})`, callback_data: `conv_set:${s.id}` }]);
    });
    rows.push([{ text: '« Quick Convert', callback_data: 'conv' }, { text: '🏠 Menu', callback_data: 'menu' }]);
    return { text: '<b>📌 Quick Convert Preset</b>\nChoose a saved preset (persists across sessions):', kb: { inline_keyboard: rows } };
}

function tgBuildConvertSettingsView(config, hasLast = false) {
    const p = tgGetConvertPrefs(config);
    const fragLabel = { none: 'None', tls_fragment: 'TLS Frag', tls_record_fragment: 'Rec Frag', fnf: 'F&F' }[p.fragmentMode] || 'None';
    const text =
        `<b>⚙️ Quick Convert — Custom Settings</b>\n` +
        (p.presetSubId ? `<i>Note: Changing any setting below switches mode from Sub Preset to Custom Settings.</i>\n\n` : '\n') +
        `Core: <b>${p.coreType === 'xray' ? 'Xray (URIs)' : 'Sing-box (JSON)'}</b>\n` +
        `Method: <b>${fragLabel}</b> · Dial: <code>${tgEscapeHtml(p.dialMode || 'None')}</code>${p.dialModeV6 ? ` · v6: <code>${tgEscapeHtml(p.dialModeV6)}</code>` : ''}\nModes: <code>${tgEscapeHtml((p.genModes || []).join(', '))}</code>`;

    const rows = [
        ...(hasLast ? [[{ text: '🔄 Re-convert Last Input', callback_data: 'conv_rerun' }]] : []),
        [
            { text: `IP: ${p.ipPoolMode === 'direct' ? 'Orig' : 'Pool'}`, callback_data: 'conv_t:ipPoolMode' },
            { text: `Dom: ${p.domainsMode === 'direct' ? 'Direct' : 'Relay'}`, callback_data: 'conv_t:domainsMode' },
            { text: `Port: ${p.portsMode === 'direct' ? 'Orig' : 'Pool'}`, callback_data: 'conv_t:portsMode' }
        ],
        [
            { text: `Core: ${p.coreType === 'xray' ? 'Xray' : 'Sing-box'}`, callback_data: 'conv_t:coreType' },
            { text: `Method: ${fragLabel}`, callback_data: 'conv_t:fragmentMode' }
        ],
        [
            { text: `🎛 Modes (${(p.genModes || []).length})`, callback_data: 'conv_modes' },
            { text: `🔌 Tr (${normalizeTransports(p.allowedTransports).length})`, callback_data: 'conv_trs' },
            { text: `📦 ${p.outputFormat === 'base64' ? 'Base64' : 'Plain'}`, callback_data: 'conv_t:outputFormat' }
        ],
        [
            { text: `🚩 Flag: ${p.autoFlag ? 'ON' : 'OFF'}`, callback_data: 'conv_t:autoFlag' },
            { text: `🧹 Dedupe: ${p.dedupe ? 'ON' : 'OFF'}`, callback_data: 'conv_t:dedupe' }
        ],
        [
            { text: `Insecure: ${p.allowInsecure ? 'ON' : 'OFF'}`, callback_data: 'conv_t:allowInsecure' },
            { text: `Rand SNI: ${p.randomizeSniPrefix ? 'ON' : 'OFF'}`, callback_data: 'conv_t:randomizeSniPrefix' }
        ],
        [
            { text: `DPI Headers: ${p.randomizeHeaders ? 'ON' : 'OFF'}`, callback_data: 'conv_t:randomizeHeaders' },
            { text: '↺ Reset Default', callback_data: 'conv_reset' }
        ],
        [{ text: `🎭 Dial: ${tgShort(p.dialMode || 'None', 12)}`, callback_data: 'conv_dm' }, { text: `🎭 v6: ${tgShort(p.dialModeV6 || 'Same', 12)}`, callback_data: 'conv_dm6' }],
        [{ text: '« Quick Convert', callback_data: 'conv' }, { text: '🏠 Menu', callback_data: 'menu' }]
    ];
    return { text, kb: { inline_keyboard: rows } };
}

function tgBuildConvertModesView(config) {
    const active = new Set(tgGetConvertPrefs(config).genModes || []);
    const rows = tgBuildToggleRows(TG_GEN_MODE_ITEMS, active, 'conv_m:', 2);
    rows.push([{ text: '« Settings', callback_data: 'conv_cfg' }, { text: '« Quick Convert', callback_data: 'conv' }]);
    return { text: '<b>🎛 Quick Convert — Generation Modes</b>\nTap to toggle output variants:', kb: { inline_keyboard: rows } };
}

function tgBuildConvertTransportsView(config) {
    const active = new Set(normalizeTransports(tgGetConvertPrefs(config).allowedTransports));
    const rows = tgBuildToggleRows(TG_TRANSPORT_ITEMS, active, 'conv_tr:', 2);
    rows.push([{ text: '« Settings', callback_data: 'conv_cfg' }, { text: '« Quick Convert', callback_data: 'conv' }]);
    return { text: '<b>🔌 Quick Convert — Allowed Transports</b>\n<i>Non-WS transports require Domains = Direct.</i>', kb: { inline_keyboard: rows } };
}

function tgBuildAuthView(config) {
    const tokens = config.proxyTokens || [];
    const now = Date.now();
    const active = tokens.filter(t => t.enabled !== false && !(t.expiresAt > 0 && now > t.expiresAt)).length;
    const expired = tokens.filter(t => t.expiresAt > 0 && now > t.expiresAt).length;
    const defTok = tokens.find(t => t.id === config.defaultProxyTokenId) || tokens[0] || null;
    const text =
        `<b>🔐 Proxy Tokens &amp; Auth</b>\n` +
        `───────────────────\n` +
        `Require Token (Global): <b>${config.enableProxyAuth ? 'ON (Required)' : 'OFF (Open)'}</b>\n` +
        `★ Default Token: <b>${defTok ? tgEscapeHtml(defTok.name) : '(none)'}</b>\n` +
        `🔑 Managed Tokens: <b>${tokens.length}</b> (${active} active · ${expired} expired)\n\n` +
        `<i>All tokens (including the Default Global token) are managed centrally below.</i>`;

    const rows = [
        [{ text: config.enableProxyAuth ? '🔓 Disable Global Requirement' : '🔒 Require Proxy Token Globally', callback_data: 'auth_tog' }],
        [
            { text: `🔑 Token Manager (${tokens.length})`, callback_data: 'toks:all:0' },
            { text: '➕ New Timed Token', callback_data: 'tok_new' }
        ],
        [{ text: '🏠 Menu', callback_data: 'menu' }]
    ];
    return { text, kb: { inline_keyboard: rows } };
}

function tgBuildTokensListView(config, filter = 'all', page = 0) {
    const tokens = config.proxyTokens || [];
    const now = Date.now();
    const indexed = tokens.map((t, idx) => {
        const isDis = t.enabled === false;
        const isExp = t.expiresAt > 0 && now > t.expiresAt;
        return { t, idx, kind: isDis ? 'dis' : (isExp ? 'exp' : 'act') };
    });
    const filtered = filter === 'all' ? indexed : indexed.filter(x => x.kind === filter);
    const totalPages = Math.max(1, Math.ceil(filtered.length / TG_PAGE_SIZE));
    const p = Math.max(0, Math.min(page, totalPages - 1));
    const slice = filtered.slice(p * TG_PAGE_SIZE, (p + 1) * TG_PAGE_SIZE);

    const rows = [[
        { text: `${filter === 'all' ? '• ' : ''}All`, callback_data: 'toks:all:0' },
        { text: `${filter === 'act' ? '• ' : ''}Active`, callback_data: 'toks:act:0' },
        { text: `${filter === 'exp' ? '• ' : ''}Expired`, callback_data: 'toks:exp:0' },
        { text: `${filter === 'dis' ? '• ' : ''}Off`, callback_data: 'toks:dis:0' }
    ]];
    slice.forEach(({ t, idx, kind }) => {
        const ico = kind === 'dis' ? '⛔' : (kind === 'exp' ? '⌛' : '✅');
        rows.push([{ text: `${ico} ${tgShort(t.name, 22)} · ${tgFormatExpiryShort(t.expiresAt)}`, callback_data: `tok_v:${idx}` }]);
    });
    rows.push(...tgPagerRow(p, totalPages, `toks:${filter}`));
    rows.push([{ text: '➕ New Token', callback_data: 'tok_new' }, { text: '« Auth', callback_data: 'auth' }]);
    return {
        text: `<b>🔑 Proxy Token Manager (${filtered.length} / ${tokens.length})</b>\n${filtered.length ? 'Tap a token to extend, toggle, set IP limit, rotate, or delete:' : 'No tokens in this filter.'}`,
        kb: { inline_keyboard: rows }
    };
}

function tgBuildTokenDetailView(config, idx) {
    const t = (config.proxyTokens || [])[idx];
    if (!t) return tgBuildTokensListView(config, 'all', 0);
    const isDef = config.defaultProxyTokenId === t.id;
    const usedSubs = (config.subscriptions || []).filter(s => s.proxyAuthMode === 'token' && s.proxyTokenId === t.id).map(s => s.name);
    const expDate = t.expiresAt ? new Date(t.expiresAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'Never (Unlimited)';
    const text =
        `<b>🔑 ${tgEscapeHtml(t.name)}${isDef ? ' ★ Default' : ''}</b>\n` +
        `Status: <b>${t.enabled === false ? '⛔ Disabled' : '✅ Enabled'}</b> · <b>${tgFormatExpiryShort(t.expiresAt)}</b>\n` +
        `Expires: <code>${expDate}</code>\n` +
        `Soft Max IPs: <b>${t.maxIps > 0 ? t.maxIps + ' (RAM per-edge)' : 'Unlimited'}</b>\n` +
        `Secret: <code>${tgEscapeHtml(t.token.slice(0, 6) + '…' + t.token.slice(-4))}</code>\n` +
        `Used by Subs: <b>${usedSubs.length ? tgEscapeHtml(usedSubs.join(', ')) : 'Quick Convert / Unassigned'}</b>`;

    return {
        text,
        kb: {
            inline_keyboard: [
                [{ text: '+7d', callback_data: `tok_ext:${idx}:7` }, { text: '+30d', callback_data: `tok_ext:${idx}:30` }, { text: '+90d', callback_data: `tok_ext:${idx}:90` }, { text: '∞', callback_data: `tok_ext:${idx}:0` }],
                [
                    { text: t.enabled === false ? '✅ Enable' : '⛔ Disable', callback_data: `tok_tog:${idx}` },
                    { text: `👥 Max IPs: ${t.maxIps || '∞'}`, callback_data: `tok_ip:${idx}` }
                ],
                [
                    { text: isDef ? '★ Default Token' : '☆ Set as Default', callback_data: `tok_def:${idx}` },
                    { text: '🔄 Rotate Secret', callback_data: `tok_rot:${idx}` }
                ],
                [{ text: '🗑 Delete', callback_data: `tok_del:${idx}` }, { text: '« Tokens', callback_data: 'toks:all:0' }]
            ]
        }
    };
}

function tgBuildToolsView(config) {
    return {
        text:
            `<b>🛠 Tools, Snapshots &amp; Maintenance</b>\n` +
            `Fallback Website: <code>${tgEscapeHtml(config?.defaultWebsite || 'https://www.w3schools.com')}</code>\n\n` +
            `Select an action:`,
        kb: {
            inline_keyboard: [
                [{ text: '🧹 Clear Sub Cache', callback_data: 'clear_sub' }, { text: '🗺 Clear Geo Cache', callback_data: 'clear_geo' }],
                [{ text: '🗂 KV Snapshots', callback_data: 'snaps' }, { text: '📤 Export Backup JSON', callback_data: 'backup' }],
                [{ text: '🌐 Fallback Website', callback_data: 'edit_web' }, { text: '🔄 Check Updates', callback_data: 'check_upd' }],
                [{ text: '🏠 Menu', callback_data: 'menu' }]
            ]
        }
    };
}

async function tgReadSnapshots(env) {
    try {
        const raw = await env.KV.get('edgerelay_backups');
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch { return []; }
}

async function tgBuildSnapshotsView(env) {
    const list = await tgReadSnapshots(env);
    const rows = list.slice(0, 8).map((bk, idx) => [
        { text: `♻️ ${tgShort(bk.name || 'Snapshot', 24)}`, callback_data: `snap_res:${idx}` },
        { text: '🗑', callback_data: `snap_del:${idx}` }
    ]);
    rows.push([{ text: '➕ Create Snapshot Now', callback_data: 'snap_new' }]);
    rows.push([{ text: '« Tools', callback_data: 'tools' }, { text: '🏠 Menu', callback_data: 'menu' }]);
    return {
        text: `<b>🗂 KV Snapshots (${list.length} / 10)</b>\n${list.length ? 'Tap a snapshot to restore it, or create a new backup:' : 'No KV snapshots saved yet.'}`,
        kb: { inline_keyboard: rows }
    };
}

function looksLikeConvertInput(text) {
    const t = cleanStr(text);
    if (!t || t.startsWith('/')) return false;
    if (/(vless|vmess|trojan|https?):\/\//i.test(t)) return true;
    if (t.startsWith('{') || t.startsWith('[')) return true;
    return !t.includes(' ') && /^[A-Za-z0-9+/\-_]{28,}={0,2}$/.test(t);
}

async function tgRunConvertAndReply(token, chatId, rawInput, env, ctx, config, host, forceAutoFlag = null) {
    const { presetSub, prefs, options } = tgResolveConvertOptions(config, forceAutoFlag);
    const res = await runQuickConvertPipeline(rawInput, options, env, ctx, config, host);

    if (!res.convertedCount) {
        const notes = [];
        if (res.failedSubsCount) notes.push(`${res.failedSubsCount} sub fetch failed`);
        if (res.skippedCount) notes.push(`${res.skippedCount} skipped`);
        const hint = (res.failedSubsCount || res.fetchedSubsCount) ? '\n<i>Tip: Try changing 🎭 Input Spoof UA or Allowed Transports.</i>' : '';
        return tgSend(token, chatId, `ℹ️ No matching servers found${notes.length ? ` (${notes.join(' · ')})` : ''}.${hint}`, {
            inline_keyboard: [[{ text: '🎭 Input Spoof UA', callback_data: 'conv_spoof' }, { text: '⚙️ Convert Settings', callback_data: 'conv' }], [{ text: '🏠 Menu', callback_data: 'menu' }]]
        });
    }

    const uniqueServers = [];
    const seenSrvIdx = new Set();
    for (const it of res.items) {
        if (seenSrvIdx.has(it.serverIndex)) continue;
        seenSrvIdx.add(it.serverIndex);
        uniqueServers.push({
            host: it.originHost || '',
            name: it.baseName || '',
            ip: it.geo?.ip || '',
            flag: it.geo?.flag || '',
            cc: it.geo?.countryCode || '',
            country: it.geo?.countryName || ''
        });
        if (uniqueServers.length >= 40) break;
    }

    const lastPayload = {
        rawInput: String(rawInput).slice(0, 12000),
        plainAll: res.plainAll.slice(0, 60000),
        base64All: res.base64All.slice(0, 80000),
        coreType: res.coreType,
        firstUri: res.items[0]?.uri || '',
        firstTag: res.items[0]?.tag || '',
        geoItems: uniqueServers
    };
    ctx.waitUntil(env.KV.put(`tg_last_conv:${chatId}`, JSON.stringify(lastPayload), { expirationTtl: 1800 }));

    const isBase64 = prefs.outputFormat === 'base64';
    const outText = isBase64 ? res.base64All : res.plainAll;
    const sendInline = (res.coreType === 'xray' || isBase64) && outText.length <= 3200;
    const parts = [`<b>⚡ Converted ${res.convertedCount}</b> from ${res.tunnelableCount} WS server(s)`];
    if (res.fetchedSubsCount) parts.push(`${res.fetchedSubsCount} sub(s) fetched`);
    if (res.failedSubsCount) parts.push(`${res.failedSubsCount} sub(s) failed`);
    if (res.dedupedCount) parts.push(`${res.dedupedCount} dup(s) removed`);
    if (res.skippedCount) parts.push(`${res.skippedCount} skipped`);
    const summary = parts.join(' · ') +
        `\nCore: <b>${res.coreType === 'xray' ? 'Xray' : 'Sing-box'}</b>` +
        (presetSub ? ` (${tgEscapeHtml(presetSub.name)})` : ' (Custom)') +
        ` · <b>${options.domainsMode === 'direct' ? 'Direct' : 'Relay'}</b> · <b>${isBase64 ? 'Base64' : 'Plain'}</b>`;

    const row1 = [];
    if (sendInline) row1.push({ text: '📄 Send File', callback_data: 'conv_file' });
    if (!isBase64) row1.push({ text: '📦 Base64', callback_data: 'conv_b64' });
    else row1.push({ text: '📄 Plain File', callback_data: 'conv_file' });
    const row2 = [{ text: `🌍 Server GeoIP (${uniqueServers.length})`, callback_data: 'conv_geo' }];
    if (!options.autoFlag) row2.push({ text: '🚩 Re-run + Flag', callback_data: 'conv_reflag' });
    else if (res.items.length === 1 && res.items[0]?.uri) row2.push({ text: '📱 Send QR', callback_data: 'conv_qr' });

    const rows = [];
    if (row1.length) rows.push(row1);
    rows.push(row2);
    rows.push([{ text: '⚙️ Convert Settings', callback_data: 'conv_open' }, { text: '🏠 Menu', callback_data: 'menu_open' }]);
    const kb = { inline_keyboard: rows };

    if (sendInline) {
        return tgSend(token, chatId, `${summary}\n\n<pre>${tgEscapeHtml(outText)}</pre>`, kb);
    }
    const ext = (!isBase64 && res.coreType === 'singbox') ? 'json' : 'txt';
    const mime = (!isBase64 && res.coreType === 'singbox') ? 'application/json' : 'text/plain';
    return tgSendDocument(token, chatId, `edgerelay-converted.${ext}`, outText, mime, summary, kb);
}

async function handleTelegramCallback(cb, env, ctx, config, url) {
    const t = createTgCtx(cb, env, config);
    const { token, chatId } = t;
    const data = String(cb.data || '');
    const host = url.host;

    if (['menu', 'subs', 'src', 'net', 'conv', 'auth', 'tools', 'snaps'].includes(data) || data.startsWith('subs:')) {
        await tgClearPromptMode(env, chatId).catch(() => {});
    }
    if (await handleManageCallback(cb, env, ctx, config, t)) return;
    if (await handleSubEditorCallback(cb, env, config, t)) return;

    if (data === 'menu' || data === 'menu_open') {
        await tgClearState(env, chatId).catch(() => {});
        const v = tgBuildMainView(config, host);
        if (data === 'menu_open') { await t.send(v.text, v.kb); return t.done(); }
        return t.show(v);
    }
    if (data === 'subs' || data.startsWith('subs:')) {
        return t.show(tgBuildSubsListView(config, data.startsWith('subs:') ? (parseInt(data.slice(5), 10) || 0) : 0));
    }
    if (data.startsWith('sub:')) return t.show(tgBuildSubDetailView(config, parseInt(data.slice(4), 10), host));
    if (data.startsWith('subtog:') || data.startsWith('subcore:') || data.startsWith('subfmt:') || data.startsWith('subdup:') || data.startsWith('subdel:') || data.startsWith('subdelok:') || data.startsWith('subfile:') || data.startsWith('subqr:')) {
        const [cmd, idxStr] = data.split(':');
        const idx = parseInt(idxStr, 10);
        const sub = (config.subscriptions || [])[idx];
        if (!sub) return t.done('Subscription not found', true);

        if (cmd === 'subtog') {
            sub.enabled = sub.enabled === false;
            return t.show(tgBuildSubDetailView(await saveConfig(env, config), idx, host), sub.enabled ? 'Enabled!' : 'Disabled!');
        }
        if (cmd === 'subcore') {
            const ord = sub.fragmentMode === 'fnf' ? ['xray', 'auto'] : ['singbox', 'xray', 'auto'];
            sub.coreType = ord[(ord.indexOf(sub.coreType) + 1) % ord.length];
            return t.show(tgBuildSubDetailView(await saveConfig(env, config), idx, host), `Core switched to ${sub.coreType}`);
        }
        if (cmd === 'subfmt') {
            sub.outputFormat = sub.outputFormat === 'base64' ? 'plain' : 'base64';
            return t.show(tgBuildSubDetailView(await saveConfig(env, config), idx, host), `Format switched to ${sub.outputFormat}`);
        }
        if (cmd === 'subdup') {
            const copy = structuredClone(sub);
            copy.id = 'sub_' + generateRandomToken(6);
            copy.name = sub.name + ' (Copy)';
            const taken = new Set((config.subscriptions || []).map(s => normalizePath(s.path).toLowerCase()));
            let nextPath = sub.path + '-copy', n = 2;
            while (taken.has(nextPath.toLowerCase())) nextPath = `${sub.path}-copy-${n++}`;
            copy.path = nextPath;
            config.subscriptions.push(copy);
            const saved = await saveConfig(env, config);
            return t.show(tgBuildSubDetailView(saved, saved.subscriptions.length - 1, host), 'Subscription duplicated!');
        }
        if (cmd === 'subdel') return t.confirm(`⚠️ Delete subscription <b>${tgEscapeHtml(sub.name)}</b> (<code>${tgEscapeHtml(sub.path)}</code>)?`, '🗑 Yes, Delete', `subdelok:${idx}`, `sub:${idx}`);
        if (cmd === 'subdelok') {
            config.subscriptions.splice(idx, 1);
            return t.show(tgBuildSubsListView(await saveConfig(env, config), Math.floor(idx / TG_PAGE_SIZE)), 'Subscription deleted!');
        }
        if (cmd === 'subfile') {
            await t.done('Generating config file...');
            const built = await buildSubscriptionContent(new Request(`https://${host}${sub.path}`), env, ctx, config, sub);
            if (!built.output || !built.count) return t.send(`⚠️ <b>${tgEscapeHtml(sub.name)}</b> generated 0 nodes. Check Sources &amp; Generation Modes.`);
            const ext = (sub.coreType === 'singbox' && sub.outputFormat === 'plain') ? 'json' : 'txt';
            const safeName = (sub.name || 'sub').replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'sub';
            return tgSendDocument(token, chatId, `${safeName}.${ext}`, built.output, built.contentType, `📄 <b>${tgEscapeHtml(sub.name)}</b> (${built.count} nodes)`);
        }
        if (cmd === 'subqr') {
            const fullUrl = `https://${host}${sub.path}${sub.name ? '#' + encodeURIComponent(sub.name) : ''}`;
            await t.done('Generating QR...');
            return tgSendPhoto(token, chatId, 'subscription-qr.png', encodeQrPng(fullUrl), `<b>${tgEscapeHtml(sub.name)}</b>\n<code>${tgEscapeHtml(fullUrl)}</code>`);
        }
    }

    const tgHasLastConv = async () => !!(await env.KV.get(`tg_last_conv:${chatId}`).catch(() => null));
    if (data === 'conv' || data === 'conv_open') {
        const v = tgBuildConvertView(config, await tgHasLastConv());
        if (data === 'conv_open') { await t.send(v.text, v.kb); return t.done(); }
        return t.show(v);
    }
    if (data === 'conv_presets') return t.show(tgBuildConvertPresetsView(config));
    if (data === 'conv_cfg') return t.show(tgBuildConvertSettingsView(config, await tgHasLastConv()));
    if (data === 'conv_modes') return t.show(tgBuildConvertModesView(config));
    if (data === 'conv_trs') return t.show(tgBuildConvertTransportsView(config));
    if (data === 'conv_tok') return t.show(tgBuildConvertTokenView(config));
    if (data === 'conv_spoof') return t.show(tgBuildSpoofPickerView(config, 'qc', 'conv'));
    if (data === 'conv_dm') return t.show(tgBuildDialModeView(tgGetConvertPrefs(config).dialMode, 'conv_dms:', 'conv_dmc', 'conv_cfg', 'Quick Convert — Dial Mode'));
    if (data.startsWith('conv_dms:')) {
        const val = data.slice(9);
        const prefs = tgGetConvertPrefs(config);
        prefs.dialMode = val === 'off' ? '' : val;
        config.telegramConvertPrefs = prefs;
        return t.show(tgBuildConvertSettingsView(await saveConfig(env, config), await tgHasLastConv()), 'Dial Mode updated!');
    }
    if (data === 'conv_dmc') {
        const cur = cleanStr(tgGetConvertPrefs(config).dialMode);
        return t.prompt('conv_dm', `🎭 Current Dial Mode: <code>${tgEscapeHtml(cur || 'None')}</code>\n\nSend custom <b>dialMode</b> value (e.g. <code>Decoy222.auto.chatgpt.com</code> or <code>oob.0</code>, or <code>-</code> to clear):`, 'conv_dm');
    }
    if (data === 'conv_dm6') return t.show(tgBuildDialModeView(tgGetConvertPrefs(config).dialModeV6, 'conv_dm6s:', 'conv_dm6c', 'conv_cfg', 'Quick Convert — Dial Mode (IPv6)', true));
    if (data.startsWith('conv_dm6s:')) {
        const val = data.slice(10);
        const prefs = tgGetConvertPrefs(config);
        prefs.dialModeV6 = val === 'off' ? '' : val;
        config.telegramConvertPrefs = prefs;
        return t.show(tgBuildConvertSettingsView(await saveConfig(env, config), await tgHasLastConv()), 'IPv6 Dial Mode updated!');
    }
    if (data === 'conv_dm6c') {
        const cur = cleanStr(tgGetConvertPrefs(config).dialModeV6);
        return t.prompt('conv_dm6', `🎭 Current IPv6 Dial Mode: <code>${tgEscapeHtml(cur || 'Same as Default')}</code>\n\nSend custom IPv6 <b>dialMode</b> value (e.g. <code>oob.0</code>, <code>none</code> to omit, or <code>-</code> for Same as Default):`, 'conv_dm6');
    }
    if (data === 'conv_reset') return t.confirm('⚠️ Reset all Quick Convert settings back to defaults?', '↺ Yes, Reset', 'conv_reset_ok', 'conv_cfg');
    if (data === 'conv_reset_ok') {
        config.telegramConvertPrefs = structuredClone(DEFAULT_TG_CONVERT_PREFS);
        return t.show(tgBuildConvertSettingsView(await saveConfig(env, config), await tgHasLastConv()), 'Reset to defaults!');
    }
    if (data.startsWith('conv_tokset:') || data.startsWith('conv_set:') || data.startsWith('conv_t:') || data.startsWith('conv_m:') || data.startsWith('conv_tr:')) {
        const prefs = tgGetConvertPrefs(config);
        if (data.startsWith('conv_tokset:')) {
            const val = data.slice(12);
            if (val.startsWith('t:')) {
                const tok = (config.proxyTokens || [])[parseInt(val.slice(2), 10)];
                if (tok) { prefs.proxyAuthMode = 'token'; prefs.proxyTokenId = tok.id; }
            } else { prefs.proxyAuthMode = val; prefs.proxyTokenId = ''; }
            config.telegramConvertPrefs = prefs;
            return t.show(tgBuildConvertView(await saveConfig(env, config), await tgHasLastConv()), 'Convert token updated!');
        }
        if (data.startsWith('conv_set:')) {
            const id = data.slice(9);
            prefs.presetSubId = id === 'custom' ? '' : id;
            config.telegramConvertPrefs = prefs;
            return t.show(tgBuildConvertView(await saveConfig(env, config), await tgHasLastConv()), 'Preset saved permanently!');
        }
        if (data.startsWith('conv_t:')) {
            const key = data.slice(7);
            const isCustomOnly = ['ipPoolMode', 'domainsMode', 'portsMode', 'coreType', 'fragmentMode', 'allowInsecure', 'randomizeSniPrefix', 'randomizeHeaders'].includes(key);
            if (isCustomOnly) prefs.presetSubId = '';
            if (['ipPoolMode', 'domainsMode', 'portsMode'].includes(key)) prefs[key] = prefs[key] === 'direct' ? 'global' : 'direct';
            else if (key === 'coreType') {
                if (prefs.fragmentMode === 'fnf') return t.done('Core is locked to Xray in F&F mode', true);
                prefs.coreType = prefs.coreType === 'xray' ? 'singbox' : 'xray';
            } else if (key === 'outputFormat') prefs.outputFormat = prefs.outputFormat === 'base64' ? 'plain' : 'base64';
            else if (key === 'fragmentMode') {
                const order = ['none', 'tls_fragment', 'tls_record_fragment', 'fnf'];
                prefs.fragmentMode = order[(order.indexOf(prefs.fragmentMode) + 1) % order.length];
                if (prefs.fragmentMode === 'fnf') prefs.coreType = 'xray';
            } else if (['autoFlag', 'dedupe', 'allowInsecure', 'randomizeSniPrefix', 'randomizeHeaders'].includes(key)) prefs[key] = !prefs[key];
            config.telegramConvertPrefs = prefs;
            const saved = await saveConfig(env, config);
            const hasL = await tgHasLastConv();
            return t.show(isCustomOnly ? tgBuildConvertSettingsView(saved, hasL) : tgBuildConvertView(saved, hasL), 'Saved!');
        }
        if (data.startsWith('conv_m:')) {
            const m = data.slice(7);
            prefs.presetSubId = '';
            const set = new Set(prefs.genModes || ['ip_tls']);
            if (set.has(m)) { if (set.size <= 1) return t.done('Keep at least 1 generation mode active', true); set.delete(m); }
            else set.add(m);
            prefs.genModes = [...set];
            config.telegramConvertPrefs = prefs;
            return t.show(tgBuildConvertModesView(await saveConfig(env, config)), 'Modes updated!');
        }
        if (data.startsWith('conv_tr:')) {
            const tr = data.slice(8);
            prefs.presetSubId = '';
            const set = new Set(normalizeTransports(prefs.allowedTransports));
            if (set.has(tr)) { if (set.size <= 1) return t.done('Keep at least 1 transport active', true); set.delete(tr); }
            else if (ALL_TRANSPORTS.includes(tr)) set.add(tr);
            prefs.allowedTransports = [...set];
            config.telegramConvertPrefs = prefs;
            return t.show(tgBuildConvertTransportsView(await saveConfig(env, config)), 'Transports updated!');
        }
    }
    if (['conv_rerun', 'conv_file', 'conv_b64', 'conv_geo', 'conv_qr', 'conv_reflag'].includes(data)) {
        const rawLast = await env.KV.get(`tg_last_conv:${chatId}`);
        if (!rawLast) return t.done('Last conversion expired (30m). Paste links again.', true);
        const last = JSON.parse(rawLast);
        if (data === 'conv_rerun' || data === 'conv_reflag') {
            await t.done(data === 'conv_reflag' ? 'Re-converting with country flags...' : 'Re-converting with current settings...');
            return tgRunConvertAndReply(token, chatId, last.rawInput, env, ctx, config, host, data === 'conv_reflag' ? true : null);
        }
        if (data === 'conv_file') {
            await t.done('Sending file...');
            const isSb = last.coreType === 'singbox';
            return tgSendDocument(token, chatId, `edgerelay-converted.${isSb ? 'json' : 'txt'}`, last.plainAll, isSb ? 'application/json' : 'text/plain', '📄 Converted Output (Plain)');
        }
        if (data === 'conv_b64') {
            await t.done();
            if (last.base64All.length <= 3400) return t.send(`<b>📦 Base64 Output</b>\n\n<pre>${tgEscapeHtml(last.base64All)}</pre>`);
            return tgSendDocument(token, chatId, 'edgerelay-converted-b64.txt', last.base64All, 'text/plain', '📦 Converted Output (Base64)');
        }
        if (data === 'conv_qr') {
            if (!last.firstUri) return t.done('No single URI available for QR', true);
            await t.done('Generating QR...');
            return tgSendPhoto(token, chatId, 'server-qr.png', encodeQrPng(last.firstUri), `<b>${tgEscapeHtml(last.firstTag || 'Converted Server')}</b>`);
        }
        await t.done('Resolving GeoIP...');
        const items = last.geoItems || [];
        const missing = [...new Set(items.filter(g => g.host && !g.cc).map(g => g.host.replace(/[\[\]]/g, '')))];
        const liveMap = missing.length ? await lookupGeoBatch(env, ctx, missing, config, 24) : {};
        const lines = [];
        items.forEach((g, idx) => {
            const cleanHost = (g.host || '').replace(/[\[\]]/g, '');
            if (!cleanHost) return;
            const live = liveMap[cleanHost];
            const cc = g.cc || live?.countryCode || '', flag = g.flag || live?.flag || '', country = g.country || live?.countryName || '', ip = g.ip || live?.ip || '?';
            const loc = cc ? `${flag ? flag + ' ' : ''}${country || cc} (${cc})` : 'Unknown';
            lines.push(`${idx + 1}. <code>${tgEscapeHtml(tgShort(cleanHost, 28))}</code>${ip && ip !== cleanHost ? ` → <code>${tgEscapeHtml(ip)}</code>` : ''} · <b>${tgEscapeHtml(loc)}</b>`);
        });
        let out = `<b>🌍 Origin Server GeoIP (${lines.length})</b>\n\n` + (lines.join('\n') || 'No origin hosts found.');
        return t.send(out.length > 4000 ? out.slice(0, 3960) + '\n… <i>(truncated)</i>' : out);
    }

    if (data === 'auth') return t.show(tgBuildAuthView(config));
    if (data === 'auth_tog') {
        const nextState = !config.enableProxyAuth;
        return t.confirm(`⚠️ <b>${nextState ? 'Enable' : 'Disable'} Global Proxy Auth?</b>\n${nextState ? 'All relay WS connections will require a valid token.' : 'Relay WS connections will no longer require the global token.'}`, nextState ? '🔒 Yes, Enable' : '🔓 Yes, Disable', 'auth_tog_ok', 'auth');
    }
    if (data === 'auth_tog_ok') {
        config.enableProxyAuth = !config.enableProxyAuth;
        if (config.enableProxyAuth && !(config.proxyTokens || []).length) {
            const def = normalizeProxyToken({ id: '__global__', name: 'Default Global Token', token: tgRandomSecret(22) });
            config.proxyTokens = [def]; config.defaultProxyTokenId = def.id;
        } else if (config.enableProxyAuth && !config.defaultProxyTokenId && config.proxyTokens.length) config.defaultProxyTokenId = config.proxyTokens[0].id;
        const saved = await saveConfig(env, config);
        return t.show(tgBuildAuthView(saved), saved.enableProxyAuth ? 'Global Proxy Auth ON' : 'Global Proxy Auth OFF');
    }
    if (data.startsWith('toks:')) { const [, flt, pStr] = data.split(':'); return t.show(tgBuildTokensListView(config, flt || 'all', parseInt(pStr, 10) || 0)); }
    if (data === 'tok_new') return t.prompt('tok_new', '🔑 Send a name/label for the new Proxy Token (e.g. <code>Ali VIP</code>).\n\nSend /cancel to abort.', 'toks:all:0');
    if (data.startsWith('tok_')) {
        const parts = data.split(':'), cmd = parts[0], idx = parseInt(parts[1], 10);
        const tok = (config.proxyTokens || [])[idx];
        if (!tok) return t.done('Token not found', true);
        if (cmd === 'tok_v') return t.show(tgBuildTokenDetailView(config, idx));
        if (cmd === 'tok_def') { config.defaultProxyTokenId = tok.id; return t.show(tgBuildTokenDetailView(await saveConfig(env, config), idx), `"${tok.name}" set as Default!`); }
        if (cmd === 'tok_tog') { tok.enabled = tok.enabled === false; return t.show(tgBuildTokenDetailView(await saveConfig(env, config), idx), tok.enabled ? 'Token enabled' : 'Token disabled'); }
        if (cmd === 'tok_ext') {
            const days = parseInt(parts[2], 10);
            tok.expiresAt = days === 0 ? 0 : (((tok.expiresAt && tok.expiresAt > Date.now()) ? tok.expiresAt : Date.now()) + days * 86400000);
            return t.show(tgBuildTokenDetailView(await saveConfig(env, config), idx), days === 0 ? 'Set to Unlimited' : `Extended +${days}d`);
        }
        if (cmd === 'tok_ip') return t.prompt('tok_ip', `👥 Current Soft Max IPs: <code>${tok.maxIps || 0}</code>${!tok.maxIps ? ' (Unlimited)' : ''}\n\nSend new value (<code>0</code> = Unlimited, e.g. <code>2</code>) or /cancel:`, `tok_v:${idx}`, { targetIdx: idx });
        if (cmd === 'tok_rot') return t.confirm(`⚠️ Rotate secret for token <b>${tgEscapeHtml(tok.name)}</b>?\nAll WS links signed with it will stop working!`, '🔄 Yes, Rotate', `tok_rotok:${idx}`, `tok_v:${idx}`);
        if (cmd === 'tok_rotok') { tok.token = tgRandomSecret(22); return t.show(tgBuildTokenDetailView(await saveConfig(env, config), idx), 'Secret rotated!', true); }
        if (cmd === 'tok_del') return t.confirm(`⚠️ Permanently delete token <b>${tgEscapeHtml(tok.name)}</b>?\nAll WS links signed with it will be revoked!`, '🗑 Yes, Delete', `tok_delok:${idx}`, `tok_v:${idx}`);
        if (cmd === 'tok_delok') {
            const delId = tok.id;
            config.proxyTokens.splice(idx, 1);
            (config.subscriptions || []).forEach(s => { if (s.proxyTokenId === delId) { s.proxyTokenId = ''; s.proxyAuthMode = 'inherit'; } });
            return t.show(tgBuildTokensListView(await saveConfig(env, config), 'all', 0), 'Token deleted!');
        }
    }

    if (data === 'tools') return t.show(tgBuildToolsView(config));
    if (data === 'edit_web') return t.prompt('edit_web', `🌐 Current Fallback Website:\n<code>${tgEscapeHtml(config.defaultWebsite || '')}</code>\n\nSend the new URL (e.g. <code>https://example.com</code>) or /cancel:`, 'tools');
    if (data === 'snaps') return t.show(await tgBuildSnapshotsView(env));
    if (data === 'snap_new') {
        const { adminPassword, ...safeCfg } = config;
        const list = await tgReadSnapshots(env);
        list.unshift({
            id: 'bk_' + generateRandomToken(8), name: 'TG ' + new Date().toISOString().slice(0, 16).replace('T', ' '),
            createdAt: new Date().toISOString(), version: APP_VERSION,
            summary: { subs: (safeCfg.subscriptions || []).length, sources: (safeCfg.customServers || []).length + (safeCfg.defaultSublink || []).length, ips: (safeCfg.ipList || []).length },
            config: safeCfg
        });
        await env.KV.put('edgerelay_backups', JSON.stringify(list.slice(0, 10)));
        return t.show(await tgBuildSnapshotsView(env), 'Snapshot saved!');
    }
    if (data.startsWith('snap_')) {
        const [cmd, idxStr] = data.split(':'), idx = parseInt(idxStr, 10), list = await tgReadSnapshots(env), bk = list[idx];
        if (!bk) return t.done('Snapshot not found', true);
        if (cmd === 'snap_res') return t.confirm(`⚠️ Restore snapshot <b>${tgEscapeHtml(bk.name)}</b>?\nThis overwrites your current config (Admin Password is preserved).`, '♻️ Yes, Restore', `snap_resok:${idx}`, 'snaps');
        if (cmd === 'snap_resok') {
            await saveConfig(env, { ...DEFAULT_CONFIG, ...bk.config, adminPassword: config.adminPassword });
            const v = await tgBuildSnapshotsView(env);
            return t.show({ text: '✅ Configuration restored!\n\n' + v.text, kb: v.kb }, 'Restored!', true);
        }
        if (cmd === 'snap_del') return t.confirm(`⚠️ Permanently delete snapshot <b>${tgEscapeHtml(bk.name || 'Snapshot')}</b>?`, '🗑 Yes, Delete', `snap_del_ok:${idx}`, 'snaps');
        if (cmd === 'snap_del_ok') { list.splice(idx, 1); await env.KV.put('edgerelay_backups', JSON.stringify(list)); return t.show(await tgBuildSnapshotsView(env), 'Snapshot deleted!'); }
    }
    if (data === 'clear_sub') return t.confirm('⚠️ Clear all cached external subscription responses (<code>sub_cache:*</code>)?', '🧹 Yes, Clear', 'clear_sub_ok', 'tools');
    if (data === 'clear_sub_ok') {
        const list = await env.KV.list({ prefix: 'sub_cache:' });
        await Promise.all(list.keys.map(k => env.KV.delete(k.name)));
        const v = tgBuildToolsView(config);
        return t.show({ text: `✅ Cleared <b>${list.keys.length}</b> cached subscription(s).\n\n${v.text}`, kb: v.kb }, `Cleared ${list.keys.length} cached sub(s)!`);
    }
    if (data === 'clear_geo') return t.confirm('⚠️ Clear all cached GeoIP lookups (7-day KV map)?', '🗺 Yes, Clear', 'clear_geo_ok', 'tools');
    if (data === 'clear_geo_ok') {
        await env.KV.delete('geo_cache_map');
        const v = tgBuildToolsView(config);
        return t.show({ text: `✅ GeoIP cache cleared.\n\n${v.text}`, kb: v.kb }, 'GeoIP cache cleared!');
    }
    if (data === 'backup') {
        await t.done('Preparing backup JSON...');
        const { adminPassword, ...safeCfg } = config;
        const bundle = { app: 'EdgeRelay', version: APP_VERSION, exportedAt: new Date().toISOString(), config: safeCfg };
        return tgSendDocument(token, chatId, `edgerelay-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(bundle, null, 2), 'application/json', `💾 EdgeRelay Backup (${APP_VERSION}, password excluded)`);
    }
    if (data === 'check_upd') {
        await t.done('Checking GitHub...');
        const info = await checkLatestRelease(env, ctx, true);
        if (info.error) return t.send(`⚠️ Update check failed: ${tgEscapeHtml(info.error)}`);
        if (info.updateAvailable) return t.send(`🆕 <b>Update Available!</b>\nCurrent: <code>${tgEscapeHtml(APP_VERSION)}</code> → Latest: <code>${tgEscapeHtml(info.tagName)}</code>\n\n🔗 ${tgEscapeHtml(info.htmlUrl || GITHUB_REPO_URL)}`);
        return t.send(`✅ You are running the latest version (<code>${tgEscapeHtml(APP_VERSION)}</code>).`);
    }
    return t.done();
}

async function handleTelegramMessage(msg, env, ctx, config, url) {
    const token = config.telegramBotToken;
    const chatId = String(msg.chat?.id || '');
    const text = cleanStr(msg.text || msg.caption || '');
    const host = url.host;
    if (!text) return;

    const cmd = text.split(/\s+/)[0].toLowerCase().replace(/@[a-z0-9_]+$/i, '');
    if (cmd === '/start' || cmd === '/menu') {
        await tgClearState(env, chatId).catch(() => {});
        const v = tgBuildMainView(config, host);
        return tgSend(token, chatId, v.text, v.kb);
    }
    if (cmd === '/cancel') {
        await tgClearState(env, chatId).catch(() => {});
        const v = tgBuildMainView(config, host);
        return tgSend(token, chatId, '✖ Cancelled.\n\n' + v.text, v.kb);
    }
    if (cmd === '/subs') {
        const v = tgBuildSubsListView(config);
        return tgSend(token, chatId, v.text, v.kb);
    }
    if (cmd === '/convert') {
        const v = tgBuildConvertView(config);
        return tgSend(token, chatId, v.text, v.kb);
    }
    if (cmd === '/sources' || cmd === '/add') {
        const v = tgBuildSourcesHub(config);
        return tgSend(token, chatId, v.text, v.kb);
    }
    if (cmd === '/network') {
        const v = tgBuildNetworkHub(config);
        return tgSend(token, chatId, v.text, v.kb);
    }
    if (cmd === '/auth') {
        const v = tgBuildAuthView(config);
        return tgSend(token, chatId, v.text, v.kb);
    }
    if (cmd === '/tools') {
        const v = tgBuildToolsView(config);
        return tgSend(token, chatId, v.text, v.kb);
    }
    if (cmd === '/id') {
        return tgSend(token, chatId, `🆔 Your Chat ID: <code>${tgEscapeHtml(chatId)}</code>`);
    }

    const st = await tgGetState(env, chatId);
    if (await handleManageTextInput(st, text, chatId, env, config)) return;
    if (await handleSubEditorTextInput(st, text, chatId, env, config)) return;

    if (st.mode === 'conv_dm' || st.mode === 'conv_dm6') {
        const val = cleanStr(text);
        const isV6 = st.mode === 'conv_dm6';
        const prefs = tgGetConvertPrefs(config);
        prefs[isV6 ? 'dialModeV6' : 'dialMode'] = val === '-' ? '' : val;
        config.telegramConvertPrefs = prefs;
        delete st.mode;
        await tgSetState(env, chatId, st);
        const saved = await saveConfig(env, config);
        const hasLast = !!(await env.KV.get(`tg_last_conv:${chatId}`).catch(() => null));
        const v = tgBuildConvertSettingsView(saved, hasLast);
        return tgSend(token, chatId, `✅ ${isV6 ? 'IPv6 ' : ''}Dial Mode updated!\n\n${v.text}`, v.kb);
    }
    if (st.mode === 'edit_web') {
        const webUrl = /^https?:\/\//i.test(text) ? text : ('https://' + text);
        config.defaultWebsite = webUrl;
        delete st.mode;
        await tgSetState(env, chatId, st);
        const saved = await saveConfig(env, config);
        const v = tgBuildToolsView(saved);
        return tgSend(token, chatId, `✅ Fallback Website updated!\n\n${v.text}`, v.kb);
    }
    if (st.mode === 'tok_new') {
        const rec = normalizeProxyToken({ id: 'tok_' + tgRandomSecret(8), name: cleanStr(text), token: tgRandomSecret(22), enabled: true, expiresAt: 0 });
        config.proxyTokens.unshift(rec);
        delete st.mode;
        await tgSetState(env, chatId, st);
        config = await saveConfig(env, config);
        const v = tgBuildTokenDetailView(config, 0);
        return tgSend(token, chatId, `✅ Token created! Tap <b>+7d / +30d / +90d</b> below to set an expiry:\n\n${v.text}`, v.kb);
    }
    if (st.mode === 'tok_ip') {
        const idx = st.targetIdx;
        const maxIps = parseInt(cleanStr(text), 10);
        if (isNaN(maxIps) || maxIps < 0 || maxIps > 1000) return tgSend(token, chatId, '⚠️ Enter a number from 0 to 1000 (or /cancel).');
        if (config.proxyTokens?.[idx]) {
            config.proxyTokens[idx].maxIps = maxIps;
            config = await saveConfig(env, config);
        }
        delete st.mode; delete st.targetIdx;
        await tgSetState(env, chatId, st);
        const v = tgBuildTokenDetailView(config, idx);
        return tgSend(token, chatId, `✅ Soft Max IPs updated!\n\n${v.text}`, v.kb);
    }
    if (st.mode === 'add_srv') {
        const lines = text.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean);
        const existing = new Set((config.customServers || []).map(x => x.trim()));
        let added = 0, skipped = 0;
        for (const line of lines) {
            const parsed = parseConfigSource(line, 0, ALL_TRANSPORTS);
            if (parsed.tunnelable.length && /^(vmess|vless|trojan):\/\//i.test(line)) {
                if (!existing.has(line)) { config.customServers.push(line); existing.add(line); added++; }
                else skipped++;
            } else skipped++;
        }
        delete st.mode;
        await tgSetState(env, chatId, st);
        if (added > 0) config = await saveConfig(env, config);
        const v = tgBuildCustomServersView(config, 0);
        return tgSend(token, chatId, `✅ Added <b>${added}</b> WS custom server(s)` + (skipped ? ` (${skipped} invalid/duplicate skipped)` : '') + `.\n\n${v.text}`, v.kb);
    }
    if (st.mode === 'add_sub') {
        const lines = text.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean);
        const existing = new Set((config.defaultSublink || []).map(x => x.trim()));
        let added = 0, skipped = 0;
        for (const line of lines) {
            const [rawUrl, ...nameParts] = line.split('|');
            const subUrl = cleanStr(rawUrl);
            let label = cleanStr(nameParts.join('|'));
            if (/^https?:\/\/\S+$/i.test(subUrl) && !existing.has(subUrl)) {
                config.defaultSublink.push(subUrl);
                existing.add(subUrl);
                if (!label) label = (await detectSubLinkMeta(subUrl, env, ctx, true, config)).name;
                if (label) config.sublinkNames[subUrl] = label;
                added++;
            } else skipped++;
        }
        delete st.mode;
        await tgSetState(env, chatId, st);
        if (added > 0) config = await saveConfig(env, config);
        const v = tgBuildSubLinksView(config, 0);
        return tgSend(token, chatId, `✅ Added <b>${added}</b> external sub link(s)` + (skipped ? ` (${skipped} invalid/duplicate skipped)` : '') + `.\n\n${v.text}`, v.kb);
    }
    if (st.mode === 'add_ip') {
        const entries = toStrArray(text);
        const seen = new Set((config.ipList || []).map(tgPoolNormalize));
        let added = 0, skipped = 0;
        for (const e of entries) {
            const k = tgPoolNormalize(e);
            if (!seen.has(k)) { config.ipList.push(e); seen.add(k); added++; }
            else skipped++;
        }
        delete st.mode;
        await tgSetState(env, chatId, st);
        if (added > 0) config = await saveConfig(env, config);
        const v = tgBuildIpPoolView(config, 'all', 0);
        return tgSend(token, chatId, `✅ Added <b>${added}</b> IP/CIDR/Domain entry(s)` + (skipped ? ` (${skipped} duplicate skipped)` : '') + `.\n\n${v.text}`, v.kb);
    }

    if (looksLikeConvertInput(text)) {
        return tgRunConvertAndReply(token, chatId, text, env, ctx, config, host);
    }

    const v = tgBuildMainView(config, host);
    return tgSend(token, chatId, v.text, v.kb);
}

async function handleTelegramWebhook(request, env, ctx, config) {
    const secret = cleanStr(config.telegramWebhookSecret);
    if (secret && request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== secret) {
        return new Response('Forbidden', { status: 403 });
    }

    let update;
    try { update = await request.json(); }
    catch { return new Response('Bad Request', { status: 400 }); }

    const msg = update.message;
    const cb = update.callback_query;
    const chatId = String(msg?.chat?.id || cb?.message?.chat?.id || '');
    const fromId = String(msg?.from?.id || cb?.from?.id || '');
    if (!chatId) return new Response('OK', { status: 200 });

    const allowed = (config.telegramAllowedChatIds || []).map(x => String(x).trim()).filter(Boolean);
    if (!allowed.length) {
        const txt = cleanStr(msg?.text);
        if (txt === '/start' || txt === '/id') {
            await tgSend(config.telegramBotToken, chatId, `⛔ Bot is locked. Add your Chat ID to <b>Allowed Admin Chat IDs</b> in EdgeRelay Panel:\n<code>${tgEscapeHtml(chatId)}</code>`);
        }
        return new Response('OK', { status: 200 });
    }
    if (!allowed.includes(chatId) && !allowed.includes(fromId)) {
        return new Response('OK', { status: 200 });
    }

    const url = new URL(request.url);
    try {
        if (cb) await handleTelegramCallback(cb, env, ctx, config, url);
        else if (msg) await handleTelegramMessage(msg, env, ctx, config, url);
    } catch (e) {
        await tgSend(config.telegramBotToken, chatId, `⚠️ Error: <code>${tgEscapeHtml(e.message)}</code>`).catch(() => {});
    }
    return new Response('OK', { status: 200 });
}

// @edgerelay-module: src/telegram-manage.js
const TG_PAGE_SIZE = 6;
const TG_POOL_PAGE_SIZE = 8;

function tgShort(str, max = 32) {
    const s = cleanStr(str);
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function tgParseCustomMeta(link) {
    const s = cleanStr(link);
    if (!s) return null;
    try {
        if (s.toLowerCase().startsWith('vmess://')) {
            const o = cleanParsedServer(JSON.parse(Base64.decode(s.slice(8))));
            return { proto: 'VMess', protocol: 'vmess', name: o.ps || '', addr: o.add || '', port: String(o.port || ''), id: o.id || '', host: o.host || '', path: o.path || '/', sni: o.sni || '', tls: ['tls', true, '1'].includes(o.tls) };
        }
        if (/^(vless|trojan):\/\//i.test(s)) {
            const p = decodeUriConfig(s);
            return { proto: p.protocol.toUpperCase(), protocol: p.protocol, name: p.name || '', addr: p.add || '', port: p.port || '', id: p.id || p.password || '', host: p.host || '', path: p.path || '/', sni: p.sni || '', tls: !!p.tls };
        }
    } catch {}
    return null;
}

function tgUpdateCustomField(link, field, value) {
    const s = cleanStr(link);
    const val = field === 'tls' ? !!value : cleanStr(value);
    try {
        if (s.toLowerCase().startsWith('vmess://')) {
            const o = JSON.parse(Base64.decode(s.slice(8)));
            const map = { name: 'ps', addr: 'add', port: 'port', id: 'id', host: 'host', path: 'path', sni: 'sni' };
            if (field === 'tls') o.tls = val ? 'tls' : '';
            else if (field === 'port') o.port = parseInt(val, 10) || o.port;
            else if (map[field]) o[map[field]] = val;
            return 'vmess://' + Base64.encode(JSON.stringify(o));
        }
    } catch { return s; }
    if (!/^(vless|trojan):\/\//i.test(s)) return s;
    const m = tgParseCustomMeta(s);
    if (!m) return s;
    const next = { ...m, [field]: val };
    const raw = s.replace(/^(vless|trojan):\/\//i, '');
    const afterQ = raw.split('?')[1] || '';
    const params = new URLSearchParams(afterQ.split('#')[0] || '');
    params.set('type', 'ws');
    if (next.path) params.set('path', next.path); else params.delete('path');
    if (next.host) params.set('host', next.host); else params.delete('host');
    params.set('security', next.tls ? 'tls' : 'none');
    if (next.tls && next.sni) params.set('sni', next.sni); else params.delete('sni');
    return `${next.protocol}://${encodeURIComponent(next.id)}@${formatHostForUri(next.addr)}:${next.port}?${params.toString()}${next.name ? '#' + encodeURIComponent(next.name) : ''}`;
}

function tgRenameCustomLink(link, newName) {
    const s = cleanStr(link);
    const label = cleanStr(newName);
    try {
        if (s.toLowerCase().startsWith('vmess://')) {
            const o = JSON.parse(Base64.decode(s.slice(8)));
            o.ps = label;
            return 'vmess://' + Base64.encode(JSON.stringify(o));
        }
    } catch { return s; }
    const base = s.split('#')[0];
    return label ? `${base}#${encodeURIComponent(label)}` : base;
}

function tgClassifyPool(item) {
    if (isIpv4(item)) return 'v4';
    if (isIpv6(item)) return 'v6';
    return 'dom';
}

function tgPoolNormalize(item) {
    const s = cleanStr(item).toLowerCase();
    return s.includes(':') ? s.replace(/[\[\]]/g, '') : s;
}

function tgPagerRow(page, totalPages, prefix) {
    if (totalPages <= 1) return [];
    const row = [];
    if (page > 0) row.push({ text: '◀ Prev', callback_data: `${prefix}:${page - 1}` });
    row.push({ text: `${page + 1} / ${totalPages}`, callback_data: 'noop' });
    if (page + 1 < totalPages) row.push({ text: 'Next ▶', callback_data: `${prefix}:${page + 1}` });
    return [row];
}

function tgBuildSourcesHub(config) {
    const csCount = (config.customServers || []).length;
    const slCount = (config.defaultSublink || []).length;
    const defSpoof = resolveSpoofUa(config.defaultSublinkSpoof);
    return {
        text:
            `<b>🔌 Input Sources</b>\n` +
            `───────────────────\n` +
            `📝 Custom Servers: <b>${csCount}</b>\n` +
            `🔗 External Sub Links: <b>${slCount}</b>\n` +
            `🎭 Global Sub Spoof UA: <code>${tgEscapeHtml(defSpoof || 'None (Default)')}</code>\n\n` +
            `Select a category to view, add, edit, or delete:`,
        kb: {
            inline_keyboard: [
                [{ text: `📝 Custom Servers (${csCount})`, callback_data: 'cs:0' }],
                [{ text: `🔗 External Sub Links (${slCount})`, callback_data: 'sl:0' }],
                [{ text: `🎭 Global Input Spoof: ${tgShort(defSpoof || 'None', 18)}`, callback_data: 'src_spoof' }],
                [{ text: '🏠 Menu', callback_data: 'menu' }]
            ]
        }
    };
}

function tgBuildSpoofPickerView(config, targetKey, backCb) {
    const isGlobal = targetKey === 'global';
    const isQc = targetKey === 'qc';
    const idx = (isGlobal || isQc) ? -1 : parseInt(targetKey, 10);
    const urlStr = (isGlobal || isQc) ? '' : ((config.defaultSublink || [])[idx] || '');
    const map = config.sublinkSpoof || {};
    const curRaw = isGlobal
        ? cleanStr(config.defaultSublinkSpoof)
        : (isQc ? cleanStr(config.telegramConvertPrefs?.spoofUa) : (urlStr in map ? cleanStr(map[urlStr]) : ''));
    const effUa = isGlobal
        ? resolveSpoofUa(curRaw)
        : (isQc ? (curRaw === '__none__' ? '' : (curRaw ? resolveSpoofUa(curRaw) : resolveSpoofUa(config.defaultSublinkSpoof))) : getSublinkEffectiveUa(urlStr, config));

    const rows = [];
    if (!isGlobal) {
        rows.push([
            { text: `${!curRaw ? '✓ ' : ''}Inherit Global`, callback_data: `spf_set:${targetKey}:__inherit__` },
            { text: `${curRaw === '__none__' ? '✓ ' : ''}No Spoof`, callback_data: `spf_set:${targetKey}:__none__` }
        ]);
    } else {
        rows.push([{ text: `${!curRaw ? '✓ ' : ''}None (Default Worker UA)`, callback_data: `spf_set:global:__none__` }]);
    }

    const keys = Object.keys(UA_SPOOF_PRESETS);
    for (let i = 0; i < keys.length; i += 2) {
        rows.push(keys.slice(i, i + 2).map(k => ({
            text: `${curRaw.toLowerCase() === k || curRaw === UA_SPOOF_PRESETS[k] ? '✓ ' : ''}${UA_SPOOF_PRESETS[k].split('/')[0]}`,
            callback_data: `spf_set:${targetKey}:${k}`
        })));
    }
    rows.push([{ text: '✏️ Custom User-Agent...', callback_data: `spf_cust:${targetKey}` }, { text: '« Back', callback_data: backCb }]);

    const title = isGlobal ? 'Global Input Spoof UA' : (isQc ? 'Quick Convert — Input Spoof UA' : `Spoof UA — Sub Link #${idx + 1}`);
    return {
        text:
            `<b>🎭 ${title}</b>\n` +
            `Effective UA: <code>${tgEscapeHtml(effUa || 'None (Default)')}</code>\n\n` +
            `Choose a client identity to send when fetching upstream subscription(s):`,
        kb: { inline_keyboard: rows }
    };
}

function tgBuildCustomServersView(config, page = 0) {
    const list = config.customServers || [];
    const totalPages = Math.max(1, Math.ceil(list.length / TG_PAGE_SIZE));
    const p = Math.max(0, Math.min(page, totalPages - 1));
    const slice = list.slice(p * TG_PAGE_SIZE, (p + 1) * TG_PAGE_SIZE);
    const rows = slice.map((raw, i) => {
        const idx = p * TG_PAGE_SIZE + i;
        const m = tgParseCustomMeta(raw);
        const label = m ? `${m.proto} · ${m.name || m.host || m.addr}` : raw;
        return [{ text: `#${idx + 1} ${tgShort(label, 38)}`, callback_data: `cs_v:${idx}` }];
    });
    rows.push(...tgPagerRow(p, totalPages, 'cs'));
    rows.push([
        { text: '➕ Add Server', callback_data: 'cs_add' },
        { text: '🚩 Auto Flag All', callback_data: 'cs_flagall' }
    ]);
    rows.push([{ text: '« Sources', callback_data: 'src' }, { text: '🏠 Menu', callback_data: 'menu' }]);
    return {
        text: `<b>📝 Custom Servers (WS) — ${list.length}</b>\n${list.length ? 'Tap a server to inspect, edit, rename, GeoIP-check, or delete:' : 'No custom WS servers added yet.'}`,
        kb: { inline_keyboard: rows }
    };
}

function tgBuildCustomServerDetail(config, idx, geoInfo = null) {
    const raw = (config.customServers || [])[idx];
    if (!raw) return tgBuildCustomServersView(config, 0);
    const m = tgParseCustomMeta(raw);
    const page = Math.floor(idx / TG_PAGE_SIZE);
    let text = `<b>📝 Custom Server #${idx + 1}</b>\n`;
    if (m) {
        text +=
            `Protocol: <b>${tgEscapeHtml(m.proto)}</b> (${m.tls ? 'TLS' : 'No-TLS'})\n` +
            `Name: <b>${tgEscapeHtml(m.name || '(none)')}</b>\n` +
            `Address: <code>${tgEscapeHtml(m.addr)}:${tgEscapeHtml(m.port)}</code>\n` +
            `WS Host: <code>${tgEscapeHtml(m.host || '-')}</code>\n` +
            `WS Path: <code>${tgEscapeHtml(m.path || '/')}</code>\n`;
    }
    if (geoInfo) {
        text += `Location: <b>${geoInfo.flag ? geoInfo.flag + ' ' : ''}${tgEscapeHtml(geoInfo.countryName || geoInfo.countryCode || 'Unknown')}</b>` +
            (geoInfo.ip ? ` (<code>${tgEscapeHtml(geoInfo.ip)}</code>)` : '') + '\n';
    }
    text += `\n<b>Link:</b>\n<code>${tgEscapeHtml(tgShort(raw, 400))}</code>`;

    const rows = [
        [{ text: '⚙️ Edit Fields', callback_data: `cs_flds:${idx}` }, { text: '✏️ Edit Raw Link', callback_data: `cs_ed:${idx}` }],
        [{ text: '🌍 GeoIP Info', callback_data: `cs_geo:${idx}` }, { text: '🚩 Add Flag', callback_data: `cs_flag:${idx}` }],
        [{ text: '🗑 Delete', callback_data: `cs_del:${idx}` }, { text: '« Back', callback_data: `cs:${page}` }]
    ];
    return { text, kb: { inline_keyboard: rows } };
}

function tgBuildCustomServerFields(config, idx) {
    const raw = (config.customServers || [])[idx];
    const m = tgParseCustomMeta(raw);
    if (!m) return tgBuildCustomServerDetail(config, idx);
    const idPreview = m.id ? (m.id.length > 14 ? `${m.id.slice(0, 8)}…${m.id.slice(-4)}` : m.id) : '(empty)';
    return {
        text:
            `<b>⚙️ Edit Server #${idx + 1} (${tgEscapeHtml(m.proto)})</b>\n` +
            `🏷 Name: <b>${tgEscapeHtml(m.name || '(none)')}</b>\n` +
            `🔑 UUID/Pass: <code>${tgEscapeHtml(idPreview)}</code>\n` +
            `🌐 Address: <code>${tgEscapeHtml(m.addr)}</code> · 🔌 Port: <code>${tgEscapeHtml(m.port)}</code>\n` +
            `☁️ WS Host: <code>${tgEscapeHtml(m.host || '-')}</code> · 📁 Path: <code>${tgEscapeHtml(m.path || '/')}</code>\n` +
            `🔒 SNI: <code>${tgEscapeHtml(m.sni || '-')}</code> · 🛡 TLS: <b>${m.tls ? 'ON' : 'OFF'}</b>`,
        kb: {
            inline_keyboard: [
                [{ text: '🏷 Name', callback_data: `cs_f:${idx}:name` }, { text: '🔑 UUID / Pass', callback_data: `cs_f:${idx}:id` }],
                [{ text: '🌐 Address', callback_data: `cs_f:${idx}:addr` }, { text: '🔌 Port', callback_data: `cs_f:${idx}:port` }],
                [{ text: '☁️ WS Host', callback_data: `cs_f:${idx}:host` }, { text: '📁 WS Path', callback_data: `cs_f:${idx}:path` }],
                [{ text: '🔒 SNI', callback_data: `cs_f:${idx}:sni` }, { text: `🛡 TLS: ${m.tls ? 'ON' : 'OFF'}`, callback_data: `cs_ftls:${idx}` }],
                [{ text: '« Server View', callback_data: `cs_v:${idx}` }]
            ]
        }
    };
}

function tgBuildSubLinksView(config, page = 0) {
    const list = config.defaultSublink || [];
    const names = config.sublinkNames || {};
    const totalPages = Math.max(1, Math.ceil(list.length / TG_PAGE_SIZE));
    const p = Math.max(0, Math.min(page, totalPages - 1));
    const slice = list.slice(p * TG_PAGE_SIZE, (p + 1) * TG_PAGE_SIZE);
    const rows = slice.map((urlStr, i) => {
        const idx = p * TG_PAGE_SIZE + i;
        const label = names[urlStr] || urlStr.replace(/^https?:\/\//i, '');
        return [{ text: `#${idx + 1} ${tgShort(label, 38)}`, callback_data: `sl_v:${idx}` }];
    });
    rows.push(...tgPagerRow(p, totalPages, 'sl'));
    rows.push([{ text: '➕ Add Sub Link', callback_data: 'sl_add' }]);
    rows.push([{ text: '« Sources', callback_data: 'src' }, { text: '🏠 Menu', callback_data: 'menu' }]);
    return {
        text: `<b>🔗 External Subscription Links — ${list.length}</b>\n${list.length ? 'Tap a link to view, rename, or delete:' : 'No external subscription links added yet.'}`,
        kb: { inline_keyboard: rows }
    };
}

function tgFormatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
    return (b / Math.pow(1024, i)).toFixed(i >= 3 ? 2 : 1).replace(/\.0+$/, '') + ' ' + units[i];
}

function tgBuildSubLinkDetail(config, idx, meta = null) {
    const urlStr = (config.defaultSublink || [])[idx];
    if (!urlStr) return tgBuildSubLinksView(config, 0);
    const label = (config.sublinkNames || {})[urlStr] || '';
    const dedupeOn = config.sublinkDedupe?.[urlStr] !== false;
    const rawSpoof = (config.sublinkSpoof || {})[urlStr];
    const effUa = getSublinkEffectiveUa(urlStr, config);
    const spoofLabel = rawSpoof === '__none__' ? 'Disabled' : (rawSpoof ? effUa : `Inherit (${effUa || 'None'})`);
    const page = Math.floor(idx / TG_PAGE_SIZE);
    let infoLines = '';
    const ui = meta?.userinfo;
    if (ui) {
        const used = (ui.upload || 0) + (ui.download || 0);
        if (ui.total > 0) infoLines += `Traffic: <b>${tgFormatBytes(used)} / ${tgFormatBytes(ui.total)}</b>\n`;
        else if (used > 0) infoLines += `Used Traffic: <b>${tgFormatBytes(used)}</b>\n`;
        if (ui.expire > 0) infoLines += `Expiry: <b>${tgFormatExpiryShort(ui.expire * 1000)}</b>\n`;
    }
    return {
        text:
            `<b>🔗 External Sub Link #${idx + 1}</b>\n` +
            `Label: <b>${tgEscapeHtml(label || '(unnamed)')}</b>\n` +
            `Spoof UA: <code>${tgEscapeHtml(spoofLabel)}</code>\n` +
            `Remove Duplicates: <b>${dedupeOn ? '✅ ON' : '⛔ OFF'}</b>\n` +
            infoLines + `\nURL:\n<code>${tgEscapeHtml(urlStr)}</code>`,
        kb: {
            inline_keyboard: [
                [{ text: '🩺 Inspect Link', callback_data: `sl_insp:${idx}` }, { text: '🎭 Spoof UA', callback_data: `sl_spoof:${idx}` }],
                [{ text: '🏷 Rename', callback_data: `sl_ren:${idx}` }, { text: '🔍 Detect Info', callback_data: `sl_det:${idx}` }],
                [{ text: `🧹 Dedupe: ${dedupeOn ? 'ON' : 'OFF'}`, callback_data: `sl_dedup:${idx}` }, { text: '🗑 Delete', callback_data: `sl_del:${idx}` }],
                [{ text: '« Back', callback_data: `sl:${page}` }, { text: '🏠 Menu', callback_data: 'menu' }]
            ]
        }
    };
}

function tgBuildNetworkHub(config) {
    const ips = config.ipList || [];
    const v4 = ips.filter(isIpv4).length;
    const v6 = ips.filter(isIpv6).length;
    const dom = ips.length - v4 - v6;
    const wDom = (config.domainsWorker || []).length;
    const pDom = (config.domainsPages || []).length;
    return {
        text:
            `<b>🌐 Network, Pools &amp; Ports</b>\n` +
            `───────────────────\n` +
            `🌐 IP / Domain Pool: <b>${ips.length}</b> (${v4} IPv4 · ${v6} IPv6 · ${dom} Dom)\n` +
            `☁️ Cloudflare Domains: <b>${wDom}</b> Worker · <b>${pDom}</b> Pages\n` +
            `🔌 TLS Ports: <code>${(config.portListTLS || []).join(', ') || 'none'}</code>\n` +
            `🔌 No-TLS Ports: <code>${(config.portListNoTLS || []).join(', ') || 'none'}</code>`,
        kb: {
            inline_keyboard: [
                [{ text: `🌐 IP / CIDR / Domain Pool (${ips.length})`, callback_data: 'ip:all:0' }],
                [{ text: `☁️ Cloudflare Domains (${wDom + pDom})`, callback_data: 'dom' }],
                [{ text: '🔌 Global TLS / No-TLS Ports', callback_data: 'ports' }],
                [{ text: '🏠 Menu', callback_data: 'menu' }]
            ]
        }
    };
}

function tgBuildIpPoolView(config, filter = 'all', page = 0) {
    const all = config.ipList || [];
    const entries = all.map((val, idx) => ({ val, idx, kind: tgClassifyPool(val) }));
    const filtered = filter === 'all' ? entries : entries.filter(e => e.kind === filter);
    const uniqueCount = new Set(all.map(tgPoolNormalize)).size;
    const dupCount = all.length - uniqueCount;

    const totalPages = Math.max(1, Math.ceil(filtered.length / TG_POOL_PAGE_SIZE));
    const p = Math.max(0, Math.min(page, totalPages - 1));
    const slice = filtered.slice(p * TG_POOL_PAGE_SIZE, (p + 1) * TG_POOL_PAGE_SIZE);

    const rows = [[
        { text: `${filter === 'all' ? '• ' : ''}All`, callback_data: 'ip:all:0' },
        { text: `${filter === 'v4' ? '• ' : ''}IPv4`, callback_data: 'ip:v4:0' },
        { text: `${filter === 'v6' ? '• ' : ''}IPv6`, callback_data: 'ip:v6:0' },
        { text: `${filter === 'dom' ? '• ' : ''}Dom`, callback_data: 'ip:dom:0' }
    ]];
    for (let i = 0; i < slice.length; i += 2) {
        const pair = slice.slice(i, i + 2).map(e => ({
            text: `#${e.idx + 1} ${tgShort(e.val, 18)}`,
            callback_data: `ip_v:${e.idx}:${filter}:${p}`
        }));
        rows.push(pair);
    }
    rows.push(...tgPagerRow(p, totalPages, `ip:${filter}`));
    const actionRow = [{ text: '➕ Add IPs', callback_data: 'ip_add' }];
    if (dupCount > 0) actionRow.push({ text: `🧹 Dedupe (${dupCount})`, callback_data: 'ip_dedup' });
    rows.push(actionRow);
    rows.push([{ text: '« Network', callback_data: 'net' }, { text: '🏠 Menu', callback_data: 'menu' }]);

    const filterName = { all: 'All', v4: 'IPv4', v6: 'IPv6', dom: 'Domains' }[filter] || 'All';
    return {
        text: `<b>🌐 IP / CIDR / Domain Pool</b>\nFilter: <b>${filterName}</b> (${filtered.length} shown / ${all.length} total)` +
            (dupCount ? `\n⚠️ <b>${dupCount}</b> duplicate(s) detected.` : '') +
            `\n\nTap any item to edit or delete:`,
        kb: { inline_keyboard: rows }
    };
}

function tgBuildIpDetail(config, idx, filter, page) {
    const val = (config.ipList || [])[idx];
    if (val === undefined) return tgBuildIpPoolView(config, filter, page);
    const kind = { v4: 'IPv4 / CIDR', v6: 'IPv6 / CIDR', dom: 'Clean Domain' }[tgClassifyPool(val)];
    return {
        text: `<b>🌐 Pool Entry #${idx + 1}</b>\nType: <b>${kind}</b>\nValue: <code>${tgEscapeHtml(val)}</code>`,
        kb: {
            inline_keyboard: [
                [{ text: '✏️ Edit Value', callback_data: `ip_ed:${idx}` }, { text: '🗑 Delete', callback_data: `ip_del:${idx}:${filter}:${page}` }],
                [{ text: '« Back to Pool', callback_data: `ip:${filter}:${page}` }]
            ]
        }
    };
}

function tgBuildDomainsHub(config) {
    const w = config.domainsWorker || [];
    const p = config.domainsPages || [];
    return {
        text:
            `<b>☁️ Cloudflare Domains</b>\n` +
            `Worker Domains (TLS &amp; No-TLS): <b>${w.length}</b>\n` +
            `Pages Domains (TLS Only): <b>${p.length}</b>`,
        kb: {
            inline_keyboard: [
                [{ text: `⚙️ Worker Domains (${w.length})`, callback_data: 'dom_l:w:0' }],
                [{ text: `📄 Pages Domains (${p.length})`, callback_data: 'dom_l:p:0' }],
                [{ text: '« Network', callback_data: 'net' }, { text: '🏠 Menu', callback_data: 'menu' }]
            ]
        }
    };
}

function tgBuildDomainListView(config, kind, page = 0) {
    const list = kind === 'p' ? (config.domainsPages || []) : (config.domainsWorker || []);
    const title = kind === 'p' ? 'Pages Domains (TLS Only)' : 'Worker Domains (TLS & No-TLS)';
    const totalPages = Math.max(1, Math.ceil(list.length / TG_POOL_PAGE_SIZE));
    const p = Math.max(0, Math.min(page, totalPages - 1));
    const slice = list.slice(p * TG_POOL_PAGE_SIZE, (p + 1) * TG_POOL_PAGE_SIZE);

    const rows = slice.map((d, i) => {
        const idx = p * TG_POOL_PAGE_SIZE + i;
        return [{ text: `🗑 ${tgShort(d, 36)}`, callback_data: `dom_del:${kind}:${idx}:${p}` }];
    });
    rows.push(...tgPagerRow(p, totalPages, `dom_l:${kind}`));
    rows.push([{ text: '➕ Add Domain(s)', callback_data: `dom_add:${kind}` }]);
    rows.push([{ text: '« Domains', callback_data: 'dom' }, { text: '🏠 Menu', callback_data: 'menu' }]);
    return {
        text: `<b>☁️ ${title} (${list.length})</b>\n${list.length ? 'Tap a domain to remove it, or add new ones:' : 'No custom domains set (falls back to current host).'}`,
        kb: { inline_keyboard: rows }
    };
}

function tgBuildPortsView(config) {
    const rows = [
        [{ text: '── TLS Ports ──', callback_data: 'noop' }],
        ...tgBuildToggleRows(ALL_TLS_PORTS.map(p => [p, String(p)]), new Set(config.portListTLS || []), 'pt:t:', 3),
        [{ text: '── No-TLS Ports ──', callback_data: 'noop' }],
        ...tgBuildToggleRows(ALL_NOTLS_PORTS.map(p => [p, String(p)]), new Set(config.portListNoTLS || []), 'pt:n:', 3),
        [{ text: '« Network', callback_data: 'net' }, { text: '🏠 Menu', callback_data: 'menu' }]
    ];
    return { text: '<b>🔌 Global Ports</b>\nTap any port to toggle it on/off:', kb: { inline_keyboard: rows } };
}

async function handleManageCallback(cb, env, ctx, config, t = createTgCtx(cb, env, config)) {
    const data = String(cb.data || '');
    if (data === 'noop') return t.done();
    const hubMap = { src: tgBuildSourcesHub, net: tgBuildNetworkHub, dom: tgBuildDomainsHub, ports: tgBuildPortsView };
    if (hubMap[data]) return t.show(hubMap[data](config));
    if (data === 'src_spoof') return t.show(tgBuildSpoofPickerView(config, 'global', 'src'));
    if (data.startsWith('sl_spoof:')) {
        const idx = parseInt(data.slice(9), 10);
        return t.show(tgBuildSpoofPickerView(config, String(idx), `sl_v:${idx}`));
    }
    if (data.startsWith('spf_set:')) {
        const [, targetKey, val] = data.split(':');
        if (targetKey === 'global') {
            config.defaultSublinkSpoof = val === '__none__' ? '' : val;
            return t.show(tgBuildSpoofPickerView(await saveConfig(env, config), 'global', 'src'), 'Global Spoof UA saved!');
        }
        if (targetKey === 'qc') {
            const prefs = tgGetConvertPrefs(config);
            prefs.spoofUa = val === '__inherit__' ? '' : val;
            config.telegramConvertPrefs = prefs;
            const hasLast = !!(await env.KV.get(`tg_last_conv:${t.chatId}`).catch(() => null));
            return t.show(tgBuildConvertView(await saveConfig(env, config), hasLast), 'Quick Convert Spoof UA saved!');
        }
        const idx = parseInt(targetKey, 10), urlStr = (config.defaultSublink || [])[idx];
        if (!urlStr) return t.done('Not found', true);
        if (!config.sublinkSpoof || typeof config.sublinkSpoof !== 'object') config.sublinkSpoof = {};
        if (val === '__inherit__') delete config.sublinkSpoof[urlStr];
        else config.sublinkSpoof[urlStr] = val;
        config = await saveConfig(env, config);
        return t.show(tgBuildSubLinkDetail(config, idx, (await readSubMetaMap(env))[urlStr] || null), 'Spoof UA updated!');
    }
    if (data.startsWith('spf_cust:')) {
        const targetKey = data.slice(9), isGlobal = targetKey === 'global', isQc = targetKey === 'qc';
        const curUa = isGlobal
            ? resolveSpoofUa(config.defaultSublinkSpoof)
            : (isQc ? (resolveSpoofUa(config.telegramConvertPrefs?.spoofUa) || resolveSpoofUa(config.defaultSublinkSpoof)) : getSublinkEffectiveUa((config.defaultSublink || [])[parseInt(targetKey, 10)] || '', config));
        const back = isGlobal ? 'src_spoof' : (isQc ? 'conv_spoof' : `sl_spoof:${targetKey}`);
        return t.prompt('spf_cust', `🎭 Current UA: <code>${tgEscapeHtml(curUa || 'None')}</code>\n\nSend custom <b>User-Agent</b> string (or <code>-</code> to clear):`, back, { targetKey });
    }

    if (data.startsWith('cs:')) return t.show(tgBuildCustomServersView(config, parseInt(data.slice(3), 10) || 0));
    if (data.startsWith('cs_v:')) return t.show(tgBuildCustomServerDetail(config, parseInt(data.slice(5), 10)));
    if (data.startsWith('cs_flds:')) return t.show(tgBuildCustomServerFields(config, parseInt(data.slice(8), 10)));
    if (data.startsWith('cs_ftls:')) {
        const idx = parseInt(data.slice(8), 10), raw = (config.customServers || [])[idx], m = tgParseCustomMeta(raw);
        if (m) { config.customServers[idx] = tgUpdateCustomField(raw, 'tls', !m.tls); config = await saveConfig(env, config); }
        return t.show(tgBuildCustomServerFields(config, idx), 'TLS toggled');
    }
    if (data.startsWith('cs_f:')) {
        const [, idxStr, field] = data.split(':'), idx = parseInt(idxStr, 10);
        const labels = { name: 'Name / Remarks (send - to clear)', id: 'UUID / Password', addr: 'Server Address (IP or domain)', port: 'Server Port (1-65535)', host: 'WS Host (send - to clear)', path: 'WS Path (e.g. /ws)', sni: 'TLS SNI (send - to clear)' };
        if (!labels[field]) return t.done();
        const curVal = tgParseCustomMeta((config.customServers || [])[idx])?.[field] || '';
        return t.prompt('cs_field', `✏️ Server <b>#${idx + 1}</b> — <b>${labels[field]}</b>\nCurrent: <code>${tgEscapeHtml(curVal || '(empty)')}</code>\n\nSend the new value or /cancel:`, `cs_flds:${idx}`, { targetIdx: idx, targetField: field });
    }
    if (data.startsWith('cs_geo:') || data.startsWith('cs_flag:')) {
        const isFlag = data.startsWith('cs_flag:'), idx = parseInt(data.slice(isFlag ? 8 : 7), 10), raw = (config.customServers || [])[idx], m = tgParseCustomMeta(raw);
        if (!m?.addr) return t.done('Invalid server address', true);
        await t.done('Looking up GeoIP...');
        const host = m.addr.replace(/[\[\]]/g, ''), geo = (await lookupGeoBatch(env, ctx, [host], config, 12))[host] || null;
        if (isFlag && geo?.flag) {
            const cur = cleanStr(m.name), cleaned = startsWithFlagEmoji(cur) ? cur.replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '') : cur;
            config.customServers[idx] = tgRenameCustomLink(raw, `${geo.flag} ${cleaned}`.trim());
            config = await saveConfig(env, config);
        }
        const v = tgBuildCustomServerDetail(config, idx, geo);
        await tgEdit(t.token, t.chatId, t.msgId, v.text, v.kb);
        return true;
    }
    if (data === 'cs_flagall' || data === 'cs_flagall_ok') {
        const targets = [];
        (config.customServers || []).forEach((raw, idx) => { const m = tgParseCustomMeta(raw); if (m?.addr && !startsWithFlagEmoji(m.name)) targets.push({ idx, raw, m, host: m.addr.replace(/[\[\]]/g, '') }); });
        if (!targets.length) return t.done('All servers already have flags!', true);
        if (data === 'cs_flagall') return t.confirm(`🚩 Detect countries and prepend flag emojis to <b>${targets.length}</b> unflagged custom server(s)?`, '🚩 Yes, Auto Flag', 'cs_flagall_ok', 'cs:0');
        await t.done(`Detecting countries for ${targets.length} server(s)...`);
        const geoMap = await lookupGeoBatch(env, ctx, targets.map(x => x.host), config, 34);
        let updated = 0;
        targets.forEach(x => { if (geoMap[x.host]?.flag) { config.customServers[x.idx] = tgRenameCustomLink(x.raw, `${geoMap[x.host].flag} ${x.m.name}`.trim()); updated++; } });
        if (updated > 0) config = await saveConfig(env, config);
        const v = tgBuildCustomServersView(config, 0);
        await tgEdit(t.token, t.chatId, t.msgId, `✅ Flagged <b>${updated}</b> / ${targets.length} server(s).\n\n` + v.text, v.kb);
        return true;
    }
    if (data === 'cs_add') return t.prompt('add_srv', '📝 Send one or more server links (<code>vless://</code>, <code>vmess://</code>, <code>trojan://</code>) to add.\n\nSend /cancel to abort.', 'cs:0');
    if (data.startsWith('cs_ed:')) {
        const idx = parseInt(data.slice(6), 10);
        return t.prompt('ed_srv', `✏️ Replace Custom Server <b>#${idx + 1}</b>\nCurrent:\n<code>${tgEscapeHtml(tgShort((config.customServers || [])[idx] || '', 450))}</code>\n\nSend the new link or /cancel:`, `cs_v:${idx}`, { targetIdx: idx });
    }
    if (data.startsWith('cs_ren:')) {
        const idx = parseInt(data.slice(7), 10), curName = tgParseCustomMeta((config.customServers || [])[idx])?.name || '';
        return t.prompt('ren_srv', `🏷 Rename Custom Server <b>#${idx + 1}</b>\nCurrent: <code>${tgEscapeHtml(curName || '(none)')}</code>\n\nSend the new name or /cancel:`, `cs_v:${idx}`, { targetIdx: idx });
    }
    if (data.startsWith('cs_del:')) { const idx = parseInt(data.slice(7), 10); return t.confirm(`⚠️ Delete Custom Server <b>#${idx + 1}</b>?`, '🗑 Yes, Delete', `cs_delok:${idx}`, `cs_v:${idx}`); }
    if (data.startsWith('cs_delok:')) {
        const idx = parseInt(data.slice(9), 10);
        if (config.customServers?.[idx] !== undefined) { config.customServers.splice(idx, 1); config = await saveConfig(env, config); }
        return t.show(tgBuildCustomServersView(config, Math.floor(idx / TG_PAGE_SIZE)), 'Server deleted!');
    }

    if (data.startsWith('sl:')) return t.show(tgBuildSubLinksView(config, parseInt(data.slice(3), 10) || 0));
    if (data.startsWith('sl_v:')) {
        const idx = parseInt(data.slice(5), 10), urlStr = (config.defaultSublink || [])[idx] || '';
        return t.show(tgBuildSubLinkDetail(config, idx, urlStr ? (await readSubMetaMap(env))[urlStr] : null));
    }
    if (data.startsWith('sl_dedup:')) {
        const idx = parseInt(data.slice(9), 10), urlStr = (config.defaultSublink || [])[idx];
        if (!urlStr) return t.done('Not found', true);
        if (!config.sublinkDedupe || typeof config.sublinkDedupe !== 'object') config.sublinkDedupe = {};
        if (config.sublinkDedupe[urlStr] === false) delete config.sublinkDedupe[urlStr]; else config.sublinkDedupe[urlStr] = false;
        config = await saveConfig(env, config);
        return t.show(tgBuildSubLinkDetail(config, idx, (await readSubMetaMap(env))[urlStr] || null), config.sublinkDedupe[urlStr] === false ? 'Dedupe OFF for this link' : 'Dedupe ON for this link');
    }
    if (data.startsWith('sl_det:')) {
        const idx = parseInt(data.slice(7), 10), urlStr = (config.defaultSublink || [])[idx];
        if (!urlStr) return t.done('Not found', true);
        await t.done('Fetching title & traffic info...');
        const meta = await detectSubLinkMeta(urlStr, env, ctx, true, config);
        if (meta.name) { if (!config.sublinkNames) config.sublinkNames = {}; config.sublinkNames[urlStr] = meta.name; config = await saveConfig(env, config); }
        const v = tgBuildSubLinkDetail(config, idx, meta);
        await tgEdit(t.token, t.chatId, t.msgId, ((meta.name || meta.userinfo) ? '✅ Updated subscription info!\n\n' : 'ℹ️ No title or traffic headers found.\n\n') + v.text, v.kb);
        return true;
    }
    if (data.startsWith('sl_insp:')) {
        const idx = parseInt(data.slice(8), 10), urlStr = (config.defaultSublink || [])[idx];
        if (!urlStr) return t.done('Not found', true);
        await t.done('Inspecting subscription link...');
        const r = await inspectSubLink(urlStr, { allowedTransports: ALL_TRANSPORTS }, env, ctx, config);
        const fmtHint = r.format === 'clash_yaml' ? ' ⚠️ <i>Clash YAML — try spoofing v2rayNG or sing-box!</i>'
            : (r.format === 'html_blocked' ? ' ⚠️ <i>Returned HTML page — try spoofing a client UA!</i>' : '');
        const pStr = Object.entries(r.protocols || {}).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join(' · ') || '-';
        const tStr = Object.entries(r.transports || {}).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join(' · ') || '-';
        const msg = r.ok
            ? `<b>🩺 Sub Link #${idx + 1} Inspection</b>\n` +
              `HTTP: <b>${r.status}</b> (${r.ms} ms) · Format: <code>${tgEscapeHtml(r.format)}</code>${fmtHint}\n` +
              `Spoof UA: <code>${tgEscapeHtml(r.ua || 'None')}</code>\n` +
              `Found: <b>${r.totalFound}</b> → Tunnelable: <b>${r.matchedCount}</b> (Unique: <b>${r.uniqueCount}</b>, Dups: ${r.dupCount}, Skipped: ${r.skippedCount})\n` +
              `Protocols: <code>${tgEscapeHtml(pStr)}</code>\nTransports: <code>${tgEscapeHtml(tStr)}</code>`
            : `<b>🩺 Sub Link #${idx + 1} Inspection Failed</b>\nHTTP: <b>${r.status || 'Timeout/Error'}</b> (${r.ms} ms) · Spoof UA: <code>${tgEscapeHtml(r.ua || 'None')}</code>`;
        await tgEdit(t.token, t.chatId, t.msgId, msg, { inline_keyboard: [[{ text: '🔄 Re-test', callback_data: `sl_insp:${idx}` }, { text: '🎭 Spoof UA', callback_data: `sl_spoof:${idx}` }], [{ text: '« Back', callback_data: `sl_v:${idx}` }]] });
        return true;
    }
    if (data === 'sl_add') return t.prompt('add_sub', '🔗 Send external subscription URL(s) (<code>https://...</code>). Optional label: <code>URL | Name</code>\n\nSend /cancel to abort.', 'sl:0');
    if (data.startsWith('sl_ren:')) {
        const idx = parseInt(data.slice(7), 10), curLbl = (config.sublinkNames || {})[(config.defaultSublink || [])[idx] || ''] || '';
        return t.prompt('ren_sub', `🏷 Rename External Sub Link <b>#${idx + 1}</b>\nCurrent: <code>${tgEscapeHtml(curLbl || '(unnamed)')}</code>\n\nSend a new label (or <code>-</code> to clear, /cancel to abort):`, `sl_v:${idx}`, { targetIdx: idx });
    }
    if (data.startsWith('sl_del:')) { const idx = parseInt(data.slice(7), 10); return t.confirm(`⚠️ Delete External Sub Link <b>#${idx + 1}</b>?`, '🗑 Yes, Delete', `sl_delok:${idx}`, `sl_v:${idx}`); }
    if (data.startsWith('sl_delok:')) {
        const idx = parseInt(data.slice(9), 10), removed = config.defaultSublink?.[idx];
        if (removed !== undefined) {
            config.defaultSublink.splice(idx, 1);
            if (config.sublinkNames?.[removed] && !config.defaultSublink.includes(removed)) delete config.sublinkNames[removed];
            if (config.sublinkDedupe && (removed in config.sublinkDedupe) && !config.defaultSublink.includes(removed)) delete config.sublinkDedupe[removed];
            if (config.sublinkSpoof && (removed in config.sublinkSpoof) && !config.defaultSublink.includes(removed)) delete config.sublinkSpoof[removed];
            config = await saveConfig(env, config);
        }
        return t.show(tgBuildSubLinksView(config, Math.floor(idx / TG_PAGE_SIZE)), 'Sub link deleted!');
    }

    if (data.startsWith('ip:')) { const [, flt, pStr] = data.split(':'); return t.show(tgBuildIpPoolView(config, flt || 'all', parseInt(pStr, 10) || 0)); }
    if (data.startsWith('ip_v:')) { const [, idxStr, flt, pStr] = data.split(':'); return t.show(tgBuildIpDetail(config, parseInt(idxStr, 10), flt || 'all', parseInt(pStr, 10) || 0)); }
    if (data === 'ip_add') return t.prompt('add_ip', '🌐 Send IP(s), CIDR(s), or domain(s) (comma or newline separated) to add to Global Pool.\n\nSend /cancel to abort.', 'ip:all:0');
    if (data.startsWith('ip_ed:')) {
        const idx = parseInt(data.slice(6), 10);
        return t.prompt('ed_ip', `✏️ Current: <code>${tgEscapeHtml(config.ipList?.[idx] || '')}</code>\nSend the new IP / CIDR / Domain value:\n\nSend /cancel to abort.`, `ip_v:${idx}:all:0`, { targetIdx: idx });
    }
    if (data.startsWith('ip_del:')) {
        const [, idxStr, flt, pStr] = data.split(':'), idx = parseInt(idxStr, 10), val = config.ipList?.[idx];
        if (val === undefined) return t.done('Not found', true);
        return t.confirm(`⚠️ Remove <code>${tgEscapeHtml(val)}</code> from IP / Domain Pool?`, '🗑 Yes, Delete', `ip_delok:${idx}:${flt || 'all'}:${pStr || 0}`, `ip_v:${idx}:${flt || 'all'}:${pStr || 0}`);
    }
    if (data.startsWith('ip_delok:')) {
        const [, idxStr, flt, pStr] = data.split(':'), idx = parseInt(idxStr, 10);
        if (config.ipList?.[idx] !== undefined) { config.ipList.splice(idx, 1); config = await saveConfig(env, config); }
        return t.show(tgBuildIpPoolView(config, flt || 'all', parseInt(pStr, 10) || 0), 'Removed from pool!');
    }
    if (data === 'ip_dedup') {
        const all = config.ipList || [], dupCount = all.length - new Set(all.map(tgPoolNormalize).filter(Boolean)).size;
        return dupCount ? t.confirm(`🧹 Remove <b>${dupCount}</b> duplicate entry(s) from the Global IP / Domain Pool?`, '🧹 Yes, Dedupe', 'ip_dedup_ok', 'ip:all:0') : t.done('No duplicates found', true);
    }
    if (data === 'ip_dedup_ok') {
        const seen = new Set(), before = (config.ipList || []).length;
        config.ipList = (config.ipList || []).filter(item => { const k = tgPoolNormalize(item); if (!k || seen.has(k)) return false; seen.add(k); return true; });
        const removed = before - config.ipList.length;
        if (removed > 0) config = await saveConfig(env, config);
        return t.show(tgBuildIpPoolView(config, 'all', 0), removed ? `Removed ${removed} duplicate(s)!` : 'No duplicates found');
    }

    if (data.startsWith('dom_l:')) { const [, kind, pStr] = data.split(':'); return t.show(tgBuildDomainListView(config, kind, parseInt(pStr, 10) || 0)); }
    if (data.startsWith('dom_add:')) { const kind = data.slice(8); return t.prompt(kind === 'p' ? 'add_dom_p' : 'add_dom_w', `☁️ Send ${kind === 'p' ? 'Pages' : 'Worker'} domain(s) (comma or newline separated).\n\nSend /cancel to abort.`, `dom_l:${kind}:0`); }
    if (data.startsWith('dom_del:')) {
        const [, kind, idxStr, pStr] = data.split(':'), idx = parseInt(idxStr, 10), dom = (kind === 'p' ? config.domainsPages : config.domainsWorker)?.[idx];
        return dom ? t.confirm(`⚠️ Remove ${kind === 'p' ? 'Pages' : 'Worker'} domain <code>${tgEscapeHtml(dom)}</code>?`, '🗑 Yes, Remove', `dom_delok:${kind}:${idx}:${pStr || 0}`, `dom_l:${kind}:${pStr || 0}`) : t.done('Not found', true);
    }
    if (data.startsWith('dom_delok:')) {
        const [, kind, idxStr, pStr] = data.split(':'), idx = parseInt(idxStr, 10), arr = kind === 'p' ? config.domainsPages : config.domainsWorker;
        if (arr?.[idx] !== undefined) { arr.splice(idx, 1); config = await saveConfig(env, config); }
        return t.show(tgBuildDomainListView(config, kind, parseInt(pStr, 10) || 0), 'Domain removed!');
    }
    if (data.startsWith('pt:')) {
        const [, kind, portStr] = data.split(':'), port = parseInt(portStr, 10), key = kind === 'n' ? 'portListNoTLS' : 'portListTLS';
        const cur = new Set(config[key] || []);
        if (cur.has(port)) cur.delete(port); else cur.add(port);
        config[key] = [...cur];
        return t.show(tgBuildPortsView(await saveConfig(env, config)), `Port ${port} ${cur.has(port) ? 'enabled' : 'disabled'}`);
    }
    return false;
}

async function handleManageTextInput(st, text, chatId, env, config) {
    const token = config.telegramBotToken;
    const mode = st.mode;
    if (!mode) return false;

    const clearMode = async () => { delete st.mode; delete st.targetIdx; delete st.targetField; delete st.targetKey; await tgSetState(env, chatId, st); };

    if (mode === 'spf_cust') {
        const key = st.targetKey, val = cleanStr(text);
        const nextVal = val === '-' ? '' : val;
        if (key === 'global') {
            config.defaultSublinkSpoof = nextVal;
            await clearMode();
            const v = tgBuildSpoofPickerView(await saveConfig(env, config), 'global', 'src');
            await tgSend(token, chatId, '✅ Global Spoof UA updated!\n\n' + v.text, v.kb);
            return true;
        }
        if (key === 'qc') {
            const prefs = tgGetConvertPrefs(config);
            prefs.spoofUa = nextVal;
            config.telegramConvertPrefs = prefs;
            await clearMode();
            const hasLast = !!(await env.KV.get(`tg_last_conv:${chatId}`).catch(() => null));
            const v = tgBuildConvertView(await saveConfig(env, config), hasLast);
            await tgSend(token, chatId, '✅ Quick Convert Spoof UA updated!\n\n' + v.text, v.kb);
            return true;
        }
        const idx = parseInt(key, 10), urlStr = (config.defaultSublink || [])[idx];
        if (urlStr) {
            if (!config.sublinkSpoof || typeof config.sublinkSpoof !== 'object') config.sublinkSpoof = {};
            if (!nextVal) delete config.sublinkSpoof[urlStr];
            else config.sublinkSpoof[urlStr] = nextVal;
            config = await saveConfig(env, config);
        }
        await clearMode();
        const v = tgBuildSubLinkDetail(config, idx);
        await tgSend(token, chatId, '✅ Spoof UA updated!\n\n' + v.text, v.kb);
        return true;
    }

    if (mode === 'cs_field') {
        const idx = st.targetIdx, field = st.targetField;
        const val = cleanStr(text);
        if (field === 'port') {
            const p = parseInt(val, 10);
            if (!(p > 0 && p <= 65535)) { await tgSend(token, chatId, '⚠️ Enter a valid port (1–65535) or /cancel.'); return true; }
        } else if ((field === 'id' || field === 'addr') && !val) {
            await tgSend(token, chatId, '⚠️ Value cannot be empty. Try again or /cancel.');
            return true;
        }
        if (config.customServers?.[idx] !== undefined) {
            const nextVal = (val === '-' && ['name', 'host', 'sni'].includes(field)) ? '' : val;
            config.customServers[idx] = tgUpdateCustomField(config.customServers[idx], field, nextVal);
            config = await saveConfig(env, config);
        }
        await clearMode();
        const v = tgBuildCustomServerFields(config, idx);
        await tgSend(token, chatId, '✅ Field updated!\n\n' + v.text, v.kb);
        return true;
    }

    if (mode === 'ed_srv') {
        const idx = st.targetIdx;
        const link = cleanStr(text.split(/[\r\n]+/)[0]);
        const parsed = parseConfigSource(link);
        if (!parsed.tunnelable.length || !/^(vmess|vless|trojan):\/\//i.test(link)) {
            await tgSend(token, chatId, '⚠️ Not a valid WebSocket VMess/VLESS/Trojan link. Try again or send /cancel.');
            return true;
        }
        if (config.customServers?.[idx] !== undefined) {
            config.customServers[idx] = link;
            config = await saveConfig(env, config);
        }
        await clearMode();
        const v = tgBuildCustomServerDetail(config, idx);
        await tgSend(token, chatId, '✅ Server link updated!\n\n' + v.text, v.kb);
        return true;
    }
    if (mode === 'ren_srv') {
        const idx = st.targetIdx;
        if (config.customServers?.[idx] !== undefined) {
            config.customServers[idx] = tgRenameCustomLink(config.customServers[idx], text);
            config = await saveConfig(env, config);
        }
        await clearMode();
        const v = tgBuildCustomServerDetail(config, idx);
        await tgSend(token, chatId, '✅ Server renamed!\n\n' + v.text, v.kb);
        return true;
    }
    if (mode === 'ren_sub') {
        const idx = st.targetIdx;
        const subUrl = config.defaultSublink?.[idx];
        if (subUrl) {
            const label = cleanStr(text);
            if (!label || label === '-') delete config.sublinkNames[subUrl];
            else config.sublinkNames[subUrl] = label;
            config = await saveConfig(env, config);
        }
        await clearMode();
        const v = tgBuildSubLinkDetail(config, idx);
        await tgSend(token, chatId, '✅ Sub link label updated!\n\n' + v.text, v.kb);
        return true;
    }
    if (mode === 'ed_ip') {
        const idx = st.targetIdx;
        const val = toStrArray(text)[0];
        if (!val) { await tgSend(token, chatId, '⚠️ Send a valid IP, CIDR, or domain (or /cancel).'); return true; }
        if (config.ipList?.[idx] !== undefined) {
            config.ipList[idx] = val;
            config = await saveConfig(env, config);
        }
        await clearMode();
        const v = tgBuildIpPoolView(config, 'all', Math.floor(idx / TG_POOL_PAGE_SIZE));
        await tgSend(token, chatId, '✅ Pool entry updated!\n\n' + v.text, v.kb);
        return true;
    }
    if (mode === 'add_dom_w' || mode === 'add_dom_p') {
        const kind = mode === 'add_dom_p' ? 'p' : 'w';
        const arr = kind === 'p' ? config.domainsPages : config.domainsWorker;
        const seen = new Set(arr.map(x => x.toLowerCase()));
        let added = 0;
        for (const d of toStrArray(text)) {
            if (!seen.has(d.toLowerCase())) { arr.push(d); seen.add(d.toLowerCase()); added++; }
        }
        await clearMode();
        if (added > 0) config = await saveConfig(env, config);
        const v = tgBuildDomainListView(config, kind, 0);
        await tgSend(token, chatId, `✅ Added <b>${added}</b> domain(s).\n\n` + v.text, v.kb);
        return true;
    }
    return false;
}

// @edgerelay-module: src/telegram-sub-editor.js
const TG_ECH_PRESETS = {
    cf_udp: { label: 'CF + UDP 1.1.1.1', dom: 'crypto.cloudflare.com', dns: 'udp://1.1.1.1' },
    cf_doh: { label: 'CF + DoH 1.1.1.1', dom: 'cloudflare-ech.com', dns: 'https://1.1.1.1/dns-query' },
    cf_dot: { label: 'CF + DoT 1.1.1.1', dom: 'crypto.cloudflare.com', dns: 'tls://1.1.1.1' },
    cf_gudp: { label: 'CF + UDP 8.8.8.8', dom: 'cloudflare-ech.com', dns: 'udp://8.8.8.8' },
    cf_h3: { label: 'CF + H3 1.1.1.1', dom: 'cloudflare-ech.com', dns: 'h3://1.1.1.1/dns-query' }
};

function tgBuildNewSubMenu() {
    return {
        text: '<b>➕ Create New Subscription</b>\nChoose a starting template (you can customize every setting right after):',
        kb: {
            inline_keyboard: [
                [{ text: '🤖 Auto (Detect Client Core)', callback_data: 'sub_mk:auto' }],
                [{ text: '⚡ Sing-box Clean (JSON)', callback_data: 'sub_mk:sb' }],
                [{ text: '🛡 Xray F&F (Patterniha)', callback_data: 'sub_mk:fnf' }],
                [{ text: '🌐 Xray Standard (URIs)', callback_data: 'sub_mk:xr' }],
                [{ text: '« Subscriptions', callback_data: 'subs:0' }, { text: '🏠 Menu', callback_data: 'menu' }]
            ]
        }
    };
}

function tgBuildSubEditHub(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const echTxt = (sub.echConfig || sub.echDns) ? `${sub.echConfig || ''}${sub.echDns ? ' + ' + sub.echDns : ''}` : 'OFF';
    const text =
        `<b>⚙️ Edit: ${tgEscapeHtml(sub.name)}</b>\n` +
        `───────────────────\n` +
        `🔗 Path: <code>${tgEscapeHtml(sub.path)}</code>\n` +
        `⚙️ Core: <b>${sub.coreType === 'auto' ? 'Auto (Client UA)' : (sub.coreType === 'xray' ? 'Xray' : 'Sing-box')}</b> · Format: <b>${sub.outputFormat}</b>\n` +
        `🔌 Sources: Custom <b>${sub.includeCustomServers ? 'ON' : 'OFF'}</b> · SubLinks <b>${sub.includeSubLinks ? 'ON' : 'OFF'}</b>\n` +
        `🧹 Dedupe: <b>${sub.dedupeServers !== false ? 'ON' : 'OFF'}</b> · Prefix: <code>${sub.subPrefixMode === 'name' ? '[SubName/1]' : '[1/1]'}</code>\n` +
        `🎛 Modes: <code>${tgEscapeHtml((sub.genModes || []).join(', ') || 'none')}</code>\n` +
        `🛡 Method: <b>${tgEscapeHtml(sub.fragmentMode || 'none')}</b> · ECH: <code>${tgEscapeHtml(tgShort(echTxt, 28))}</code>\n` +
        `🔐 Auth: <b>${tgEscapeHtml(sub.proxyAuthMode || 'inherit')}</b> · Pools: IP=${sub.ipPoolMode}, Dom=${sub.domainsMode}, Port=${sub.portsMode}`;

    return {
        text,
        kb: {
            inline_keyboard: [
                [{ text: '🏷 Rename', callback_data: `se_ren:${idx}` }, { text: '🔗 Edit Path', callback_data: `se_path:${idx}` }],
                [{ text: '🎲 Random Path', callback_data: `se_rpath:${idx}` }, { text: `🎛 Modes (${(sub.genModes || []).length})`, callback_data: `se_modes:${idx}` }, { text: `🔌 Tr (${(sub.allowedTransports || ['ws']).length})`, callback_data: `se_trs:${idx}` }],
                [
                    { text: `📝 Custom: ${sub.includeCustomServers ? 'ON' : 'OFF'}`, callback_data: `se_t:${idx}:includeCustomServers` },
                    { text: `🔗 SubLinks: ${sub.includeSubLinks ? 'ON' : 'OFF'}`, callback_data: `se_t:${idx}:includeSubLinks` }
                ],
                [
                    { text: `🧹 Dedupe: ${sub.dedupeServers !== false ? 'ON' : 'OFF'}`, callback_data: `se_t:${idx}:dedupeServers` },
                    { text: `🏷 Prefix: ${sub.subPrefixMode === 'name' ? 'Name/1' : '1/1'}`, callback_data: `se_t:${idx}:subPrefixMode` }
                ],
                [{ text: '🤖 Core & Auto Rules', callback_data: `se_auto:${idx}` }, { text: '🛡 Fragment & F&F', callback_data: `se_frag:${idx}` }],
                [{ text: '🔒 ECH & DNS', callback_data: `se_ech:${idx}` }, { text: '🧬 TLS / FP / ALPN', callback_data: `se_tls:${idx}` }],
                [{ text: '🌐 Auth & Overrides', callback_data: `se_adv:${idx}` }],
                [{ text: '➕ Extra Servers', callback_data: `se_extra:${idx}` }, { text: '« Profile View', callback_data: `sub:${idx}` }]
            ]
        }
    };
}

function tgBuildSubModesView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const rows = tgBuildToggleRows(TG_GEN_MODE_ITEMS, new Set(sub.genModes || []), `se_m:${idx}:`, 2);
    rows.push([{ text: '« Edit Profile', callback_data: `se:${idx}` }]);
    return { text: `<b>🎛 Generation Modes — ${tgEscapeHtml(sub.name)}</b>\nTap to toggle output variants:`, kb: { inline_keyboard: rows } };
}

function tgBuildSubAutoView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const coreTxt = sub.coreType === 'auto' ? 'Auto (Client UA)' : (sub.coreType === 'xray' ? 'Xray' : 'Sing-box');
    const fbLabel = { xray_plain: 'Xray Plain', xray_base64: 'Xray Base64', singbox: 'Sing-box' }[sub.autoFallback] || 'Xray Plain';
    const fullLabel = { auto: 'Auto (SFA/SFI/SFM)', always: 'Always Full', never: 'Outbounds Only' }[sub.singboxFullMode] || 'Auto (SFA/SFI/SFM)';
    const dualLabel = sub.autoDualCore === 'singbox' ? 'Sing-box' : 'Xray URIs';
    const rows = [
        [{ text: `⚙️ Core: ${coreTxt}`, callback_data: `se_at:${idx}:coreType` }, { text: `📦 Full SB: ${fullLabel}`, callback_data: `se_at:${idx}:singboxFullMode` }]
    ];
    if (sub.coreType === 'auto') {
        rows.push([
            { text: `🔄 Dual-Core: ${dualLabel}`, callback_data: `se_at:${idx}:autoDualCore` },
            { text: `🌐 Fallback: ${fbLabel}`, callback_data: `se_at:${idx}:autoFallback` }
        ]);
    }
    rows.push([{ text: '« Edit Profile', callback_data: `se:${idx}` }]);
    return {
        text:
            `<b>🤖 Core &amp; Auto-Detect — ${tgEscapeHtml(sub.name)}</b>\n` +
            `Core: <b>${coreTxt}</b>\n` +
            `Sing-box Full Profile: <b>${fullLabel}</b>\n` +
            (sub.coreType === 'auto'
                ? `Dual-Core (v2rayN/Throne): <b>${dualLabel}</b>\nFallback (Browser/Unknown): <b>${fbLabel}</b>\n<i>Query override also supported: <code>?target=singbox</code>, <code>?target=singbox-full</code>, <code>?target=xray</code>, <code>?target=base64</code></i>`
                : '<i>Switch Core to Auto to enable automatic User-Agent detection.</i>'),
        kb: { inline_keyboard: rows }
    };
}

function tgBuildSubTransportsView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const rows = tgBuildToggleRows(TG_TRANSPORT_ITEMS, new Set(normalizeTransports(sub.allowedTransports)), `se_tr:${idx}:`, 2);
    rows.push([{ text: '« Edit Profile', callback_data: `se:${idx}` }]);
    return {
        text: `<b>🔌 Allowed Transports — ${tgEscapeHtml(sub.name)}</b>\n` +
            (sub.domainsMode === 'direct' ? 'CF Domains = <code>direct</code> (all 4 transports active).' : '<i>Note: Non-WS transports only activate when CF Domains = <code>direct</code>.</i>'),
        kb: { inline_keyboard: rows }
    };
}

function tgBuildSubFragView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const cur = sub.fragmentMode || 'none';
    const methods = [['none', 'None'], ['tls_fragment', 'TLS Fragment'], ['tls_record_fragment', 'Record Frag'], ['fnf', 'F&F Patterniha']];
    const rows = [
        methods.slice(0, 2).map(([k, l]) => ({ text: `${cur === k ? '✓ ' : ''}${l}`, callback_data: `se_fm:${idx}:${k}` })),
        methods.slice(2, 4).map(([k, l]) => ({ text: `${cur === k ? '✓ ' : ''}${l}`, callback_data: `se_fm:${idx}:${k}` }))
    ];
    let info = `<b>🛡 Fragment &amp; F&amp;F — ${tgEscapeHtml(sub.name)}</b>\nMethod: <b>${cur}</b>`;
    if (cur === 'tls_fragment') {
        info += `\nFallback Delay: <code>${tgEscapeHtml(sub.fragmentFallbackDelay || '450ms')}</code>`;
        rows.push([{ text: '⏱ Edit Fallback Delay', callback_data: `se_fdel:${idx}` }]);
    } else if (cur === 'fnf') {
        const csList = config.csPresets || [];
        const fmList = config.fmPresets || [];
        const curCs = csList.find(p => p.id === sub.fnfCsId)?.name || 'None';
        const curFm = fmList.find(p => p.id === sub.fnfFmId)?.name || 'None';
        info += `\nCS Preset: <b>${tgEscapeHtml(curCs)}</b>\nFM Preset: <b>${tgEscapeHtml(curFm)}</b>`;
        csList.slice(0, 4).forEach((p, i) => rows.push([{ text: `${sub.fnfCsId === p.id ? '✓ ' : ''}CS: ${tgShort(p.name, 28)}`, callback_data: `se_cs:${idx}:${i}` }]));
        fmList.slice(0, 4).forEach((p, i) => rows.push([{ text: `${sub.fnfFmId === p.id ? '✓ ' : ''}FM: ${tgShort(p.name, 28)}`, callback_data: `se_fmp:${idx}:${i}` }]));
    }
    info += `\nDial Mode: <code>${tgEscapeHtml(sub.dialMode || 'None')}</code>` + (sub.dialModeV6 ? ` · v6: <code>${tgEscapeHtml(sub.dialModeV6)}</code>` : '');
    rows.push([
        { text: `🎭 Dial: ${tgShort(sub.dialMode || 'None', 12)}`, callback_data: `se_dm:${idx}` },
        { text: `🎭 v6: ${tgShort(sub.dialModeV6 || 'Same', 12)}`, callback_data: `se_dm6:${idx}` }
    ]);
    rows.push([{ text: '« Edit Profile', callback_data: `se:${idx}` }]);
    return { text: info, kb: { inline_keyboard: rows } };
}

function tgBuildSubEchView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const rows = Object.entries(TG_ECH_PRESETS).map(([k, p]) => [{ text: `🔒 ${p.label}`, callback_data: `se_echp:${idx}:${k}` }]);
    rows.push([{ text: `🧬 Keep Original ECH: ${sub.echKeepOriginal ? 'ON' : 'OFF'}`, callback_data: `se_t:${idx}:echKeepOriginal` }]);
    rows.push([{ text: '✏️ Custom ECH+DNS', callback_data: `se_echc:${idx}` }, { text: '✖ Disable ECH', callback_data: `se_echp:${idx}:off` }]);
    if (sub.coreType === 'singbox') {
        rows.push([{ text: `📐 Sing-box Schema: ${sub.echSingboxMode || 'modern'}`, callback_data: `se_echs:${idx}` }]);
    }
    rows.push([{ text: '« Edit Profile', callback_data: `se:${idx}` }]);
    return {
        text:
            `<b>🔒 ECH &amp; DNS — ${tgEscapeHtml(sub.name)}</b>\n` +
            `Domain/Config: <code>${tgEscapeHtml(sub.echConfig || '(disabled)')}</code>\n` +
            `DNS Server: <code>${tgEscapeHtml(sub.echDns || '(none)')}</code>` +
            (sub.coreType === 'singbox' ? `\nSing-box Schema: <b>${tgEscapeHtml(sub.echSingboxMode || 'modern')}</b>` : ''),
        kb: { inline_keyboard: rows }
    };
}

function tgBuildSubTlsView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const fpLabel = sub.fpMode === 'custom' ? (sub.fpCustom || 'custom') : (sub.fpMode || 'random_list');
    const alpnLabel = sub.alpnMode === 'custom' ? (sub.alpnCustom || 'custom') : (sub.alpnMode || 'random_list');
    const insLabel = sub.allowInsecure === 'original' ? 'Original' : (sub.allowInsecure ? 'ON' : 'OFF');
    const hdrLabel = sub.headersMode || (sub.randomizeHeaders ? 'random' : 'none');
    return {
        text:
            `<b>🧬 TLS, Fingerprint &amp; Headers — ${tgEscapeHtml(sub.name)}</b>\n` +
            `FP: <code>${tgEscapeHtml(fpLabel)}</code> · ALPN: <code>${tgEscapeHtml(alpnLabel)}</code>\n` +
            `Insecure: <b>${insLabel}</b> · Headers: <b>${tgEscapeHtml(hdrLabel)}</b> · PktEnc: <code>${tgEscapeHtml(sub.packetEncoding || 'xudp')}</code>`,
        kb: {
            inline_keyboard: [
                [{ text: `FP: ${fpLabel}`, callback_data: `se_t:${idx}:fpMode` }, { text: `ALPN: ${alpnLabel}`, callback_data: `se_t:${idx}:alpnMode` }],
                [
                    { text: `Insecure: ${insLabel}`, callback_data: `se_t:${idx}:allowInsecure` },
                    { text: `Rand SNI: ${sub.randomizeSniPrefix ? 'ON' : 'OFF'}`, callback_data: `se_t:${idx}:randomizeSniPrefix` }
                ],
                [
                    { text: `Headers: ${hdrLabel}`, callback_data: `se_t:${idx}:headersMode` },
                    { text: `PktEnc: ${sub.packetEncoding || 'xudp'}`, callback_data: `se_t:${idx}:packetEncoding` }
                ],
                [{ text: '« Edit Profile', callback_data: `se:${idx}` }]
            ]
        }
    };
}

function tgBuildSubAdvView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const tokObj = sub.proxyAuthMode === 'token' ? (config.proxyTokens || []).find(t => t.id === sub.proxyTokenId) : null;
    const rows = [[{ text: `🔐 Auth Mode: ${sub.proxyAuthMode || 'inherit'}`, callback_data: `se_t:${idx}:proxyAuthMode` }]];
    if (sub.proxyAuthMode === 'token') {
        rows.push([{ text: `🔑 Token: ${tokObj ? tgShort(tokObj.name, 22) : 'Select Token...'}`, callback_data: `se_toks:${idx}` }]);
    }
    rows.push([
        { text: `🌐 IP Pool: ${sub.ipPoolMode}`, callback_data: `se_t:${idx}:ipPoolMode` },
        ...(sub.ipPoolMode === 'custom' ? [{ text: `✏️ IPs (${(sub.customIpList || []).length})`, callback_data: `se_ips:${idx}` }] : [])
    ]);
    rows.push([
        { text: `☁️ Domains: ${sub.domainsMode}`, callback_data: `se_t:${idx}:domainsMode` },
        ...(sub.domainsMode === 'custom' ? [{ text: '✏️ Worker', callback_data: `se_dw:${idx}` }, { text: '✏️ Pages', callback_data: `se_dp:${idx}` }] : [])
    ]);
    rows.push([
        { text: `🔌 Ports: ${sub.portsMode}`, callback_data: `se_t:${idx}:portsMode` },
        ...(sub.portsMode === 'custom' ? [{ text: '🔌 Select Ports', callback_data: `se_pt:${idx}` }] : [])
    ]);
    rows.push([{ text: '🌐 Website URL', callback_data: `se_web:${idx}` }, { text: '💬 Support URL', callback_data: `se_sup:${idx}` }]);
    rows.push([{ text: '« Edit Profile', callback_data: `se:${idx}` }]);
    return {
        text:
            `<b>🌐 Auth, URLs &amp; Pool Overrides — ${tgEscapeHtml(sub.name)}</b>\n` +
            `Proxy Auth: <b>${tgEscapeHtml(sub.proxyAuthMode || 'inherit')}</b>` +
            (tokObj ? ` (<b>${tgEscapeHtml(tokObj.name)}</b> · ${tgFormatExpiryShort(tokObj.expiresAt)})` : '') + '\n' +
            `IP=<code>${sub.ipPoolMode}</code> · Domains=<code>${sub.domainsMode}</code> · Ports=<code>${sub.portsMode}</code>\n` +
            `<i>Tip: Set any pool to <code>direct</code> to keep the original server's IP, Host/Path, or Port.</i>`,
        kb: { inline_keyboard: rows }
    };
}

function tgBuildSubTokenPicker(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    const tokens = config.proxyTokens || [];
    const rows = tokens.slice(0, 10).map((t, ti) => [{
        text: `${sub?.proxyTokenId === t.id ? '✓ ' : ''}🔑 ${tgShort(t.name, 22)} (${t.enabled === false ? 'Off' : tgFormatExpiryShort(t.expiresAt)})`,
        callback_data: `se_tok:${idx}:${ti}`
    }]);
    rows.push([{ text: '➕ New Timed Token', callback_data: 'tok_new' }, { text: '« Back', callback_data: `se_adv:${idx}` }]);
    return { text: `<b>🔑 Assign Managed Token — ${tgEscapeHtml(sub?.name || '')}</b>\nSelect a token from Token Manager:`, kb: { inline_keyboard: rows } };
}


function tgBuildSubPortsView(config, idx) {
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return tgBuildSubsListView(config, 0);
    const rows = [
        [{ text: '── Custom TLS Ports ──', callback_data: 'noop' }],
        ...tgBuildToggleRows(ALL_TLS_PORTS.map(p => [p, String(p)]), new Set(sub.customPortsTLS || []), `se_ptg:${idx}:t:`, 3),
        [{ text: '── Custom No-TLS Ports ──', callback_data: 'noop' }],
        ...tgBuildToggleRows(ALL_NOTLS_PORTS.map(p => [p, String(p)]), new Set(sub.customPortsNoTLS || []), `se_ptg:${idx}:n:`, 3),
        [{ text: '« Auth & Overrides', callback_data: `se_adv:${idx}` }]
    ];
    return { text: `<b>🔌 Custom Ports — ${tgEscapeHtml(sub.name)}</b>\nTap ports to toggle:`, kb: { inline_keyboard: rows } };
}

async function handleSubEditorCallback(cb, env, config, t = createTgCtx(cb, env, config)) {
    const data = String(cb.data || '');
    if (data === 'sub_new') return t.show(tgBuildNewSubMenu());
    if (data.startsWith('sub_mk:')) {
        const kind = data.slice(7);
        const base = { ...BASE_SUB_DEFAULTS, id: 'sub_' + generateRandomToken(6), enabled: true, path: '/sub-' + generateRandomToken(6).toLowerCase() };
        if (kind === 'auto') Object.assign(base, { name: 'Smart Auto Subscription', coreType: 'auto' });
        else if (kind === 'fnf') Object.assign(base, { name: 'Xray F&F', coreType: 'xray', fragmentMode: 'fnf', fnfCsId: config.csPresets?.[0]?.id || '', fnfFmId: config.fmPresets?.[0]?.id || '', fpMode: 'unsafe', alpnMode: 'h3', allowInsecure: false, headersMode: 'none', randomizeHeaders: false });
        else if (kind === 'xr') Object.assign(base, { name: 'Xray Standard', coreType: 'xray' });
        else Object.assign(base, { name: 'Sing-box Clean', coreType: 'singbox' });
        config.subscriptions.push(normalizeSubscription(base));
        const saved = await saveConfig(env, config);
        const v = tgBuildSubEditHub(saved, saved.subscriptions.length - 1);
        return t.show({ text: '✅ Subscription created!\n\n' + v.text, kb: v.kb }, 'Created!');
    }

    if (!data.startsWith('se')) return false;
    const parts = data.split(':'), cmd = parts[0], idx = parseInt(parts[1], 10);
    const sub = (config.subscriptions || [])[idx];
    if (!sub) return t.done('Subscription not found', true);

    const viewMap = { se: tgBuildSubEditHub, se_auto: tgBuildSubAutoView, se_modes: tgBuildSubModesView, se_trs: tgBuildSubTransportsView, se_frag: tgBuildSubFragView, se_ech: tgBuildSubEchView, se_tls: tgBuildSubTlsView, se_adv: tgBuildSubAdvView, se_pt: tgBuildSubPortsView, se_toks: tgBuildSubTokenPicker };
    if (viewMap[cmd]) return t.show(viewMap[cmd](config, idx));

    if (cmd === 'se_at') {
        const field = parts[2];
        const cycle = (arr, cur) => arr[(arr.indexOf(cur) + 1) % arr.length];
        if (field === 'coreType') sub.coreType = cycle(sub.fragmentMode === 'fnf' ? ['xray', 'auto'] : ['singbox', 'xray', 'auto'], sub.coreType || 'singbox');
        else if (field === 'singboxFullMode') sub.singboxFullMode = cycle(['auto', 'always', 'never'], sub.singboxFullMode || 'auto');
        else if (field === 'autoDualCore') sub.autoDualCore = sub.autoDualCore === 'singbox' ? 'xray' : 'singbox';
        else if (field === 'autoFallback') sub.autoFallback = cycle(['xray_plain', 'xray_base64', 'singbox'], sub.autoFallback || 'xray_plain');
        return t.show(tgBuildSubAutoView(await saveConfig(env, config), idx), 'Saved');
    }

    if (cmd === 'se_tok') {
        const tok = (config.proxyTokens || [])[parseInt(parts[2], 10)];
        if (tok) { sub.proxyAuthMode = 'token'; sub.proxyTokenId = tok.id; config = await saveConfig(env, config); }
        return t.show(tgBuildSubAdvView(config, idx), 'Token assigned!');
    }
    if (cmd === 'se_tr' || cmd === 'se_m') {
        const val = parts[2];
        const isTr = cmd === 'se_tr';
        const set = new Set(isTr ? normalizeTransports(sub.allowedTransports) : (sub.genModes || []));
        if (set.has(val)) {
            if (set.size <= 1 && (isTr || !cleanStr(sub.extraServers))) return t.done(`Keep at least 1 ${isTr ? 'transport' : 'mode'} active`, true);
            set.delete(val);
        } else if (!isTr || ALL_TRANSPORTS.includes(val)) set.add(val);
        if (isTr) sub.allowedTransports = [...set]; else sub.genModes = [...set];
        return t.show((isTr ? tgBuildSubTransportsView : tgBuildSubModesView)(await saveConfig(env, config), idx));
    }
    if (cmd === 'se_rpath') return t.confirm(`⚠️ Generate a new random path for <b>${tgEscapeHtml(sub.name)}</b>?\nCurrent clients subscribed to <code>${tgEscapeHtml(sub.path)}</code> will need the new URL.`, '🎲 Yes, Change Path', `se_rpath_ok:${idx}`, `se:${idx}`);
    if (cmd === 'se_rpath_ok') {
        const taken = new Set([normalizePath(config.adminPath, '/panel').toLowerCase(), ...(config.subscriptions || []).map(s => normalizePath(s.path).toLowerCase())]);
        let nextP = '';
        do { nextP = '/' + tgRandomSecret(16); } while (taken.has(nextP.toLowerCase()));
        sub.path = nextP;
        return t.show(tgBuildSubEditHub(await saveConfig(env, config), idx), 'Random path generated!');
    }
    if (cmd === 'se_fm') {
        sub.fragmentMode = parts[2];
        if (sub.fragmentMode === 'fnf') {
            if (sub.coreType !== 'auto') sub.coreType = 'xray';
            if (!sub.fnfCsId) sub.fnfCsId = config.csPresets?.[0]?.id || '';
            if (!sub.fnfFmId) sub.fnfFmId = config.fmPresets?.[0]?.id || '';
            if (sub.fpMode === 'random_list') sub.fpMode = 'unsafe';
        }
        return t.show(tgBuildSubFragView(await saveConfig(env, config), idx), 'Method updated');
    }
    if (cmd === 'se_cs' || cmd === 'se_fmp') {
        const list = cmd === 'se_cs' ? (config.csPresets || []) : (config.fmPresets || []);
        const p = list[parseInt(parts[2], 10)];
        if (p) { if (cmd === 'se_cs') sub.fnfCsId = p.id; else sub.fnfFmId = p.id; config = await saveConfig(env, config); }
        return t.show(tgBuildSubFragView(config, idx), 'Preset selected');
    }
    if (cmd === 'se_echp' || cmd === 'se_echs') {
        if (cmd === 'se_echp') {
            const k = parts[2];
            if (k === 'off') { sub.echConfig = ''; sub.echDns = ''; }
            else if (TG_ECH_PRESETS[k]) { sub.echConfig = TG_ECH_PRESETS[k].dom; sub.echDns = TG_ECH_PRESETS[k].dns; }
        } else {
            const ord = ['modern', 'legacy', 'outbound_only'];
            sub.echSingboxMode = ord[(ord.indexOf(sub.echSingboxMode || 'modern') + 1) % ord.length];
        }
        return t.show(tgBuildSubEchView(await saveConfig(env, config), idx), 'ECH updated');
    }
    if (cmd === 'se_dm') return t.show(tgBuildDialModeView(sub.dialMode, `se_dms:${idx}:`, `se_dmc:${idx}`, `se_frag:${idx}`, `Dial Mode — ${sub.name}`));
    if (cmd === 'se_dms') {
        const val = parts.slice(2).join(':');
        sub.dialMode = val === 'off' ? '' : val;
        return t.show(tgBuildSubFragView(await saveConfig(env, config), idx), 'Dial Mode updated!');
    }
    if (cmd === 'se_dmc') return t.prompt('se_dm', `🎭 Current Dial Mode: <code>${tgEscapeHtml(sub.dialMode || 'None')}</code>\n\nSend custom <b>dialMode</b> value (e.g. <code>Decoy222.auto.chatgpt.com</code> or <code>oob.0</code>, or <code>-</code> to clear):`, `se_dm:${idx}`, { targetIdx: idx });
    if (cmd === 'se_dm6') return t.show(tgBuildDialModeView(sub.dialModeV6, `se_dm6s:${idx}:`, `se_dm6c:${idx}`, `se_frag:${idx}`, `Dial Mode (IPv6) — ${sub.name}`, true));
    if (cmd === 'se_dm6s') {
        const val = parts.slice(2).join(':');
        sub.dialModeV6 = val === 'off' ? '' : val;
        return t.show(tgBuildSubFragView(await saveConfig(env, config), idx), 'IPv6 Dial Mode updated!');
    }
    if (cmd === 'se_dm6c') return t.prompt('se_dm6', `🎭 Current IPv6 Dial Mode: <code>${tgEscapeHtml(sub.dialModeV6 || 'Same as Default')}</code>\n\nSend custom IPv6 <b>dialMode</b> (e.g. <code>oob.0</code>, <code>none</code> to omit, or <code>-</code> for Same as Default):`, `se_dm6:${idx}`, { targetIdx: idx });
    if (cmd === 'se_ptg') {
        const key = parts[2] === 'n' ? 'customPortsNoTLS' : 'customPortsTLS', port = parseInt(parts[3], 10);
        const set = new Set(sub[key] || []);
        if (set.has(port)) set.delete(port); else set.add(port);
        sub[key] = [...set];
        return t.show(tgBuildSubPortsView(await saveConfig(env, config), idx));
    }
    if (cmd === 'se_t') {
        const field = parts[2];
        const cycle = (arr, cur) => arr[(arr.indexOf(cur) + 1) % arr.length];
        if (['includeCustomServers', 'includeSubLinks', 'dedupeServers', 'randomizeSniPrefix', 'echKeepOriginal'].includes(field)) sub[field] = !sub[field];
        else if (field === 'allowInsecure') { const nxt = cycle(['true', 'false', 'original'], sub.allowInsecure === 'original' ? 'original' : (sub.allowInsecure ? 'true' : 'false')); sub.allowInsecure = nxt === 'original' ? 'original' : (nxt === 'true'); }
        else if (field === 'headersMode') { sub.headersMode = cycle(['random', 'custom', 'original', 'none'], sub.headersMode || 'random'); sub.randomizeHeaders = sub.headersMode === 'random'; }
        else if (field === 'subPrefixMode') sub.subPrefixMode = sub.subPrefixMode === 'name' ? 'index' : 'name';
        else if (field === 'fpMode') sub.fpMode = cycle(['random_list', 'original', 'unsafe', 'none', 'omit', 'chrome', 'firefox', 'safari', 'ios', 'android', 'random'], sub.fpMode || 'random_list');
        else if (field === 'alpnMode') sub.alpnMode = cycle(['random_list', 'original', 'h3', 'h2', 'http/1.1', 'none'], sub.alpnMode || 'random_list');
        else if (field === 'packetEncoding') sub.packetEncoding = cycle(['xudp', 'packet', 'original', 'none'], sub.packetEncoding || 'xudp');
        else if (field === 'proxyAuthMode') sub.proxyAuthMode = cycle(['inherit', 'disabled', 'token'], sub.proxyAuthMode || 'inherit');
        else if (['ipPoolMode', 'domainsMode', 'portsMode'].includes(field)) {
            sub[field] = cycle(['global', 'custom', 'direct'], sub[field] || 'global');
            if (field === 'portsMode' && sub.portsMode === 'custom' && !sub.customPortsTLS?.length && !sub.customPortsNoTLS?.length) {
                sub.customPortsTLS = [...(config.portListTLS || [443])]; sub.customPortsNoTLS = [...(config.portListNoTLS || [80])];
            }
        }
        const saved = await saveConfig(env, config);
        const isTls = ['fpMode', 'alpnMode', 'allowInsecure', 'randomizeSniPrefix', 'headersMode', 'packetEncoding'].includes(field);
        const isAdv = ['proxyAuthMode', 'ipPoolMode', 'domainsMode', 'portsMode'].includes(field);
        return t.show((field === 'echKeepOriginal' ? tgBuildSubEchView : (isTls ? tgBuildSubTlsView : (isAdv ? tgBuildSubAdvView : tgBuildSubEditHub)))(saved, idx), 'Saved');
    }

    const curEch = [sub.echConfig, sub.echDns].filter(Boolean).join('+');
    const promptMap = {
        se_ren: { mode: 'se_ren', back: `se:${idx}`, msg: `🏷 Current name: <code>${tgEscapeHtml(sub.name)}</code>\nSend new profile name:` },
        se_path: { mode: 'se_path', back: `se:${idx}`, msg: `🔗 Current path: <code>${tgEscapeHtml(sub.path)}</code>\nSend new endpoint path (e.g. <code>/my-sub</code>):` },
        se_extra: { mode: 'se_extra', back: `se:${idx}`, msg: `➕ Current Extra Servers:\n<code>${tgEscapeHtml(tgShort(sub.extraServers || '(empty)', 350))}</code>\nSend new lines (<code>IP:Port</code>, or <code>-</code> to clear):` },
        se_fdel: { mode: 'se_fdel', back: `se_frag:${idx}`, msg: `⏱ Current delay: <code>${tgEscapeHtml(sub.fragmentFallbackDelay || '450ms')}</code>\nSend new Fallback Delay (e.g. <code>450ms</code>):` },
        se_echc: { mode: 'se_echc', back: `se_ech:${idx}`, msg: `🔒 Current ECH: <code>${tgEscapeHtml(curEch || '(disabled)')}</code>\nSend ECH shorthand (e.g. <code>crypto.cloudflare.com+udp://1.1.1.1</code>) or <code>-</code> to disable:` },
        se_ips: { mode: 'se_ips', back: `se_adv:${idx}`, msg: `🌐 Current Custom IPs:\n<code>${tgEscapeHtml(tgShort((sub.customIpList || []).join(', ') || '(empty)', 350))}</code>\nSend new list (or <code>-</code> to clear):` },
        se_dw: { mode: 'se_dw', back: `se_adv:${idx}`, msg: `☁️ Current Worker Domains:\n<code>${tgEscapeHtml(tgShort((sub.customDomainsWorker || []).join(', ') || '(empty)', 350))}</code>\nSend new list (or <code>-</code> to clear):` },
        se_dp: { mode: 'se_dp', back: `se_adv:${idx}`, msg: `☁️ Current Pages Domains:\n<code>${tgEscapeHtml(tgShort((sub.customDomainsPages || []).join(', ') || '(empty)', 350))}</code>\nSend new list (or <code>-</code> to clear):` },
        se_web: { mode: 'se_web', back: `se_adv:${idx}`, msg: `🌐 Current Website URL: <code>${tgEscapeHtml(sub.profileWebPageUrl || '(global default)')}</code>\nSend override URL (or <code>-</code> for global default):` },
        se_sup: { mode: 'se_sup', back: `se_adv:${idx}`, msg: `💬 Current Support URL: <code>${tgEscapeHtml(sub.supportUrl || '(global default)')}</code>\nSend override URL (or <code>-</code> for global default):` }
    };
    if (promptMap[cmd]) return t.prompt(promptMap[cmd].mode, promptMap[cmd].msg + '\n\nSend /cancel to abort.', promptMap[cmd].back, { targetIdx: idx });
    return false;
}

async function handleSubEditorTextInput(st, text, chatId, env, config) {
    const mode = st.mode || '';
    if (!mode.startsWith('se_')) return false;
    const token = config.telegramBotToken;
    const idx = st.targetIdx;
    const sub = (config.subscriptions || [])[idx];
    const clear = async () => { delete st.mode; delete st.targetIdx; await tgSetState(env, chatId, st); };
    if (!sub) { await clear(); return true; }

    const val = cleanStr(text);
    const isClear = val === '-';
    let viewFn = () => tgBuildSubEditHub(config, idx);

    if (mode === 'se_ren') sub.name = val || sub.name;
    else if (mode === 'se_path') {
        const nextP = normalizePath(val, sub.path);
        if (nextP === normalizePath(config.adminPath, '/panel')) {
            await tgSend(token, chatId, '⚠️ Path cannot match Admin Panel path. Try another or /cancel.');
            return true;
        }
        sub.path = nextP;
    } else if (mode === 'se_extra') sub.extraServers = isClear ? '' : text.trim();
    else if (mode === 'se_fdel') { sub.fragmentFallbackDelay = val || '450ms'; viewFn = () => tgBuildSubFragView(config, idx); }
    else if (mode === 'se_dm') { sub.dialMode = isClear ? '' : val; viewFn = () => tgBuildSubFragView(config, idx); }
    else if (mode === 'se_dm6') { sub.dialModeV6 = isClear ? '' : val; viewFn = () => tgBuildSubFragView(config, idx); }
    else if (mode === 'se_echc') {
        if (isClear) { sub.echConfig = ''; sub.echDns = ''; }
        else { const ech = splitEchInput(val, ''); sub.echConfig = ech.domain; sub.echDns = ech.dns; }
        viewFn = () => tgBuildSubEchView(config, idx);
    } else if (mode === 'se_ips') { sub.customIpList = isClear ? [] : toStrArray(text); viewFn = () => tgBuildSubAdvView(config, idx); }
    else if (mode === 'se_dw') { sub.customDomainsWorker = isClear ? [] : toStrArray(text); viewFn = () => tgBuildSubAdvView(config, idx); }
    else if (mode === 'se_dp') { sub.customDomainsPages = isClear ? [] : toStrArray(text); viewFn = () => tgBuildSubAdvView(config, idx); }
    else if (mode === 'se_web') { sub.profileWebPageUrl = isClear ? '' : val; viewFn = () => tgBuildSubAdvView(config, idx); }
    else if (mode === 'se_sup') { sub.supportUrl = isClear ? '' : val; viewFn = () => tgBuildSubAdvView(config, idx); }

    await clear();
    config = await saveConfig(env, config);
    const v = viewFn();
    await tgSend(token, chatId, '✅ Updated!\n\n' + v.text, v.kb);
    return true;
}

// @edgerelay-module: src/proxy.js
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

// @edgerelay-module: src/admin-api.js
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

// @edgerelay-module: src/index.js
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

        if (config.telegramEnabled && config.telegramBotToken && request.method === 'POST' && reqPath === normalizePath(config.telegramWebhookPath, '/tg-webhook')) {
            const freshConfig = await getConfig(env, true);
            return handleTelegramWebhook(request, env, ctx, freshConfig);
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

// @edgerelay-ui
function getAdminPanelHtml(adminPath) {
    const safeAdminPath = JSON.stringify(adminPath);
    const safeVersion = JSON.stringify(APP_VERSION);
    const safeGithubUrl = JSON.stringify(GITHUB_REPO_URL);
    const tlsPortsJson = JSON.stringify(ALL_TLS_PORTS);
    const noTlsPortsJson = JSON.stringify(ALL_NOTLS_PORTS);

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" id="meta-theme-color" content="#0b1120">
<title>EdgeRelay</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' fill='none'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='4' y1='4' x2='60' y2='60' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0%25' stop-color='%234f46e5'/%3E%3Cstop offset='55%25' stop-color='%232563eb'/%3E%3Cstop offset='100%25' stop-color='%2306b6d4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect x='2' y='2' width='60' height='60' rx='16' fill='url(%23g)'/%3E%3Cpath d='M16 34C16 21 26 16 36 16M48 30C48 43 38 48 28 48' stroke='%23fff' stroke-opacity='.45' stroke-width='3.8' stroke-linecap='round'/%3E%3Cpath d='M20 43C32 39 32 25 44 21' stroke='%23bae6fd' stroke-width='5' stroke-linecap='round'/%3E%3Ccircle cx='16' cy='46' r='6' fill='%23fff'/%3E%3Ccircle cx='48' cy='18' r='6' fill='%23fff'/%3E%3C/svg%3E">
<style>/* @edgerelay-start: src/ui/styles.css */
:root {
    color-scheme: light;
    --bg: #fafafa;
    --surface: #ffffff;
    --surface-alt: #f4f4f5;
    --header-bg: rgba(255, 255, 255, 0.86);
    --nav-bg: rgba(255, 255, 255, 0.94);
    --border: #e4e4e7;
    --border-strong: #d4d4d8;
    --border-focus: #6366f1;
    --text: #09090b;
    --text-muted: #71717a;
    --primary: #4f46e5;
    --primary-hover: #4338ca;
    --primary-soft: rgba(79, 70, 229, 0.1);
    --success: #059669;
    --success-soft: rgba(5, 150, 105, 0.11);
    --warning: #d97706;
    --warning-soft: rgba(217, 119, 6, 0.12);
    --danger: #dc2626;
    --danger-soft: rgba(220, 38, 38, 0.1);
    --info: #0284c7;
    --info-soft: rgba(2, 132, 199, 0.11);
    --shadow: 0 1px 3px rgba(9, 9, 11, 0.05), 0 6px 20px -4px rgba(9, 9, 11, 0.05);
    --shadow-lg: 0 20px 45px -10px rgba(9, 9, 11, 0.16);
    --radius: 14px;
    --radius-sm: 9px;
    --sidebar-w: 248px;
}
html.dark {
    color-scheme: dark;
    --bg: #090d16;
    --surface: #101624;
    --surface-alt: #161f32;
    --header-bg: rgba(16, 22, 36, 0.84);
    --nav-bg: rgba(16, 22, 36, 0.94);
    --border: #1e2a42;
    --border-strong: #2e3f61;
    --border-focus: #818cf8;
    --text: #f8fafc;
    --text-muted: #94a3b8;
    --primary: #6366f1;
    --primary-hover: #4f46e5;
    --primary-soft: rgba(99, 102, 241, 0.16);
    --success: #34d399;
    --success-soft: rgba(52, 211, 153, 0.13);
    --warning: #fbbf24;
    --warning-soft: rgba(251, 191, 36, 0.14);
    --danger: #f87171;
    --danger-soft: rgba(248, 113, 113, 0.13);
    --info: #38bdf8;
    --info-soft: rgba(56, 189, 248, 0.14);
    --shadow: 0 1px 2px rgba(0, 0, 0, 0.4), 0 10px 28px -8px rgba(0, 0, 0, 0.55);
    --shadow-lg: 0 24px 54px -10px rgba(0, 0, 0, 0.8);
}
html.dark.theme-black {
    --bg: #000000;
    --surface: #0a0a0b;
    --surface-alt: #131316;
    --header-bg: rgba(10, 10, 11, 0.86);
    --nav-bg: rgba(10, 10, 11, 0.94);
    --border: #202024;
    --border-strong: #323238;
    --border-focus: #818cf8;
    --text: #fafafa;
    --text-muted: #8f8f99;
    --shadow: 0 1px 2px rgba(0, 0, 0, 0.65), 0 10px 28px -8px rgba(0, 0, 0, 0.78);
    --shadow-lg: 0 24px 54px -10px rgba(0, 0, 0, 0.94);
}
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
button, a, label, input, select { touch-action: manipulation; }
html, body {
    max-width: 100%;
    overflow-x: clip;
}
html.modal-open, body.modal-open {
    overflow: hidden !important;
}
body {
    margin: 0;
    font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
    -webkit-font-smoothing: antialiased;
    background: var(--bg);
    color: var(--text);
    line-height: 1.5;
    min-height: 100dvh;
    transition: background-color 0.18s, color 0.18s;
}
h1, h2, h3 { letter-spacing: -0.02em; }
.sb-count, .bnav-badge, .mini-stat-val { font-variant-numeric: tabular-nums; }
.hidden { display: none !important; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }

.auth-wrap {
    min-height: 100dvh; display: flex; align-items: center; justify-content: center; padding: 20px;
    background: radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.16), transparent 55%), var(--bg);
}
.auth-card {
    width: 100%; max-width: 390px; background: var(--surface); border: 1px solid var(--border);
    border-radius: 20px; padding: 34px 28px; box-shadow: var(--shadow-lg);
}
.auth-logo {
    width: 56px; height: 56px; border-radius: 15px;
    background: linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #06b6d4 100%);
    box-shadow: 0 10px 24px -6px rgba(79, 70, 229, 0.45);
    display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;
}
.auth-card h1 { margin: 0 0 6px; font-size: 22px; text-align: center; }
.auth-card p { margin: 0 0 24px; font-size: 13px; color: var(--text-muted); text-align: center; }

.app-shell { min-height: 100dvh; display: flex; }
.desktop-sidebar {
    position: fixed; inset: 0 auto 0 0; width: var(--sidebar-w); z-index: 42;
    background: var(--surface); border-right: 1px solid var(--border);
    display: flex; flex-direction: column;
}
.sb-brand {
    height: 58px; padding: 0 16px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-shrink: 0;
}
.sb-nav { flex: 1; overflow-y: auto; padding: 14px 10px; display: flex; flex-direction: column; gap: 16px; }
.sb-group { display: flex; flex-direction: column; gap: 2px; }
.sb-group-lbl {
    font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em;
    color: var(--text-muted); padding: 0 10px 6px;
}
.sb-item {
    position: relative; width: 100%; border: 1px solid transparent; background: transparent;
    color: var(--text-muted); font-size: 13.5px; font-weight: 500; font-family: inherit;
    padding: 8px 10px; border-radius: 9px; cursor: pointer;
    display: flex; align-items: center; justify-content: space-between; gap: 9px;
    transition: background-color 0.14s, color 0.14s, border-color 0.14s; text-align: left;
}
.sb-item-left { display: inline-flex; align-items: center; gap: 9px; min-width: 0; }
.sb-item svg { width: 16px; height: 16px; flex-shrink: 0; opacity: 0.85; }
.sb-item:hover { color: var(--text); background: var(--surface-alt); }
.sb-item.active {
    color: var(--text); font-weight: 600;
    background: var(--surface-alt); border-color: var(--border);
}
.sb-item.active svg { color: var(--primary); opacity: 1; }
.sb-item.active::before {
    content: ""; position: absolute; left: -1px; top: 7px; bottom: 7px;
    width: 3px; border-radius: 0 3px 3px 0; background: var(--primary);
}
.sb-count {
    font-size: 11px; font-weight: 600; padding: 1px 7px; border-radius: 999px;
    background: var(--bg); border: 1px solid var(--border); color: var(--text-muted);
}
.sb-item.active .sb-count { background: var(--primary-soft); border-color: transparent; color: var(--primary); }
.sb-footer {
    padding: 12px; border-top: 1px solid var(--border);
    display: flex; flex-direction: column; gap: 9px; flex-shrink: 0;
}
.sb-status {
    display: flex; align-items: center; gap: 8px; padding: 7px 10px;
    border-radius: 9px; background: var(--surface-alt); border: 1px solid var(--border);
    font-size: 12px; color: var(--text-muted);
}
.sb-status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--success); flex-shrink: 0; }
.sb-status strong { color: var(--text); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sb-utils { display: grid; grid-template-columns: 1fr auto auto; gap: 6px; }
.app-workspace { flex: 1; min-width: 0; margin-left: var(--sidebar-w); display: flex; flex-direction: column; }

.app-header {
    position: sticky; top: 0; z-index: 40; width: 100%;
    background: var(--surface); background: var(--header-bg);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    border-bottom: 1px solid var(--border);
    padding-top: env(safe-area-inset-top, 0px);
}
.header-inner {
    max-width: 1320px; margin: 0 auto; min-height: 58px; padding: 10px 24px;
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
}
.hdr-desktop-title { display: flex; flex-direction: column; min-width: 0; }
.hdr-page-title { font-size: 15.5px; font-weight: 700; line-height: 1.25; }
.hdr-page-sub { font-size: 12px; color: var(--text-muted); }
.hdr-mobile-brand { display: none; }
.brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
.brand-icon {
    width: 38px; height: 38px; border-radius: 11px;
    background: linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #06b6d4 100%);
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.brand-title-row { display: flex; align-items: center; gap: 7px; }
.brand-title { font-weight: 700; font-size: 16px; line-height: 1.2; }
.version-pill {
    font-size: 10.5px; font-weight: 700; padding: 1px 7px; border-radius: 999px;
    background: var(--primary-soft); color: var(--primary);
}
.brand-sub { font-size: 11px; color: var(--text-muted); }
.header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }


.main-container { max-width: 1320px; width: 100%; margin: 0 auto; padding: 24px 24px 80px; }
.seg-bar-wrap { margin-bottom: 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.seg-tabs {
    display: inline-flex; align-items: center; gap: 3px; padding: 3px;
    background: var(--surface-alt); border: 1px solid var(--border); border-radius: 11px;
    max-width: 100%; overflow-x: auto; scrollbar-width: none;
}
.seg-tabs::-webkit-scrollbar { display: none; }
.seg-btn {
    border: 1px solid transparent; background: transparent; color: var(--text-muted);
    font-family: inherit; font-size: 12.5px; font-weight: 600;
    padding: 6px 12px; border-radius: 8px; cursor: pointer; white-space: nowrap;
    display: inline-flex; align-items: center; gap: 6px; transition: all 0.14s;
}
.seg-btn svg { width: 14px; height: 14px; flex-shrink: 0; opacity: 0.8; }
.seg-btn:hover { color: var(--text); }
.seg-btn.active {
    background: var(--surface); color: var(--text); border-color: var(--border);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.14);
}
.seg-btn.active svg { color: var(--primary); opacity: 1; }
.seg-cnt {
    font-size: 10.5px; padding: 0 6px; border-radius: 999px;
    background: var(--surface-alt); color: var(--text-muted); font-variant-numeric: tabular-nums;
}
.seg-btn.active .seg-cnt { background: var(--primary-soft); color: var(--primary); }
.modal-subtabs {
    padding: 10px 18px; border-bottom: 1px solid var(--border); background: var(--surface);
    display: flex; align-items: center; overflow-x: auto; scrollbar-width: none; flex-shrink: 0;
}
.modal-subtabs::-webkit-scrollbar { display: none; }
.modal-subtabs .seg-tabs { width: 100%; }
.modal-subtabs .seg-btn { flex: 1; justify-content: center; }
.section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.section-head h2 { margin: 0; font-size: 19px; font-weight: 700; }
.section-desc { margin: 2px 0 0; font-size: 13px; color: var(--text-muted); }
.section-tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sub-search { width: 220px !important; height: 36px; }

.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.grid-start { align-items: start; }
@media (max-width: 760px) { .grid-2 { grid-template-columns: minmax(0, 1fr); } }

.card, .sub-card, .preset-item, .list-stack, .field, .modal-section { min-width: 0; max-width: 100%; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
.card-flex { display: flex; flex-direction: column; }
.field-grow { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.card-title { font-size: 15.5px; font-weight: 700; margin: 0; }
.card-subtitle { font-size: 12.5px; color: var(--text-muted); margin-top: 2px; overflow-wrap: anywhere; }

label.field-label { display: block; font-size: 12.5px; font-weight: 600; color: var(--text-muted); margin-bottom: 5px; }
input[type="text"], input[type="search"], input[type="password"], input[type="datetime-local"], select, textarea {
    width: 100%; max-width: 100%; min-width: 0;
    padding: 8px 11px; font-size: 13.5px; color: var(--text);
    background: var(--surface-alt); border: 1px solid var(--border); border-radius: var(--radius-sm);
    outline: none; transition: border-color 0.15s, box-shadow 0.15s; font-family: inherit;
}
textarea { resize: vertical; min-height: 92px; }
textarea.pool-box {
    height: 108px;
    min-height: 108px;
    max-height: 108px;
    overflow-y: auto;
    resize: none;
    transition: max-height 0.2s ease;
}
.card-flex .field-grow textarea.pool-box:not(.expanded) {
    flex: 1;
    height: auto;
    min-height: 185px;
    max-height: 100%;
}
textarea.pool-box.expanded {
    flex: none !important;
    max-height: none !important;
    overflow-y: hidden !important;
}
textarea.sub-pool-box {
    min-height: 108px;
    max-height: 240px;
    overflow-y: auto;
    resize: vertical;
}
textarea.sub-pool-box.expanded {
    max-height: none;
    overflow-y: hidden;
}
@media (max-width: 760px) {
    .card-flex .field-grow textarea.pool-box:not(.expanded) {
        min-height: 130px;
        max-height: 165px;
    }
}
input:focus, select:focus, textarea:focus { border-color: var(--border-focus); box-shadow: 0 0 0 3px var(--primary-soft); }
input[type="datetime-local"] { min-height: 36px; }
input[type="datetime-local"]::-webkit-calendar-picker-indicator { cursor: pointer; opacity: 0.78; }
.field { margin-bottom: 14px; }
.field:last-child { margin-bottom: 0; }
.hint { font-size: 11.5px; color: var(--text-muted); margin-top: 5px; overflow-wrap: anywhere; }

.btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    height: 36px; padding: 0 14px; font-size: 13px; font-weight: 600;
    border-radius: var(--radius-sm); border: 1px solid var(--border);
    background: var(--surface); color: var(--text); cursor: pointer; transition: all 0.15s;
    white-space: nowrap; text-decoration: none;
}
.btn:hover { background: var(--surface-alt); }
.btn:active { transform: translateY(1px); }
.btn-primary {
    background: var(--primary); border-color: var(--primary); color: #fff;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 1px 2px rgba(0, 0, 0, 0.18);
}
.btn-primary:hover { background: var(--primary-hover); border-color: var(--primary-hover); }
.btn-danger { background: var(--danger-soft); border-color: transparent; color: var(--danger); }
.btn-soft { background: var(--primary-soft); border-color: transparent; color: var(--primary); }
.btn-dups.has-dups {
    border-color: rgba(217, 119, 6, 0.38); background: var(--warning-soft); color: var(--warning);
}
.btn-dups.has-dups:hover { background: var(--warning-soft); filter: brightness(0.95); }
.dedupe-group {
    border: 1px solid var(--border); background: var(--surface-alt);
    border-radius: 10px; padding: 10px 12px;
}
.dedupe-group-head {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    margin-bottom: 8px; flex-wrap: wrap;
}
.dedupe-val { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; }
.dedupe-occ-list { display: flex; flex-direction: column; gap: 5px; }
.dedupe-occ {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 6px 9px; background: var(--surface); border: 1px solid var(--border);
    border-radius: 7px; font-size: 12px; cursor: pointer;
}
.dedupe-occ input { width: auto; margin: 0; accent-color: var(--danger); }
.btn-sm { height: 30px; padding: 0 10px; font-size: 12px; border-radius: 7px; }
.btn-icon { width: 32px; height: 32px; padding: 0; }
.btn-block { width: 100%; height: 42px; font-size: 14px; }
.update-badge {
    background: var(--success-soft);
    border-color: transparent;
    color: var(--success);
    gap: 5px;
    padding: 0 10px;
}
.update-badge:hover { background: var(--success-soft); filter: brightness(0.95); }
.update-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--success); flex-shrink: 0; }
.release-notes-box {
    background: var(--surface-alt);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 12px 14px;
    max-height: 280px;
    overflow-y: auto;
    font-size: 13px;
    line-height: 1.6;
    overflow-wrap: anywhere;
}
.release-notes-box h3 { margin: 10px 0 5px; font-size: 13.5px; }
.release-notes-box h3:first-child { margin-top: 0; }
.release-notes-box ul { margin: 4px 0 8px 18px; padding: 0; }
.release-notes-box code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    background: var(--surface);
    border: 1px solid var(--border);
    padding: 1px 5px;
    border-radius: 4px;
}

.filter-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
.filter-pill {
    border: 1px solid var(--border); background: var(--surface-alt); color: var(--text-muted);
    font-size: 11.5px; font-weight: 600; padding: 4px 10px; border-radius: 999px;
    cursor: pointer; transition: all 0.15s;
}
.filter-pill:hover { color: var(--text); border-color: var(--border-focus); }
.filter-pill.active { background: var(--primary); border-color: var(--primary); color: #fff; }

.badge {
    display: inline-flex; align-items: center; gap: 4px; padding: 2px 9px;
    border-radius: 999px; font-size: 11.5px; font-weight: 600; border: 1px solid transparent;
    max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.badge-primary { background: var(--primary-soft); color: var(--primary); }
.badge-success { background: var(--success-soft); color: var(--success); }
.badge-warning { background: var(--warning-soft); color: var(--warning); }
.badge-danger { background: var(--danger-soft); color: var(--danger); }
.badge-info { background: var(--info-soft); color: var(--info); }
.badge-neutral { background: var(--surface-alt); border-color: var(--border); color: var(--text-muted); }
.unsaved-pill {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 2px 3px 2px 10px; border-radius: 999px;
    background: var(--warning-soft); color: var(--warning);
    border: 1px solid rgba(217, 119, 6, 0.28);
    font-size: 11.5px; font-weight: 600;
}
.unsaved-discard {
    border: none; border-radius: 999px; cursor: pointer;
    height: 22px; padding: 0 8px; font-size: 11px; font-weight: 700;
    background: var(--warning); color: #fff; transition: filter 0.15s;
}
.unsaved-discard:hover { filter: brightness(0.92); }
.chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.chip-btn {
    border: 1px solid var(--border); background: var(--surface-alt); color: var(--text-muted);
    font-size: 11.5px; font-weight: 600; padding: 3px 9px; border-radius: 999px;
    cursor: pointer; transition: all 0.15s;
}
.chip-btn:hover { color: var(--text); border-color: var(--border-focus); }
.chip-btn.active { background: var(--primary-soft); border-color: var(--primary); color: var(--primary); }
.port-grid { grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); }
.mini-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 12px 0 14px; }
.mini-stat { background: var(--surface-alt); border: 1px solid var(--border); border-radius: 9px; padding: 8px 11px; }
.mini-stat-label { font-size: 11px; color: var(--text-muted); font-weight: 600; }
.mini-stat-val { font-size: 13.5px; font-weight: 700; margin-top: 2px; }
.qr-stage { display: flex; flex-direction: column; align-items: center; gap: 12px; }
.qr-box {
    background: #ffffff; padding: 14px; border-radius: 14px;
    border: 1px solid var(--border); box-shadow: var(--shadow);
    display: inline-flex; align-items: center; justify-content: center;
    max-width: 100%;
}
.qr-box svg { display: block; width: 220px; height: 220px; max-width: 100%; }
.qr-payload {
    width: 100%; font-size: 11.5px; color: var(--text-muted);
    background: var(--surface-alt); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px; max-height: 76px;
    overflow-y: auto; overflow-wrap: anywhere; word-break: break-all;
}
.backup-tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.backup-name-input { width: 200px !important; height: 30px; padding: 4px 10px !important; font-size: 12px !important; }
.backup-row {
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    background: var(--surface-alt); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px;
}
.backup-info { min-width: 0; flex: 1 1 220px; }
.backup-title { font-size: 13.5px; font-weight: 700; overflow-wrap: anywhere; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.backup-meta { font-size: 11.5px; color: var(--text-muted); margin-top: 4px; display: flex; gap: 6px; flex-wrap: wrap; align-items: center; min-width: 0; }
.backup-actions { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; flex-shrink: 0; }
@media (max-width: 600px) {
    .backup-name-input { width: 100% !important; }
    .backup-row { flex-direction: column; align-items: stretch; }
    .backup-info { flex: none; width: 100%; }
    .backup-actions { width: 100%; justify-content: flex-end; padding-top: 4px; border-top: 1px dashed var(--border); }
}
.qc-opts-box {
    margin-top: 12px; padding: 12px 14px; border: 1px solid var(--border);
    border-radius: 11px; background: var(--surface-alt);
}
.qc-item {
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    background: var(--surface-alt); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px;
}
.qc-item-info { min-width: 0; flex: 1 1 220px; }
.qc-item-actions { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; flex-shrink: 0; }
.qc-item-tag { font-size: 13px; font-weight: 700; overflow-wrap: anywhere; margin-bottom: 4px; }
.qc-item-meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; font-size: 11.5px; color: var(--text-muted); }
@media (max-width: 600px) {
    .qc-item { flex-direction: column; align-items: stretch; }
    .qc-item-info { flex: 0 0 auto; width: 100%; }
    .qc-item-actions { width: 100%; justify-content: flex-end; padding-top: 6px; border-top: 1px dashed var(--border); }
}

.switch { position: relative; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; user-select: none; font-size: 13px; font-weight: 500; }
.switch input {
    appearance: none; width: 40px; height: 22px; border-radius: 999px; background: var(--border);
    position: relative; cursor: pointer; transition: background 0.2s; flex-shrink: 0; margin: 0;
}
.switch input::after {
    content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%;
    background: #fff; transition: transform 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.25);
}
.switch input:checked { background: var(--primary); }
.switch input:checked::after { transform: translateX(18px); }

.sub-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
    padding: 18px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 12px;
}
.sub-card, .preset-item, .backup-row, .qc-item, .item-row {
    transition: border-color 0.18s ease, background-color 0.18s ease;
}
@media (hover: hover) {
    .sub-card:hover, .preset-item:hover, .backup-row:hover, .qc-item:hover, .item-row:hover {
        border-color: var(--border-focus);
    }
}
.source-search-wrap { margin-bottom: 10px; }
.sub-card.disabled { opacity: 0.62; }
.sub-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.sub-card-top > div { min-width: 0; flex: 1; }
.sub-name { font-size: 16px; font-weight: 700; margin: 0 0 4px; overflow-wrap: anywhere; }
.sub-url-box {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0;
    padding: 7px 10px; background: var(--surface-alt); border: 1px solid var(--border);
    border-radius: 8px; font-size: 12.5px;
}
.sub-url-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--primary); font-weight: 600; }
.sub-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.sub-actions {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding-top: 10px; border-top: 1px solid var(--border); flex-wrap: wrap;
}
.sub-actions-left, .sub-actions-right { display: flex; gap: 6px; flex-wrap: wrap; }

.list-stack { display: flex; flex-direction: column; gap: 10px; }
.item-row {
    display: flex; align-items: center; gap: 8px; background: var(--surface-alt);
    border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px; min-width: 0; max-width: 100%;
}
.item-num { font-size: 12px; font-weight: 700; color: var(--text-muted); min-width: 24px; text-align: center; flex-shrink: 0; }
.item-body { flex: 1; min-width: 0; }
.item-meta { font-size: 11px; color: var(--text-muted); margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.item-row input { background: var(--surface); }
.item-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.drag-handle {
    display: inline-flex; align-items: center; justify-content: center;
    width: 24px; height: 28px; border-radius: 6px; color: var(--text-muted);
    cursor: grab; touch-action: none; user-select: none; flex-shrink: 0;
    transition: color 0.15s, background-color 0.15s;
}
.drag-handle:hover { color: var(--text); background: var(--surface); }
.drag-handle:active { cursor: grabbing; }
.drag-handle.disabled { opacity: 0.3; pointer-events: none; }
.drag-item.dragging { opacity: 0.45; border-color: var(--primary); }
.drag-item.drag-over-top { box-shadow: inset 0 2px 0 0 var(--primary); }
.drag-item.drag-over-bottom { box-shadow: inset 0 -2px 0 0 var(--primary); }
.list-expand-footer { text-align: center; padding-top: 4px; }

.check-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 7px; }
.check-pill {
    display: flex; align-items: center; gap: 7px; padding: 7px 9px; border: 1px solid var(--border);
    border-radius: 8px; background: var(--surface-alt); font-size: 12.5px; font-weight: 500; cursor: pointer;
}
.check-pill input { width: auto; margin: 0; accent-color: var(--primary); }

.method-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
@media (max-width: 560px) { .method-grid { grid-template-columns: minmax(0, 1fr); } }
.method-card {
    border: 1px solid var(--border); background: var(--surface-alt); border-radius: 9px;
    padding: 8px 11px; cursor: pointer; display: flex; align-items: flex-start; gap: 8px; transition: all 0.15s; min-width: 0;
}
.method-card.selected { border-color: var(--primary); background: var(--primary-soft); }
.method-card input { width: auto; margin-top: 3px; accent-color: var(--primary); }
.method-title { font-size: 12.5px; font-weight: 700; }
.method-desc { font-size: 11px; color: var(--text-muted); line-height: 1.35; }

.modal-backdrop {
    position: fixed; inset: 0; z-index: 100; background: rgba(2, 6, 23, 0.65);
    backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px;
    overscroll-behavior: contain;
}
.modal-dialog {
    width: 100%; max-width: 740px; max-height: 90dvh; background: var(--surface);
    border: 1px solid var(--border); border-radius: 18px; box-shadow: var(--shadow-lg);
    display: flex; flex-direction: column; overflow: hidden;
    animation: modalPop 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes modalPop { from { opacity: 0; transform: scale(0.97) translateY(6px); } to { opacity: 1; transform: scale(1) translateY(0); } }
@keyframes sheetUp { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
.modal-dialog.wide { max-width: 900px; }
.modal-dialog.narrow { max-width: 520px; }
.modal-dialog.confirm-dialog { max-width: 420px; }
.confirm-icon {
    width: 34px; height: 34px; border-radius: 10px;
    background: var(--danger-soft); color: var(--danger);
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.confirm-target {
    font-size: 12px; color: var(--text-muted);
    background: var(--surface-alt); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px; max-height: 80px;
    overflow: hidden; overflow-wrap: anywhere; word-break: break-all;
}
.modal-header { padding: 14px 18px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.modal-header h3 { margin: 0; font-size: 16px; font-weight: 700; }
.modal-body { padding: 18px; overflow-y: auto; flex: 1; overscroll-behavior: contain; }
.modal-footer { padding: 12px 18px; border-top: 1px solid var(--border); display: flex; align-items: center; justify-content: flex-end; gap: 10px; background: var(--surface-alt); flex-wrap: wrap; }
.modal-section { border: 1px solid var(--border); border-radius: 11px; padding: 12px 14px; margin-bottom: 10px; }
.modal-section:last-child { margin-bottom: 0; }
.modal-section-title { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); margin: 0 0 9px; }

#sub-modal .modal-body { padding: 14px 18px; }
#sub-modal .grid-2 { gap: 10px 14px; }
#sub-modal .field { margin-bottom: 8px; }
#sub-modal .field:last-child { margin-bottom: 0; }
#sub-modal label.field-label { margin-bottom: 4px; font-size: 12px; }
#sub-modal .hint { margin-top: 3px; font-size: 11px; }

.preset-item { border: 1px solid var(--border); background: var(--surface-alt); border-radius: 11px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
.preset-code { font-size: 11.5px; color: var(--text-muted); background: var(--surface); border: 1px solid var(--border); border-radius: 7px; padding: 8px 10px; max-height: 76px; overflow: hidden; overflow-wrap: anywhere; word-break: break-all; }

.toast-container { position: fixed; bottom: 20px; right: 20px; z-index: 200; display: flex; flex-direction: column; gap: 8px; max-width: 360px; pointer-events: none; }
.toast { padding: 11px 16px; border-radius: 10px; font-size: 13px; font-weight: 600; box-shadow: var(--shadow-lg); border: 1px solid transparent; animation: slideIn 0.2s ease; pointer-events: auto; }
.toast-success { background: #ecfdf5; color: #065f46; border-color: #a7f3d0; }
.toast-error { background: #fef2f2; color: #991b1b; border-color: #fecaca; }
.toast-info { background: #eff6ff; color: #1e40af; border-color: #bfdbfe; }
html.dark .toast-success { background: #064e3b; color: #a7f3d0; border-color: #047857; }
html.dark .toast-error { background: #7f1d1d; color: #fecaca; border-color: #b91c1c; }
html.dark .toast-info { background: #1e3a8a; color: #bfdbfe; border-color: #1d4ed8; }
@keyframes slideIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

.empty-state { text-align: center; padding: 36px 20px; border: 1px dashed var(--border); border-radius: var(--radius); color: var(--text-muted); font-size: 13.5px; }
.input-group { display: flex; gap: 8px; align-items: center; min-width: 0; }
.input-group input { flex: 1; min-width: 0; }
.divider-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }

.bottom-nav {
    display: none;
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 45;
    background: var(--surface); background: var(--nav-bg);
    backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    border-top: 1px solid var(--border);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom, 0px));
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 2px;
}
.bnav-btn {
    position: relative; border: none; background: transparent; color: var(--text-muted);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
    padding: 5px 2px; border-radius: 10px; cursor: pointer; font-size: 10px; font-weight: 600;
    transition: color 0.15s, background-color 0.15s; min-width: 0;
}
.bnav-btn svg { width: 20px; height: 20px; flex-shrink: 0; }
.bnav-btn span.bnav-lbl { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bnav-btn.active { color: var(--primary); background: var(--primary-soft); }
.bnav-badge {
    position: absolute; top: 2px; right: calc(50% - 19px);
    min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px;
    background: var(--primary); color: #fff; font-size: 9.5px; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center; line-height: 1;
}

.span-full { grid-column: 1 / -1; }
.floating-save-bar {
    display: none;
    position: fixed; left: 50%; bottom: calc(18px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%); z-index: 50;
    width: min(520px, calc(100% - 24px));
    background: var(--surface); background: var(--nav-bg);
    backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    border: 1px solid var(--border-focus); border-radius: 16px;
    padding: 10px 14px; box-shadow: var(--shadow-lg);
    align-items: center; justify-content: space-between; gap: 10px;
    animation: sheetUp 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.fsb-info { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; min-width: 0; }
.fsb-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--warning); flex-shrink: 0; box-shadow: 0 0 0 4px var(--warning-soft); }
.fsb-actions { display: flex; align-items: center; gap: 7px; flex-shrink: 0; }

@media (min-width: 960px) {
    .app-header .hdr-mobile-brand,
    .app-header .hdr-mobile-only { display: none !important; }
}
@media (max-width: 959px) {
    .desktop-sidebar { display: none; }
    .app-workspace { margin-left: 0; }
    .hdr-desktop-title { display: none; }
    .hdr-mobile-brand { display: flex; }
    .hdr-mobile-only { display: inline-flex; }
    .bottom-nav { display: grid; }
    .header-inner { padding: 10px 18px; }
    .main-container { padding: 20px 18px calc(112px + env(safe-area-inset-bottom, 0px)); }
    .toast-container { bottom: calc(82px + env(safe-area-inset-bottom, 0px)); right: 16px; }
}

@media (max-width: 760px) {
    .brand-sub { display: none; }
    #unsaved-pill, #save-all-btn { display: none !important; }
    .header-inner { padding: 9px 14px; flex-wrap: nowrap; }
    .brand-icon { width: 34px; height: 34px; border-radius: 10px; }
    .brand-title { font-size: 15px; }
    .header-actions { gap: 6px; flex-wrap: nowrap; }
    .main-container { padding: 16px 14px calc(132px + env(safe-area-inset-bottom, 0px)); }
    .floating-save-bar { display: flex; bottom: calc(70px + env(safe-area-inset-bottom, 0px)); padding: 9px 12px; }
}

@media (max-width: 640px) {
    .main-container { padding: 14px 12px calc(132px + env(safe-area-inset-bottom, 0px)); }
    .card, .sub-card { padding: 14px; border-radius: 14px; }
    .section-head { margin-bottom: 14px; }
    .section-head h2 { font-size: 17.5px; }
    .section-tools { width: 100%; }
    .sub-search { flex: 1; width: auto !important; height: 40px; }
    input[type="text"], input[type="search"], input[type="password"], input[type="datetime-local"], select, textarea { font-size: 16px; padding: 9px 11px; }
    .btn { height: 38px; padding: 0 13px; }
    .btn-sm { height: 34px; padding: 0 10px; font-size: 12.5px; }
    .btn-icon { width: 34px; height: 34px; }
    .modal-backdrop { padding: 0; align-items: flex-end; }
    .modal-backdrop .modal-dialog:not(.confirm-dialog) {
        max-width: 100%; max-height: 92dvh; border-radius: 20px 20px 0 0;
        border-left: none; border-right: none; border-bottom: none;
        animation: sheetUp 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .modal-backdrop .modal-dialog:not(.confirm-dialog)::before {
        content: ""; display: block; width: 38px; height: 4px; border-radius: 999px;
        background: var(--border); margin: 8px auto 0; flex-shrink: 0;
    }
    #confirm-modal { align-items: center; padding: 16px; }
    .modal-dialog.confirm-dialog { max-width: calc(100% - 24px); border-radius: 18px; }
    .modal-header { padding: 12px 16px; }
    .modal-subtabs { padding: 8px 12px; }
    .modal-subtabs .seg-btn { padding: 6px 8px; font-size: 11.5px; gap: 4px; }
    .modal-subtabs .seg-btn svg { width: 13px; height: 13px; }
    .seg-btn { padding: 6px 10px; font-size: 12px; }
    .modal-body, #sub-modal .modal-body { padding: 14px 16px; }
    .modal-footer { padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px)); }
    .modal-section { padding: 12px; }
    .toast-container { top: calc(64px + env(safe-area-inset-top, 0px)); bottom: auto; left: 12px; right: 12px; max-width: none; }
    .item-row { flex-wrap: wrap; gap: 6px; padding: 10px; }
    .item-row .item-num { min-width: 18px; text-align: left; }
    .item-row .item-body { flex: 1 1 calc(100% - 28px); min-width: 0; }
    .item-row .item-actions { width: 100%; justify-content: flex-end; }
}
/* @edgerelay-end: src/ui/styles.css */</style>
</head>
<body>
<div id="toast-container" class="toast-container"></div>

<!-- Login Screen -->
<div id="login-view" class="auth-wrap hidden">
    <div class="auth-card">
        <div class="auth-logo">
            <svg width="44" height="44" viewBox="0 0 64 64" fill="none"><path d="M16 34 C16 21, 26 16, 36 16 M48 30 C48 43, 38 48, 28 48" stroke="#ffffff" stroke-opacity="0.45" stroke-width="3.8" stroke-linecap="round"/><path d="M20 43 C32 39, 32 25, 44 21" stroke="#bae6fd" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="46" r="6" fill="#ffffff"/><circle cx="48" cy="18" r="6" fill="#ffffff"/></svg>
        </div>
        <h1>EdgeRelay <span class="version-pill mono">${APP_VERSION}</span></h1>
        <p>Cloudflare Edge Proxy &amp; Multi-Core Subscription Manager</p>
        <div class="field">
            <label class="field-label" for="login-password">Admin Password</label>
            <input type="password" id="login-password" placeholder="Enter password...">
        </div>
        <button id="login-btn" class="btn btn-primary btn-block" style="margin-top: 8px;">Sign In</button>
    </div>
</div>

<!-- Main App -->
<div id="app-view" class="hidden">
<div class="app-shell">
    <aside class="desktop-sidebar" aria-label="Main Navigation">
        <div class="sb-brand">
            <div class="brand">
                <div class="brand-icon" style="width:32px; height:32px; border-radius:9px;">
                    <svg width="24" height="24" viewBox="0 0 64 64" fill="none"><path d="M16 34 C16 21, 26 16, 36 16 M48 30 C48 43, 38 48, 28 48" stroke="#ffffff" stroke-opacity="0.45" stroke-width="3.8" stroke-linecap="round"/><path d="M20 43 C32 39, 32 25, 44 21" stroke="#bae6fd" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="46" r="6" fill="#ffffff"/><circle cx="48" cy="18" r="6" fill="#ffffff"/></svg>
                </div>
                <div class="brand-title-row">
                    <span class="brand-title">EdgeRelay</span>
                    <span class="version-pill mono">${APP_VERSION}</span>
                </div>
            </div>
        </div>
        <nav class="sb-nav">
            <div class="sb-group">
                <div class="sb-group-lbl">Core</div>
                <button class="sb-item active" type="button" data-tab="subscriptions">
                    <span class="sb-item-left"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.54a4.5 4.5 0 00-6.364-6.364L4.5 8.25"/></svg><span>Subscriptions</span></span>
                    <span id="sb-cnt-subs" class="sb-count">0</span>
                </button>
                <button class="sb-item" type="button" data-tab="convert">
                    <span class="sb-item-left"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg><span>Quick Convert</span></span>
                </button>
            </div>
            <div class="sb-group">
                <div class="sb-group-lbl">Infrastructure</div>
                <button class="sb-item" type="button" data-tab="sources">
                    <span class="sb-item-left"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2"/></svg><span>Sources</span></span>
                    <span id="sb-cnt-sources" class="sb-count">0</span>
                </button>
                <button class="sb-item" type="button" data-tab="network">
                    <span class="sb-item-left"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg><span>Network &amp; Pools</span></span>
                </button>
                <button class="sb-item" type="button" data-tab="fnf">
                    <span class="sb-item-left"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/></svg><span>F&amp;F Presets</span></span>
                    <span id="sb-cnt-fnf" class="sb-count">0</span>
                </button>
            </div>
            <div class="sb-group">
                <div class="sb-group-lbl">System</div>
                <button class="sb-item" type="button" data-tab="settings">
                    <span class="sb-item-left"><svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg><span>Settings</span></span>
                </button>
            </div>
        </nav>
        <div class="sb-footer">
            <button id="sb-update-btn" class="btn btn-sm update-badge hidden" style="width:100%; justify-content:center;" type="button" onclick="openUpdateModal()">
                <span class="update-dot"></span>
                <span>Update</span>
                <span id="sb-update-tag" class="mono"></span>
            </button>
            <div class="sb-status">
                <span class="sb-status-dot"></span>
                <span>Auth:</span>
                <strong id="sb-auth-status">Open</strong>
            </div>
            <div class="sb-utils">
                <button id="sb-theme-btn" class="btn btn-sm" type="button">Black</button>
                <a id="sb-github-link" class="btn btn-sm btn-icon" target="_blank" rel="noopener noreferrer" title="GitHub Repository" aria-label="GitHub Repository">
                    <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
                </a>
                <button id="sb-logout-btn" class="btn btn-danger btn-sm btn-icon" type="button" title="Logout" aria-label="Logout">
                    <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                </button>
            </div>
        </div>
    </aside>

    <div class="app-workspace">
    <header class="app-header">
        <div class="header-inner">
            <div class="hdr-desktop-title">
                <span id="hdr-page-title" class="hdr-page-title">Subscriptions</span>
                <span id="hdr-page-sub" class="hdr-page-sub">Output subscription endpoints &amp; profiles</span>
            </div>
            <div class="brand hdr-mobile-brand">
                <div class="brand-icon">
                    <svg width="30" height="30" viewBox="0 0 64 64" fill="none"><path d="M16 34 C16 21, 26 16, 36 16 M48 30 C48 43, 38 48, 28 48" stroke="#ffffff" stroke-opacity="0.45" stroke-width="3.8" stroke-linecap="round"/><path d="M20 43 C32 39, 32 25, 44 21" stroke="#bae6fd" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="46" r="6" fill="#ffffff"/><circle cx="48" cy="18" r="6" fill="#ffffff"/></svg>
                </div>
                <div>
                    <div class="brand-title-row">
                        <span class="brand-title">EdgeRelay</span>
                        <span class="version-pill mono">${APP_VERSION}</span>
                    </div>
                    <div class="brand-sub">Cloudflare Edge Proxy &amp; Subscription Engine</div>
                </div>
            </div>
            <div class="header-actions">
                <div id="unsaved-pill" class="unsaved-pill hidden"><span>Unsaved Changes</span><button id="discard-btn" class="unsaved-discard" type="button" onclick="discardChanges()" title="Discard unsaved changes">Discard</button></div>
                <button id="update-badge-btn" class="btn btn-sm update-badge hdr-mobile-only hidden" type="button" onclick="openUpdateModal()" title="New update available">
                    <span class="update-dot"></span>
                    <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 16V8m0 0l-3.5 3.5M12 8l3.5 3.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    <span id="update-badge-tag" class="mono"></span>
                </button>
                <a id="github-link-btn" class="btn btn-sm btn-icon hdr-mobile-only" target="_blank" rel="noopener noreferrer" title="GitHub Repository (EdgeRelay)" aria-label="GitHub Repository">
                    <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
                </a>
                <button id="theme-btn" class="btn btn-sm hdr-mobile-only" type="button">Black</button>
                <button id="save-all-btn" class="btn btn-primary btn-sm" type="button">Save Changes</button>
                <button id="logout-btn" class="btn btn-danger btn-sm hdr-mobile-only" type="button">Logout</button>
            </div>
        </div>
    </header>

    <main class="main-container">
        <!-- Tab 1: Subscriptions -->
        <section id="tab-subscriptions">
            <div class="section-head">
                <div>
                    <h2>Output Subscription Links</h2>
                    <p class="section-desc">Create unlimited subscription endpoints with independent core, format, ECH/DNS, generation modes, and F&amp;F settings.</p>
                </div>
                <div class="section-tools">
                    <input type="search" id="sub-search-input" class="sub-search" placeholder="Search subscriptions...">
                    <button id="btn-new-sub" class="btn btn-primary" type="button">+ Create Subscription</button>
                </div>
            </div>
            <div id="subs-grid" class="grid-2"></div>
        </section>

        <!-- Tab: Quick Convert -->
        <section id="tab-convert" class="hidden">
            <div class="section-head">
                <div>
                    <h2>Quick Server Converter</h2>
                    <p class="section-desc">Paste single or multiple links to automatically filter tunnelable WebSocket servers and convert them using default or custom settings.</p>
                </div>
            </div>
            <div class="card" style="margin-bottom: 18px;">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Input Server(s)</h3>
                        <div class="card-subtitle">Supports VLESS/VMess/Trojan URIs, subscription URLs (http/https), Base64, Sing-box &amp; Xray JSON (non-WS skipped)</div>
                    </div>
                    <div class="backup-tools">
                        <select id="qc-preset-select" style="width: 210px; height: 30px; padding: 4px 10px; font-size: 12px;">
                            <option value="">Default Settings</option>
                        </select>
                        <button class="btn btn-sm" type="button" onclick="clearQuickConvert()">Clear</button>
                    </div>
                </div>
                <div class="field">
                    <textarea id="qc-input" class="mono" style="min-height: 130px;" placeholder="vless://...&#10;vmess://...&#10;trojan://...&#10;https://example.com/sub"></textarea>
                </div>
                <div class="divider-row">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <button id="qc-opts-btn" class="btn btn-sm" type="button" onclick="toggleQcOptions()">Settings &#9662;</button>
                        <span id="qc-opts-summary" class="badge badge-neutral">Sing-box · IPv4 TLS · None</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                        <label class="switch"><input type="checkbox" id="qc-autoFlag" checked> <span>Auto Country Flag</span></label>
                        <button id="qc-run-btn" class="btn btn-primary" type="button" onclick="runQuickConvert()">Filter &amp; Convert</button>
                    </div>
                </div>

                <div id="qc-opts-panel" class="qc-opts-box hidden">
                    <div class="seg-bar-wrap" style="margin-bottom: 12px;">
                        <div class="seg-tabs" role="tablist">
                            <button class="seg-btn active" type="button" data-qctab="core">
                                <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/></svg>
                                <span>Core &amp; Bypass</span>
                            </button>
                            <button class="seg-btn" type="button" data-qctab="routing">
                                <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18"/></svg>
                                <span>Routing &amp; Pools</span>
                            </button>
                            <button class="seg-btn" type="button" data-qctab="tls">
                                <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                                <span>TLS &amp; Headers</span>
                            </button>
                        </div>
                    </div>

                    <div id="qctab-core">
                        <div class="grid-2" style="gap: 10px 14px;">
                            <div class="field" style="margin:0;">
                                <label class="field-label">Target Core</label>
                                <select id="qc-coreType">
                                    <option value="singbox">Sing-box (JSON)</option>
                                    <option value="xray">Xray (URIs / PattNG / Throne)</option>
                                </select>
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label">Fragment / Method</label>
                                <select id="qc-fragmentMode">
                                    <option value="none">None</option>
                                    <option value="tls_fragment">TLS Fragment</option>
                                    <option value="tls_record_fragment">TLS Record Fragment</option>
                                    <option value="fnf">F&amp;F (Patterniha)</option>
                                </select>
                            </div>
                            <div id="qc-fnf-cs-wrap" class="field hidden" style="margin:0;">
                                <label class="field-label">Cipher Suite (cs)</label>
                                <select id="qc-fnfCsId"></select>
                            </div>
                            <div id="qc-fnf-fm-wrap" class="field hidden" style="margin:0;">
                                <label class="field-label">Final Mask (fm)</label>
                                <select id="qc-fnfFmId"></select>
                            </div>
                            <div id="qc-proxy-mode-field" class="field" style="margin:0;">
                                <label class="field-label">Proxy Access Token</label>
                                <select id="qc-proxyAuthMode">
                                    <option value="inherit">Default (Uses Default Token if Global Auth ON)</option>
                                    <option value="disabled">Open (No Token)</option>
                                    <option value="token">Managed Token (Timed / Revocable)</option>
                                </select>
                            </div>
                            <div id="qc-proxy-token-wrap" class="field hidden" style="margin:0;">
                                <label class="field-label">Select Managed Token</label>
                                <div class="input-group">
                                    <select id="qc-proxyTokenId"></select>
                                    <button id="qc-edit-tok-btn" class="btn btn-sm" type="button" onclick="editSelectedToken('qc')">Edit</button>
                                    <button class="btn btn-sm btn-soft" type="button" onclick="openTokenModal(-1, 'qc')">+ New</button>
                                </div>
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label">ECH Domain (optional)</label>
                                <input type="text" id="qc-echConfig" class="mono" placeholder="crypto.cloudflare.com">
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label">ECH DNS (optional)</label>
                                <input type="text" id="qc-echDns" class="mono" placeholder="udp://1.1.1.1">
                            </div>
                        </div>
                        <div class="field" style="margin: 10px 0 8px;">
                            <label class="field-label" for="qc-spoof-select">Sub Link Spoof User-Agent (if input contains URLs)</label>
                            <select id="qc-spoof-select"></select>
                            <input type="text" id="qc-spoof-custom" class="mono hidden" style="margin-top:6px;" placeholder="Enter custom User-Agent...">
                        </div>
                        <div class="grid-2" style="gap: 10px 14px; margin: 0 0 8px;">
                            <div class="field" style="margin:0;">
                                <label class="field-label" for="qc-dialModeSelect">Dial Mode (Default / IPv4)</label>
                                <select id="qc-dialModeSelect"></select>
                                <input type="text" id="qc-dialMode" class="mono hidden" style="margin-top:5px;" placeholder="e.g. Decoy222.auto.chatgpt.com">
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label" for="qc-dialModeV6Select">Dial Mode (IPv6 Override)</label>
                                <select id="qc-dialModeV6Select"></select>
                                <input type="text" id="qc-dialModeV6" class="mono hidden" style="margin-top:5px;" placeholder="e.g. oob.0">
                            </div>
                        </div>
                        <div style="margin-top: 8px;">
                            <label class="switch"><input type="checkbox" id="qc-dedupe" checked> <span>Remove Duplicate Servers</span></label>
                        </div>
                    </div>

                    <div id="qctab-routing" class="hidden">
                        <div class="field" style="margin-bottom: 10px;">
                            <div class="divider-row" style="margin-bottom:4px;">
                                <label class="field-label" style="margin:0;">Your Cloudflare Domains (Worker Relay vs Direct)</label>
                                <button id="qc-copy-global-domains" class="btn btn-sm hidden" type="button" onclick="copyGlobalPoolToSub('domains', 'qc')">Copy Global</button>
                            </div>
                            <select id="qc-domainsMode">
                                <option value="global">Use Global CF Domains (Worker Relay)</option>
                                <option value="custom">Custom Domains (Worker Relay)</option>
                                <option value="direct">Direct / No Worker Relay (Keep Original Host, SNI &amp; Path)</option>
                            </select>
                            <div id="qc-custom-domains-wrap" class="grid-2 hidden" style="margin-top:6px; gap:8px;">
                                <div class="field" style="margin:0;">
                                    <div class="divider-row" style="margin-bottom:4px;">
                                        <label class="field-label" style="margin:0;">Worker Domains</label>
                                        <div style="display:flex; gap:6px;">
                                            <button id="dedupe-qc-customDomainsWorker" class="btn btn-sm btn-dups" type="button" onclick="openDedupeModal('qc-customDomainsWorker')">Dups</button>
                                            <button id="qc-expand-worker" class="btn btn-sm" type="button" onclick="toggleSubPoolExpand('qc-customDomainsWorker', this)">Expand</button>
                                        </div>
                                    </div>
                                    <textarea id="qc-customDomainsWorker" class="mono sub-pool-box" rows="3" placeholder="my-worker.workers.dev"></textarea>
                                </div>
                                <div class="field" style="margin:0;">
                                    <div class="divider-row" style="margin-bottom:4px;">
                                        <label class="field-label" style="margin:0;">Pages Domains</label>
                                        <div style="display:flex; gap:6px;">
                                            <button id="dedupe-qc-customDomainsPages" class="btn btn-sm btn-dups" type="button" onclick="openDedupeModal('qc-customDomainsPages')">Dups</button>
                                            <button id="qc-expand-pages" class="btn btn-sm" type="button" onclick="toggleSubPoolExpand('qc-customDomainsPages', this)">Expand</button>
                                        </div>
                                    </div>
                                    <textarea id="qc-customDomainsPages" class="mono sub-pool-box" rows="3" placeholder="my-pages.pages.dev"></textarea>
                                </div>
                            </div>
                        </div>

                        <div id="qc-transports-wrap" class="field" style="margin-bottom: 10px;">
                            <label class="field-label">Allowed Transports <span id="qc-tr-hint" class="hint" style="display:inline; margin-left:6px;">(Non-WS unlocks when CF Domains = Direct)</span></label>
                            <div class="check-grid" id="qc-allowedTransports">
                                <label class="check-pill"><input type="checkbox" value="ws" checked> WS</label>
                                <label class="check-pill"><input type="checkbox" value="httpupgrade"> HTTPUpgrade</label>
                                <label class="check-pill"><input type="checkbox" value="xhttp"> XHTTP</label>
                                <label class="check-pill"><input type="checkbox" value="grpc"> gRPC</label> <label class="check-pill"><input type="checkbox" value="tcp"> TCP</label>
                            </div>
                        </div>

                        <div class="grid-2" style="gap: 10px 14px; margin-bottom: 10px;">
                            <div class="field" style="margin:0;">
                                <div class="divider-row" style="margin-bottom:4px;">
                                    <label class="field-label" style="margin:0;">IP / CIDR / Domain Pool</label>
                                    <div style="display:flex; gap:6px;">
                                        <button id="dedupe-qc-customIpList" class="btn btn-sm btn-dups hidden" type="button" onclick="openDedupeModal('qc-customIpList')">Dups</button>
                                        <button id="qc-expand-ip" class="btn btn-sm hidden" type="button" onclick="toggleSubPoolExpand('qc-customIpList', this)">Expand</button>
                                        <button id="qc-copy-global-ip" class="btn btn-sm hidden" type="button" onclick="copyGlobalPoolToSub('ip', 'qc')">Copy Global</button>
                                    </div>
                                </div>
                                <select id="qc-ipPoolMode">
                                    <option value="global">Use Global IP Pool (Random)</option>
                                    <option value="custom">Custom List for Quick Convert</option>
                                    <option value="direct">Original Server Address (No IP Override)</option>
                                </select>
                                <div id="qc-custom-ip-wrap" class="hidden" style="margin-top:6px;">
                                    <textarea id="qc-customIpList" class="mono sub-pool-box" rows="3" placeholder="104.21.32.1, 172.66.210.0/24, www.speedtest.net"></textarea>
                                </div>
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label">Ports</label>
                                <select id="qc-portsMode">
                                    <option value="global">Use Global Ports (Random)</option>
                                    <option value="custom">Custom Ports for Quick Convert</option>
                                    <option value="direct">Original Server Port (No Port Override)</option>
                                </select>
                                <div id="qc-custom-ports-wrap" class="grid-2 hidden" style="margin-top:8px; gap:8px;">
                                    <div class="field" style="margin:0;">
                                        <label class="field-label">TLS Ports</label>
                                        <div id="qc-customPortsTLS" class="check-grid port-grid"></div>
                                    </div>
                                    <div class="field" style="margin:0;">
                                        <label class="field-label">No-TLS Ports</label>
                                        <div id="qc-customPortsNoTLS" class="check-grid port-grid"></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div id="qc-genmodes-wrap" class="field" style="margin-bottom: 10px;">
                            <label class="field-label">Generation Modes</label>
                            <div class="check-grid" id="qc-genModes">
                                <label class="check-pill"><input type="checkbox" value="ip_tls" checked> IPv4 TLS</label>
                                <label class="check-pill"><input type="checkbox" value="ip_notls"> IPv4 No-TLS</label>
                                <label class="check-pill"><input type="checkbox" value="ipv6_tls"> IPv6 TLS</label>
                                <label class="check-pill"><input type="checkbox" value="ipv6_notls"> IPv6 No-TLS</label>
                                <label class="check-pill"><input type="checkbox" value="domain_tls"> Domain TLS</label>
                                <label class="check-pill"><input type="checkbox" value="domain_notls"> Domain No-TLS</label>
                            </div>
                        </div>
                        <div class="field" style="margin:0;">
                            <label class="field-label">Profile Extra Servers (optional, one per line: IP:Port or [IPv6]:Port)</label>
                            <textarea id="qc-extraServers" class="mono" style="min-height: 56px;" rows="2" placeholder="127.0.0.1:40443"></textarea>
                        </div>
                    </div>

                    <div id="qctab-tls" class="hidden">
                        <div class="grid-2" style="gap: 10px 14px; margin-bottom: 10px;">
                            <div class="field" style="margin:0;">
                                <label class="field-label">TLS Fingerprint (fp)</label>
                                <select id="qc-fpMode">
                                    <option value="random_list">Random from FP List</option>
                                    <option value="original">Keep Original Server FP</option>
                                    <option value="unsafe">unsafe (for F&amp;F)</option>
                                    <option value="none">none (fp=none)</option>
                                    <option value="omit">Omit fp</option>
                                    <option value="chrome">chrome</option>
                                    <option value="firefox">firefox</option>
                                    <option value="random">random</option>
                                </select>
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label">ALPN</label>
                                <select id="qc-alpnMode">
                                    <option value="random_list">Random from ALPN List</option>
                                    <option value="original">Keep Original Server ALPN</option>
                                    <option value="h3">h3</option>
                                    <option value="h2">h2</option>
                                    <option value="http/1.1">http/1.1</option>
                                    <option value="none">Omit ALPN</option>
                                </select>
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label">Allow Insecure</label>
                                <select id="qc-allowInsecure">
                                    <option value="true">Enable (Allow Insecure)</option>
                                    <option value="false">Disable (Verify Cert)</option>
                                    <option value="original">Keep Original Server</option>
                                </select>
                            </div>
                            <div class="field" style="margin:0;">
                                <label class="field-label">WS / Transport Headers</label>
                                <select id="qc-headersMode">
                                    <option value="random">Randomize DPI Headers</option>
                                    <option value="original">Keep Original Server Headers</option>
                                    <option value="none">No Extra Headers</option>
                                </select>
                            </div>
                        </div>
                        <label class="switch"><input type="checkbox" id="qc-randomizeSniPrefix" checked> <span>Randomize SNI Subdomain</span></label>
                    </div>
                </div>
            </div>

            <div id="qc-results-card" class="card hidden">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Converted Output</h3>
                        <div id="qc-stats" class="card-subtitle"></div>
                    </div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button class="btn btn-sm btn-soft" type="button" onclick="copyText(qcResult?.plainAll || '')">Copy All (Plain)</button>
                        <button class="btn btn-sm btn-soft" type="button" onclick="copyText(qcResult?.base64All || '')">Copy All (Base64)</button>
                        <button class="btn btn-sm" type="button" onclick="openQrModal('All Converted Servers', qcResult?.plainAll || '', 'All Converted Output')">QR (All)</button>
                    </div>
                </div>
                <div class="field">
                    <textarea id="qc-all-output" class="mono" style="min-height: 115px;" readonly></textarea>
                </div>
                <div id="qc-items-list" class="list-stack"></div>
            </div>
        </section>

        <!-- Tab 2: Sources -->
        <section id="tab-sources" class="hidden">
            <div class="section-head">
                <div>
                    <h2>Input Sources</h2>
                    <p class="section-desc">Manage WebSocket custom servers and upstream external subscription links.</p>
                </div>
            </div>
            <div class="grid-2 grid-start">
                <div class="card">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">Custom Servers</h3>
                            <div class="card-subtitle">VMess, VLESS, Trojan (WS for Relay; WS / HTTPUpgrade / XHTTP / gRPC / TCP for Direct)</div>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button id="btn-expand-custom" class="btn btn-sm hidden" type="button" onclick="toggleSourceExpand('custom')">Show All</button>
                            <button id="btn-flag-all-custom" class="btn btn-sm btn-soft" type="button" onclick="autoFlagAllCustomServers()" title="Detect country &amp; prepend flag to servers without one">Auto Flag</button>
                            <button class="btn btn-sm" type="button" onclick="openBulkModal('custom')">Bulk</button>
                            <button class="btn btn-primary btn-sm" type="button" onclick="addSourceItem('custom')">+ Add</button>
                        </div>
                    </div>
                    <div class="source-search-wrap"><input type="search" id="search-custom-servers" placeholder="Search servers (name, host, protocol, country)..."></div>
                    <div id="custom-servers-list" class="list-stack"></div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">External Subscription Links</h3>
                            <div class="card-subtitle">Plain URIs, Base64 subscriptions, or Sing-box JSON URLs</div>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button id="btn-expand-sublink" class="btn btn-sm hidden" type="button" onclick="toggleSourceExpand('sublink')">Show All</button>
                            <button id="btn-check-submeta" class="btn btn-sm btn-soft" type="button" onclick="refreshAllSublinkMeta()" title="Fetch Traffic, Expiry &amp; Names for all sub links">Info</button>
                            <button class="btn btn-sm" type="button" onclick="openBulkModal('sublink')">Bulk</button>
                            <button class="btn btn-primary btn-sm" type="button" onclick="addSourceItem('sublink')">+ Add</button>
                        </div>
                    </div>
                    <div class="source-search-wrap" style="display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <input type="search" id="search-sub-links" style="flex:1 1 180px;" placeholder="Search sub links (name or URL)...">
                            <select id="cfg-defaultSublinkSpoofSelect" style="flex:1 1 210px; width:auto;" title="Global Spoof User-Agent for upstream sub links"></select>
                        </div>
                        <input type="text" id="cfg-defaultSublinkSpoofCustom" class="mono hidden" placeholder="Custom User-Agent (e.g. v2rayNG/1.10.16)...">
                    </div>
                    <div id="sub-links-list" class="list-stack"></div>
                </div>
            </div>
        </section>

        <!-- Tab 3: Network & Pools -->
        <section id="tab-network" class="hidden">
            <div class="section-head">
                <div>
                    <h2>Network, IP Pools &amp; Ports</h2>
                    <p class="section-desc">Shared Cloudflare IPs, CIDR ranges, Worker/Pages domains, ports, ALPN, and Fingerprint pools.</p>
                </div>
            </div>
            <div class="grid-2" style="margin-bottom: 18px;">
                <div class="card card-flex">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">IP / CIDR / Domain Pool</h3>
                            <div class="card-subtitle" id="ip-stats">0 IPv4, 0 IPv6, 0 Domains</div>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button id="dedupe-cfg-ipList" class="btn btn-sm btn-dups" type="button" onclick="openDedupeModal('cfg-ipList')">Dups</button>
                            <button class="btn btn-sm" type="button" onclick="togglePoolFormat('cfg-ipList', this)" title="Toggle comma vs one-per-line">Sep: ,</button>
                            <button class="btn btn-sm" type="button" onclick="togglePoolExpand('cfg-ipList', this)">Expand</button>
                            <button class="btn btn-primary btn-sm" type="button" onclick="openPoolAddModal('cfg-ipList', 'Add IPs / CIDRs / Domains')">+ Add</button>
                        </div>
                    </div>
                    <div class="filter-bar" id="ip-filter-bar">
                        <button type="button" class="filter-pill active" data-filter="all" onclick="setIpFilter('all')">All</button>
                        <button type="button" class="filter-pill" data-filter="ipv4" onclick="setIpFilter('ipv4')">IPv4</button>
                        <button type="button" class="filter-pill" data-filter="ipv6" onclick="setIpFilter('ipv6')">IPv6</button>
                        <button type="button" class="filter-pill" data-filter="domain" onclick="setIpFilter('domain')">Domains</button>
                    </div>
                    <div class="field field-grow">
                        <textarea id="cfg-ipList" class="mono pool-box" placeholder="104.21.32.1, 172.66.210.0/24, 2606:4700::/48, www.speedtest.net"></textarea>
                        <div class="hint">Supports IPv4, IPv4 CIDR, IPv6, IPv6 CIDR, and clean domains. Filter safely without losing hidden entries.</div>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">Your Cloudflare Domains</h3>
                            <div class="card-subtitle">Pages domains are automatically excluded from No-TLS modes</div>
                        </div>
                    </div>
                    <div class="field">
                        <div class="divider-row" style="margin-bottom:6px;">
                            <label class="field-label" for="cfg-domainsWorker" style="margin:0;">Worker Domains (TLS &amp; No-TLS)</label>
                            <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                <button id="dedupe-cfg-domainsWorker" class="btn btn-sm btn-dups" type="button" onclick="openDedupeModal('cfg-domainsWorker')">Dups</button>
                                <button class="btn btn-sm" type="button" onclick="togglePoolFormat('cfg-domainsWorker', this)" title="Toggle comma vs one-per-line">Sep: ,</button>
                                <button class="btn btn-sm" type="button" onclick="togglePoolExpand('cfg-domainsWorker', this)">Expand</button>
                                <button class="btn btn-primary btn-sm" type="button" onclick="openPoolAddModal('cfg-domainsWorker', 'Add Worker Domains')">+ Add</button>
                            </div>
                        </div>
                        <textarea id="cfg-domainsWorker" class="mono pool-box" placeholder="my-worker.workers.dev, sub.mydomain.com"></textarea>
                    </div>
                    <div class="field">
                        <div class="divider-row" style="margin-bottom:6px;">
                            <label class="field-label" for="cfg-domainsPages" style="margin:0;">Pages Domains (TLS Only)</label>
                            <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                <button id="dedupe-cfg-domainsPages" class="btn btn-sm btn-dups" type="button" onclick="openDedupeModal('cfg-domainsPages')">Dups</button>
                                <button class="btn btn-sm" type="button" onclick="togglePoolFormat('cfg-domainsPages', this)" title="Toggle comma vs one-per-line">Sep: ,</button>
                                <button class="btn btn-sm" type="button" onclick="togglePoolExpand('cfg-domainsPages', this)">Expand</button>
                                <button class="btn btn-primary btn-sm" type="button" onclick="openPoolAddModal('cfg-domainsPages', 'Add Pages Domains')">+ Add</button>
                            </div>
                        </div>
                        <textarea id="cfg-domainsPages" class="mono pool-box" placeholder="my-pages.pages.dev"></textarea>
                    </div>
                </div>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="card-header"><h3 class="card-title">Global Ports</h3></div>
                    <div class="field">
                        <label class="field-label">TLS Ports</label>
                        <div id="tls-ports-grid" class="check-grid port-grid"></div>
                    </div>
                    <div class="field">
                        <label class="field-label">No-TLS Ports</label>
                        <div id="notls-ports-grid" class="check-grid port-grid"></div>
                    </div>
                </div>

                <div class="card card-flex">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">Global ALPN &amp; Fingerprint Pools</h3>
                            <div class="card-subtitle">Click pills to toggle or type custom values</div>
                        </div>
                    </div>
                    <div class="field">
                        <label class="field-label" for="cfg-alpnList">ALPN Pool (semicolon ; separated)</label>
                        <input type="text" id="cfg-alpnList" class="mono" placeholder="http/1.1; h2; h3">
                        <div id="alpn-chips" class="chip-row"></div>
                    </div>
                    <div class="field" style="margin-top: auto;">
                        <label class="field-label" for="cfg-fpList">Fingerprint Pool (comma , separated)</label>
                        <input type="text" id="cfg-fpList" class="mono" placeholder="chrome, firefox, safari, edge, ios, android, random">
                        <div id="fp-chips" class="chip-row"></div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Tab 4: F&F Presets -->
        <section id="tab-fnf" class="hidden">
            <div class="section-head">
                <div>
                    <h2>F&amp;F Presets (Patterniha / PattNG / Throne)</h2>
                    <p class="section-desc">Create and store reusable Cipher Suite (cs) and Final Mask (fm) configurations for Xray F&amp;F subscriptions.</p>
                </div>
            </div>
            <div class="grid-2 grid-start">
                <div class="card">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">Cipher Suites (cs)</h3>
                            <div class="card-subtitle">Colon-separated TLS cipher suites</div>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button id="btn-expand-cs" class="btn btn-sm hidden" type="button" onclick="togglePresetExpand('cs')">Show All</button>
                            <button class="btn btn-primary btn-sm" type="button" onclick="openPresetModal('cs')">+ New CS</button>
                        </div>
                    </div>
                    <div id="cs-presets-list" class="list-stack"></div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">Final Masks (fm)</h3>
                            <div class="card-subtitle">JSON configuration for fragment / mask rules</div>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button id="btn-expand-fm" class="btn btn-sm hidden" type="button" onclick="togglePresetExpand('fm')">Show All</button>
                            <button class="btn btn-primary btn-sm" type="button" onclick="openPresetModal('fm')">+ New FM</button>
                        </div>
                    </div>
                    <div id="fm-presets-list" class="list-stack"></div>
                </div>
            </div>
        </section>

        <!-- Tab 5: Settings -->
        <section id="tab-settings" class="hidden">
            <div class="seg-bar-wrap">
                <div class="seg-tabs" role="tablist" aria-label="Settings Sections">
                    <button class="seg-btn active" type="button" data-stab="general">
                        <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/></svg>
                        <span>General</span>
                    </button>
                    <button class="seg-btn" type="button" data-stab="tokens">
                        <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>
                        <span>Proxy Tokens</span>
                        <span id="scnt-tokens" class="seg-cnt">0</span>
                    </button>
                    <button class="seg-btn" type="button" data-stab="telegram">
                        <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 3L3 10.5l6.75 2.25L18 6l-5.25 8.25L19.5 21 21 3z"/></svg>
                        <span>Telegram Bot</span>
                    </button>
                    <button class="seg-btn" type="button" data-stab="geoip">
                        <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>
                        <span>GeoIP</span>
                        <span id="scnt-geo" class="seg-cnt">0</span>
                    </button>
                    <button class="seg-btn" type="button" data-stab="backups">
                        <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                        <span>Backups</span>
                    </button>
                </div>
            </div>
            <div id="stab-general">
            <div class="grid-2">
                <div class="card">
                    <div class="card-header"><h3 class="card-title">Worker &amp; Security</h3></div>
                    <div class="field">
                        <label class="field-label" for="cfg-defaultWebsite">Fallback Website URL (Masquerade)</label>
                        <input type="text" id="cfg-defaultWebsite" placeholder="https://www.w3schools.com">
                    </div>
                    <div class="grid-2" style="gap: 10px 14px; margin-bottom: 14px;">
                        <div class="field" style="margin:0;">
                            <label class="field-label" for="cfg-profileWebPageUrl">Subscription Website URL (Default)</label>
                            <input type="text" id="cfg-profileWebPageUrl" placeholder="https://github.com/NetForgeDev/EdgeRelay">
                        </div>
                        <div class="field" style="margin:0;">
                            <label class="field-label" for="cfg-supportUrl">Subscription Support URL (Default)</label>
                            <input type="text" id="cfg-supportUrl" placeholder="https://github.com/NetForgeDev/EdgeRelay">
                        </div>
                    </div>
                    <div class="field">
                        <label class="field-label" for="cfg-adminPath">Admin Panel Path</label>
                        <div class="input-group">
                            <input type="text" id="cfg-adminPath" class="mono" placeholder="/panel">
                            <button class="btn btn-sm btn-soft" type="button" onclick="generateRandomPathFor('admin')" title="Generate random admin path">
                                <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                                <span>Random</span>
                            </button>
                            <button class="btn btn-sm" type="button" onclick="copyText('https://' + location.host + document.getElementById('cfg-adminPath').value)">Copy URL</button>
                        </div>
                    </div>
                    <div class="field">
                        <label class="field-label" for="cfg-newPassword">New Admin Password (leave blank to keep current)</label>
                        <input type="password" id="cfg-newPassword" placeholder="Enter new password...">
                    </div>
                    <div class="field" style="padding-top: 10px; border-top: 1px dashed var(--border);">
                        <label class="switch"><input type="checkbox" id="cfg-enableProxyAuth"> <span>Require Proxy Access Token Globally (Revocable WS Links)</span></label>
                        <div class="hint">When enabled, all WS relay links require a valid token from <strong>Proxy Token Manager</strong> below (uses the <strong>★ Default</strong> token unless overridden). Normal HTTP visits still load the Fallback Website.</div>
                    </div>
                </div>

                <div class="card card-flex">
                    <div class="card-header"><h3 class="card-title">Cache &amp; Maintenance</h3></div>
                    <p class="card-subtitle" style="margin: 0;">Upstream subscription links are cached in Cloudflare KV for 15 minutes (900s) to maximize speed. Clear cache if you updated your upstream links.</p>
                    <div class="mini-stats" style="margin: auto 0; padding: 14px 0; gap: 10px;">
                        <div class="mini-stat"><div class="mini-stat-label">Version</div><div class="mini-stat-val mono">${APP_VERSION}</div></div>
                        <div class="mini-stat"><div class="mini-stat-label">Active Subscriptions</div><div class="mini-stat-val" id="stat-subs">0 / 0</div></div>
                        <div class="mini-stat"><div class="mini-stat-label">Input Sources</div><div class="mini-stat-val" id="stat-sources">0</div></div>
                        <div class="mini-stat"><div class="mini-stat-label">IP / Domain Pool</div><div class="mini-stat-val" id="stat-pool">0</div></div>
                        <div class="mini-stat"><div class="mini-stat-label">Proxy Access Auth</div><div class="mini-stat-val" id="stat-proxy-auth">Open</div></div>
                        <div class="mini-stat"><div class="mini-stat-label">F&amp;F Presets</div><div class="mini-stat-val" id="stat-presets">0 CS · 0 FM</div></div>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:auto; padding-top:12px; border-top:1px dashed var(--border);">
                        <button id="clear-cache-btn" class="btn btn-soft" type="button">Clear Subscription Cache Now</button>
                        <button id="check-update-btn" class="btn" type="button" onclick="checkForUpdates(true)">Check for Updates</button>
                    </div>
                </div>
            </div>
            </div>
            <div id="stab-tokens" class="hidden">
            <div class="card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Proxy Token Manager (Subscriptions &amp; Quick Convert)</h3>
                        <div class="card-subtitle">Unified revocable &amp; time-limited tokens for both Subscription profiles and Quick Convert. Only tiny ~150B token records are stored in KV (zero converted servers stored).</div>
                    </div>
                    <div class="backup-tools">
                        <input type="search" id="tok-search-input" class="backup-name-input" placeholder="Search tokens...">
                        <button class="btn btn-primary btn-sm" type="button" onclick="openTokenModal(-1)">+ New Token</button>
                    </div>
                </div>
                <div class="filter-bar" id="tok-filter-bar">
                    <button type="button" class="filter-pill active" data-filter="all" onclick="setTokenFilter('all')">All</button>
                    <button type="button" class="filter-pill" data-filter="active" onclick="setTokenFilter('active')">Active</button>
                    <button type="button" class="filter-pill" data-filter="expiring" onclick="setTokenFilter('expiring')">Expiring (&le;3d)</button>
                    <button type="button" class="filter-pill" data-filter="expired" onclick="setTokenFilter('expired')">Expired</button>
                    <button type="button" class="filter-pill" data-filter="disabled" onclick="setTokenFilter('disabled')">Disabled</button>
                </div>
                <div id="tokens-list" class="list-stack"></div>
            </div>

            </div>
            <div id="stab-telegram" class="hidden">
            <div class="card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Telegram Bot &amp; Mini App (Optional)</h3>
                        <div class="card-subtitle">Manage subscriptions, Quick Convert WS links, send QR/backups, and open the full Panel as a Telegram Mini App. Disabled = zero overhead.</div>
                    </div>
                    <label class="switch"><input type="checkbox" id="cfg-telegramEnabled"> <span>Enable Bot</span></label>
                </div>
                <div class="grid-2" style="gap: 12px 16px;">
                    <div class="field" style="margin:0;">
                        <label class="field-label" for="cfg-telegramBotToken">Telegram Bot Token (from @BotFather)</label>
                        <div class="input-group">
                            <input type="password" id="cfg-telegramBotToken" class="mono" placeholder="123456789:AAH...">
                            <button id="tg-token-eye" class="btn btn-sm" type="button" onclick="toggleTgTokenVisibility()">Show</button>
                        </div>
                    </div>
                    <div class="field" style="margin:0;">
                        <label class="field-label" for="cfg-telegramAllowedChatIds">Allowed Admin Chat ID(s) (comma separated)</label>
                        <input type="text" id="cfg-telegramAllowedChatIds" class="mono" placeholder="123456789, 987654321">
                        <div class="hint">Leave blank and send <span class="mono">/id</span> to your bot to get your Chat ID safely.</div>
                    </div>
                    <div class="field" style="margin:0;">
                        <label class="field-label" for="cfg-telegramWebhookPath">Webhook Path</label>
                        <div class="input-group">
                            <input type="text" id="cfg-telegramWebhookPath" class="mono" placeholder="/tg-webhook">
                            <button class="btn btn-sm btn-soft" type="button" onclick="generateRandomPathFor('tg')">Random</button>
                        </div>
                    </div>
                    <div class="field" style="margin:0;">
                        <label class="field-label" for="cfg-telegramWebhookSecret">Webhook Secret Token</label>
                        <div class="input-group">
                            <input type="text" id="cfg-telegramWebhookSecret" class="mono" placeholder="Auto-generated on Set Webhook">
                            <button class="btn btn-sm btn-soft" type="button" onclick="rotateTgSecret()">Rotate</button>
                        </div>
                    </div>
                </div>
                <div style="margin-top: 12px;">
                    <label class="switch"><input type="checkbox" id="cfg-telegramMiniAppAutoLogin" checked> <span>Auto-Login in Telegram Mini App (Skip Password for Allowed Admin IDs)</span></label>
                </div>
                <div class="divider-row" style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--border);">
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button id="tg-set-btn" class="btn btn-primary btn-sm" type="button" onclick="runTelegramAction('set')">Save &amp; Set Webhook</button>
                        <button id="tg-rem-btn" class="btn btn-danger btn-sm" type="button" onclick="runTelegramAction('remove')">Remove Webhook</button>
                        <button id="tg-stat-btn" class="btn btn-sm" type="button" onclick="runTelegramAction('status')">Check Status</button>
                    </div>
                    <div id="tg-status-box" class="hint" style="margin:0;"></div>
                </div>
            </div>

            </div>
            <div id="stab-geoip" class="hidden">
            <div class="card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">GeoIP API Providers (Priority Fallback Order)</h3>
                        <div class="card-subtitle">Providers are queried top-to-bottom. If #1 fails, times out, or hits rate limits, EdgeRelay automatically falls back to the next enabled provider.</div>
                    </div>
                    <div class="backup-tools">
                        <button class="btn btn-sm" type="button" onclick="clearGeoCache()">Clear Geo Cache</button>
                        <button class="btn btn-sm" type="button" onclick="resetGeoProviders()">Reset Defaults</button>
                        <button class="btn btn-primary btn-sm" type="button" onclick="openGeoProviderModal(-1)">+ Add Provider</button>
                    </div>
                </div>
                <div id="geo-providers-list" class="list-stack"></div>
            </div>

            </div>
            <div id="stab-backups" class="hidden">
            <div class="card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Backup &amp; Restore</h3>
                        <div class="card-subtitle">Export/import JSON backups locally or manage up to 10 snapshots in Cloudflare KV (passwords are excluded for safety)</div>
                    </div>
                    <div class="backup-tools">
                        <button class="btn btn-sm" type="button" onclick="exportBackupFile()">Export JSON</button>
                        <button class="btn btn-sm" type="button" onclick="triggerImportBackup()">Import JSON</button>
                        <input type="file" id="backup-file-input" class="hidden" accept=".json,application/json">
                        <input type="text" id="backup-name-input" class="backup-name-input" placeholder="Snapshot name (optional)...">
                        <button id="create-snapshot-btn" class="btn btn-primary btn-sm" type="button" onclick="createKvSnapshot()">+ Save Snapshot</button>
                    </div>
                </div>
                <div id="kv-backups-list" class="list-stack"></div>
            </div>
            </div>
        </section>
    </main>
    </div>
</div>

    <div id="floating-save-bar" class="floating-save-bar hidden">
        <div class="fsb-info">
            <span class="fsb-dot"></span>
            <span>Unsaved changes</span>
        </div>
        <div class="fsb-actions">
            <button class="btn btn-sm" type="button" onclick="discardChanges()">Discard</button>
            <button id="float-save-btn" class="btn btn-primary btn-sm" type="button" onclick="saveAll()">Save Changes</button>
        </div>
    </div>

    <nav class="bottom-nav" aria-label="Mobile Navigation">
        <button class="bnav-btn active" type="button" data-tab="subscriptions">
            <svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.54a4.5 4.5 0 00-6.364-6.364L4.5 8.25"/></svg>
            <span class="bnav-lbl">Subs</span>
            <span id="bcnt-subs" class="bnav-badge hidden">0</span>
        </button>
        <button class="bnav-btn" type="button" data-tab="convert">
            <svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
            <span class="bnav-lbl">Convert</span>
        </button>
        <button class="bnav-btn" type="button" data-tab="sources">
            <svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2"/></svg>
            <span class="bnav-lbl">Sources</span>
            <span id="bcnt-sources" class="bnav-badge hidden">0</span>
        </button>
        <button class="bnav-btn" type="button" data-tab="network">
            <svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>
            <span class="bnav-lbl">Network</span>
        </button>
        <button class="bnav-btn" type="button" data-tab="fnf">
            <svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/></svg>
            <span class="bnav-lbl">F&amp;F</span>
            <span id="bcnt-fnf" class="bnav-badge hidden">0</span>
        </button>
        <button class="bnav-btn" type="button" data-tab="settings">
            <svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>
            <span class="bnav-lbl">Settings</span>
        </button>
    </nav>
</div>


<!-- Subscription Editor Modal -->
<div id="sub-modal" class="modal-backdrop hidden">
    <div class="modal-dialog wide">
        <div class="modal-header">
            <h3 id="sub-modal-title">Edit Subscription</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('sub-modal')">&#10005;</button>
        </div>
        <div class="modal-subtabs">
            <div class="seg-tabs" role="tablist">
                <button class="seg-btn active" type="button" data-smtab="general">
                    <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h10"/></svg>
                    <span>General</span>
                </button>
                <button class="seg-btn" type="button" data-smtab="routing">
                    <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18"/></svg>
                    <span>Routing &amp; Sources</span>
                </button>
                <button class="seg-btn" type="button" data-smtab="bypass">
                    <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/></svg>
                    <span>Bypass &amp; ECH</span>
                </button>
                <button class="seg-btn" type="button" data-smtab="tls">
                    <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                    <span>TLS &amp; Headers</span>
                </button>
            </div>
        </div>
        <div class="modal-body">
            <!-- Modal Tab 1: General -->
            <div id="smtab-general">
                <div class="modal-section">
                    <div class="modal-section-title">Identity, Endpoint &amp; Core</div>
                    <div class="grid-2">
                        <div class="field">
                            <label class="field-label">Profile Name</label>
                            <input type="text" id="sm-name" placeholder="e.g. Xray F&amp;F Main">
                        </div>
                        <div class="field">
                            <label class="field-label">Endpoint Path</label>
                            <div class="input-group">
                                <input type="text" id="sm-path" class="mono" placeholder="/fnf">
                                <button class="btn btn-sm btn-soft" type="button" onclick="generateRandomPathFor('sub')" title="Generate random endpoint path">Random</button>
                            </div>
                        </div>
                        <div class="field">
                            <label class="field-label">Target Core</label>
                            <select id="sm-coreType">
                                <option value="singbox">Sing-box (JSON)</option>
                                <option value="xray">Xray / v2rayNG / PattNG / Throne (URIs)</option>
                                <option value="auto">Auto (Detect Client Core via User-Agent)</option>
                            </select>
                            <div id="sm-core-lock-hint" class="hint hidden" style="color: var(--primary);">Sing-box cannot run F&amp;F directly; choose Xray or Auto (Sing-box clients get TLS Fragment).</div>
                        </div>
                        <div class="field">
                            <label class="field-label">Output Format</label>
                            <select id="sm-outputFormat">
                                <option value="plain">Plain (JSON / Raw URI lines)</option>
                                <option value="base64">Base64 Encoded</option>
                            </select>
                        </div>
                        <div id="sm-sb-full-wrap" class="field">
                            <label class="field-label">Sing-box Profile Structure</label>
                            <select id="sm-singboxFullMode">
                                <option value="auto">Auto (Full Profile for SFA/SFI/SFM, Outbounds for others)</option>
                                <option value="always">Always Full Profile (TUN + Route + Urltest)</option>
                                <option value="never">Outbounds Only (NekoBox / Hiddify / Karing / Exclave)</option>
                            </select>
                        </div>
                    </div>
                    <div id="sm-auto-opts-wrap" class="grid-2 hidden" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border);">
                        <div class="field">
                            <label class="field-label">Dual-Core Clients (v2rayN / Throne)</label>
                            <select id="sm-autoDualCore">
                                <option value="xray">Xray URIs (Safest + Full F&amp;F Support)</option>
                                <option value="singbox">Sing-box JSON (Unless F&amp;F is active)</option>
                            </select>
                        </div>
                        <div class="field">
                            <label class="field-label">Fallback Format (Browser / Unknown UA)</label>
                            <select id="sm-autoFallback">
                                <option value="xray_plain">Xray Plain URIs</option>
                                <option value="xray_base64">Xray Base64</option>
                                <option value="singbox">Sing-box JSON</option>
                            </select>
                        </div>
                        <div class="hint span-full" style="margin-top:0;">Override anytime via URL query: <span class="mono">?target=singbox</span>, <span class="mono">?target=singbox-full</span>, <span class="mono">?target=xray</span>, or <span class="mono">?target=base64</span>.</div>
                    </div>
                    <div id="sm-proxy-auth-row" class="grid-2" style="margin-top: 10px; align-items: end;">
                        <div id="sm-proxy-mode-field" class="field">
                            <label class="field-label">Proxy Access Token</label>
                            <select id="sm-proxyAuthMode">
                                <option value="inherit">Default (Uses Default Token if Global Auth ON)</option>
                                <option value="disabled">Open (No Token — when Global Auth is OFF)</option>
                                <option value="token">Managed Token (Token Manager — Expiry &amp; IP Limit)</option>
                            </select>
                        </div>
                        <div id="sm-proxy-token-wrap" class="field hidden">
                            <label class="field-label">Select Managed Token</label>
                            <div class="input-group">
                                <select id="sm-proxyTokenId"></select>
                                <button id="sm-edit-tok-btn" class="btn btn-sm" type="button" onclick="editSelectedToken('sm')">Edit</button>
                                <button class="btn btn-sm btn-soft" type="button" onclick="openTokenModal(-1, 'sm')">+ New</button>
                            </div>
                        </div>
                    </div>
                    <div class="grid-2" style="margin-top: 10px;">
                        <div class="field">
                            <label class="field-label">Website URL Override (optional)</label>
                            <input type="text" id="sm-profileWebPageUrl" placeholder="Leave blank for global default">
                        </div>
                        <div class="field">
                            <label class="field-label">Support URL Override (optional)</label>
                            <input type="text" id="sm-supportUrl" placeholder="Leave blank for global default">
                        </div>
                    </div>
                    <div style="margin-top: 10px;">
                        <label class="switch"><input type="checkbox" id="sm-enabled"> <span>Subscription Enabled</span></label>
                    </div>
                </div>
            </div>

            <!-- Modal Tab 2: Routing & Sources -->
            <div id="smtab-routing" class="hidden">
                <div id="sm-section-pools" class="modal-section">
                    <div class="modal-section-title">Routing, Transports &amp; Pools Override</div>
                    <div class="field">
                        <div class="divider-row" style="margin-bottom:4px;">
                            <label class="field-label" style="margin:0;">Your Cloudflare Domains (Worker Relay vs Direct)</label>
                            <button id="sm-copy-global-domains" class="btn btn-sm hidden" type="button" onclick="copyGlobalPoolToSub('domains')">Copy Global</button>
                        </div>
                        <select id="sm-domainsMode">
                            <option value="global">Use Global Cloudflare Domains (Worker Relay)</option>
                            <option value="custom">Custom Domains (Worker Relay)</option>
                            <option value="direct">Direct / No Worker Relay (Keep Original Host, SNI &amp; Path)</option>
                        </select>
                        <div id="sm-custom-domains-wrap" class="grid-2 hidden" style="margin-top:6px;">
                            <div class="field">
                                <div class="divider-row" style="margin-bottom:4px;">
                                    <label class="field-label" style="margin:0;">Worker Domains (TLS &amp; No-TLS)</label>
                                    <div style="display:flex; gap:6px;">
                                        <button id="dedupe-sm-customDomainsWorker" class="btn btn-sm btn-dups" type="button" onclick="openDedupeModal('sm-customDomainsWorker')">Dups</button>
                                        <button id="sm-expand-worker" class="btn btn-sm" type="button" onclick="toggleSubPoolExpand('sm-customDomainsWorker', this)">Expand</button>
                                    </div>
                                </div>
                                <textarea id="sm-customDomainsWorker" class="mono sub-pool-box" rows="4" placeholder="my-worker.workers.dev"></textarea>
                            </div>
                            <div class="field">
                                <div class="divider-row" style="margin-bottom:4px;">
                                    <label class="field-label" style="margin:0;">Pages Domains (TLS Only)</label>
                                    <div style="display:flex; gap:6px;">
                                        <button id="dedupe-sm-customDomainsPages" class="btn btn-sm btn-dups" type="button" onclick="openDedupeModal('sm-customDomainsPages')">Dups</button>
                                        <button id="sm-expand-pages" class="btn btn-sm" type="button" onclick="toggleSubPoolExpand('sm-customDomainsPages', this)">Expand</button>
                                    </div>
                                </div>
                                <textarea id="sm-customDomainsPages" class="mono sub-pool-box" rows="4" placeholder="my-pages.pages.dev"></textarea>
                            </div>
                        </div>
                    </div>

                    <div id="sm-transports-wrap" class="field">
                        <label class="field-label">Allowed Transports <span id="sm-tr-hint" class="hint" style="display:inline; margin-left:6px;">(Non-WS unlocks when Cloudflare Domains = Direct)</span></label>
                        <div class="check-grid" id="sm-allowedTransports">
                            <label class="check-pill"><input type="checkbox" value="ws" checked> WS</label>
                            <label class="check-pill"><input type="checkbox" value="httpupgrade"> HTTPUpgrade</label>
                            <label class="check-pill"><input type="checkbox" value="xhttp"> XHTTP</label>
                            <label class="check-pill"><input type="checkbox" value="grpc"> gRPC</label> <label class="check-pill"><input type="checkbox" value="tcp"> TCP</label>
                        </div>
                    </div>

                    <div class="grid-2">
                        <div class="field">
                            <div class="divider-row" style="margin-bottom:4px;">
                                <label class="field-label" style="margin:0;">IP / CIDR / Domain Pool</label>
                                <div style="display:flex; gap:6px;">
                                    <button id="dedupe-sm-customIpList" class="btn btn-sm btn-dups hidden" type="button" onclick="openDedupeModal('sm-customIpList')">Dups</button>
                                    <button id="sm-expand-ip" class="btn btn-sm hidden" type="button" onclick="toggleSubPoolExpand('sm-customIpList', this)">Expand</button>
                                    <button id="sm-copy-global-ip" class="btn btn-sm hidden" type="button" onclick="copyGlobalPoolToSub('ip')">Copy Global</button>
                                </div>
                            </div>
                            <select id="sm-ipPoolMode">
                                <option value="global">Use Global IP Pool (Random)</option>
                                <option value="custom">Custom List for this Subscription</option>
                                <option value="direct">Original Server Address (No IP Override)</option>
                            </select>
                            <div id="sm-custom-ip-wrap" class="hidden" style="margin-top:6px;">
                                <textarea id="sm-customIpList" class="mono sub-pool-box" rows="3" placeholder="104.21.32.1, 172.66.210.0/24, www.speedtest.net"></textarea>
                            </div>
                        </div>

                        <div class="field">
                            <label class="field-label">Ports</label>
                            <select id="sm-portsMode">
                                <option value="global">Use Global Ports (Random)</option>
                                <option value="custom">Custom Ports for this Subscription</option>
                                <option value="direct">Original Server Port (No Port Override)</option>
                            </select>
                            <div id="sm-custom-ports-wrap" class="grid-2 hidden" style="margin-top:8px;">
                                <div class="field">
                                    <label class="field-label">TLS Ports</label>
                                    <div id="sm-customPortsTLS" class="check-grid"></div>
                                </div>
                                <div class="field">
                                    <label class="field-label">No-TLS Ports</label>
                                    <div id="sm-customPortsNoTLS" class="check-grid"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div id="sm-genmodes-wrap" class="field" style="margin-top: 8px;">
                        <label class="field-label">Generation Modes</label>
                        <div class="check-grid" id="sm-genModes">
                            <label class="check-pill"><input type="checkbox" value="ip_tls"> IPv4 TLS</label>
                            <label class="check-pill"><input type="checkbox" value="ip_notls"> IPv4 No-TLS</label>
                            <label class="check-pill"><input type="checkbox" value="ipv6_tls"> IPv6 TLS</label>
                            <label class="check-pill"><input type="checkbox" value="ipv6_notls"> IPv6 No-TLS</label>
                            <label class="check-pill"><input type="checkbox" value="domain_tls"> Domain TLS</label>
                            <label class="check-pill"><input type="checkbox" value="domain_notls"> Domain No-TLS</label>
                        </div>
                    </div>
                    <div class="field" style="margin-top: 8px;">
                        <label class="field-label">Profile Extra Servers (optional, one per line: IP:Port or [IPv6]:Port)</label>
                        <textarea id="sm-extraServers" class="mono" style="min-height: 58px;" rows="2" placeholder="127.0.0.1:40443"></textarea>
                    </div>
                </div>

                <div class="modal-section">
                    <div class="modal-section-title">Input Sources &amp; Deduplication</div>
                    <div class="grid-2" style="margin-bottom:10px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:8px 10px; border:1px solid var(--border); border-radius:9px; background:var(--surface-alt);">
                            <label class="switch"><input type="checkbox" id="sm-includeCustom"> <span>Custom Servers</span></label>
                            <div id="sm-custom-pick-wrap" style="display:flex; align-items:center; gap:6px;">
                                <span id="sm-custom-pick-label" class="badge badge-neutral">All</span>
                                <button class="btn btn-sm btn-soft" type="button" onclick="openSourcePicker('custom')">Select...</button>
                            </div>
                        </div>
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:8px 10px; border:1px solid var(--border); border-radius:9px; background:var(--surface-alt);">
                            <label class="switch"><input type="checkbox" id="sm-includeSubLinks"> <span>External Sub Links</span></label>
                            <div id="sm-sublink-pick-wrap" style="display:flex; align-items:center; gap:6px;">
                                <span id="sm-sublink-pick-label" class="badge badge-neutral">All</span>
                                <button class="btn btn-sm btn-soft" type="button" onclick="openSourcePicker('sublink')">Select...</button>
                            </div>
                        </div>
                    </div>
                    <div class="grid-2" style="align-items: end;">
                        <div class="field" style="margin:0;">
                            <label class="field-label">External Sub Prefix</label>
                            <select id="sm-subPrefixMode">
                                <option value="index">Sub Number ([1/1])</option>
                                <option value="name">Sub Link Name ([SubName/1])</option>
                            </select>
                        </div>
                        <div class="field" style="margin:0; padding-bottom: 6px;">
                            <label class="switch"><input type="checkbox" id="sm-dedupeServers" checked> <span>Smart Remove Duplicates</span></label>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Modal Tab 3: Bypass & ECH -->
            <div id="smtab-bypass" class="hidden">
                <div class="modal-section">
                    <div class="modal-section-title">Fragment &amp; F&amp;F Method</div>
                    <div class="method-grid" id="sm-method-grid">
                        <label class="method-card"><input type="radio" name="sm-fragmentMode" value="none"><div><div class="method-title">None</div><div class="method-desc">Standard TLS without fragmentation</div></div></label>
                        <label class="method-card"><input type="radio" name="sm-fragmentMode" value="tls_fragment"><div><div class="method-title">TLS Fragment</div><div class="method-desc">Standard TLS ClientHello fragment</div></div></label>
                        <label class="method-card"><input type="radio" name="sm-fragmentMode" value="tls_record_fragment"><div><div class="method-title">TLS Record Fragment</div><div class="method-desc">Split TLS record layer packets</div></div></label>
                        <label class="method-card"><input type="radio" name="sm-fragmentMode" value="fnf"><div><div class="method-title">F&amp;F (Patterniha)</div><div class="method-desc">Xray-only Cipher Suite (cs) &amp; Final Mask (fm)</div></div></label>
                    </div>
                    <div id="sm-frag-delay-wrap" class="field hidden" style="margin-top: 10px;">
                        <label class="field-label">Fragment Fallback Delay</label>
                        <input type="text" id="sm-fragmentFallbackDelay" class="mono" placeholder="450ms">
                    </div>
                    <div id="sm-fnf-wrap" class="grid-2 hidden" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border);">
                        <div class="field">
                            <label class="field-label">Cipher Suite Preset (cs)</label>
                            <select id="sm-fnfCsId"></select>
                        </div>
                        <div class="field">
                            <label class="field-label">Final Mask Preset (fm)</label>
                            <select id="sm-fnfFmId"></select>
                        </div>
                    </div>
                    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border);">
                        <div class="grid-2">
                            <div class="field">
                                <label class="field-label" for="sm-dialModeSelect">Dial Mode (Default / IPv4)</label>
                                <select id="sm-dialModeSelect"></select>
                                <input type="text" id="sm-dialMode" class="mono hidden" style="margin-top:5px;" placeholder="e.g. Decoy222.auto.chatgpt.com">
                            </div>
                            <div class="field">
                                <label class="field-label" for="sm-dialModeV6Select">Dial Mode (IPv6 Override)</label>
                                <select id="sm-dialModeV6Select"></select>
                                <input type="text" id="sm-dialModeV6" class="mono hidden" style="margin-top:5px;" placeholder="e.g. oob.0">
                            </div>
                        </div>
                        <div class="hint">Xray/VMess only. Leave Final Mask empty when using Decoy222.</div>
                        <div id="sm-dialmode-fm-warn" class="hint hidden" style="color: var(--warning);">Note: Decoy222 SNI-Spoofing recommends leaving Final Mask (fm) empty.</div>
                    </div>
                </div>

                <div class="modal-section">
                    <div class="modal-section-title">ECH (Encrypted Client Hello) &amp; DNS</div>
                    <div class="grid-2">
                        <div class="field">
                            <label class="field-label">Quick ECH Preset</label>
                            <select id="sm-echPreset">
                                <option value="">-- Select a preset or customize below --</option>
                                <option value="cf_udp">crypto.cloudflare.com + udp://1.1.1.1</option>
                                <option value="cf_doh">cloudflare-ech.com + https://1.1.1.1/dns-query</option>
                                <option value="cf_dot">crypto.cloudflare.com + tls://1.1.1.1</option>
                                <option value="cf_google_udp">cloudflare-ech.com + udp://8.8.8.8</option>
                                <option value="cf_h3">cloudflare-ech.com + h3://1.1.1.1/dns-query</option>
                                <option value="clear">Clear ECH (Disabled)</option>
                            </select>
                        </div>
                        <div id="sm-ech-sb-wrap" class="field">
                            <label class="field-label">Sing-box ECH / DNS Schema</label>
                            <select id="sm-echSingboxMode">
                                <option value="modern">Sing-box 1.12+ / 1.13+ / 1.14+ (Typed DNS + domain_resolver)</option>
                                <option value="legacy">Sing-box 1.10–1.11 Legacy (DNS address + detour)</option>
                                <option value="outbound_only">Outbound Only (No root dns block)</option>
                            </select>
                        </div>
                        <div class="field">
                            <label class="field-label">ECH Query Domain (or Static Base64/PEM)</label>
                            <input type="text" id="sm-echConfig" class="mono" placeholder="crypto.cloudflare.com">
                            <div class="hint">Also accepts shorthand like <span class="mono">crypto.cloudflare.com+udp://1.1.1.1</span></div>
                        </div>
                        <div class="field">
                            <label class="field-label">ECH DNS Server (udp://, tcp://, tls://, https://, h3://, quic://, local)</label>
                            <input type="text" id="sm-echDns" class="mono" placeholder="udp://1.1.1.1 or https://1.1.1.1/dns-query">
                            <div class="hint">Xray: <span class="mono">ech=domain+dns</span> · Sing-box: <span class="mono">dns.servers</span> + <span class="mono">tls.ech</span></div>
                        </div>
                    </div>
                    <div style="margin-top: 8px;">
                        <label class="switch"><input type="checkbox" id="sm-echKeepOriginal"> <span>Keep Original Server ECH (if present in input config)</span></label>
                    </div>
                </div>
            </div>

            <!-- Modal Tab 4: TLS & Headers -->
            <div id="smtab-tls" class="hidden">
                <div class="modal-section">
                    <div class="modal-section-title">TLS, Fingerprint, Headers &amp; Transport</div>
                    <div class="grid-2">
                        <div class="field">
                            <label class="field-label">TLS Fingerprint (fp)</label>
                            <select id="sm-fpMode">
                                <option value="random_list">Random from Global FP List</option>
                                <option value="original">Keep Original Server FP</option>
                                <option value="unsafe">unsafe (Recommended for F&amp;F)</option>
                                <option value="none">none (fp=none)</option>
                                <option value="omit">Omit fp parameter</option>
                                <option value="chrome">chrome</option>
                                <option value="firefox">firefox</option>
                                <option value="safari">safari</option>
                                <option value="edge">edge</option>
                                <option value="ios">ios</option>
                                <option value="android">android</option>
                                <option value="random">random</option>
                                <option value="custom">Custom value...</option>
                            </select>
                            <input type="text" id="sm-fpCustom" class="mono hidden" style="margin-top:5px;" placeholder="Enter custom fp">
                        </div>
                        <div class="field">
                            <label class="field-label">ALPN</label>
                            <select id="sm-alpnMode">
                                <option value="random_list">Random from Global ALPN List</option>
                                <option value="original">Keep Original Server ALPN</option>
                                <option value="h3">h3</option>
                                <option value="h2">h2</option>
                                <option value="http/1.1">http/1.1</option>
                                <option value="none">Omit ALPN</option>
                                <option value="custom">Custom value...</option>
                            </select>
                            <input type="text" id="sm-alpnCustom" class="mono hidden" style="margin-top:5px;" placeholder="Enter custom alpn">
                        </div>
                        <div class="field">
                            <label class="field-label">Allow Insecure</label>
                            <select id="sm-allowInsecure">
                                <option value="true">Enable (Allow Insecure)</option>
                                <option value="false">Disable (Verify Cert)</option>
                                <option value="original">Keep Original Server</option>
                            </select>
                        </div>
                        <div class="field">
                            <label class="field-label">WS / Transport Headers</label>
                            <select id="sm-headersMode">
                                <option value="random">Randomize DPI Headers</option>
                                <option value="custom">Custom Header Key/Value</option>
                                <option value="original">Keep Original Server Headers</option>
                                <option value="none">No Extra Headers</option>
                            </select>
                        </div>
                        <div class="field">
                            <label class="field-label">Packet Encoding</label>
                            <input type="text" id="sm-packetEncoding" class="mono" placeholder="xudp, packet, original, or none">
                        </div>
                        <div class="field">
                            <label class="field-label">EarlyData Length</label>
                            <select id="sm-earlyDataLengthMode">
                                <option value="none">Omit / Remove (Do not include)</option>
                                <option value="original">Keep Original Server</option>
                                <option value="custom">Custom value...</option>
                            </select>
                            <input type="text" id="sm-earlyDataLength" class="mono hidden" style="margin-top:5px;" placeholder="e.g. 2560">
                        </div>
                        <div class="field" style="grid-column: 1 / -1;">
                            <label class="field-label">EarlyData Header Name</label>
                            <select id="sm-earlyDataNameMode">
                                <option value="none">Omit / Remove (Do not include)</option>
                                <option value="original">Keep Original Server</option>
                                <option value="custom">Custom value...</option>
                            </select>
                            <input type="text" id="sm-earlyDataName" class="mono hidden" style="margin-top:5px;" placeholder="e.g. Sec-WebSocket-Protocol">
                        </div>
                    </div>
                    <div style="margin: 10px 0 6px;">
                        <label class="switch"><input type="checkbox" id="sm-randomizeSniPrefix"> <span>Randomize SNI Subdomain</span></label>
                    </div>
                    <div id="sm-custom-header-wrap" class="grid-2 hidden" style="margin-top: 8px;">
                        <div class="field">
                            <label class="field-label">Custom Header Key</label>
                            <input type="text" id="sm-headerKey" class="mono" placeholder="X-Real-IP">
                        </div>
                        <div class="field">
                            <label class="field-label">Custom Header Value</label>
                            <input type="text" id="sm-headerValue" class="mono" placeholder="1.1.1.1">
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="previewFromEditor()">Live Preview</button>
            <button class="btn" type="button" onclick="closeModal('sub-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="saveSubModal()">Apply Subscription</button>
        </div>
    </div>
</div>

<!-- Pool Add Modal (IP / Worker / Pages) -->
<div id="pool-add-modal" class="modal-backdrop hidden">
    <div class="modal-dialog narrow">
        <div class="modal-header">
            <h3 id="pool-add-title">Add Entries</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('pool-add-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="field">
                <label class="field-label">Enter one item per line or comma-separated:</label>
                <textarea id="pool-add-textarea" class="mono" style="min-height: 150px;" placeholder="104.21.32.1&#10;172.66.210.0/24&#10;www.speedtest.net"></textarea>
                <div style="margin-top: 8px;">
                    <label class="switch"><input type="checkbox" id="pool-add-dedupe" checked> <span>Skip entries already in list</span></label>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('pool-add-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="confirmPoolAdd()">Add Entries</button>
        </div>
    </div>
</div>

<!-- Custom Server Edit Modal -->
<div id="server-modal" class="modal-backdrop hidden">
    <div class="modal-dialog narrow">
        <div class="modal-header">
            <h3>Edit WS Server</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('server-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="grid-2">
                <div class="field" style="grid-column: 1 / -1;">
                    <label class="field-label">Protocol</label>
                    <select id="srv-protocol"><option value="vless">VLESS</option><option value="vmess">VMess</option><option value="trojan">Trojan</option></select>
                </div>
                <div class="field" style="grid-column: 1 / -1;">
                    <label class="field-label">Remarks / Name</label>
                    <div class="input-group">
                        <input type="text" id="srv-name" placeholder="My Server">
                        <button id="srv-geo-btn" class="btn btn-sm btn-soft" type="button" onclick="detectGeoInServerModal()">GeoIP &amp; Flag</button>
                    </div>
                    <div id="srv-geo-info" class="hint hidden"></div>
                </div>
                <div class="field"><label class="field-label">Address</label><input type="text" id="srv-address" class="mono"></div>
                <div class="field"><label class="field-label">Port</label><input type="text" id="srv-port" class="mono"></div>
                <div class="field" style="grid-column: 1 / -1;"><label class="field-label">UUID / Password</label><input type="text" id="srv-id" class="mono"></div>
                <div class="field"><label class="field-label">WS Path</label><input type="text" id="srv-path" class="mono"></div>
                <div class="field"><label class="field-label">WS Host</label><input type="text" id="srv-host" class="mono"></div>
                <div class="field" style="display:flex; align-items:center; padding-top:18px;">
                    <label class="switch"><input type="checkbox" id="srv-tls"> <span>TLS Enabled</span></label>
                </div>
                <div class="field"><label class="field-label">SNI</label><input type="text" id="srv-sni" class="mono"></div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('server-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="saveServerModal()">Save Server</button>
        </div>
    </div>
</div>

<!-- Bulk Modal -->
<div id="bulk-modal" class="modal-backdrop hidden">
    <div class="modal-dialog">
        <div class="modal-header">
            <h3 id="bulk-modal-title">Bulk Edit</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('bulk-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <label class="field-label" id="bulk-modal-hint">One entry per line.</label>
            <textarea id="bulk-textarea" class="mono" style="min-height: 320px;"></textarea>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('bulk-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="saveBulkModal()">Apply Lines</button>
        </div>
    </div>
</div>

<!-- F&F Preset Modal -->
<div id="preset-modal" class="modal-backdrop hidden">
    <div class="modal-dialog">
        <div class="modal-header">
            <h3 id="preset-modal-title">Edit Preset</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('preset-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="field">
                <label class="field-label">Preset Name</label>
                <input type="text" id="pm-name" placeholder="e.g. Fragment v1">
            </div>
            <div class="field">
                <div class="divider-row" style="margin-bottom:6px;">
                    <label class="field-label" style="margin:0;">Value</label>
                    <div id="pm-json-tools" class="hidden" style="display:flex; gap:6px; align-items:center;">
                        <span id="pm-json-status" class="badge badge-neutral">JSON</span>
                        <button class="btn btn-sm" type="button" onclick="formatFmJson(true)">Format</button>
                        <button class="btn btn-sm" type="button" onclick="formatFmJson(false)">Minify</button>
                    </div>
                </div>
                <textarea id="pm-value" class="mono" style="min-height: 200px;"></textarea>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('preset-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="savePresetModal()">Save Preset</button>
        </div>
    </div>
</div>

<!-- Live Preview Modal -->
<div id="preview-modal" class="modal-backdrop hidden">
    <div class="modal-dialog wide">
        <div class="modal-header">
            <div>
                <h3 id="pv-title">Subscription Output Preview</h3>
                <div id="pv-meta" class="card-subtitle">Loading...</div>
            </div>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('preview-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div id="pv-ua-bar" class="field hidden" style="padding:10px 12px; border:1px solid var(--border); border-radius:10px; background:var(--surface-alt);">
                <div class="divider-row">
                    <label class="field-label" for="pv-sim-ua" style="margin:0;">Simulate Client User-Agent (Auto Mode)</label>
                    <select id="pv-sim-ua" style="width: 240px;">
                        <option value="v2rayNG/1.10.16">v2rayNG (Android — Xray URIs)</option>
                        <option value="HiddifyNext/2.5.7">HiddifyNext (Sing-box JSON)</option>
                        <option value="Karing/1.2.0">Karing (Sing-box JSON)</option>
                        <option value="SFA/1.12.0">SFA Official (Sing-box Full TUN)</option>
                        <option value="NekoBox/Android/1.4.1">NekoBox (Sing-box JSON)</option>
                        <option value="Throne/1.1.2">Throne (Dual-Core)</option>
                        <option value="v2rayN/7.12.0">v2rayN (Dual-Core)</option>
                        <option value="Happ/4.7.0">Happ (iOS/Android — Xray URIs)</option>
                        <option value="Mozilla/5.0">Web Browser (Fallback)</option>
                    </select>
                </div>
            </div>
            <div class="field">
                <div class="divider-row" style="margin-bottom:6px;">
                    <label class="field-label" style="margin:0;">Raw Output (exact response served by endpoint)</label>
                    <button class="btn btn-sm btn-soft" type="button" onclick="copyText(document.getElementById('pv-output').value)">Copy Output</button>
                </div>
                <textarea id="pv-output" class="mono" style="min-height: 280px;" readonly></textarea>
            </div>
            <div id="pv-decoded-wrap" class="field hidden">
                <label class="field-label">Decoded Content (Base64 preview)</label>
                <textarea id="pv-decoded" class="mono" style="min-height: 180px;" readonly></textarea>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-primary" type="button" onclick="closeModal('preview-modal')">Close</button>
        </div>
    </div>
</div>

<!-- Update Details Modal -->
<div id="update-modal" class="modal-backdrop hidden">
    <div class="modal-dialog">
        <div class="modal-header">
            <div>
                <h3 id="upd-title">Update Available</h3>
                <div id="upd-meta" class="card-subtitle"></div>
            </div>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('update-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
                <span class="badge badge-neutral mono" id="upd-cur-ver"></span>
                <span style="color: var(--text-muted); font-size:12px;">&#8594;</span>
                <span class="badge badge-success mono" id="upd-new-ver"></span>
                <span id="upd-date" class="hint" style="margin:0;"></span>
            </div>
            <div class="field">
                <label class="field-label">Release Notes</label>
                <div id="upd-notes" class="release-notes-box"></div>
            </div>
            <div id="upd-assets-wrap" class="field hidden">
                <label class="field-label">Release Files</label>
                <div id="upd-assets" style="display:flex; gap:8px; flex-wrap:wrap;"></div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="checkForUpdates(true)">Re-check</button>
            <button class="btn" type="button" onclick="closeModal('update-modal')">Close</button>
            <a id="upd-github-link" class="btn btn-primary" target="_blank" rel="noopener noreferrer">Open Release on GitHub</a>
        </div>
    </div>
</div>

<!-- QR Code Modal -->
<div id="qr-modal" class="modal-backdrop hidden">
    <div class="modal-dialog narrow">
        <div class="modal-header">
            <div>
                <h3 id="qr-title">QR Code</h3>
                <div id="qr-subtitle" class="card-subtitle"></div>
            </div>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('qr-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="qr-stage">
                <div id="qr-svg-wrap" class="qr-box"></div>
                <div id="qr-error" class="badge badge-danger hidden"></div>
                <div id="qr-payload" class="qr-payload mono"></div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="copyText(currentQrText)">Copy</button>
            <button id="qr-dl-svg" class="btn" type="button" onclick="downloadQr('svg')">SVG</button>
            <button id="qr-dl-png" class="btn btn-soft" type="button" onclick="downloadQr('png')">Download PNG</button>
            <button class="btn btn-primary" type="button" onclick="closeModal('qr-modal')">Close</button>
        </div>
    </div>
</div>

<!-- GeoIP Provider Editor Modal -->
<div id="geo-provider-modal" class="modal-backdrop hidden">
    <div class="modal-dialog">
        <div class="modal-header">
            <h3 id="gp-modal-title">Add GeoIP Provider</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('geo-provider-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="grid-2" style="gap: 10px 14px;">
                <div class="field">
                    <label class="field-label">Provider Name</label>
                    <input type="text" id="gp-name" placeholder="e.g. My GeoIP Worker">
                </div>
                <div class="field">
                    <label class="field-label">Request Type</label>
                    <select id="gp-type">
                        <option value="single_get">Single GET (URL Template)</option>
                        <option value="single_post">Single POST (JSON)</option>
                        <option value="batch_countryis">Country.is Batch POST</option>
                        <option value="batch_ipapi">ip-api.com Batch POST</option>
                    </select>
                </div>
                <div class="field" style="grid-column: 1 / -1;">
                    <label class="field-label">API URL Template</label>
                    <input type="text" id="gp-url" class="mono" placeholder="https://my-geoip.workers.dev/{ip}">
                    <div class="hint">Use <span class="mono">{ip}</span> (auto-resolved via DoH — avoids domain limits) or <span class="mono">{query}</span> (raw domain/IP).</div>
                </div>
                <div class="field">
                    <label class="field-label">Timeout (ms)</label>
                    <input type="text" id="gp-timeoutMs" class="mono" placeholder="3500">
                </div>
                <div class="field" style="display:flex; align-items:center; padding-top:18px;">
                    <label class="switch"><input type="checkbox" id="gp-enabled" checked> <span>Provider Enabled</span></label>
                </div>
                <div id="gp-post-body-wrap" class="field hidden" style="grid-column: 1 / -1;">
                    <label class="field-label">POST JSON Body Template (optional)</label>
                    <input type="text" id="gp-postBody" class="mono" placeholder='{"ip":"{ip}"}'>
                </div>
                <div class="field" style="grid-column: 1 / -1;">
                    <label class="field-label">Custom Headers (optional, JSON or Key: Value per line)</label>
                    <textarea id="gp-headers" class="mono" style="min-height: 60px;" rows="2" placeholder="Authorization: Bearer ..."></textarea>
                </div>
            </div>

            <div class="modal-section" style="margin-top: 12px;">
                <div class="modal-section-title">Custom JSON Field Mapping (Optional — Auto-Detected if Blank)</div>
                <div class="grid-2" style="gap: 8px 12px;">
                    <div class="field" style="margin:0;"><label class="field-label">Country Code Field</label><input type="text" id="gp-codeField" class="mono" placeholder="country_code"></div>
                    <div class="field" style="margin:0;"><label class="field-label">Country Name Field</label><input type="text" id="gp-countryField" class="mono" placeholder="country"></div>
                    <div class="field" style="margin:0;"><label class="field-label">IP Field</label><input type="text" id="gp-ipField" class="mono" placeholder="ip"></div>
                    <div class="field" style="margin:0;"><label class="field-label">Flag Emoji Field</label><input type="text" id="gp-flagField" class="mono" placeholder="flag"></div>
                </div>
            </div>

            <div class="modal-section" style="margin-top: 10px;">
                <div class="modal-section-title">Test Provider Live</div>
                <div class="input-group">
                    <input type="text" id="gp-test-target" class="mono" value="8.8.8.8" placeholder="8.8.8.8 or domain.com">
                    <button id="gp-test-btn" class="btn btn-sm btn-soft" type="button" onclick="testGeoProviderInModal()">Test</button>
                </div>
                <div id="gp-test-result" class="hint" style="margin-top:6px;"></div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('geo-provider-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="saveGeoProviderModal()">Apply Provider</button>
        </div>
    </div>
</div>

<!-- Sublink Options Modal -->
<div id="sublink-name-modal" class="modal-backdrop hidden">
    <div class="modal-dialog narrow">
        <div class="modal-header">
            <h3>External Subscription Options</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('sublink-name-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="field">
                <label class="field-label" for="sln-name">Label / Name (auto-detected from URL or headers)</label>
                <div class="input-group">
                    <input type="text" id="sln-name" placeholder="e.g. Patterniha Free Configs">
                    <button id="sln-detect-btn" class="btn btn-sm btn-soft" type="button" onclick="detectSublinkNameInModal()">Detect</button>
                </div>
                <div class="hint">Used in UI and when Output Subscription Prefix is set to Sub Link Name.</div>
            </div>
            <div class="field">
                <label class="field-label" for="sln-spoof-select">Spoof Client User-Agent (for this link)</label>
                <select id="sln-spoof-select"></select>
                <input type="text" id="sln-spoof-custom" class="mono hidden" style="margin-top:6px;" placeholder="Enter custom User-Agent...">
            </div>
            <div class="field">
                <label class="switch"><input type="checkbox" id="sln-dedupe" checked> <span>Remove Duplicate Servers from this Sub Link</span></label>
                <div class="hint">Disable to keep duplicate servers from this specific source even when output dedupe is on.</div>
            </div>
            <div id="sln-userinfo-box" class="hint hidden" style="margin-bottom: 10px;"></div>
            <div class="modal-section" style="margin-bottom: 10px;">
                <div class="modal-section-title">Inspect &amp; Test Filtered Config Count</div>
                <div class="input-group" style="margin-bottom: 8px;">
                    <select id="sln-inspect-sub"></select>
                    <button id="sln-inspect-btn" class="btn btn-sm btn-primary" type="button" onclick="inspectSublinkInModal()">Test Link</button>
                </div>
                <div id="sln-inspect-result" class="hint hidden" style="margin:0;"></div>
            </div>
            <div class="field">
                <label class="field-label">Subscription URL</label>
                <div id="sln-url" class="confirm-target mono"></div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('sublink-name-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="saveSublinkNameModal()">Save Options</button>
        </div>
    </div>
</div>

<!-- Server Geo Info Modal -->
<div id="geo-modal" class="modal-backdrop hidden">
    <div class="modal-dialog narrow">
        <div class="modal-header">
            <div>
                <h3 id="geo-title">Server Location</h3>
                <div id="geo-subtitle" class="card-subtitle"></div>
            </div>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('geo-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="mini-stats" style="margin:0;">
                <div class="mini-stat" style="grid-column: 1 / -1;">
                    <div class="mini-stat-label">Origin Host / Address</div>
                    <div class="mini-stat-val mono" id="geo-host" style="overflow-wrap:anywhere;">-</div>
                </div>
                <div class="mini-stat">
                    <div class="mini-stat-label">Resolved IP</div>
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:2px;">
                        <span class="mini-stat-val mono" id="geo-ip" style="margin:0; overflow-wrap:anywhere;">-</span>
                        <button id="geo-copy-ip" class="btn btn-sm" type="button" onclick="copyText(document.getElementById('geo-ip').textContent)">Copy</button>
                    </div>
                </div>
                <div class="mini-stat">
                    <div class="mini-stat-label">Country</div>
                    <div class="mini-stat-val" id="geo-country">-</div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button id="geo-prepend-btn" class="btn btn-soft hidden" type="button"></button>
            <button class="btn btn-primary" type="button" onclick="closeModal('geo-modal')">Close</button>
        </div>
    </div>
</div>

<!-- Source Picker Modal -->
<div id="source-picker-modal" class="modal-backdrop hidden">
    <div class="modal-dialog">
        <div class="modal-header">
            <div>
                <h3 id="sp-title">Select Sources</h3>
                <div id="sp-subtitle" class="card-subtitle"></div>
            </div>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('source-picker-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="divider-row" style="margin-bottom: 10px;">
                <input type="search" id="sp-search" style="flex:1; min-width:160px;" placeholder="Filter items...">
                <div style="display:flex; gap:6px; align-items:center;">
                    <span id="sp-count" class="badge badge-primary">0</span>
                    <button class="btn btn-sm" type="button" onclick="toggleAllSourcePicker(true)">All</button>
                    <button class="btn btn-sm" type="button" onclick="toggleAllSourcePicker(false)">None</button>
                </div>
            </div>
            <div id="sp-list" class="dedupe-occ-list" style="max-height: 50vh; overflow-y: auto;"></div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('source-picker-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="applySourcePicker()">Apply Selection</button>
        </div>
    </div>
</div>

<!-- Duplicate Checker Modal -->
<div id="dedupe-modal" class="modal-backdrop hidden">
    <div class="modal-dialog">
        <div class="modal-header">
            <div>
                <h3>Duplicate Entries</h3>
                <div id="dedupe-subtitle" class="card-subtitle"></div>
            </div>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('dedupe-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="divider-row" style="margin-bottom: 10px;">
                <span id="dedupe-count" class="badge badge-warning">0 selected</span>
                <div style="display:flex; gap:6px;">
                    <button class="btn btn-sm" type="button" onclick="toggleAllDedupeChecks(true)">Select Extras</button>
                    <button class="btn btn-sm" type="button" onclick="toggleAllDedupeChecks(false)">Unselect All</button>
                </div>
            </div>
            <div id="dedupe-list" class="list-stack"></div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('dedupe-modal')">Cancel</button>
            <button id="dedupe-apply-btn" class="btn btn-danger" style="background: var(--danger); color: #fff;" type="button" onclick="applyDedupeSelection()">Delete Selected (0)</button>
        </div>
    </div>
</div>

<!-- Proxy Token Modal -->
<div id="token-modal" class="modal-backdrop hidden">
    <div class="modal-dialog narrow">
        <div class="modal-header">
            <h3 id="tm-title">New Proxy Token</h3>
            <button class="btn btn-sm btn-icon" type="button" onclick="closeModal('token-modal')">&#10005;</button>
        </div>
        <div class="modal-body">
            <div class="field">
                <label class="field-label" for="tm-name">Token Name / User Label</label>
                <input type="text" id="tm-name" placeholder="e.g. Ali VIP (30d)">
            </div>
            <div class="field">
                <label class="field-label" for="tm-token">Secret Token</label>
                <div class="input-group">
                    <input type="text" id="tm-token" class="mono" placeholder="Auto-generated...">
                    <button class="btn btn-sm btn-soft" type="button" onclick="document.getElementById('tm-token').value = generateSecureToken(22)">Rotate</button>
                    <button class="btn btn-sm" type="button" onclick="copyText(document.getElementById('tm-token').value)">Copy</button>
                </div>
            </div>
            <div class="grid-2">
                <div class="field">
                    <label class="field-label" for="tm-expiresPreset">Quick Expiry</label>
                    <select id="tm-expiresPreset">
                        <option value="keep">-- Select Duration --</option>
                        <option value="0">Unlimited (Never Expires)</option>
                        <option value="1">1 Day</option>
                        <option value="7">7 Days</option>
                        <option value="30">30 Days</option>
                        <option value="90">90 Days</option>
                        <option value="365">1 Year</option>
                    </select>
                </div>
                <div class="field">
                    <label class="field-label" for="tm-expiresAt">Exact Expiry Date/Time</label>
                    <input type="datetime-local" id="tm-expiresAt" class="mono">
                </div>
            </div>
            <div class="grid-2" style="margin-top: 8px; align-items: end;">
                <div class="field">
                    <label class="field-label" for="tm-maxIps">Soft Max IPs (0 = Unlimited)</label>
                    <input type="text" id="tm-maxIps" class="mono" placeholder="0">
                    <div class="hint">Per-edge RAM soft limit (90s window, 0 KV writes).</div>
                </div>
                <div class="field" style="padding-bottom: 18px;">
                    <label class="switch"><input type="checkbox" id="tm-enabled" checked> <span>Token Enabled</span></label>
                </div>
            </div>
            <div class="field" style="margin-top: 8px;">
                <label class="field-label" for="tm-note">Note (optional)</label>
                <input type="text" id="tm-note" placeholder="e.g. Sent via Quick Convert">
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn" type="button" onclick="closeModal('token-modal')">Cancel</button>
            <button class="btn btn-primary" type="button" onclick="saveTokenModal()">Apply Token</button>
        </div>
    </div>
</div>

<!-- Confirm Delete Modal -->
<div id="confirm-modal" class="modal-backdrop hidden">
    <div class="modal-dialog confirm-dialog">
        <div class="modal-header">
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <div class="confirm-icon">
                    <svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </div>
                <h3 id="cfm-title">Confirm Delete</h3>
            </div>
            <button class="btn btn-sm btn-icon" type="button" onclick="resolveConfirm(false)">&#10005;</button>
        </div>
        <div class="modal-body" style="padding: 16px 18px;">
            <p id="cfm-message" style="margin:0 0 10px; font-size:13.5px; color:var(--text);"></p>
            <div id="cfm-target" class="confirm-target mono hidden"></div>
        </div>
        <div class="modal-footer">
            <button id="cfm-cancel-btn" class="btn" type="button" onclick="resolveConfirm(false)">Cancel</button>
            <button id="cfm-ok-btn" class="btn btn-danger" style="background: var(--danger); color: #fff;" type="button" onclick="resolveConfirm(true)">Delete</button>
        </div>
    </div>
</div>

<script>
/* @edgerelay-start: src/ui/qr.js */
const QR_ECC_L = [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
const QR_BLK_L = [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];

function qrRawModules(v) {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) {
        const n = Math.floor(v / 7) + 2;
        r -= (25 * n - 10) * n - 55;
        if (v >= 7) r -= 36;
    }
    return r;
}

function qrRsMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11D);
        z ^= ((y >>> i) & 1) * x;
    }
    return z;
}

function qrRsDivisor(deg) {
    const res = new Array(deg - 1).fill(0);
    res.push(1);
    let root = 1;
    for (let i = 0; i < deg; i++) {
        for (let j = 0; j < res.length; j++) {
            res[j] = qrRsMul(res[j], root);
            if (j + 1 < res.length) res[j] ^= res[j + 1];
        }
        root = qrRsMul(root, 0x02);
    }
    return res;
}

function qrRsRemainder(data, div) {
    const res = new Array(div.length).fill(0);
    for (let k = 0; k < data.length; k++) {
        const factor = data[k] ^ res.shift();
        res.push(0);
        for (let i = 0; i < div.length; i++) res[i] ^= qrRsMul(div[i], factor);
    }
    return res;
}

function qrPenalty(m, sz) {
    let score = 0;
    const pat = (h) => {
        const n = h[1];
        const ok = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n;
        return ((ok && h[0] >= n * 4 && h[6] >= n) ? 1 : 0) + ((ok && h[6] >= n * 4 && h[0] >= n) ? 1 : 0);
    };
    for (let dir = 0; dir < 2; dir++) {
        for (let a = 0; a < sz; a++) {
            let runC = false, runL = 0, hist = [0, 0, 0, 0, 0, 0, 0];
            for (let b = 0; b < sz; b++) {
                const c = dir ? m[b][a] : m[a][b];
                if (c === runC) {
                    runL++;
                    if (runL === 5) score += 3;
                    else if (runL > 5) score++;
                } else {
                    if (hist[0] === 0) runL += sz;
                    hist.pop(); hist.unshift(runL);
                    if (!runC) score += pat(hist) * 40;
                    runC = c; runL = 1;
                }
            }
            if (runC) { if (hist[0] === 0) runL += sz; hist.pop(); hist.unshift(runL); runL = 0; }
            runL += sz;
            if (hist[0] === 0) runL += sz;
            hist.pop(); hist.unshift(runL);
            score += pat(hist) * 40;
        }
    }
    let dark = 0;
    for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
            if (m[y][x]) dark++;
            if (x < sz - 1 && y < sz - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) score += 3;
        }
    }
    score += (Math.ceil(Math.abs(dark * 20 - sz * sz * 10) / (sz * sz)) - 1) * 10;
    return score;
}

function generateQrMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text || '')));
    let ver = 0, capBytes = 0;
    for (let v = 1; v <= 40; v++) {
        const dcw = Math.floor(qrRawModules(v) / 8) - QR_ECC_L[v] * QR_BLK_L[v];
        const needed = 4 + (v < 10 ? 8 : 16) + bytes.length * 8;
        if (needed <= dcw * 8) { ver = v; capBytes = dcw; break; }
    }
    if (!ver) throw new Error('Data too long for QR Code (max 2953 bytes)');

    const bb = [];
    const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1); };
    pushBits(4, 4);
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const capBits = capBytes * 8;
    pushBits(0, Math.min(4, capBits - bb.length));
    pushBits(0, (8 - (bb.length % 8)) % 8);
    for (let pad = 0xEC; bb.length < capBits; pad ^= 0xFD) pushBits(pad, 8);

    const dataCw = new Array(capBytes).fill(0);
    for (let i = 0; i < bb.length; i++) dataCw[i >>> 3] |= bb[i] << (7 - (i & 7));

    const numBlk = QR_BLK_L[ver], eccLen = QR_ECC_L[ver];
    const rawCw = Math.floor(qrRawModules(ver) / 8);
    const shortBlks = numBlk - (rawCw % numBlk), shortLen = Math.floor(rawCw / numBlk);
    const rsDiv = qrRsDivisor(eccLen), blocks = [];
    for (let i = 0, k = 0; i < numBlk; i++) {
        const d = dataCw.slice(k, k + shortLen - eccLen + (i < shortBlks ? 0 : 1));
        k += d.length;
        const ecc = qrRsRemainder(d, rsDiv);
        if (i < shortBlks) d.push(0);
        blocks.push(d.concat(ecc));
    }
    const allCw = [];
    for (let i = 0; i < blocks[0].length; i++) {
        for (let j = 0; j < numBlk; j++) {
            if (i !== shortLen - eccLen || j >= shortBlks) allCw.push(blocks[j][i]);
        }
    }

    const sz = ver * 4 + 17;
    const mod = Array.from({ length: sz }, () => new Array(sz).fill(false));
    const fn = Array.from({ length: sz }, () => new Array(sz).fill(false));
    const setFn = (x, y, dark) => { mod[y][x] = dark; fn[y][x] = true; };

    for (let i = 0; i < sz; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    [[3, 3], [sz - 4, 3], [3, sz - 4]].forEach(([cx, cy]) => {
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
            const x = cx + dx, y = cy + dy;
            if (x >= 0 && x < sz && y >= 0 && y < sz) {
                const dist = Math.max(Math.abs(dx), Math.abs(dy));
                setFn(x, y, dist !== 2 && dist !== 4);
            }
        }
    });
    if (ver >= 2) {
        const nAl = Math.floor(ver / 7) + 2;
        const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (nAl * 2 - 2)) * 2;
        const pos = [6];
        for (let p = sz - 7; pos.length < nAl; p -= step) pos.splice(1, 0, p);
        for (let i = 0; i < nAl; i++) for (let j = 0; j < nAl; j++) {
            if (!((i === 0 && j === 0) || (i === 0 && j === nAl - 1) || (i === nAl - 1 && j === 0))) {
                for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
                    setFn(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
                }
            }
        }
    }
    if (ver >= 7) {
        let rem = ver;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
        const vbits = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) {
            const c = ((vbits >>> i) & 1) !== 0, a = sz - 11 + (i % 3), b = Math.floor(i / 3);
            setFn(a, b, c); setFn(b, a, c);
        }
    }
    const drawFmt = (msk) => {
        const d = (1 << 3) | msk;
        let rem = d;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const bits = ((d << 10) | rem) ^ 0x5412;
        for (let i = 0; i <= 5; i++) setFn(8, i, ((bits >>> i) & 1) !== 0);
        setFn(8, 7, ((bits >>> 6) & 1) !== 0);
        setFn(8, 8, ((bits >>> 7) & 1) !== 0);
        setFn(7, 8, ((bits >>> 8) & 1) !== 0);
        for (let i = 9; i < 15; i++) setFn(14 - i, 8, ((bits >>> i) & 1) !== 0);
        for (let i = 0; i < 8; i++) setFn(sz - 1 - i, 8, ((bits >>> i) & 1) !== 0);
        for (let i = 8; i < 15; i++) setFn(8, sz - 15 + i, ((bits >>> i) & 1) !== 0);
        setFn(8, sz - 8, true);
    };
    drawFmt(0);

    let bitIdx = 0;
    for (let right = sz - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < sz; vert++) {
            for (let j = 0; j < 2; j++) {
                const x = right - j, y = ((right + 1) & 2) === 0 ? sz - 1 - vert : vert;
                if (!fn[y][x] && bitIdx < allCw.length * 8) {
                    mod[y][x] = ((allCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
                    bitIdx++;
                }
            }
        }
    }

    const applyMask = (msk) => {
        for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) {
            if (fn[y][x]) continue;
            let inv = false;
            if (msk === 0) inv = (x + y) % 2 === 0;
            else if (msk === 1) inv = y % 2 === 0;
            else if (msk === 2) inv = x % 3 === 0;
            else if (msk === 3) inv = (x + y) % 3 === 0;
            else if (msk === 4) inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
            else if (msk === 5) inv = (x * y) % 2 + (x * y) % 3 === 0;
            else if (msk === 6) inv = ((x * y) % 2 + (x * y) % 3) % 2 === 0;
            else inv = ((x + y) % 2 + (x * y) % 3) % 2 === 0;
            if (inv) mod[y][x] = !mod[y][x];
        }
    };
    let bestMask = 0, minPen = 1e9;
    for (let m = 0; m < 8; m++) {
        applyMask(m); drawFmt(m);
        const p = qrPenalty(mod, sz);
        if (p < minPen) { minPen = p; bestMask = m; }
        applyMask(m);
    }
    applyMask(bestMask);
    drawFmt(bestMask);
    return { size: sz, modules: mod };
}

function generateQrSvg(text) {
    const { size: sz, modules: mod } = generateQrMatrix(text);
    const b = 4, total = sz + b * 2;
    let path = '';
    for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) {
        if (mod[y][x]) path += 'M' + (x + b) + ',' + (y + b) + 'h1v1h-1z';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path d="' + path + '" fill="#0f172a"/></svg>';
}
/* @edgerelay-end: src/ui/qr.js */

/* @edgerelay-start: src/ui/app.js */
const ADMIN_PATH = ${safeAdminPath};
const APP_VERSION = ${safeVersion};
const GITHUB_REPO_URL = ${safeGithubUrl};
const ALL_TLS_PORTS = ${tlsPortsJson};
const ALL_NOTLS_PORTS = ${noTlsPortsJson};
const SOURCE_PREVIEW_LIMIT = 6;
const PRESET_PREVIEW_LIMIT = 4;

['github-link-btn', 'sb-github-link'].forEach(id => { const el = document.getElementById(id); if (el) el.href = GITHUB_REPO_URL; });

const CFG_STR_FIELDS = [
    ['defaultWebsite', 'cfg-defaultWebsite', ''],
    ['profileWebPageUrl', 'cfg-profileWebPageUrl', GITHUB_REPO_URL],
    ['supportUrl', 'cfg-supportUrl', GITHUB_REPO_URL],
    ['adminPath', 'cfg-adminPath', '/panel'],
    ['telegramBotToken', 'cfg-telegramBotToken', ''],
    ['telegramWebhookPath', 'cfg-telegramWebhookPath', '/tg-webhook'],
    ['telegramWebhookSecret', 'cfg-telegramWebhookSecret', '']
];
const CFG_BOOL_FIELDS = [
    ['enableProxyAuth', 'cfg-enableProxyAuth', false],
    ['telegramEnabled', 'cfg-telegramEnabled', false],
    ['telegramMiniAppAutoLogin', 'cfg-telegramMiniAppAutoLogin', true]
];

const Base64 = {
    encode: (s) => btoa(encodeURIComponent(s).replace(/%([0-9A-F]{2})/g, (_, p) => String.fromCharCode('0x' + p))),
    decode: (s) => {
        let n = String(s).trim().replace(/-/g, '+').replace(/_/g, '/');
        while (n.length % 4) n += '=';
        return decodeURIComponent(atob(n).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
    }
};

const cleanStr = (v) => (v === null || v === undefined) ? '' : (['null', 'undefined'].includes(String(v).trim().toLowerCase()) ? '' : String(v).trim());
const formatHostForUri = (a) => !a ? '' : (a.includes(':') ? '[' + a.replace(/[\\[\\]]/g, '') + ']' : a);
const splitPoolEntries = (val) => (val || '').split(/[,\\r\\n]+/).map(x => x.trim()).filter(Boolean);

function normalizePoolKey(item) {
    const s = String(item || '').trim().toLowerCase();
    return s.includes(':') ? s.replace(/[\\[\\]]/g, '') : s;
}

function getPoolDuplicateGroups(items) {
    const map = new Map();
    items.forEach((raw, idx) => {
        const k = normalizePoolKey(raw);
        if (!k) return;
        if (!map.has(k)) map.set(k, []);
        map.get(k).push({ idx, raw });
    });
    return Array.from(map.values()).filter(g => g.length > 1);
}

function updatePoolDedupeBadge(id) {
    const btn = document.getElementById('dedupe-' + id);
    if (!btn) return;
    const isHiddenOverride = (id === 'sm-customIpList' && document.getElementById('sm-ipPoolMode').value !== 'custom')
        || (id === 'qc-customIpList' && document.getElementById('qc-ipPoolMode').value !== 'custom');
    btn.classList.toggle('hidden', isHiddenOverride);
    if (isHiddenOverride) return;

    const items = (id === 'cfg-ipList' && state) ? (state.ipList || []) : splitPoolEntries(document.getElementById(id).value);
    const groups = getPoolDuplicateGroups(items);
    const extraCount = groups.reduce((acc, g) => acc + g.length - 1, 0);
    if (!extraCount) {
        btn.classList.remove('has-dups');
        btn.textContent = 'Dups';
        btn.title = 'Check for duplicate entries';
        return;
    }
    const sample = groups.slice(0, 5).map(g => g[0].raw).join(', ') + (groups.length > 5 ? ', ...' : '');
    btn.classList.add('has-dups');
    btn.textContent = 'Dups (' + extraCount + ')';
    btn.title = extraCount + ' duplicate occurrence(s) found: ' + sample;
}

let dedupeTargetId = '';

function syncDedupeSelectedCount() {
    const cnt = document.querySelectorAll('#dedupe-list input[type="checkbox"]:checked').length;
    document.getElementById('dedupe-count').textContent = cnt + ' selected to delete';
    const btn = document.getElementById('dedupe-apply-btn');
    btn.textContent = 'Delete Selected (' + cnt + ')';
    btn.disabled = cnt === 0;
}

window.toggleAllDedupeChecks = (selectExtras) => {
    document.querySelectorAll('#dedupe-list input[type="checkbox"]').forEach(c => {
        c.checked = selectExtras ? c.dataset.extra === '1' : false;
    });
    syncDedupeSelectedCount();
};

window.openDedupeModal = (id) => {
    if (id === 'cfg-ipList') commitIpPoolTextareaToState();
    const items = (id === 'cfg-ipList' && state) ? (state.ipList || []) : splitPoolEntries(document.getElementById(id).value);
    const groups = getPoolDuplicateGroups(items);
    if (!groups.length) {
        updatePoolDedupeBadge(id);
        return toast('No duplicate entries found', 'info');
    }

    dedupeTargetId = id;
    const poolNames = {
        'cfg-ipList': 'Global IP / CIDR / Domain Pool',
        'cfg-domainsWorker': 'Global Worker Domains',
        'cfg-domainsPages': 'Global Pages Domains',
        'sm-customIpList': 'Subscription Custom IP Pool',
        'sm-customDomainsWorker': 'Subscription Worker Domains',
        'sm-customDomainsPages': 'Subscription Pages Domains',
        'qc-customIpList': 'Quick Convert Custom IP Pool',
        'qc-customDomainsWorker': 'Quick Convert Worker Domains',
        'qc-customDomainsPages': 'Quick Convert Pages Domains'
    };
    const totalExtras = groups.reduce((acc, g) => acc + g.length - 1, 0);
    document.getElementById('dedupe-subtitle').textContent = (poolNames[id] || id) + ' · ' + groups.length + ' duplicated value(s), ' + totalExtras + ' extra(s)';

    const listEl = document.getElementById('dedupe-list');
    listEl.innerHTML = '';
    groups.forEach(group => {
        const card = document.createElement('div');
        card.className = 'dedupe-group';
        card.innerHTML =
            '<div class="dedupe-group-head">' +
                '<span class="dedupe-val mono"></span>' +
                '<span class="badge badge-warning">' + group.length + '× occurrences</span>' +
            '</div>' +
            '<div class="dedupe-occ-list"></div>';
        card.querySelector('.dedupe-val').textContent = group[0].raw;

        const occList = card.querySelector('.dedupe-occ-list');
        group.forEach((entry, i) => {
            const isExtra = i > 0;
            const lbl = document.createElement('label');
            lbl.className = 'dedupe-occ';
            lbl.innerHTML =
                '<div style="display:flex; align-items:center; gap:8px; min-width:0;">' +
                    '<input type="checkbox" value="' + entry.idx + '" data-extra="' + (isExtra ? '1' : '0') + '" ' + (isExtra ? 'checked' : '') + '>' +
                    '<span class="mono" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">#' + (entry.idx + 1) + ' · ' + escapeHtml(entry.raw) + '</span>' +
                '</div>' +
                '<span class="badge ' + (isExtra ? 'badge-danger' : 'badge-success') + '">' + (isExtra ? 'Duplicate' : 'First') + '</span>';
            lbl.querySelector('input').addEventListener('change', syncDedupeSelectedCount);
            occList.appendChild(lbl);
        });
        listEl.appendChild(card);
    });

    syncDedupeSelectedCount();
    openModal('dedupe-modal');
};

window.applyDedupeSelection = () => {
    const toRemove = new Set(Array.from(document.querySelectorAll('#dedupe-list input[type="checkbox"]:checked')).map(c => parseInt(c.value, 10)));
    if (!toRemove.size) return;

    if (dedupeTargetId === 'cfg-ipList') {
        commitIpPoolTextareaToState();
        state.ipList = (state.ipList || []).filter((_, i) => !toRemove.has(i));
        renderIpPoolTextarea();
        markDirty(true);
    } else {
        const tx = document.getElementById(dedupeTargetId);
        const items = splitPoolEntries(tx.value).filter((_, i) => !toRemove.has(i));
        tx.value = items.join(poolDisplayMode[dedupeTargetId] === 'lines' ? '\\n' : ', ');
        if (dedupeTargetId.startsWith('cfg-')) {
            refreshExpandedHeight(dedupeTargetId);
            markDirty(true);
        } else {
            resizeSubPoolBox(dedupeTargetId);
        }
    }
    updatePoolDedupeBadge(dedupeTargetId);
    closeModal('dedupe-modal');
    toast('Removed ' + toRemove.size + ' selected duplicate(s)');
};

function generateSecureToken(len = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
    return out;
}

window.generateRandomPathFor = (target) => {
    const taken = new Set();
    if (target === 'sub') {
        taken.add((document.getElementById('cfg-adminPath').value || '/panel').trim().toLowerCase());
        (state?.subscriptions || []).forEach((s, i) => {
            if (i !== editingSubIdx && s.path) taken.add(s.path.toLowerCase());
        });
    } else {
        (state?.subscriptions || []).forEach(s => {
            if (s.path) taken.add(s.path.toLowerCase());
        });
    }
    let path = '';
    do {
        path = '/' + generateSecureToken(16);
    } while (taken.has(path.toLowerCase()));

    if (target === 'sub') {
        document.getElementById('sm-path').value = path;
    } else if (target === 'tg') {
        document.getElementById('cfg-telegramWebhookPath').value = path;
        markDirty(true);
    } else {
        document.getElementById('cfg-adminPath').value = path;
        markDirty(true);
    }
};

function classifyPoolItem(item) {
    const s = (item || '').trim();
    if (/^(?:[0-9]{1,3}\\.){3}[0-9]{1,3}(?:\\/[0-9]{1,2})?$/.test(s)) return 'ipv4';
    const clean = s.replace(/[\\[\\]]/g, '').split('/')[0];
    if (clean.includes(':') && /^[0-9a-fA-F:]+$/.test(clean)) return 'ipv6';
    return 'domain';
}

let state = null;
let savedSnapshot = null;
let savedComparable = null;
let dirty = false;
let editingSubIdx = -1;
let editingServerIdx = -1;
let bulkMode = '';
let presetMode = '';
let editingPresetIdx = -1;
let poolAddTargetId = '';
let sourceExpanded = { custom: false, sublink: false };
let presetExpanded = { cs: false, fm: false };
let poolDisplayMode = { 'cfg-ipList': 'comma', 'cfg-domainsWorker': 'comma', 'cfg-domainsPages': 'comma' };
let ipFilter = 'all';
let latestUpdateInfo = null;
let hostGeoCache = {};

function mergeGeoCache(results) {
    if (!results || typeof results !== 'object') return;
    Object.entries(results).forEach(([k, v]) => {
        if (v && v.countryCode) {
            hostGeoCache[k.toLowerCase()] = v;
            if (v.ip) hostGeoCache[v.ip.toLowerCase()] = v;
        }
    });
}

async function hydrateCustomServerGeoFromCache() {
    const hosts = [...new Set((state?.customServers || []).map(raw => {
        const p = parseServerLink((raw || '').trim());
        return p?.address ? p.address.replace(/[\\[\\]]/g, '') : '';
    }).filter(Boolean))];
    if (!hosts.length) return;
    try {
        const data = await api.json('/geo-lookup', { hosts, cacheOnly: true });
        mergeGeoCache(data.results);
        renderSources();
    } catch {}
}

function buildComparableSnapshot(baseObj, readFromDom = false) {
    const src = baseObj || {};
    let ipList = src.ipList || [];
    let domainsWorker = src.domainsWorker || [];
    let domainsPages = src.domainsPages || [];
    let alpnList = src.alpnList || [];
    let fpList = src.fpList || [];
    let portListTLS = src.portListTLS || [];
    let portListNoTLS = src.portListNoTLS || [];
    let telegramAllowedChatIds = src.telegramAllowedChatIds || [];

    const flat = {};
    CFG_STR_FIELDS.forEach(([k, domId, def]) => {
        flat[k] = readFromDom ? (document.getElementById(domId).value.trim() || def) : (String(src[k] ?? def).trim() || def);
    });
    CFG_BOOL_FIELDS.forEach(([k, domId, def]) => {
        flat[k] = readFromDom ? document.getElementById(domId).checked : (src[k] !== undefined ? !!src[k] : def);
    });

    if (readFromDom) {
        const ipParsed = splitPoolEntries(document.getElementById('cfg-ipList').value);
        if (ipFilter === 'all') {
            ipList = ipParsed;
        } else {
            const prevFiltered = (src.ipList || []).filter(x => classifyPoolItem(x) === ipFilter);
            ipList = (JSON.stringify(ipParsed) === JSON.stringify(prevFiltered))
                ? (src.ipList || [])
                : (src.ipList || []).filter(x => classifyPoolItem(x) !== ipFilter).concat(ipParsed);
        }
        domainsWorker = splitPoolEntries(document.getElementById('cfg-domainsWorker').value);
        domainsPages = splitPoolEntries(document.getElementById('cfg-domainsPages').value);
        alpnList = document.getElementById('cfg-alpnList').value.split(';').map(x => x.trim()).filter(Boolean);
        fpList = document.getElementById('cfg-fpList').value.split(',').map(x => x.trim()).filter(Boolean);
        portListTLS = Array.from(document.querySelectorAll('#tls-ports-grid input:checked')).map(c => parseInt(c.value, 10));
        portListNoTLS = Array.from(document.querySelectorAll('#notls-ports-grid input:checked')).map(c => parseInt(c.value, 10));
        telegramAllowedChatIds = splitPoolEntries(document.getElementById('cfg-telegramAllowedChatIds').value);
    }

    return JSON.stringify({
        ipList, domainsWorker, domainsPages, alpnList, fpList,
        defaultSublink: (src.defaultSublink || []).map(x => String(x).trim()).filter(Boolean),
        customServers: (src.customServers || []).map(x => String(x).trim()).filter(Boolean),
        portListTLS: portListTLS.slice().sort((a, b) => a - b),
        portListNoTLS: portListNoTLS.slice().sort((a, b) => a - b),
        telegramAllowedChatIds: (telegramAllowedChatIds || []).map(x => String(x).trim()).filter(Boolean),
        defaultProxyTokenId: String(src.defaultProxyTokenId || '').trim(),
        ...flat,
        proxyTokens: src.proxyTokens || [],
        csPresets: src.csPresets || [],
        fmPresets: src.fmPresets || [],
        subscriptions: src.subscriptions || [],
        geoProviders: src.geoProviders || [],
        sublinkNames: src.sublinkNames || {},
        sublinkDedupe: src.sublinkDedupe || {},
        defaultSublinkSpoof: String(readFromDom ? readSpoofInputs('cfg-defaultSublinkSpoofSelect', 'cfg-defaultSublinkSpoofCustom') : (src.defaultSublinkSpoof || '')).trim(),
        sublinkSpoof: src.sublinkSpoof || {}
    });
}

function markDirty(flag = true) {
    if (flag && state && savedComparable !== null) {
        const hasNewPass = !!document.getElementById('cfg-newPassword').value.trim();
        dirty = hasNewPass || (buildComparableSnapshot(state, true) !== savedComparable);
    } else {
        dirty = !!flag;
    }
    document.getElementById('unsaved-pill').classList.toggle('hidden', !dirty);
    const fsb = document.getElementById('floating-save-bar');
    if (fsb) fsb.classList.toggle('hidden', !dirty);
}

function toast(msg, type = 'success') {
    const box = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.remove(); }, 3400);
}

function copyText(txt) {
    navigator.clipboard.writeText(txt).then(() => toast('Copied to clipboard!')).catch(() => toast('Copy failed', 'error'));
}

const api = {
    async json(path, body = null, method = 'POST') {
        const init = { method };
        if (body !== null) {
            init.headers = { 'Content-Type': 'application/json' };
            init.body = JSON.stringify(body);
        }
        const res = await fetch(ADMIN_PATH + path, init);
        if (!res.ok) throw new Error((await res.text().catch(() => '')) || ('HTTP ' + res.status));
        return res.json();
    },
    async withBtn(btn, busyText, fn) {
        if (!btn) return fn();
        const prev = btn.textContent;
        btn.disabled = true;
        if (busyText !== null) btn.textContent = busyText;
        try { return await fn(); }
        finally { btn.disabled = false; btn.textContent = prev; }
    }
};

function tgPostEvent(eventType, eventData) {
    try {
        const serialized = eventData === undefined ? '' : JSON.stringify(eventData);
        if (window.TelegramWebviewProxy && typeof window.TelegramWebviewProxy.postEvent === 'function') {
            window.TelegramWebviewProxy.postEvent(eventType, serialized);
        } else if (window.external && 'notify' in window.external) {
            window.external.notify(JSON.stringify({ eventType, eventData }));
        } else if (window.parent && window.parent !== window) {
            window.parent.postMessage(JSON.stringify({ eventType, eventData }), '*');
        }
    } catch {}
}

const THEME_ORDER = ['black', 'midnight', 'light'];
const THEME_PALETTES = {
    black: { dark: true, black: true, label: 'Black', bg: '#000000', hdr: '#0a0a0b' },
    midnight: { dark: true, black: false, label: 'Midnight', bg: '#090d16', hdr: '#101624' },
    light: { dark: false, black: false, label: 'Light', bg: '#fafafa', hdr: '#ffffff' }
};
const TAB_META = {
    subscriptions: ['Subscriptions', 'Output subscription endpoints & multi-core profiles'],
    convert: ['Quick Convert', 'Filter & convert links, subscriptions, or JSON instantly'],
    sources: ['Input Sources', 'Custom servers & upstream external subscription links'],
    network: ['Network & Pools', 'Cloudflare IPs, CIDR ranges, domains, ports & TLS pools'],
    fnf: ['F&F Presets', 'Cipher Suites (cs) & Final Masks (fm) preset library'],
    settings: ['Settings', 'Security, Proxy Tokens, Telegram Bot, GeoIP & Backups']
};
let currentTheme = localStorage.getItem('themeMode') || (localStorage.getItem('darkMode') === 'false' ? 'light' : 'black');
if (!THEME_PALETTES[currentTheme]) currentTheme = 'black';

function applyTheme(mode) {
    const t = THEME_PALETTES[mode] || THEME_PALETTES.black;
    currentTheme = THEME_PALETTES[mode] ? mode : 'black';
    document.documentElement.classList.toggle('dark', t.dark);
    document.documentElement.classList.toggle('theme-black', t.black);
    ['theme-btn', 'sb-theme-btn'].forEach(id => {
        const b = document.getElementById(id);
        if (!b) return;
        b.textContent = t.label;
        b.title = 'Theme: ' + t.label + ' (click to cycle Black / Midnight / Light)';
    });
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) metaTheme.setAttribute('content', t.bg);
    tgPostEvent('web_app_set_header_color', { color: t.hdr });
    tgPostEvent('web_app_set_background_color', { color: t.bg });
    tgPostEvent('web_app_set_bottom_bar_color', { color: t.hdr });
    localStorage.setItem('themeMode', currentTheme);
    localStorage.setItem('darkMode', t.dark ? 'true' : 'false');
}
tgPostEvent('web_app_ready');
tgPostEvent('web_app_expand');
applyTheme(currentTheme);
const cycleTheme = () => applyTheme(THEME_ORDER[(THEME_ORDER.indexOf(currentTheme) + 1) % THEME_ORDER.length]);
['theme-btn', 'sb-theme-btn'].forEach(id => { const b = document.getElementById(id); if (b) b.onclick = cycleTheme; });

function switchTab(target) {
    document.querySelectorAll('.bnav-btn, .sb-item').forEach(b => {
        b.classList.toggle('active', b.dataset.tab === target);
    });
    ['subscriptions', 'convert', 'sources', 'network', 'fnf', 'settings'].forEach(t => {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== target);
    });
    const meta = TAB_META[target];
    if (meta) {
        const tEl = document.getElementById('hdr-page-title'), sEl = document.getElementById('hdr-page-sub');
        if (tEl) tEl.textContent = meta[0];
        if (sEl) sEl.textContent = meta[1];
    }
    if (target === 'network') {
        ['cfg-ipList', 'cfg-domainsWorker', 'cfg-domainsPages'].forEach(refreshExpandedHeight);
    } else if (target === 'convert') {
        populateQcSelects();
    }
    if (window.innerWidth <= 959) window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.querySelectorAll('.bnav-btn, .sb-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function bindSegTabs(attr, prefix, ids, onSwitch) {
    const switcher = (target) => {
        document.querySelectorAll('[data-' + attr + ']').forEach(b => b.classList.toggle('active', b.dataset[attr] === target));
        ids.forEach(t => { const el = document.getElementById(prefix + t); if (el) el.classList.toggle('hidden', t !== target); });
        if (onSwitch) onSwitch(target);
    };
    document.querySelectorAll('[data-' + attr + ']').forEach(btn => btn.addEventListener('click', () => switcher(btn.dataset[attr])));
    return switcher;
}
const switchSettingsTab = bindSegTabs('stab', 'stab-', ['general', 'tokens', 'telegram', 'geoip', 'backups']);
const switchSubModalTab = bindSegTabs('smtab', 'smtab-', ['general', 'routing', 'bypass', 'tls'], (t) => {
    const body = document.querySelector('#sub-modal .modal-body');
    if (body) body.scrollTop = 0;
    if (t === 'routing') ['sm-customIpList', 'sm-customDomainsWorker', 'sm-customDomainsPages'].forEach(resizeSubPoolBox);
});
const switchQcTab = bindSegTabs('qctab', 'qctab-', ['core', 'routing', 'tls'], (t) => {
    if (t === 'routing') ['qc-customIpList', 'qc-customDomainsWorker', 'qc-customDomainsPages'].forEach(resizeSubPoolBox);
});

function syncBodyScrollLock() {
    const hasOpen = !!document.querySelector('.modal-backdrop:not(.hidden)');
    document.documentElement.classList.toggle('modal-open', hasOpen);
    document.body.classList.toggle('modal-open', hasOpen);
}

const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 760;

function focusDesktopOnly(el) {
    if (el && !isTouchDevice()) setTimeout(() => el.focus(), 40);
}

function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (isTouchDevice() && document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }
    el.classList.remove('hidden');
    const body = el.querySelector('.modal-body');
    if (body) body.scrollTop = 0;
    syncBodyScrollLock();
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
    syncBodyScrollLock();
}

let confirmResolver = null;

function confirmDelete(title, message, targetPreview = '', confirmLabel = 'Delete', variant = 'danger') {
    return new Promise(resolve => {
        confirmResolver = resolve;
        document.getElementById('cfm-title').textContent = title || 'Confirm Delete';
        document.getElementById('cfm-message').textContent = message || 'Are you sure you want to delete this item?';
        const okBtn = document.getElementById('cfm-ok-btn');
        const iconBox = document.querySelector('#confirm-modal .confirm-icon');
        okBtn.textContent = confirmLabel;
        if (variant === 'primary') {
            okBtn.style.background = 'var(--primary)';
            iconBox.style.background = 'var(--primary-soft)';
            iconBox.style.color = 'var(--primary)';
        } else if (variant === 'warning') {
            okBtn.style.background = 'var(--warning)';
            iconBox.style.background = 'var(--warning-soft)';
            iconBox.style.color = 'var(--warning)';
        } else {
            okBtn.style.background = 'var(--danger)';
            iconBox.style.background = 'var(--danger-soft)';
            iconBox.style.color = 'var(--danger)';
        }
        const tgt = document.getElementById('cfm-target');
        if (targetPreview) {
            tgt.textContent = targetPreview;
            tgt.classList.remove('hidden');
        } else {
            tgt.textContent = '';
            tgt.classList.add('hidden');
        }
        openModal('confirm-modal');
        setTimeout(() => document.getElementById('cfm-cancel-btn').focus(), 30);
    });
}

window.resolveConfirm = (result) => {
    closeModal('confirm-modal');
    if (confirmResolver) {
        const fn = confirmResolver;
        confirmResolver = null;
        fn(result);
    }
};

document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('mousedown', (e) => { bd._mdOnBackdrop = (e.target === bd); });
    bd.addEventListener('click', (e) => {
        if (e.target === bd && bd._mdOnBackdrop !== false) {
            if (bd.id === 'confirm-modal') resolveConfirm(false);
            else closeModal(bd.id);
        }
        bd._mdOnBackdrop = false;
    });
});
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('confirm-modal').classList.contains('hidden')) {
        resolveConfirm(false);
        return;
    }
    const openModals = Array.from(document.querySelectorAll('.modal-backdrop:not(.hidden)'));
    if (openModals.length) closeModal(openModals[openModals.length - 1].id);
});

let currentQrText = '', currentQrSvg = '', currentQrName = 'edgerelay-qr';

window.openQrModal = (title, text, subtitle = '') => {
    currentQrText = String(text || '');
    currentQrName = (title || 'edgerelay-qr').replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'edgerelay-qr';
    document.getElementById('qr-title').textContent = title ? ('QR: ' + title) : 'QR Code';
    document.getElementById('qr-subtitle').textContent = subtitle;
    document.getElementById('qr-payload').textContent = currentQrText;
    const wrap = document.getElementById('qr-svg-wrap');
    const err = document.getElementById('qr-error');
    const btnSvg = document.getElementById('qr-dl-svg');
    const btnPng = document.getElementById('qr-dl-png');
    try {
        currentQrSvg = generateQrSvg(currentQrText);
        wrap.innerHTML = currentQrSvg;
        wrap.classList.remove('hidden');
        err.classList.add('hidden');
        btnSvg.disabled = false; btnPng.disabled = false;
    } catch (e) {
        currentQrSvg = '';
        wrap.innerHTML = '';
        wrap.classList.add('hidden');
        err.textContent = e.message;
        err.classList.remove('hidden');
        btnSvg.disabled = true; btnPng.disabled = true;
    }
    openModal('qr-modal');
};

window.downloadQr = (fmt) => {
    if (!currentQrSvg) return;
    if (fmt === 'svg') {
        const blob = new Blob([currentQrSvg], { type: 'image/svg+xml' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = currentQrName + '.svg';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        return;
    }
    const img = new Image();
    const svgBlob = new Blob([currentQrSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 640; c.height = 640;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 640, 640);
        ctx.drawImage(img, 0, 0, 640, 640);
        URL.revokeObjectURL(url);
        const a = document.createElement('a');
        a.href = c.toDataURL('image/png');
        a.download = currentQrName + '.png';
        a.click();
    };
    img.src = url;
};

function refreshExpandedHeight(id) {
    const tx = document.getElementById(id);
    if (!tx) return;
    if (tx.classList.contains('expanded')) {
        tx.style.height = 'auto';
        tx.style.height = Math.max(108, tx.scrollHeight + 4) + 'px';
    } else {
        tx.style.height = '';
    }
}

window.togglePoolExpand = (id, btn) => {
    const tx = document.getElementById(id);
    const expanded = tx.classList.toggle('expanded');
    btn.textContent = expanded ? 'Collapse' : 'Expand';
    refreshExpandedHeight(id);
};

window.togglePoolFormat = (id, btn) => {
    if (id === 'cfg-ipList') commitIpPoolTextareaToState();
    const nextMode = poolDisplayMode[id] === 'comma' ? 'lines' : 'comma';
    poolDisplayMode[id] = nextMode;
    btn.textContent = nextMode === 'comma' ? 'Sep: ,' : 'Sep: ↵';

    if (id === 'cfg-ipList') {
        renderIpPoolTextarea();
    } else {
        const tx = document.getElementById(id);
        const items = splitPoolEntries(tx.value);
        tx.value = items.join(nextMode === 'lines' ? '\\n' : ', ');
        refreshExpandedHeight(id);
    }
};

function renderIpPoolTextarea() {
    const allItems = state?.ipList || [];
    const visible = ipFilter === 'all' ? allItems : allItems.filter(x => classifyPoolItem(x) === ipFilter);
    const sep = poolDisplayMode['cfg-ipList'] === 'lines' ? '\\n' : ', ';
    document.getElementById('cfg-ipList').value = visible.join(sep);
    refreshExpandedHeight('cfg-ipList');
    updateIpStats();
    updatePoolDedupeBadge('cfg-ipList');
}

function commitIpPoolTextareaToState() {
    if (!state) return;
    const parsed = splitPoolEntries(document.getElementById('cfg-ipList').value);
    if (ipFilter === 'all') {
        state.ipList = parsed;
    } else {
        const prevFiltered = (state.ipList || []).filter(x => classifyPoolItem(x) === ipFilter);
        if (JSON.stringify(parsed) !== JSON.stringify(prevFiltered)) {
            const kept = (state.ipList || []).filter(x => classifyPoolItem(x) !== ipFilter);
            state.ipList = kept.concat(parsed);
        }
    }
    updateIpStats();
}

window.setIpFilter = (filter) => {
    commitIpPoolTextareaToState();
    ipFilter = filter;
    document.querySelectorAll('#ip-filter-bar .filter-pill').forEach(p => {
        p.classList.toggle('active', p.dataset.filter === filter);
    });
    renderIpPoolTextarea();
};

function updateIpStats() {
    const items = state?.ipList || splitPoolEntries(document.getElementById('cfg-ipList').value);
    let v4 = 0, v6 = 0, dom = 0;
    items.forEach(i => {
        const t = classifyPoolItem(i);
        if (t === 'ipv4') v4++;
        else if (t === 'ipv6') v6++;
        else dom++;
    });
    const shownCount = ipFilter === 'all' ? items.length : (ipFilter === 'ipv4' ? v4 : (ipFilter === 'ipv6' ? v6 : dom));
    const suffix = ipFilter !== 'all' ? ' (showing ' + shownCount + ')' : '';
    document.getElementById('ip-stats').textContent = v4 + ' IPv4, ' + v6 + ' IPv6, ' + dom + ' Domains' + suffix;

    const counts = { all: items.length, ipv4: v4, ipv6: v6, domain: dom };
    const labels = { all: 'All', ipv4: 'IPv4', ipv6: 'IPv6', domain: 'Domains' };
    document.querySelectorAll('#ip-filter-bar .filter-pill').forEach(p => {
        const f = p.dataset.filter;
        p.textContent = labels[f] + ' (' + counts[f] + ')';
    });
}

window.openPoolAddModal = (targetId, title) => {
    poolAddTargetId = targetId;
    document.getElementById('pool-add-title').textContent = title;
    const area = document.getElementById('pool-add-textarea');
    area.value = '';
    openModal('pool-add-modal');
    focusDesktopOnly(area);
};

window.confirmPoolAdd = () => {
    const area = document.getElementById('pool-add-textarea');
    const newEntries = splitPoolEntries(area.value);
    if (!newEntries.length) return toast('Enter at least one entry', 'error');
    const skipDupes = document.getElementById('pool-add-dedupe').checked;

    if (poolAddTargetId === 'cfg-ipList') {
        commitIpPoolTextareaToState();
        const existing = state.ipList || [];
        const seen = new Set(existing.map(normalizePoolKey));
        let added = 0;
        let mismatchFilter = false;
        newEntries.forEach(item => {
            const k = normalizePoolKey(item);
            if (!skipDupes || !seen.has(k)) {
                existing.push(item);
                seen.add(k);
                added++;
                if (ipFilter !== 'all' && classifyPoolItem(item) !== ipFilter) mismatchFilter = true;
            }
        });
        state.ipList = existing;
        if (mismatchFilter) {
            ipFilter = 'all';
            document.querySelectorAll('#ip-filter-bar .filter-pill').forEach(p => {
                p.classList.toggle('active', p.dataset.filter === 'all');
            });
        }
        renderIpPoolTextarea();
        markDirty(true);
        closeModal('pool-add-modal');
        toast('Added ' + added + ' entry(s)');
        return;
    }

    const target = document.getElementById(poolAddTargetId);
    const existing = splitPoolEntries(target.value);
    const seen = new Set(existing.map(normalizePoolKey));
    let added = 0;
    newEntries.forEach(item => {
        const k = normalizePoolKey(item);
        if (!skipDupes || !seen.has(k)) {
            existing.push(item);
            seen.add(k);
            added++;
        }
    });

    const sep = poolDisplayMode[poolAddTargetId] === 'lines' ? '\\n' : ', ';
    target.value = existing.join(sep);
    refreshExpandedHeight(poolAddTargetId);
    updatePoolDedupeBadge(poolAddTargetId);
    markDirty(true);
    closeModal('pool-add-modal');
    toast('Added ' + added + ' entry(s)');
};

function parseServerLink(link) {
    link = link.trim();
    if (link.startsWith('vmess://')) {
        try {
            const obj = JSON.parse(Base64.decode(link.replace('vmess://', '').trim()));
            return {
                protocol: 'vmess', name: cleanStr(obj.ps), address: cleanStr(obj.add), port: cleanStr(obj.port),
                id: cleanStr(obj.id), path: cleanStr(obj.path), host: cleanStr(obj.host),
                tls: ['tls', true, '1'].includes(obj.tls), sni: cleanStr(obj.sni), net: cleanStr(obj.net)
            };
        } catch { return null; }
    }
    if (link.startsWith('vless://') || link.startsWith('trojan://')) {
        const proto = link.startsWith('trojan://') ? 'trojan' : 'vless';
        const raw = link.replace(proto + '://', '');
        const [mainPart, afterQ] = raw.split('?');
        const [queryPart, hashPart] = (afterQ || '').split('#');
        const atIdx = mainPart.indexOf('@');
        const cred = atIdx !== -1 ? mainPart.substring(0, atIdx) : '';
        const hp = atIdx !== -1 ? mainPart.substring(atIdx + 1) : mainPart;
        const lastC = hp.lastIndexOf(':');
        const isB = hp.startsWith('[');
        const closeB = hp.indexOf(']');
        const addr = isB ? hp.substring(1, closeB) : (lastC !== -1 ? hp.substring(0, lastC) : hp);
        const port = isB ? hp.substring(closeB + 1).replace(/^:/, '') : (lastC !== -1 ? hp.substring(lastC + 1) : '');
        const res = { protocol: proto, name: hashPart ? decodeURIComponent(hashPart) : '', id: decodeURIComponent(cred), address: cleanStr(addr), port: cleanStr(port), type: '' };
        if (queryPart) {
            new URLSearchParams(queryPart).forEach((v, k) => {
                if (['path', 'host', 'sni', 'type'].includes(k)) res[k] = decodeURIComponent(v);
                if (k === 'security' || k === 'tls') res.tls = (v === 'tls' || v === '1');
            });
        }
        return res;
    }
    return null;
}

function composeServerLink(o) {
    if (o.protocol === 'vmess') {
        return 'vmess://' + Base64.encode(JSON.stringify({
            v: "2", ps: o.name, add: o.address, port: parseInt(o.port, 10) || 443,
            id: o.id, aid: "0", scy: "auto", net: "ws", type: "none",
            host: o.host, path: o.path, tls: o.tls ? "tls" : "", ...(o.sni ? { sni: o.sni } : {})
        }));
    }
    const p = ['type=ws'];
    if (o.path) p.push('path=' + encodeURIComponent(o.path));
    if (o.host) p.push('host=' + encodeURIComponent(o.host));
    if (o.tls) { p.push('security=tls'); if (o.sni) p.push('sni=' + encodeURIComponent(o.sni)); }
    return o.protocol + '://' + encodeURIComponent(o.id) + '@' + formatHostForUri(o.address) + ':' + o.port + '?' + p.join('&') + (o.name ? '#' + encodeURIComponent(o.name) : '');
}

function isWebSocketLink(l) {
    const p = parseServerLink(l);
    if (!p) return false;
    const tr = String((p.protocol === 'vmess' ? p.net : p.type) || 'tcp').toLowerCase();
    return ['ws', 'httpupgrade', 'xhttp', 'splithttp', 'grpc', 'tcp', 'raw'].includes(tr);
}

function syncTransportChecks(containerId, directDom) {
    document.querySelectorAll('#' + containerId + ' input').forEach(cb => {
        if (cb.value !== 'ws') {
            cb.disabled = !directDom;
            cb.closest('.check-pill').style.opacity = directDom ? '1' : '0.45';
        }
    });
}

function updateCounts() {
    if (!state) return;
    const subs = state.subscriptions || [];
    const activeSubs = subs.filter(s => s.enabled !== false).length;
    const srcTotal = (state.customServers || []).length + (state.defaultSublink || []).length;
    const fnfTotal = (state.csPresets || []).length + (state.fmPresets || []).length;
    const tokTotal = (state.proxyTokens || []).length;
    const geoTotal = (state.geoProviders || []).length;
    [['sb-cnt-subs', subs.length], ['sb-cnt-sources', srcTotal], ['sb-cnt-fnf', fnfTotal], ['scnt-tokens', tokTotal], ['scnt-geo', geoTotal]].forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    });
    [['bcnt-subs', subs.length], ['bcnt-sources', srcTotal], ['bcnt-fnf', fnfTotal]].forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = val > 99 ? '99+' : val;
        el.classList.toggle('hidden', val <= 0);
    });
    const csLen = (state.csPresets || []).length;
    const fmLen = (state.fmPresets || []).length;
    const activeTokens = (state.proxyTokens || []).filter(t => t.enabled !== false && !(t.expiresAt > 0 && Date.now() > t.expiresAt)).length;
    const globalAuthOn = document.getElementById('cfg-enableProxyAuth') ? document.getElementById('cfg-enableProxyAuth').checked : !!state.enableProxyAuth;
    const authLabel = globalAuthOn ? ('Required (' + activeTokens + ' Active)') : (activeTokens ? ('Optional (' + activeTokens + ' Active)') : 'Open');
    document.getElementById('stat-subs').textContent = activeSubs + ' / ' + subs.length;
    document.getElementById('stat-sources').textContent = srcTotal;
    document.getElementById('stat-pool').textContent = (state.ipList || []).length;
    document.getElementById('stat-proxy-auth').textContent = authLabel;
    const sbAuth = document.getElementById('sb-auth-status');
    if (sbAuth) sbAuth.textContent = authLabel;
    document.getElementById('stat-presets').textContent = csLen + ' CS · ' + fmLen + ' FM';
}

document.getElementById('sub-search-input').addEventListener('input', () => renderSubscriptions());

function renderSubscriptions() {
    const grid = document.getElementById('subs-grid');
    const subs = state.subscriptions || [];
    if (!subs.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">No subscription profiles yet. Click <strong>+ Create Subscription</strong> to add your first endpoint.</div>';
        return;
    }

    const query = (document.getElementById('sub-search-input')?.value || '').trim().toLowerCase();
    const matched = subs.map((sub, idx) => ({ sub, idx })).filter(({ sub }) => {
        if (!query) return true;
        const hay = [sub.name, sub.path, sub.coreType, sub.outputFormat, sub.fragmentMode].join(' ').toLowerCase();
        return hay.includes(query);
    });

    if (!matched.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">No subscriptions match your search. <button type="button" class="btn btn-sm btn-soft" style="margin-left:8px;" onclick="clearSubSearch()">Clear</button></div>';
        return;
    }

    const modeLabels = { ip_tls: 'IPv4 TLS', ip_notls: 'IPv4 No-TLS', ipv6_tls: 'IPv6 TLS', ipv6_notls: 'IPv6 No-TLS', domain_tls: 'Dom TLS', domain_notls: 'Dom No-TLS' };
    const fragLabels = { none: 'No Fragment', tls_fragment: 'TLS Fragment', tls_record_fragment: 'Record Fragment', fnf: 'F&F Patterniha' };

    grid.innerHTML = '';
    matched.forEach(({ sub, idx }) => {
        const card = document.createElement('div');
        card.className = 'sub-card' + (sub.enabled ? '' : ' disabled');
        const fullUrl = 'https://' + location.host + sub.path + (sub.name ? '#' + encodeURIComponent(sub.name) : '');
        const coreBadge = sub.coreType === 'auto'
            ? '<span class="badge badge-success">Auto (Client UA)</span>'
            : (sub.coreType === 'xray' ? '<span class="badge badge-info">Xray</span>' : '<span class="badge badge-primary">Sing-box</span>');
        const fmtBadge = sub.coreType === 'auto'
            ? '<span class="badge badge-neutral">Adaptive</span>'
            : (sub.outputFormat === 'base64' ? '<span class="badge badge-neutral">Base64</span>' : '<span class="badge badge-neutral">Plain</span>');
        const methodBadge = sub.fragmentMode === 'fnf'
            ? '<span class="badge badge-warning">F&amp;F (cs + fm)</span>'
            : '<span class="badge badge-neutral">' + (fragLabels[sub.fragmentMode] || 'None') + '</span>';

        const fpBadge = sub.fpMode && sub.fpMode !== 'random_list'
            ? '<span class="badge badge-neutral">fp: ' + (sub.fpMode === 'custom' ? sub.fpCustom : sub.fpMode) + '</span>'
            : '';

        const echBadge = (sub.echConfig || sub.echDns)
            ? '<span class="badge badge-primary">ECH' + (sub.echDns ? '+DNS' : '') + '</span>'
            : '';
        const fmtDm = (v) => v.toLowerCase() === 'original' ? 'Original' : (v.toLowerCase() === 'none' ? 'None' : v);
        const dialBadge = (sub.dialMode || sub.dialModeV6)
            ? '<span class="badge badge-info mono">dialMode: ' + escapeHtml([sub.dialMode ? fmtDm(sub.dialMode) : '', sub.dialModeV6 ? ('v6:' + fmtDm(sub.dialModeV6)) : ''].filter(Boolean).join(' · ')) + '</span>'
            : '';

        const isDirectDom = sub.domainsMode === 'direct';
        const isDirectIp = sub.ipPoolMode === 'direct';
        const relayBadge = isDirectDom ? '<span class="badge badge-warning">Direct (No-Relay)</span>' : '';
        const netBadges = [
            sub.ipPoolMode === 'custom' ? '<span class="badge badge-info">Custom IPs</span>' : (isDirectIp ? '<span class="badge badge-warning">Orig IP</span>' : ''),
            sub.domainsMode === 'custom' ? '<span class="badge badge-info">Custom Domains</span>' : '',
            sub.portsMode === 'custom' ? '<span class="badge badge-info">Custom Ports</span>' : (sub.portsMode === 'direct' ? '<span class="badge badge-warning">Orig Port</span>' : '')
        ].join('');
        const pMode = sub.proxyAuthMode || 'inherit';
        const tokens = state.proxyTokens || [];
        const linkedTok = pMode === 'token'
            ? (tokens.find(t => t.id === sub.proxyTokenId) || null)
            : ((pMode === 'inherit' && state.enableProxyAuth) ? (tokens.find(t => t.id === state.defaultProxyTokenId) || tokens[0] || null) : null);
        const authBadge = isDirectDom ? '' : (pMode === 'token'
            ? (linkedTok ? '<span class="badge ' + (linkedTok.enabled === false ? 'badge-danger' : 'badge-warning') + '">Token: ' + escapeHtml(linkedTok.name) + '</span>' : '<span class="badge badge-danger">Missing Token</span>')
            : (linkedTok ? '<span class="badge badge-info">Default: ' + escapeHtml(linkedTok.name) + '</span>' : ''));
        const expInfo = (linkedTok?.expiresAt > 0) ? formatExpiryMeta(linkedTok.expiresAt) : null;
        const expBadge = expInfo ? '<span class="badge ' + expInfo.cls + '">' + expInfo.short + '</span>' : '';

        const modePills = (isDirectIp && isDirectDom) ? '' : (sub.genModes || []).map(m => '<span class="badge badge-success">' + (modeLabels[m] || m) + '</span>').join('');
        const cTotal = (state.customServers || []).filter(x => x.trim()).length;
        const sTotal = (state.defaultSublink || []).filter(x => x.trim()).length;
        const cTxt = sub.includeCustomServers ? ('Custom' + (sub.customServerMode === 'selected' ? ' (' + (sub.selectedCustomServers || []).length + '/' + cTotal + ')' : '')) : '';
        const sTxt = sub.includeSubLinks ? ('SubLinks' + (sub.subLinksMode === 'selected' ? ' (' + (sub.selectedSubLinks || []).length + '/' + sTotal + ')' : '')) : '';
        const srcText = [cTxt, sTxt].filter(Boolean).join(' + ') || 'No Sources';

        card.innerHTML =
            '<div class="sub-card-top">' +
                '<div>' +
                    '<h3 class="sub-name"></h3>' +
                    '<div class="card-subtitle">Sources: ' + srcText + '</div>' +
                '</div>' +
                '<label class="switch"><input type="checkbox" ' + (sub.enabled ? 'checked' : '') + ' onchange="toggleSubEnabled(' + idx + ', this.checked)"></label>' +
            '</div>' +
            '<div class="sub-url-box">' +
                '<span class="sub-url-text mono"></span>' +
                '<div style="display:flex; gap:5px; flex-shrink:0;">' +
                    '<button class="btn btn-sm btn-icon sub-qr-btn" type="button" title="Show QR Code"><svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h3v3h-3v-3zm4 0h3v3h-3v-3zm-4 4h3v3h-3v-3zm4 0h3v3h-3v-3z"/></svg></button>' +
                    '<button class="btn btn-sm btn-soft sub-copy-btn" type="button">Copy URL</button>' +
                '</div>' +
            '</div>' +
            '<div class="sub-pills">' + coreBadge + fmtBadge + relayBadge + expBadge + methodBadge + dialBadge + echBadge + authBadge + netBadges + fpBadge + modePills + '</div>' +
            '<div class="sub-actions">' +
                '<div class="sub-actions-left">' +
                    '<button class="btn btn-sm btn-primary" type="button" onclick="openSubModal(' + idx + ')">Edit</button>' +
                    '<button class="btn btn-sm" type="button" onclick="previewSubscription(' + idx + ')">Preview</button>' +
                    '<button class="btn btn-sm" type="button" onclick="duplicateSub(' + idx + ')">Duplicate</button>' +
                '</div>' +
                '<div class="sub-actions-right">' +
                    '<button class="btn btn-sm btn-danger" type="button" onclick="deleteSub(' + idx + ')">Delete</button>' +
                '</div>' +
            '</div>';

        card.querySelector('.sub-name').textContent = sub.name;
        card.querySelector('.sub-url-text').textContent = sub.path;
        card.querySelector('.sub-qr-btn').onclick = () => openQrModal(sub.name, fullUrl, 'Subscription Endpoint');
        card.querySelector('.sub-copy-btn').onclick = () => copyText(fullUrl);
        grid.appendChild(card);
    });
}

window.clearSubSearch = () => {
    document.getElementById('sub-search-input').value = '';
    renderSubscriptions();
};

window.toggleSubEnabled = (idx, val) => {
    state.subscriptions[idx].enabled = val;
    markDirty(true);
    renderSubscriptions();
};

window.duplicateSub = (idx) => {
    const copy = JSON.parse(JSON.stringify(state.subscriptions[idx]));
    copy.id = 'sub_' + Math.random().toString(36).slice(2, 9);
    copy.name = copy.name + ' (Copy)';
    copy.path = copy.path + '-copy';
    state.subscriptions.push(copy);
    markDirty(true);
    updateCounts();
    renderSubscriptions();
};

window.deleteSub = async (idx) => {
    const sub = state.subscriptions[idx];
    if (!sub) return;
    const ok = await confirmDelete('Delete Subscription', 'This subscription profile will be removed from your configuration.', sub.name + ' (' + sub.path + ')');
    if (!ok) return;
    state.subscriptions.splice(idx, 1);
    markDirty(true);
    updateCounts();
    renderSubscriptions();
};

window.toggleSourceExpand = (kind) => {
    sourceExpanded[kind] = !sourceExpanded[kind];
    renderSources();
};

function renderSources() {
    renderSourceList('custom-servers-list', state.customServers || [], 'custom');
    renderSourceList('sub-links-list', state.defaultSublink || [], 'sublink');
}

function getCollapsibleSlice(btnId, items, limit, expanded) {
    const btn = document.getElementById(btnId);
    if (btn) {
        btn.classList.toggle('hidden', items.length <= limit);
        if (items.length > limit) btn.textContent = expanded ? 'Collapse' : 'Show All (' + items.length + ')';
    }
    const showAll = expanded || items.length <= limit;
    return { showAll, visible: showAll ? items : items.slice(0, limit) };
}

function appendExpandFooter(el, hiddenCount, noun, onExpand) {
    const footer = document.createElement('div');
    footer.className = 'list-expand-footer';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-sm btn-soft';
    b.textContent = 'Show ' + hiddenCount + ' more ' + noun + '...';
    b.onclick = onExpand;
    footer.appendChild(b);
    el.appendChild(footer);
}

['search-custom-servers', 'search-sub-links'].forEach(id => {
    const inp = document.getElementById(id);
    if (inp) inp.addEventListener('input', () => renderSources());
});

window.clearSourceSearch = (kind) => {
    const el = document.getElementById(kind === 'custom' ? 'search-custom-servers' : 'search-sub-links');
    if (el) el.value = '';
    renderSources();
};

const GRIP_SVG = '<svg width="14" height="14" fill="currentColor" viewBox="0 0 16 16"><circle cx="5.5" cy="3.5" r="1.2"/><circle cx="10.5" cy="3.5" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12.5" r="1.2"/><circle cx="10.5" cy="12.5" r="1.2"/></svg>';

function attachDragReorder(container, arr, onDone) {
    container.querySelectorAll('.drag-handle:not(.disabled)').forEach(handle => {
        handle.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            const row = handle.closest('.drag-item');
            if (!row) return;
            e.preventDefault();
            const fromIdx = parseInt(row.dataset.dragIdx, 10);
            let targetIdx = fromIdx, placeAfter = false;
            row.classList.add('dragging');
            handle.setPointerCapture?.(e.pointerId);

            const clearMarks = () => container.querySelectorAll('.drag-item').forEach(r => r.classList.remove('drag-over-top', 'drag-over-bottom'));
            const onMove = (ev) => {
                clearMarks();
                const siblings = Array.from(container.querySelectorAll('.drag-item'));
                for (const s of siblings) {
                    const rect = s.getBoundingClientRect();
                    if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
                        const idx = parseInt(s.dataset.dragIdx, 10);
                        placeAfter = ev.clientY > rect.top + rect.height / 2;
                        targetIdx = idx;
                        if (idx !== fromIdx) s.classList.add(placeAfter ? 'drag-over-bottom' : 'drag-over-top');
                        break;
                    }
                }
            };
            const finish = (commit) => {
                handle.removeEventListener('pointermove', onMove);
                handle.removeEventListener('pointerup', onUp);
                handle.removeEventListener('pointercancel', onCancel);
                row.classList.remove('dragging');
                clearMarks();
                if (!commit || targetIdx === fromIdx) return;
                let dest = placeAfter ? targetIdx + 1 : targetIdx;
                if (fromIdx < dest) dest--;
                if (dest < 0 || dest >= arr.length || dest === fromIdx) return;
                const [moved] = arr.splice(fromIdx, 1);
                arr.splice(dest, 0, moved);
                markDirty(true);
                onDone();
            };
            const onUp = () => finish(true);
            const onCancel = () => finish(false);
            handle.addEventListener('pointermove', onMove);
            handle.addEventListener('pointerup', onUp);
            handle.addEventListener('pointercancel', onCancel);
        });
    });
}

function extractHashTitle(urlStr) {
    try {
        const u = new URL(urlStr);
        return (u.hash && u.hash.length > 1) ? decodeURIComponent(u.hash.slice(1)).trim() : '';
    } catch { return ''; }
}

const UA_SPOOF_OPTIONS = [
    ['v2rayng', 'v2rayNG (v2rayNG/1.10.16)'],
    ['v2rayn', 'v2rayN (v2rayN/7.12.0)'],
    ['singbox', 'sing-box (sing-box/1.12.0)'],
    ['sfa', 'SFA Official (SFA/1.12.0)'],
    ['hiddify', 'HiddifyNext (HiddifyNext/2.5.7)'],
    ['karing', 'Karing (Karing/1.2.0)'],
    ['nekobox', 'NekoBox (NekoBox/Android/1.4.1)'],
    ['throne', 'Throne (Throne/1.1.2)'],
    ['happ', 'Happ (Happ/4.7.0)'],
    ['streisand', 'Streisand (Streisand/1.10)'],
    ['shadowrocket', 'Shadowrocket (Shadowrocket/2.2.65)'],
    ['v2box', 'V2Box (V2Box/10.0)']
];

function populateSpoofSelect(selId, allowInherit) {
    const sel = document.getElementById(selId);
    if (!sel) return;
    sel.innerHTML = allowInherit
        ? '<option value="">Inherit Global Spoof Setting</option><option value="__none__">No Spoof (Default Worker UA)</option>'
        : '<option value="">Global Spoof: None (Default Worker UA)</option>';
    UA_SPOOF_OPTIONS.forEach(([k, lbl]) => {
        const o = document.createElement('option');
        o.value = k; o.textContent = allowInherit ? lbl : ('Global Spoof: ' + lbl);
        sel.appendChild(o);
    });
    const cust = document.createElement('option');
    cust.value = '__custom__'; cust.textContent = allowInherit ? 'Custom User-Agent...' : 'Global Spoof: Custom...';
    sel.appendChild(cust);
}
populateSpoofSelect('cfg-defaultSublinkSpoofSelect', false);
populateSpoofSelect('sln-spoof-select', true);
populateSpoofSelect('qc-spoof-select', true);

const DIAL_MODE_OPTIONS = [
    ['', 'Omit / None (Do not include)'],
    ['original', 'Keep Original Server'],
    ['Decoy222.auto.chatgpt.com', 'Decoy222.auto.chatgpt.com (CF CDN/Worker)'],
    ['oob.0', 'oob.0 (Cloudflare IPv6)'],
    ['oob.0,0', 'oob.0,0'],
    ['ttl.10', 'ttl.10'],
    ['__custom__', 'Custom value...']
];

const DIAL_MODE_V6_OPTIONS = [
    ['', 'Same as Default (IPv4 / Domain)'],
    ['none', 'Omit / None (No dialMode on IPv6)'],
    ['original', 'Keep Original Server'],
    ['oob.0', 'oob.0 (Cloudflare IPv6)'],
    ['oob.0,0', 'oob.0,0'],
    ['ttl.10', 'ttl.10'],
    ['Decoy222.auto.chatgpt.com', 'Decoy222.auto.chatgpt.com'],
    ['__custom__', 'Custom value...']
];

function populateDialModeSelect(selId, isV6 = false) {
    const sel = document.getElementById(selId);
    if (!sel) return;
    sel.innerHTML = '';
    (isV6 ? DIAL_MODE_V6_OPTIONS : DIAL_MODE_OPTIONS).forEach(([val, lbl]) => {
        const o = document.createElement('option');
        o.value = val; o.textContent = lbl;
        sel.appendChild(o);
    });
}
populateDialModeSelect('sm-dialModeSelect');
populateDialModeSelect('sm-dialModeV6Select', true);
populateDialModeSelect('qc-dialModeSelect');
populateDialModeSelect('qc-dialModeV6Select', true);

function loadDialModeInputs(selId, custId, rawVal, isV6 = false) {
    const sel = document.getElementById(selId), cust = document.getElementById(custId);
    const v = cleanStr(rawVal), low = v.toLowerCase();
    const list = isV6 ? DIAL_MODE_V6_OPTIONS : DIAL_MODE_OPTIONS;
    const matched = !v
        ? ''
        : (low === 'none' ? (isV6 ? 'none' : '') : (list.find(([k]) => k && k !== '__custom__' && k.toLowerCase() === low)?.[0] || null));
    if (matched !== null) {
        sel.value = matched;
        cust.value = '';
        cust.classList.add('hidden');
    } else {
        sel.value = '__custom__';
        cust.value = v;
        cust.classList.remove('hidden');
    }
}

function readDialModeInputs(selId, custId) {
    const sel = document.getElementById(selId), cust = document.getElementById(custId);
    if (!sel) return '';
    return sel.value === '__custom__' ? cust.value.trim() : sel.value;
}

function loadSpoofInputs(selId, custId, rawVal) {
    const sel = document.getElementById(selId), cust = document.getElementById(custId);
    const v = cleanStr(rawVal);
    if (!v || v === '__none__' || UA_SPOOF_OPTIONS.some(([k]) => k === v.toLowerCase())) {
        sel.value = v.toLowerCase() || '';
        cust.value = '';
        cust.classList.add('hidden');
    } else {
        sel.value = '__custom__';
        cust.value = v;
        cust.classList.remove('hidden');
    }
}

function readSpoofInputs(selId, custId) {
    const sel = document.getElementById(selId), cust = document.getElementById(custId);
    if (!sel) return '';
    return sel.value === '__custom__' ? cust.value.trim() : sel.value;
}

[['cfg-defaultSublinkSpoofSelect', 'cfg-defaultSublinkSpoofCustom', true, null], ['sln-spoof-select', 'sln-spoof-custom', false, null], ['qc-spoof-select', 'qc-spoof-custom', false, () => syncQcOptionsVisibility()]].forEach(([sId, cId, isGlobal, onChg]) => {
    const sel = document.getElementById(sId), cust = document.getElementById(cId);
    sel.addEventListener('change', () => {
        cust.classList.toggle('hidden', sel.value !== '__custom__');
        if (isGlobal) { state.defaultSublinkSpoof = readSpoofInputs(sId, cId); markDirty(true); }
        if (onChg) onChg();
    });
    cust.addEventListener('input', () => {
        if (isGlobal) { state.defaultSublinkSpoof = readSpoofInputs(sId, cId); markDirty(true); }
        if (onChg) onChg();
    });
});

let subMetaCache = {};

function formatBytesShort(bytes) {
    const b = Number(bytes) || 0;
    if (b <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
    return (b / Math.pow(1024, i)).toFixed(i >= 3 ? 2 : 1).replace(/\\.0+$/, '') + ' ' + units[i];
}

function formatSubUserinfoBadges(ui) {
    if (!ui) return '';
    const badges = [];
    const used = (ui.upload || 0) + (ui.download || 0);
    if (ui.total > 0) {
        const pct = Math.min(100, Math.round((used / ui.total) * 100));
        const cls = pct >= 90 ? 'badge-danger' : (pct >= 75 ? 'badge-warning' : 'badge-info');
        badges.push('<span class="badge ' + cls + '" style="font-size:10px; padding:0 6px;">' + formatBytesShort(used) + ' / ' + formatBytesShort(ui.total) + '</span>');
    } else if (used > 0) {
        badges.push('<span class="badge badge-info" style="font-size:10px; padding:0 6px;">' + formatBytesShort(used) + '</span>');
    }
    if (ui.expire > 0) {
        const expInfo = formatExpiryMeta(ui.expire * 1000);
        badges.push('<span class="badge ' + expInfo.cls + '" style="font-size:10px; padding:0 6px;">' + expInfo.short + '</span>');
    }
    return badges.join('');
}

async function hydrateSubMetaFromCache() {
    const urls = [...new Set((state?.defaultSublink || []).map(x => (x || '').trim()).filter(u => /^https?:\\/\\/\\S+$/i.test(u)))];
    if (!urls.length) return;
    try {
        const data = await api.json('/sublink-meta', { urls, cacheOnly: true });
        Object.assign(subMetaCache, data.meta || {});
        if (Object.keys(data.meta || {}).length) renderSources();
    } catch {}
}

window.refreshAllSublinkMeta = async () => {
    const urls = [...new Set((state?.defaultSublink || []).map(x => (x || '').trim()).filter(u => /^https?:\\/\\/\\S+$/i.test(u)))];
    if (!urls.length) return toast('No external subscription links to check', 'info');
    const btn = document.getElementById('btn-check-submeta');
    const prev = btn.textContent;
    btn.disabled = true;
    let foundInfo = 0, foundNames = 0;
    try {
        for (let i = 0; i < urls.length; i += 8) {
            btn.textContent = Math.min(i + 8, urls.length) + '/' + urls.length + '...';
            const data = await api.json('/sublink-meta', { urls: urls.slice(i, i + 8), draftConfig: state }).catch(() => null);
            if (!data) continue;
            Object.entries(data.meta || {}).forEach(([u, rec]) => {
                subMetaCache[u] = rec;
                if (rec?.userinfo) foundInfo++;
            });
            Object.entries(data.names || {}).forEach(([u, name]) => {
                if (name && !(state.sublinkNames || {})[u]) {
                    if (!state.sublinkNames) state.sublinkNames = {};
                    state.sublinkNames[u] = name;
                    foundNames++;
                }
            });
        }
        if (foundNames > 0) markDirty(true);
        renderSources();
        toast('Checked ' + urls.length + ' link(s) · ' + foundInfo + ' with traffic/expiry' + (foundNames ? ' · ' + foundNames + ' name(s)' : ''), 'info');
    } catch (e) {
        toast('Check Info failed: ' + e.message, 'error');
    } finally {
        btn.disabled = false; btn.textContent = prev;
    }
};

async function autoDetectSublinkNames(urls, showToast = false) {
    if (!state) return;
    if (!state.sublinkNames || typeof state.sublinkNames !== 'object') state.sublinkNames = {};
    const needFetch = [];
    let detected = 0;
    for (const raw of (urls || [])) {
        const u = (raw || '').trim();
        if (!/^https?:\\/\\/\\S+$/i.test(u) || state.sublinkNames[u]) continue;
        const hashTitle = extractHashTitle(u);
        if (hashTitle) {
            state.sublinkNames[u] = hashTitle;
            detected++;
        } else {
            needFetch.push(u);
        }
    }
    if (needFetch.length) {
        try {
            const data = await api.json('/sublink-meta', { urls: needFetch.slice(0, 10), draftConfig: state });
            if (data) {
                Object.assign(subMetaCache, data.meta || {});
                Object.entries(data.names || {}).forEach(([u, name]) => {
                    if (name && !state.sublinkNames[u] && (state.defaultSublink || []).includes(u)) {
                        state.sublinkNames[u] = name;
                        detected++;
                    }
                });
                if (!detected && Object.keys(data.meta || {}).length) renderSources();
            }
        } catch {}
    }
    if (detected > 0) {
        markDirty(true);
        renderSources();
        if (showToast) toast('Auto-detected name for ' + detected + ' subscription link(s)', 'info');
    }
}

const SUBLINK_META_MAPS = ['sublinkNames', 'sublinkDedupe', 'sublinkSpoof'];

function renderSourceList(containerId, items, kind) {
    const el = document.getElementById(containerId);
    const searchEl = document.getElementById(kind === 'custom' ? 'search-custom-servers' : 'search-sub-links');
    const query = (searchEl?.value || '').trim().toLowerCase();

    if (!items.length) {
        getCollapsibleSlice(kind === 'custom' ? 'btn-expand-custom' : 'btn-expand-sublink', [], SOURCE_PREVIEW_LIMIT, false);
        el.innerHTML = '<div class="empty-state">No entries yet. Click <strong>+ Add</strong> or <strong>Bulk</strong>.</div>';
        return;
    }

    const indexed = items.map((val, idx) => ({ val, idx })).filter(({ val }) => {
        if (!query) return true;
        if (kind === 'custom') {
            const p = parseServerLink(val);
            const cleanAddr = (p?.address || '').replace(/[\\[\\]]/g, '').toLowerCase();
            const geo = cleanAddr ? hostGeoCache[cleanAddr] : null;
            const hay = [val, p?.protocol, p?.name, p?.host, p?.address, geo?.countryName, geo?.countryCode].filter(Boolean).join(' ').toLowerCase();
            return hay.includes(query);
        }
        const slName = (state.sublinkNames || {})[val] || '';
        return (val + ' ' + slName).toLowerCase().includes(query);
    });

    const { showAll, visible: visibleItems } = getCollapsibleSlice(
        kind === 'custom' ? 'btn-expand-custom' : 'btn-expand-sublink',
        indexed,
        SOURCE_PREVIEW_LIMIT,
        !!query || sourceExpanded[kind]
    );

    if (!indexed.length) {
        el.innerHTML = '<div class="empty-state">No matches for your search. <button type="button" class="btn btn-sm btn-soft" style="margin-left:8px;" onclick="clearSourceSearch(\\'' + kind + '\\')">Clear</button></div>';
        return;
    }

    el.innerHTML = '';
    visibleItems.forEach(({ val, idx }) => {
        const row = document.createElement('div');
        row.className = 'item-row drag-item';
        row.dataset.dragIdx = String(idx);
        let meta = '';
        let geo = null;
        if (kind === 'custom' && val) {
            const p = parseServerLink(val);
            if (p) {
                const cleanAddr = (p.address || '').replace(/[\\[\\]]/g, '').toLowerCase();
                geo = cleanAddr ? hostGeoCache[cleanAddr] : null;
                const trRaw = String(p.protocol === 'vmess' ? p.net : p.type || 'ws').toUpperCase();
                const trTag = trRaw && trRaw !== 'WS' ? ('/' + trRaw) : '';
                const countryTxt = geo?.countryCode ? (' · ' + (geo.flag ? geo.flag + ' ' : '') + (geo.countryName || geo.countryCode) + ' (' + geo.countryCode + ')') : '';
                meta = '<div class="item-meta mono">' + escapeHtml(p.protocol.toUpperCase() + trTag + (p.name ? ' · ' + p.name : '') + (p.host ? ' · Host: ' + p.host : ' · ' + p.address) + countryTxt) + '</div>';
            }
        } else if (kind === 'sublink' && val) {
            const slName = (state.sublinkNames || {})[val] || '';
            const noDedupe = state.sublinkDedupe?.[val] === false;
            const spVal = (state.sublinkSpoof || {})[val];
            const spoofBadge = spVal ? '<span class="badge badge-info" style="font-size:10px; padding:0 6px;">' + escapeHtml(spVal === '__none__' ? 'No Spoof' : ('UA: ' + spVal)) + '</span>' : '';
            const uiHtml = formatSubUserinfoBadges(subMetaCache[val]?.userinfo);
            if (slName || noDedupe || spoofBadge || uiHtml) {
                meta = '<div class="item-meta" style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">' +
                    (slName ? '<span style="color:var(--primary); font-weight:600; overflow:hidden; text-overflow:ellipsis;">' + escapeHtml(slName) + '</span>' : '') +
                    uiHtml + spoofBadge +
                    (noDedupe ? '<span class="badge badge-warning" style="font-size:10px; padding:0 6px;">No-Dedupe</span>' : '') +
                '</div>';
            }
        }
        const geoIcon = geo?.flag ? geo.flag : '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>';
        const dragHandle = '<span class="drag-handle' + (query ? ' disabled' : '') + '" title="' + (query ? 'Clear search to reorder' : 'Drag to reorder') + '">' + GRIP_SVG + '</span>';
        const editBtn = kind === 'custom'
            ? '<button class="btn btn-sm btn-icon" type="button" title="Check Server IP &amp; Country" onclick="inspectCustomServerGeo(' + idx + ', this)">' + geoIcon + '</button>' +
              '<button class="btn btn-sm btn-soft" type="button" onclick="openServerModal(' + idx + ')">Edit</button>'
            : '<button class="btn btn-sm btn-soft" type="button" title="Name &amp; Dedupe Options" onclick="openSublinkNameModal(' + idx + ')">Options</button>';

        row.innerHTML =
            dragHandle +
            '<span class="item-num">' + (idx + 1) + '</span>' +
            '<div class="item-body">' + meta + '<input type="text" class="mono" placeholder="Enter URL / Config link..."></div>' +
            '<div class="item-actions">' +
                editBtn +
                '<button class="btn btn-sm btn-danger" type="button" onclick="deleteSourceItem(\\'' + kind + '\\', ' + idx + ')">&#10005;</button>' +
            '</div>';

        const inp = row.querySelector('input');
        inp.value = val;
        inp.addEventListener('input', () => {
            const nextVal = inp.value.trim();
            if (kind === 'custom') {
                state.customServers[idx] = nextVal;
            } else {
                const prevVal = state.defaultSublink[idx];
                state.defaultSublink[idx] = nextVal;
                if (prevVal && prevVal !== nextVal) {
                    SUBLINK_META_MAPS.forEach(mKey => {
                        const map = state[mKey];
                        if (map && prevVal in map) {
                            if (nextVal) map[nextVal] = map[prevVal];
                            delete map[prevVal];
                        }
                    });
                }
            }
            markDirty(true);
        });
        if (kind === 'sublink') {
            inp.addEventListener('blur', () => {
                const u = inp.value.trim();
                if (/^https?:\\/\\/\\S+$/i.test(u) && !(state.sublinkNames || {})[u]) {
                    autoDetectSublinkNames([u], true);
                }
            });
        }
        el.appendChild(row);
    });
    if (!query) attachDragReorder(el, kind === 'custom' ? state.customServers : state.defaultSublink, renderSources);

    if (!showAll) appendExpandFooter(el, indexed.length - SOURCE_PREVIEW_LIMIT, 'item(s)', () => toggleSourceExpand(kind));
}

window.addSourceItem = (kind) => {
    const arr = kind === 'custom' ? state.customServers : state.defaultSublink;
    arr.push('');
    if (arr.length > SOURCE_PREVIEW_LIMIT) sourceExpanded[kind] = true;
    markDirty(true);
    updateCounts();
    renderSources();
    const containerId = kind === 'custom' ? 'custom-servers-list' : 'sub-links-list';
    const inputs = document.querySelectorAll('#' + containerId + ' input');
    if (inputs.length) {
        const last = inputs[inputs.length - 1];
        last.focus();
        last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
};

window.deleteSourceItem = async (kind, idx) => {
    const arr = kind === 'custom' ? state.customServers : state.defaultSublink;
    const val = (arr[idx] || '').trim();
    if (val) {
        const label = kind === 'custom' ? 'Delete Custom Server' : 'Delete Subscription Link';
        let preview = val;
        if (kind === 'custom') {
            const p = parseServerLink(val);
            if (p) preview = (p.protocol ? p.protocol.toUpperCase() + ' · ' : '') + (p.name || p.host || p.address || val);
        }
        const ok = await confirmDelete(label, 'Remove this entry from Input Sources?', preview);
        if (!ok) return;
    }
    arr.splice(idx, 1);
    if (kind === 'sublink' && val && !arr.includes(val)) {
        SUBLINK_META_MAPS.forEach(mKey => { if (state[mKey] && val in state[mKey]) delete state[mKey][val]; });
    }
    markDirty(true);
    updateCounts();
    renderSources();
};


let editingSublinkNameIdx = -1;
window.openSublinkNameModal = (idx) => {
    const url = (state.defaultSublink[idx] || '').trim();
    if (!url) return toast('Enter a subscription URL first', 'error');
    editingSublinkNameIdx = idx;
    document.getElementById('sln-url').textContent = url;
    const inp = document.getElementById('sln-name');
    inp.value = (state.sublinkNames || {})[url] || '';
    document.getElementById('sln-dedupe').checked = state.sublinkDedupe?.[url] !== false;
    loadSpoofInputs('sln-spoof-select', 'sln-spoof-custom', (state.sublinkSpoof || {})[url] || '');
    const inspSel = document.getElementById('sln-inspect-sub');
    inspSel.innerHTML = '<option value="">Filter: All Transports (WS / HTTPUpgrade / XHTTP / gRPC / TCP)</option>';
    (state.subscriptions || []).forEach(s => {
        const o = document.createElement('option');
        o.value = s.id;
        o.textContent = 'Profile: ' + s.name + ' (' + (s.domainsMode === 'direct' ? 'Direct' : 'Relay') + ')';
        inspSel.appendChild(o);
    });
    const inspRes = document.getElementById('sln-inspect-result');
    inspRes.classList.add('hidden');
    inspRes.innerHTML = '';
    const uiBox = document.getElementById('sln-userinfo-box');
    const ui = subMetaCache[url]?.userinfo;
    if (ui) {
        const used = (ui.upload || 0) + (ui.download || 0);
        const parts = [];
        if (ui.total > 0) parts.push('Traffic: ' + formatBytesShort(used) + ' / ' + formatBytesShort(ui.total));
        else if (used > 0) parts.push('Used: ' + formatBytesShort(used));
        if (ui.expire > 0) parts.push('Expiry: ' + formatExpiryMeta(ui.expire * 1000).short + ' (' + tsToDatetimeLocal(ui.expire * 1000).replace('T', ' ') + ')');
        uiBox.textContent = parts.join(' · ');
        uiBox.classList.remove('hidden');
    } else {
        uiBox.classList.add('hidden');
    }
    openModal('sublink-name-modal');
    focusDesktopOnly(inp);
};

window.detectSublinkNameInModal = async () => {
    const url = (state.defaultSublink[editingSublinkNameIdx] || '').trim();
    if (!url) return;
    const hashTitle = extractHashTitle(url);
    if (hashTitle) {
        document.getElementById('sln-name').value = hashTitle;
        return toast('Detected name from URL: ' + hashTitle);
    }
    await api.withBtn(document.getElementById('sln-detect-btn'), '...', async () => {
        try {
            const data = await api.json('/sublink-meta', { urls: [url], spoofUa: readSpoofInputs('sln-spoof-select', 'sln-spoof-custom') || null, draftConfig: state });
            if (data.meta?.[url]) { subMetaCache[url] = data.meta[url]; renderSources(); }
            const found = data.names?.[url] || '';
            if (found) { document.getElementById('sln-name').value = found; toast('Detected name: ' + found); }
            else if (data.meta?.[url]?.userinfo) toast('Updated traffic/expiry info (no title header found)', 'info');
            else toast('No subscription title or traffic header found', 'info');
        } catch (e) { toast('Detect failed: ' + e.message, 'error'); }
    });
};

window.saveSublinkNameModal = () => {
    const url = (state.defaultSublink[editingSublinkNameIdx] || '').trim();
    if (!url) return closeModal('sublink-name-modal');
    const name = document.getElementById('sln-name').value.trim();
    const dedupeOn = document.getElementById('sln-dedupe').checked;
    if (!state.sublinkNames || typeof state.sublinkNames !== 'object') state.sublinkNames = {};
    if (!state.sublinkDedupe || typeof state.sublinkDedupe !== 'object') state.sublinkDedupe = {};
    if (!state.sublinkSpoof || typeof state.sublinkSpoof !== 'object') state.sublinkSpoof = {};
    const spoofUa = readSpoofInputs('sln-spoof-select', 'sln-spoof-custom');
    if (name) state.sublinkNames[url] = name;
    else delete state.sublinkNames[url];
    if (dedupeOn) delete state.sublinkDedupe[url];
    else state.sublinkDedupe[url] = false;
    if (spoofUa) state.sublinkSpoof[url] = spoofUa;
    else delete state.sublinkSpoof[url];
    markDirty(true);
    renderSources();
    closeModal('sublink-name-modal');
};

window.inspectSublinkInModal = async () => {
    const url = (state.defaultSublink[editingSublinkNameIdx] || '').trim();
    if (!url) return;
    const out = document.getElementById('sln-inspect-result');
    out.classList.remove('hidden');
    out.textContent = 'Fetching & inspecting upstream subscription...';
    await api.withBtn(document.getElementById('sln-inspect-btn'), 'Testing...', async () => {
        try {
            syncNetworkAndSettingsToState();
            const r = await api.json('/sublink-inspect', {
                url,
                options: {
                    subId: document.getElementById('sln-inspect-sub').value,
                    allowedTransports: ['ws', 'httpupgrade', 'xhttp', 'grpc', 'tcp'],
                    dedupe: document.getElementById('sln-dedupe').checked,
                    spoofUa: readSpoofInputs('sln-spoof-select', 'sln-spoof-custom') || null
                },
                draftConfig: state
            });
            if (!r.ok) {
                out.innerHTML = '<span class="badge badge-danger">HTTP ' + (r.status || 'Error') + ' (' + r.ms + ' ms)</span> <span>UA: ' + escapeHtml(r.ua || 'None') + '</span>';
                return;
            }
            if (r.name && !document.getElementById('sln-name').value.trim()) document.getElementById('sln-name').value = r.name;
            if (r.name || r.userinfo) { subMetaCache[url] = { name: r.name, userinfo: r.userinfo }; renderSources(); }
            const fmtWarn = r.format === 'clash_yaml'
                ? ' <span class="badge badge-warning">Clash YAML — Spoof v2rayNG or sing-box</span>'
                : (r.format === 'html_blocked' ? ' <span class="badge badge-danger">HTML Page — Try Spoof UA</span>' : '');
            const protos = Object.entries(r.protocols || {}).map(([k, v]) => k.toUpperCase() + ': ' + v).join(', ') || 'none';
            const trs = Object.entries(r.transports || {}).map(([k, v]) => k.toUpperCase() + ': ' + v).join(', ') || 'none';
            out.innerHTML =
                '<div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:4px;">' +
                    '<span class="badge badge-success">HTTP ' + r.status + ' (' + r.ms + ' ms)</span>' +
                    '<span class="badge badge-info">' + escapeHtml(r.format) + '</span>' +
                    '<span class="badge badge-primary">Matched: ' + r.matchedCount + ' / ' + r.totalFound + ' (Unique: ' + r.uniqueCount + ')</span>' +
                    (r.dupCount ? '<span class="badge badge-neutral">Dups: ' + r.dupCount + '</span>' : '') +
                    (r.skippedCount ? '<span class="badge badge-warning">Skipped: ' + r.skippedCount + '</span>' : '') +
                    fmtWarn +
                '</div>' +
                '<div class="mono" style="font-size:11px;">Filter: ' + escapeHtml(r.filterLabel) + ' · UA: ' + escapeHtml(r.ua || 'Default') + '<br>Protocols: ' + escapeHtml(protos) + ' · Transports: ' + escapeHtml(trs) + '</div>';
        } catch (e) {
            out.innerHTML = '<span class="badge badge-danger">Error</span> ' + escapeHtml(e.message);
        }
    });
};

document.getElementById('sln-name').addEventListener('keypress', e => {
    if (e.key === 'Enter') saveSublinkNameModal();
});

window.openBulkModal = (kind) => {
    bulkMode = kind;
    document.getElementById('bulk-modal-title').textContent = kind === 'custom' ? 'Bulk Edit Custom Servers (WS)' : 'Bulk Edit External Subscription Links';
    document.getElementById('bulk-modal-hint').textContent = kind === 'custom'
        ? 'One link per line. Non-WebSocket configs will be filtered out automatically.'
        : 'One subscription URL per line.';
    const arr = kind === 'custom' ? (state.customServers || []) : (state.defaultSublink || []);
    document.getElementById('bulk-textarea').value = arr.join('\\n');
    openModal('bulk-modal');
};

window.saveBulkModal = () => {
    let lines = document.getElementById('bulk-textarea').value.split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);
    if (bulkMode === 'custom') {
        const before = lines.length;
        lines = lines.filter(isWebSocketLink);
        if (lines.length < before) toast('Filtered out ' + (before - lines.length) + ' non-WS link(s)', 'info');
        state.customServers = lines;
    } else {
        state.defaultSublink = lines;
        autoDetectSublinkNames(lines, true);
    }
    markDirty(true);
    updateCounts();
    renderSources();
    closeModal('bulk-modal');
};

const DEFAULT_GEO_PROVIDERS_UI = [
    { id: 'geo_countryis', name: 'Country.is (Batch)', enabled: true, type: 'batch_countryis', url: 'https://api.country.is/', headers: '', postBody: '', timeoutMs: 4000, ipField: '', codeField: '', countryField: '', flagField: '' },
    { id: 'geo_ipapi', name: 'ip-api.com (Batch)', enabled: true, type: 'batch_ipapi', url: 'http://ip-api.com/batch?fields=status,country,countryCode,query', headers: '', postBody: '', timeoutMs: 4000, ipField: '', codeField: '', countryField: '', flagField: '' },
    { id: 'geo_geojs', name: 'GeoJS (Single IP)', enabled: true, type: 'single_get', url: 'https://get.geojs.io/v1/ip/country/{ip}.json', headers: '', postBody: '', timeoutMs: 2500, ipField: '', codeField: '', countryField: '', flagField: '' }
];
let editingGeoIdx = -1;

function renderGeoProviders() {
    const el = document.getElementById('geo-providers-list');
    const list = state?.geoProviders || [];
    if (!list.length) {
        el.innerHTML = '<div class="empty-state">No GeoIP providers configured. Click <strong>+ Add Provider</strong> or <strong>Reset Defaults</strong>.</div>';
        return;
    }
    const typeLabels = { single_get: 'Single GET', single_post: 'Single POST', batch_countryis: 'Country.is Batch', batch_ipapi: 'ip-api Batch' };
    el.innerHTML = '';
    list.forEach((p, idx) => {
        const row = document.createElement('div');
        row.className = 'backup-row drag-item' + (p.enabled === false ? ' disabled' : '');
        row.dataset.dragIdx = String(idx);
        row.innerHTML =
            '<span class="drag-handle" title="Drag to reorder priority">' + GRIP_SVG + '</span>' +
            '<div class="backup-info">' +
                '<div class="backup-title"><span class="badge badge-primary">#' + (idx + 1) + '</span><span class="gp-name-txt"></span></div>' +
                '<div class="backup-meta">' +
                    '<span class="badge badge-neutral">' + (typeLabels[p.type] || p.type) + '</span>' +
                    '<span class="mono" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%; flex:1; min-width:0;">' + escapeHtml(p.url || '') + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="backup-actions">' +
                '<label class="switch" title="Enable/Disable"><input type="checkbox" ' + (p.enabled !== false ? 'checked' : '') + ' onchange="toggleGeoProvider(' + idx + ', this.checked)"></label>' +
                '<button class="btn btn-sm" type="button" onclick="testGeoProviderFromList(' + idx + ', this)">Test</button>' +
                '<button class="btn btn-sm btn-soft" type="button" onclick="openGeoProviderModal(' + idx + ')">Edit</button>' +
                '<button class="btn btn-sm btn-danger" type="button" onclick="deleteGeoProvider(' + idx + ')">&#10005;</button>' +
            '</div>';
        row.querySelector('.gp-name-txt').textContent = p.name || 'GeoIP Provider';
        el.appendChild(row);
    });
    attachDragReorder(el, state.geoProviders, renderGeoProviders);
}

window.toggleGeoProvider = (idx, val) => {
    state.geoProviders[idx].enabled = val;
    markDirty(true);
    renderGeoProviders();
};


window.deleteGeoProvider = async (idx) => {
    const p = state.geoProviders[idx];
    if (!p) return;
    const ok = await confirmDelete('Delete GeoIP Provider', 'Remove this provider from the fallback chain?', p.name || p.url);
    if (!ok) return;
    state.geoProviders.splice(idx, 1);
    markDirty(true);
    renderGeoProviders();
};

window.resetGeoProviders = async () => {
    const ok = await confirmDelete('Reset GeoIP Providers', 'Restore the 3 built-in default GeoIP providers?', '', 'Reset', 'warning');
    if (!ok) return;
    state.geoProviders = JSON.parse(JSON.stringify(DEFAULT_GEO_PROVIDERS_UI));
    markDirty(true);
    renderGeoProviders();
    toast('Default GeoIP providers restored (click Save Changes to apply)');
};

window.clearGeoCache = async () => {
    if (!(await confirmDelete('Clear GeoIP Cache', 'Clear all cached IP/Domain country lookups (7-day KV cache)?', 'KV Key: geo_cache_map', 'Clear Cache', 'primary'))) return;
    try { await api.json('/clear-geo-cache'); toast('GeoIP cache cleared'); }
    catch (e) { toast('Clear cache failed: ' + e.message, 'error'); }
};

function syncGeoProviderModal() {
    document.getElementById('gp-post-body-wrap').classList.toggle('hidden', document.getElementById('gp-type').value !== 'single_post');
}
document.getElementById('gp-type').addEventListener('change', syncGeoProviderModal);

window.openGeoProviderModal = (idx = -1) => {
    editingGeoIdx = idx;
    const isNew = idx === -1;
    document.getElementById('gp-modal-title').textContent = isNew ? 'Add GeoIP Provider' : 'Edit GeoIP Provider';
    const p = isNew ? { id: 'geo_' + Math.random().toString(36).slice(2, 8), name: '', enabled: true, type: 'single_get', url: '', headers: '', postBody: '', timeoutMs: 3500, ipField: '', codeField: '', countryField: '', flagField: '' } : state.geoProviders[idx];
    ['name', 'type', 'url', 'headers', 'postBody', 'timeoutMs', 'ipField', 'codeField', 'countryField', 'flagField'].forEach(k => {
        document.getElementById('gp-' + k).value = (p[k] !== undefined && p[k] !== null) ? p[k] : '';
    });
    document.getElementById('gp-enabled').checked = p.enabled !== false;
    document.getElementById('gp-test-result').textContent = '';
    syncGeoProviderModal();
    openModal('geo-provider-modal');
};

function collectGeoProviderFromModal() {
    const existingId = editingGeoIdx >= 0 ? state.geoProviders[editingGeoIdx].id : ('geo_' + Math.random().toString(36).slice(2, 8));
    return {
        id: existingId,
        name: document.getElementById('gp-name').value.trim() || 'Custom GeoIP API',
        enabled: document.getElementById('gp-enabled').checked,
        type: document.getElementById('gp-type').value,
        url: document.getElementById('gp-url').value.trim(),
        headers: document.getElementById('gp-headers').value.trim(),
        postBody: document.getElementById('gp-postBody').value.trim(),
        timeoutMs: parseInt(document.getElementById('gp-timeoutMs').value, 10) || 3500,
        ipField: document.getElementById('gp-ipField').value.trim(),
        codeField: document.getElementById('gp-codeField').value.trim(),
        countryField: document.getElementById('gp-countryField').value.trim(),
        flagField: document.getElementById('gp-flagField').value.trim()
    };
}

window.saveGeoProviderModal = () => {
    const p = collectGeoProviderFromModal();
    if (!p.url) return toast('API URL Template is required', 'error');
    if (editingGeoIdx === -1) state.geoProviders.unshift(p);
    else state.geoProviders[editingGeoIdx] = p;
    markDirty(true);
    renderGeoProviders();
    closeModal('geo-provider-modal');
};

const runGeoProviderTest = (provider, target) => api.json('/geo-test', { provider, target });

window.testGeoProviderInModal = async () => {
    const p = collectGeoProviderFromModal();
    if (!p.url) return toast('Enter an API URL Template first', 'error');
    const target = document.getElementById('gp-test-target').value.trim() || '8.8.8.8';
    const out = document.getElementById('gp-test-result');
    out.textContent = 'Querying provider...';
    await api.withBtn(document.getElementById('gp-test-btn'), 'Testing...', async () => {
        try {
            const d = await runGeoProviderTest(p, target);
            out.innerHTML = (d.ok && d.result)
                ? '<span class="badge badge-success">Success (' + d.ms + ' ms)</span> <span class="mono">' + escapeHtml((d.result.flag ? d.result.flag + ' ' : '') + d.result.countryName + ' (' + d.result.countryCode + ') · IP: ' + (d.result.ip || d.resolvedIp)) + '</span>'
                : '<span class="badge badge-danger">Failed (' + d.ms + ' ms)</span> <span>Could not parse valid country_code from response.</span>';
        } catch (e) { out.innerHTML = '<span class="badge badge-danger">Error</span> <span>' + escapeHtml(e.message) + '</span>'; }
    });
};

window.testGeoProviderFromList = async (idx, btn) => {
    const p = state.geoProviders[idx];
    if (!p) return;
    await api.withBtn(btn, '...', async () => {
        try {
            const d = await runGeoProviderTest(p, '8.8.8.8');
            if (d.ok && d.result) toast(p.name + ': ' + (d.result.flag || '') + ' ' + d.result.countryCode + ' (' + d.ms + ' ms)');
            else toast(p.name + ' failed to return valid GeoIP data (' + d.ms + ' ms)', 'error');
        } catch (e) { toast('Test error: ' + e.message, 'error'); }
    });
};

function openGeoModal(title, host, geo, customIdx = -1) {
    document.getElementById('geo-title').textContent = title || 'Server Location';
    document.getElementById('geo-subtitle').textContent = geo?.ip ? 'Resolved via Cloudflare DoH & Geo Lookup' : 'Could not resolve IP/Country';
    document.getElementById('geo-host').textContent = host || '-';
    document.getElementById('geo-ip').textContent = geo?.ip || 'Unavailable';
    document.getElementById('geo-copy-ip').classList.toggle('hidden', !geo?.ip);
    document.getElementById('geo-country').textContent = geo?.countryCode
        ? ((geo.flag ? geo.flag + ' ' : '') + (geo.countryName || geo.countryCode) + ' (' + geo.countryCode + ')')
        : 'Unknown';

    const prepBtn = document.getElementById('geo-prepend-btn');
    if (customIdx >= 0 && geo?.flag) {
        prepBtn.textContent = 'Add ' + geo.flag + ' to Server Name';
        prepBtn.classList.remove('hidden');
        prepBtn.onclick = () => prependFlagToCustomServer(customIdx, geo.flag);
    } else {
        prepBtn.classList.add('hidden');
    }
    openModal('geo-modal');
}

function prependFlagToCustomServer(idx, flag) {
    const raw = (state.customServers[idx] || '').trim();
    const p = parseServerLink(raw);
    if (!p) return toast('Could not parse server link', 'error');
    const cur = (p.name || '').trim();
    const cp = cur.codePointAt(0) || 0;
    if (cp >= 0x1F1E6 && cp <= 0x1F1FF && cur.startsWith(flag)) {
        closeModal('geo-modal');
        return toast('Flag is already at the beginning of server name', 'info');
    }
    const cleaned = (cp >= 0x1F1E6 && cp <= 0x1F1FF) ? cur.slice(flag.length).trim() : cur;
    p.name = flag + (cleaned ? ' ' + cleaned : '');
    state.customServers[idx] = composeServerLink({ ...p, tls: !!p.tls });
    markDirty(true);
    renderSources();
    closeModal('geo-modal');
    toast('Added ' + flag + ' to server name');
}

window.inspectCustomServerGeo = async (idx, btn) => {
    const raw = (state.customServers[idx] || '').trim();
    const p = parseServerLink(raw);
    if (!p || !p.address) return toast('Enter a valid server link first', 'error');
    const prevHtml = btn.innerHTML;
    btn.disabled = true; btn.textContent = '...';
    try {
        const data = await api.json('/geo-lookup', { hosts: [p.address], draftProviders: state?.geoProviders });
        mergeGeoCache(data.results);
        renderSources();
        const geo = data.results?.[p.address.replace(/[\\[\\]]/g, '')] || null;
        openGeoModal(p.name || p.address, p.address, geo, idx);
    } catch (e) {
        toast('Geo lookup error: ' + e.message, 'error');
    } finally {
        btn.disabled = false; btn.innerHTML = prevHtml;
    }
};

window.autoFlagAllCustomServers = async () => {
    const list = state?.customServers || [];
    const targets = [];
    let skippedFlagged = 0;

    list.forEach((raw, idx) => {
        const trimmed = (raw || '').trim();
        if (!trimmed) return;
        const p = parseServerLink(trimmed);
        if (!p || !p.address) return;
        const curName = (p.name || '').trim();
        const cp = curName.codePointAt(0) || 0;
        if (cp >= 0x1F1E6 && cp <= 0x1F1FF) {
            skippedFlagged++;
            return;
        }
        targets.push({ idx, p, host: p.address.replace(/[\\[\\]]/g, '') });
    });

    if (!targets.length) {
        return toast(skippedFlagged ? 'All servers already have country flags!' : 'No valid custom servers to check', 'info');
    }

    const summary = targets.length + ' server(s) to check' + (skippedFlagged ? ' · ' + skippedFlagged + ' already flagged (will skip)' : '');
    const ok = await confirmDelete('Auto Flag Custom Servers', 'Detect countries via your GeoIP providers and prepend flag emojis to servers without one?', summary, 'Auto Flag', 'primary');
    if (!ok) return;

    const btn = document.getElementById('btn-flag-all-custom');
    const prevText = btn.textContent;
    btn.disabled = true;
    const uniqueHosts = [...new Set(targets.map(t => t.host))];
    const geoAll = {};

    try {
        for (let i = 0; i < uniqueHosts.length; i += 15) {
            btn.textContent = 'Flagging ' + Math.min(i + 15, uniqueHosts.length) + '/' + uniqueHosts.length + '...';
            const data = await api.json('/geo-lookup', { hosts: uniqueHosts.slice(i, i + 15), draftProviders: state?.geoProviders });
            Object.assign(geoAll, data.results || {});
        }

        let updated = 0, failed = 0;
        targets.forEach(({ idx, p, host }) => {
            const geo = geoAll[host];
            if (geo?.flag) {
                const base = (p.name || '').trim();
                p.name = geo.flag + (base ? ' ' + base : '');
                state.customServers[idx] = composeServerLink({ ...p, tls: !!p.tls });
                updated++;
            } else {
                failed++;
            }
        });

        if (updated > 0) {
            markDirty(true);
            renderSources();
        }
        mergeGeoCache(geoAll);
        if (updated === 0 && Object.keys(geoAll).length) renderSources();
        const parts = ['Added flags to ' + updated + ' server(s)'];
        if (skippedFlagged) parts.push(skippedFlagged + ' already flagged');
        if (failed) parts.push(failed + ' unresolved');
        toast(parts.join(' · '), updated ? 'success' : 'info');
    } catch (e) {
        toast('Auto Flag error: ' + e.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = prevText;
    }
};

window.openServerModal = (idx) => {
    const raw = (state.customServers[idx] || '').trim();
    if (!raw) return toast('Paste a VMess/VLESS/Trojan WS link first, or use Add', 'error');
    const p = parseServerLink(raw);
    if (!p) return toast('Invalid link format', 'error');
    editingServerIdx = idx;
    document.getElementById('srv-protocol').value = p.protocol || 'vless';
    document.getElementById('srv-name').value = p.name || '';
    document.getElementById('srv-address').value = p.address || '';
    document.getElementById('srv-port').value = p.port || '';
    document.getElementById('srv-id').value = p.id || '';
    document.getElementById('srv-path').value = p.path || '';
    document.getElementById('srv-host').value = p.host || '';
    document.getElementById('srv-sni').value = p.sni || '';
    document.getElementById('srv-tls').checked = !!p.tls;
    const gInfo = document.getElementById('srv-geo-info');
    if (gInfo) { gInfo.textContent = ''; gInfo.classList.add('hidden'); }
    openModal('server-modal');
};

window.detectGeoInServerModal = async () => {
    const addr = document.getElementById('srv-address').value.trim();
    if (!addr) return toast('Enter Server Address first', 'error');
    const info = document.getElementById('srv-geo-info');
    await api.withBtn(document.getElementById('srv-geo-btn'), '...', async () => {
        try {
            const data = await api.json('/geo-lookup', { hosts: [addr], draftProviders: state?.geoProviders });
            mergeGeoCache(data.results);
            const geo = data.results?.[addr.replace(/[\\[\\]]/g, '')] || null;
            if (!geo?.countryCode) {
                info.textContent = 'Could not resolve country for ' + addr;
                info.classList.remove('hidden');
                return toast('Could not resolve country', 'info');
            }
            info.textContent = (geo.flag ? geo.flag + ' ' : '') + (geo.countryName || geo.countryCode) + ' (' + geo.countryCode + ')' + (geo.ip ? ' · IP: ' + geo.ip : '');
            info.classList.remove('hidden');
            if (geo.flag) {
                const nameInp = document.getElementById('srv-name'), cur = nameInp.value.trim(), cp = cur.codePointAt(0) || 0;
                const cleaned = (cp >= 0x1F1E6 && cp <= 0x1F1FF) ? cur.replace(/^[\\u{1F1E6}-\\u{1F1FF}]{2}\\s*/u, '') : cur;
                nameInp.value = geo.flag + (cleaned ? ' ' + cleaned : '');
                toast('Added ' + geo.flag + ' (' + (geo.countryName || geo.countryCode) + ')');
            }
        } catch (e) { toast('GeoIP error: ' + e.message, 'error'); }
    });
};

window.saveServerModal = () => {
    const o = {
        protocol: document.getElementById('srv-protocol').value,
        name: document.getElementById('srv-name').value.trim(),
        address: document.getElementById('srv-address').value.trim(),
        port: document.getElementById('srv-port').value.trim(),
        id: document.getElementById('srv-id').value.trim(),
        path: document.getElementById('srv-path').value.trim(),
        host: document.getElementById('srv-host').value.trim(),
        sni: document.getElementById('srv-sni').value.trim(),
        tls: document.getElementById('srv-tls').checked
    };
    if (!o.address || !o.port || !o.id) return toast('Address, Port, and UUID/Password are required', 'error');
    state.customServers[editingServerIdx] = composeServerLink(o);
    markDirty(true);
    renderSources();
    closeModal('server-modal');
};

window.togglePresetExpand = (kind) => {
    presetExpanded[kind] = !presetExpanded[kind];
    renderPresets();
};

function renderPresets() {
    renderPresetGroup('cs-presets-list', state.csPresets || [], 'cs');
    renderPresetGroup('fm-presets-list', state.fmPresets || [], 'fm');
}

function renderPresetGroup(containerId, list, kind) {
    const el = document.getElementById(containerId);
    const { showAll, visible: visibleList } = getCollapsibleSlice(kind === 'cs' ? 'btn-expand-cs' : 'btn-expand-fm', list, PRESET_PREVIEW_LIMIT, presetExpanded[kind]);

    if (!list.length) {
        el.innerHTML = '<div class="empty-state">No presets saved. Click <strong>+ New</strong> to create one.</div>';
        return;
    }

    el.innerHTML = '';
    visibleList.forEach((p, idx) => {
        const card = document.createElement('div');
        card.className = 'preset-item';
        let validBadge = '';
        if (kind === 'fm') {
            try { JSON.parse(p.value); validBadge = '<span class="badge badge-success">Valid JSON</span>'; }
            catch { validBadge = '<span class="badge badge-danger">Invalid JSON</span>'; }
        }
        card.innerHTML =
            '<div class="divider-row">' +
                '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0;">' +
                    '<strong class="preset-name"></strong>' + validBadge +
                '</div>' +
                '<div style="display:flex; gap:6px; flex-shrink:0;">' +
                    '<button class="btn btn-sm" type="button" onclick="copyText(state.' + (kind === 'cs' ? 'csPresets' : 'fmPresets') + '[' + idx + '].value)">Copy</button>' +
                    '<button class="btn btn-sm btn-primary" type="button" onclick="openPresetModal(\\'' + kind + '\\', ' + idx + ')">Edit</button>' +
                    '<button class="btn btn-sm btn-danger" type="button" onclick="deletePreset(\\'' + kind + '\\', ' + idx + ')">&#10005;</button>' +
                '</div>' +
            '</div>' +
            '<div class="preset-code mono"></div>';
        card.querySelector('.preset-name').textContent = p.name;
        card.querySelector('.preset-code').textContent = p.value;
        el.appendChild(card);
    });

    if (!showAll) appendExpandFooter(el, list.length - PRESET_PREVIEW_LIMIT, 'preset(s)', () => togglePresetExpand(kind));
}

window.openPresetModal = (kind, idx = -1) => {
    presetMode = kind;
    editingPresetIdx = idx;
    const isFm = kind === 'fm';
    document.getElementById('preset-modal-title').textContent = (idx === -1 ? 'New ' : 'Edit ') + (isFm ? 'Final Mask (fm)' : 'Cipher Suite (cs)');
    document.getElementById('pm-json-tools').classList.toggle('hidden', !isFm);

    if (idx === -1) {
        document.getElementById('pm-name').value = '';
        document.getElementById('pm-value').value = '';
    } else {
        const item = (isFm ? state.fmPresets : state.csPresets)[idx];
        document.getElementById('pm-name').value = item.name;
        document.getElementById('pm-value').value = item.value;
    }
    validateFmField();
    openModal('preset-modal');
};

function validateFmField() {
    if (presetMode !== 'fm') return;
    const badge = document.getElementById('pm-json-status');
    const val = document.getElementById('pm-value').value.trim();
    if (!val) { badge.className = 'badge badge-neutral'; badge.textContent = 'Empty'; return; }
    try { JSON.parse(val); badge.className = 'badge badge-success'; badge.textContent = 'Valid JSON'; }
    catch { badge.className = 'badge badge-danger'; badge.textContent = 'Invalid JSON'; }
}
document.getElementById('pm-value').addEventListener('input', validateFmField);

window.formatFmJson = (pretty) => {
    try {
        const obj = JSON.parse(document.getElementById('pm-value').value);
        document.getElementById('pm-value').value = pretty ? JSON.stringify(obj, null, 2) : JSON.stringify(obj);
        validateFmField();
    } catch {
        toast('Cannot format: invalid JSON syntax', 'error');
    }
};

window.savePresetModal = () => {
    const name = document.getElementById('pm-name').value.trim();
    let value = document.getElementById('pm-value').value.trim();
    if (!name || !value) return toast('Name and value are required', 'error');
    if (presetMode === 'fm') {
        try { value = JSON.stringify(JSON.parse(value)); }
        catch {
            if (!confirm('The Final Mask value is not valid JSON. Save anyway?')) return;
        }
    }
    const list = presetMode === 'fm' ? state.fmPresets : state.csPresets;
    if (editingPresetIdx === -1) {
        list.push({ id: presetMode + '_' + Math.random().toString(36).slice(2, 9), name, value });
        if (list.length > PRESET_PREVIEW_LIMIT) presetExpanded[presetMode] = true;
    } else {
        list[editingPresetIdx].name = name;
        list[editingPresetIdx].value = value;
    }
    markDirty(true);
    updateCounts();
    renderPresets();
    closeModal('preset-modal');
};

window.deletePreset = async (kind, idx) => {
    const list = kind === 'fm' ? state.fmPresets : state.csPresets;
    const item = list[idx];
    if (!item) return;
    const label = kind === 'fm' ? 'Delete Final Mask Preset' : 'Delete Cipher Suite Preset';
    const ok = await confirmDelete(label, 'Are you sure you want to delete this preset?', item.name);
    if (!ok) return;
    list.splice(idx, 1);
    markDirty(true);
    updateCounts();
    renderPresets();
};

function fillPresetSelects(csSelId, fmSelId, csVal, fmVal, noneCs = '-- None --', noneFm = '-- None --') {
    const csSel = document.getElementById(csSelId);
    const fmSel = document.getElementById(fmSelId);
    csSel.innerHTML = '<option value="">' + noneCs + '</option>';
    (state.csPresets || []).forEach(p => {
        const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; csSel.appendChild(o);
    });
    fmSel.innerHTML = '<option value="">' + noneFm + '</option>';
    (state.fmPresets || []).forEach(p => {
        const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; fmSel.appendChild(o);
    });
    csSel.value = csVal || '';
    fmSel.value = fmVal || '';
}

function populatePresetSelects(csId, fmId) {
    fillPresetSelects('sm-fnfCsId', 'sm-fnfFmId', csId, fmId, '-- None (omit cs) --', '-- None (omit fm) --');
}

function syncPoolOverrideVisibility(prefix) {
    const customIp = document.getElementById(prefix + '-ipPoolMode').value === 'custom';
    document.getElementById(prefix + '-custom-ip-wrap').classList.toggle('hidden', !customIp);
    document.getElementById(prefix + '-copy-global-ip').classList.toggle('hidden', !customIp);
    document.getElementById(prefix + '-expand-ip').classList.toggle('hidden', !customIp);

    const customDom = document.getElementById(prefix + '-domainsMode').value === 'custom';
    document.getElementById(prefix + '-custom-domains-wrap').classList.toggle('hidden', !customDom);
    document.getElementById(prefix + '-copy-global-domains').classList.toggle('hidden', !customDom);

    const customPorts = document.getElementById(prefix + '-portsMode').value === 'custom';
    document.getElementById(prefix + '-custom-ports-wrap').classList.toggle('hidden', !customPorts);

    [prefix + '-customIpList', prefix + '-customDomainsWorker', prefix + '-customDomainsPages'].forEach(id => {
        resizeSubPoolBox(id);
        updatePoolDedupeBadge(id);
    });
    return { customIp, customDom, customPorts };
}

function bindPoolOverrideEvents(prefix, onChange) {
    [prefix + '-ipPoolMode', prefix + '-domainsMode'].forEach(id => {
        document.getElementById(id).addEventListener('change', onChange);
    });
    document.getElementById(prefix + '-portsMode').addEventListener('change', () => {
        if (document.getElementById(prefix + '-portsMode').value === 'custom') {
            const hasTls = document.querySelectorAll('#' + prefix + '-customPortsTLS input:checked').length > 0;
            const hasNoTls = document.querySelectorAll('#' + prefix + '-customPortsNoTLS input:checked').length > 0;
            if (!hasTls && !hasNoTls) {
                syncNetworkAndSettingsToState();
                renderPortCheckboxes(prefix + '-customPortsTLS', ALL_TLS_PORTS, state.portListTLS || []);
                renderPortCheckboxes(prefix + '-customPortsNoTLS', ALL_NOTLS_PORTS, state.portListNoTLS || []);
            }
        }
        onChange();
    });
    [prefix + '-customIpList', prefix + '-customDomainsWorker', prefix + '-customDomainsPages'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            resizeSubPoolBox(id);
            updatePoolDedupeBadge(id);
        });
    });
}

function syncSubModalVisibility() {
    const method = document.querySelector('input[name="sm-fragmentMode"]:checked')?.value || 'none';
    document.querySelectorAll('#sm-method-grid .method-card').forEach(c => {
        c.classList.toggle('selected', c.querySelector('input').checked);
    });
    document.getElementById('sm-frag-delay-wrap').classList.toggle('hidden', method !== 'tls_fragment');
    document.getElementById('sm-fnf-wrap').classList.toggle('hidden', method !== 'fnf');
    const smDmVal = readDialModeInputs('sm-dialModeSelect', 'sm-dialMode');
    const smDmV6Val = readDialModeInputs('sm-dialModeV6Select', 'sm-dialModeV6');
    document.getElementById('sm-dialMode').classList.toggle('hidden', document.getElementById('sm-dialModeSelect').value !== '__custom__');
    document.getElementById('sm-dialModeV6').classList.toggle('hidden', document.getElementById('sm-dialModeV6Select').value !== '__custom__');
    const dmWarn = (/^decoy222/i.test(smDmVal) || /^decoy222/i.test(smDmV6Val)) && method === 'fnf' && !!document.getElementById('sm-fnfFmId').value;
    document.getElementById('sm-dialmode-fm-warn').classList.toggle('hidden', !dmWarn);

    const coreSel = document.getElementById('sm-coreType');
    const lockHint = document.getElementById('sm-core-lock-hint');
    const sbOption = coreSel.querySelector('option[value="singbox"]');
    coreSel.disabled = false;
    if (method === 'fnf') {
        if (coreSel.value === 'singbox') coreSel.value = 'xray';
        if (sbOption) sbOption.disabled = true;
        lockHint.classList.remove('hidden');
    } else {
        if (sbOption) sbOption.disabled = false;
        lockHint.classList.add('hidden');
    }

    const isAuto = coreSel.value === 'auto';
    document.getElementById('sm-auto-opts-wrap').classList.toggle('hidden', !isAuto);
    const sbFullWrap = document.getElementById('sm-sb-full-wrap');
    sbFullWrap.classList.toggle('hidden', coreSel.value === 'xray');
    sbFullWrap.classList.toggle('span-full', coreSel.value === 'singbox');
    document.getElementById('sm-outputFormat').closest('.field').classList.toggle('hidden', isAuto);
    document.getElementById('sm-ech-sb-wrap').classList.toggle('hidden', coreSel.value === 'xray');
    document.getElementById('sm-fpCustom').classList.toggle('hidden', document.getElementById('sm-fpMode').value !== 'custom');
    document.getElementById('sm-alpnCustom').classList.toggle('hidden', document.getElementById('sm-alpnMode').value !== 'custom');
    document.getElementById('sm-earlyDataLength').classList.toggle('hidden', document.getElementById('sm-earlyDataLengthMode').value !== 'custom');
    document.getElementById('sm-earlyDataName').classList.toggle('hidden', document.getElementById('sm-earlyDataNameMode').value !== 'custom');
    document.getElementById('sm-custom-header-wrap').classList.toggle('hidden', document.getElementById('sm-headersMode').value !== 'custom');

    const directDom = document.getElementById('sm-domainsMode').value === 'direct';
    syncTransportChecks('sm-allowedTransports', directDom);
    const directIp = document.getElementById('sm-ipPoolMode').value === 'direct';
    const showTokenPick = !directDom && document.getElementById('sm-proxyAuthMode').value === 'token';
    document.getElementById('sm-proxy-auth-row').classList.toggle('hidden', directDom);
    document.getElementById('sm-proxy-token-wrap').classList.toggle('hidden', !showTokenPick);
    document.getElementById('sm-proxy-mode-field').classList.toggle('span-full', !showTokenPick);
    document.getElementById('sm-genmodes-wrap').classList.toggle('hidden', directIp && directDom);
    syncPoolOverrideVisibility('sm');
    document.getElementById('sm-custom-pick-wrap').classList.toggle('hidden', !document.getElementById('sm-includeCustom').checked);
    document.getElementById('sm-sublink-pick-wrap').classList.toggle('hidden', !document.getElementById('sm-includeSubLinks').checked);
    updateSmSelectionLabels();
}

let smSelectionDraft = { customMode: 'all', selectedCustom: [], subMode: 'all', selectedSubs: [] };
let spKind = '';

function updateSmSelectionLabels() {
    const cAll = (state?.customServers || []).map(x => x.trim()).filter(Boolean);
    const cSel = smSelectionDraft.customMode === 'selected'
        ? cAll.filter(x => smSelectionDraft.selectedCustom.includes(x)).length
        : cAll.length;
    const cLbl = document.getElementById('sm-custom-pick-label');
    cLbl.textContent = smSelectionDraft.customMode === 'selected' ? (cSel + ' / ' + cAll.length) : ('All (' + cAll.length + ')');
    cLbl.className = 'badge ' + (smSelectionDraft.customMode === 'selected' ? 'badge-primary' : 'badge-neutral');

    const sAll = (state?.defaultSublink || []).map(x => x.trim()).filter(Boolean);
    const sSel = smSelectionDraft.subMode === 'selected'
        ? sAll.filter(x => smSelectionDraft.selectedSubs.includes(x)).length
        : sAll.length;
    const sLbl = document.getElementById('sm-sublink-pick-label');
    sLbl.textContent = smSelectionDraft.subMode === 'selected' ? (sSel + ' / ' + sAll.length) : ('All (' + sAll.length + ')');
    sLbl.className = 'badge ' + (smSelectionDraft.subMode === 'selected' ? 'badge-primary' : 'badge-neutral');
}

function syncSourcePickerCount() {
    const boxes = Array.from(document.querySelectorAll('#sp-list input[type="checkbox"]'));
    const checked = boxes.filter(b => b.checked).length;
    document.getElementById('sp-count').textContent = checked + ' / ' + boxes.length;
}

window.toggleAllSourcePicker = (checked) => {
    document.querySelectorAll('#sp-list input[type="checkbox"]').forEach(b => {
        if (!b.closest('.dedupe-occ').classList.contains('hidden')) b.checked = checked;
    });
    syncSourcePickerCount();
};

document.getElementById('sp-search').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#sp-list .dedupe-occ').forEach(row => {
        row.classList.toggle('hidden', !!q && !row.dataset.search.includes(q));
    });
});

window.openSourcePicker = (kind) => {
    spKind = kind;
    const isCustom = kind === 'custom';
    const allItems = (isCustom ? (state.customServers || []) : (state.defaultSublink || [])).map(x => x.trim()).filter(Boolean);
    if (!allItems.length) return toast(isCustom ? 'No custom servers added in Sources tab yet' : 'No external sub links added in Sources tab yet', 'info');

    document.getElementById('sp-title').textContent = isCustom ? 'Select Custom Servers' : 'Select External Sub Links';
    document.getElementById('sp-subtitle').textContent = 'Choose which entries to include in this subscription';
    document.getElementById('sp-search').value = '';

    const isSelectedMode = isCustom ? smSelectionDraft.customMode === 'selected' : smSelectionDraft.subMode === 'selected';
    const selSet = new Set(isCustom ? smSelectionDraft.selectedCustom : smSelectionDraft.selectedSubs);

    const listEl = document.getElementById('sp-list');
    listEl.innerHTML = '';
    allItems.forEach((raw, idx) => {
        let labelHtml = '';
        let searchText = raw;
        if (isCustom) {
            let label = raw;
            const p = parseServerLink(raw);
            if (p) label = (p.protocol ? p.protocol.toUpperCase() + ' · ' : '') + (p.name || p.host || p.address || raw) + (p.host && p.name ? ' (' + p.host + ')' : '');
            searchText = label + ' ' + raw;
            labelHtml = '<span class="mono" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">#' + (idx + 1) + ' · ' + escapeHtml(label) + '</span>';
        } else {
            const slName = (state.sublinkNames || {})[raw] || '';
            searchText = slName + ' ' + raw;
            labelHtml = slName
                ? '<div style="min-width:0; overflow:hidden;"><div style="font-weight:700; color:var(--text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">#' + (idx + 1) + ' · ' + escapeHtml(slName) + '</div><div class="mono" style="font-size:11px; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + escapeHtml(raw) + '</div></div>'
                : '<span class="mono" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">#' + (idx + 1) + ' · ' + escapeHtml(raw) + '</span>';
        }
        const checked = !isSelectedMode || selSet.has(raw);
        const row = document.createElement('label');
        row.className = 'dedupe-occ';
        row.dataset.search = searchText.toLowerCase();
        row.innerHTML =
            '<div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">' +
                '<input type="checkbox" ' + (checked ? 'checked' : '') + '>' +
                labelHtml +
            '</div>';
        const cb = row.querySelector('input');
        cb.dataset.raw = raw;
        cb.addEventListener('change', syncSourcePickerCount);
        listEl.appendChild(row);
    });
    syncSourcePickerCount();
    openModal('source-picker-modal');
};

window.applySourcePicker = () => {
    const boxes = Array.from(document.querySelectorAll('#sp-list input[type="checkbox"]'));
    const checkedVals = boxes.filter(b => b.checked).map(b => b.dataset.raw);
    const allChecked = checkedVals.length === boxes.length;
    if (spKind === 'custom') {
        smSelectionDraft.customMode = allChecked ? 'all' : 'selected';
        smSelectionDraft.selectedCustom = allChecked ? [] : checkedVals;
    } else {
        smSelectionDraft.subMode = allChecked ? 'all' : 'selected';
        smSelectionDraft.selectedSubs = allChecked ? [] : checkedVals;
    }
    updateSmSelectionLabels();
    closeModal('source-picker-modal');
};

function resizeSubPoolBox(id) {
    const tx = document.getElementById(id);
    if (!tx || tx.offsetParent === null) return;
    tx.style.height = 'auto';
    const sh = tx.scrollHeight + 4;
    tx.style.height = (tx.classList.contains('expanded') ? Math.max(108, sh) : Math.min(240, Math.max(108, sh))) + 'px';
}

window.toggleSubPoolExpand = (id, btn) => {
    const tx = document.getElementById(id);
    const expanded = tx.classList.toggle('expanded');
    btn.textContent = expanded ? 'Collapse' : 'Expand';
    resizeSubPoolBox(id);
};

window.copyGlobalPoolToSub = (kind, prefix = 'sm') => {
    syncNetworkAndSettingsToState();
    if (kind === 'ip') {
        document.getElementById(prefix + '-customIpList').value = (state.ipList || []).join(', ');
        resizeSubPoolBox(prefix + '-customIpList');
        updatePoolDedupeBadge(prefix + '-customIpList');
    } else if (kind === 'domains') {
        document.getElementById(prefix + '-customDomainsWorker').value = (state.domainsWorker || []).join(', ');
        document.getElementById(prefix + '-customDomainsPages').value = (state.domainsPages || []).join(', ');
        resizeSubPoolBox(prefix + '-customDomainsWorker');
        resizeSubPoolBox(prefix + '-customDomainsPages');
        updatePoolDedupeBadge(prefix + '-customDomainsWorker');
        updatePoolDedupeBadge(prefix + '-customDomainsPages');
    }
    toast('Copied global pool values');
};

function renderPortCheckboxes(containerId, ports, selected, onChange) {
    const box = document.getElementById(containerId);
    box.innerHTML = '';
    ports.forEach(p => {
        const lbl = document.createElement('label');
        lbl.className = 'check-pill';
        lbl.innerHTML = '<input type="checkbox" value="' + p + '" ' + (selected.includes(p) ? 'checked' : '') + '> <span>' + p + '</span>';
        if (onChange) lbl.querySelector('input').addEventListener('change', onChange);
        box.appendChild(lbl);
    });
}

function renderSubPortChecks(selectedTls, selectedNoTls) {
    renderPortCheckboxes('sm-customPortsTLS', ALL_TLS_PORTS, selectedTls);
    renderPortCheckboxes('sm-customPortsNoTLS', ALL_NOTLS_PORTS, selectedNoTls);
}

document.querySelectorAll('input[name="sm-fragmentMode"]').forEach(r => r.addEventListener('change', () => {
    if (r.value === 'fnf' && r.checked) {
        const fp = document.getElementById('sm-fpMode');
        if (fp.value === 'random_list') fp.value = 'unsafe';
    }
    syncSubModalVisibility();
}));
document.getElementById('sm-coreType').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-dialModeSelect').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-dialMode').addEventListener('input', syncSubModalVisibility);
document.getElementById('sm-dialModeV6Select').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-dialModeV6').addEventListener('input', syncSubModalVisibility);
document.getElementById('sm-fnfFmId').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-fpMode').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-alpnMode').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-earlyDataLengthMode').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-earlyDataNameMode').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-headersMode').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-includeCustom').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-includeSubLinks').addEventListener('change', syncSubModalVisibility);
document.getElementById('sm-proxyAuthMode').addEventListener('change', syncSubModalVisibility);
document.getElementById('tm-expiresPreset').addEventListener('change', () => applyExpiryPreset('tm-expiresPreset', 'tm-expiresAt'));
bindPoolOverrideEvents('sm', syncSubModalVisibility);

document.getElementById('sm-echPreset').addEventListener('change', (e) => {
    const v = e.target.value;
    const dom = document.getElementById('sm-echConfig');
    const dns = document.getElementById('sm-echDns');
    if (v === 'cf_udp') { dom.value = 'crypto.cloudflare.com'; dns.value = 'udp://1.1.1.1'; }
    else if (v === 'cf_doh') { dom.value = 'cloudflare-ech.com'; dns.value = 'https://1.1.1.1/dns-query'; }
    else if (v === 'cf_dot') { dom.value = 'crypto.cloudflare.com'; dns.value = 'tls://1.1.1.1'; }
    else if (v === 'cf_google_udp') { dom.value = 'cloudflare-ech.com'; dns.value = 'udp://8.8.8.8'; }
    else if (v === 'cf_h3') { dom.value = 'cloudflare-ech.com'; dns.value = 'h3://1.1.1.1/dns-query'; }
    else if (v === 'clear') { dom.value = ''; dns.value = ''; }
});

const SUB_VAL_DEFAULTS = {
    name: '', path: '/sub', coreType: 'singbox', outputFormat: 'plain',
    extraServers: '', fragmentFallbackDelay: '450ms', fnfCsId: '', fnfFmId: '',
    dialMode: '',
    dialModeV6: '',
    echConfig: '', echDns: '', echSingboxMode: 'modern',
    fpMode: 'random_list', fpCustom: '', alpnMode: 'random_list', alpnCustom: '',
    packetEncoding: 'xudp', earlyDataLength: '', earlyDataName: '',
    headerKey: '', headerValue: '', ipPoolMode: 'global', domainsMode: 'global', portsMode: 'global',
    proxyAuthMode: 'inherit', proxyTokenId: '', profileWebPageUrl: '', supportUrl: '', subPrefixMode: 'index',
    allowInsecure: 'true', headersMode: 'random', autoFallback: 'xray_plain', autoDualCore: 'xray', singboxFullMode: 'auto'
};
const SUB_BOOL_MAP = [
    ['enabled', 'enabled'], ['includeCustom', 'includeCustomServers'], ['dedupeServers', 'dedupeServers'],
    ['includeSubLinks', 'includeSubLinks'], ['randomizeSniPrefix', 'randomizeSniPrefix'], ['echKeepOriginal', 'echKeepOriginal']
];
const SUB_POOL_KEYS = ['customIpList', 'customDomainsWorker', 'customDomainsPages'];

window.openSubModal = (idx = -1) => {
    editingSubIdx = idx;
    const isNew = idx === -1;
    document.getElementById('sub-modal-title').textContent = isNew ? 'Create Subscription' : 'Edit Subscription';
    const sub = isNew ? {
        ...SUB_VAL_DEFAULTS,
        id: 'sub_' + Math.random().toString(36).slice(2, 9),
        name: 'New Subscription',
        path: '/sub-' + ((state.subscriptions || []).length + 1),
        enabled: true, includeCustomServers: true, includeSubLinks: true,
        genModes: ['ip_tls'],
        fnfCsId: (state.csPresets?.[0]?.id || ''),
        fnfFmId: (state.fmPresets?.[0]?.id || ''),
        allowInsecure: true, randomizeSniPrefix: true, randomizeHeaders: true,
        customIpList: [], customDomainsWorker: [], customDomainsPages: [],
        customPortsTLS: [], customPortsNoTLS: []
    } : state.subscriptions[idx];

    populatePresetSelects(sub.fnfCsId, sub.fnfFmId);
    populateTokenSelects(sub.proxyTokenId || '', null);
    syncEditTokenButtons();
    Object.keys(SUB_VAL_DEFAULTS).forEach(k => {
        const el = document.getElementById('sm-' + k);
        if (el) el.value = (sub[k] !== undefined && sub[k] !== null && sub[k] !== '') ? sub[k] : SUB_VAL_DEFAULTS[k];
    });
    SUB_BOOL_MAP.forEach(([domKey, prop]) => {
        document.getElementById('sm-' + domKey).checked = sub[prop] !== false;
    });
    SUB_POOL_KEYS.forEach(k => {
        document.getElementById('sm-' + k).value = (sub[k] || []).join(', ');
    });
    document.querySelectorAll('#sm-genModes input').forEach(c => { c.checked = (sub.genModes || []).includes(c.value); });
    const trList = Array.isArray(sub.allowedTransports) && sub.allowedTransports.length ? sub.allowedTransports : ['ws'];
    document.querySelectorAll('#sm-allowedTransports input').forEach(c => { c.checked = trList.includes(c.value); });
    document.getElementById('sm-allowInsecure').value = sub.allowInsecure === 'original' ? 'original' : (sub.allowInsecure === false ? 'false' : 'true');
    document.getElementById('sm-headersMode').value = sub.headersMode || (sub.randomizeHeaders !== false ? 'random' : (sub.headerKey ? 'custom' : 'none'));
    const loadEdMode = (modeId, valId, rawVal) => {
        const v = cleanStr(rawVal);
        const low = v.toLowerCase();
        const mode = (!v || low === 'none') ? 'none' : (low === 'original' ? 'original' : 'custom');
        document.getElementById(modeId).value = mode;
        document.getElementById(valId).value = mode === 'custom' ? v : '';
    };
    loadEdMode('sm-earlyDataLengthMode', 'sm-earlyDataLength', sub.earlyDataLength);
    loadEdMode('sm-earlyDataNameMode', 'sm-earlyDataName', sub.earlyDataName);
    loadDialModeInputs('sm-dialModeSelect', 'sm-dialMode', sub.dialMode);
    loadDialModeInputs('sm-dialModeV6Select', 'sm-dialModeV6', sub.dialModeV6, true);
    const fragRadio = document.querySelector('input[name="sm-fragmentMode"][value="' + (sub.fragmentMode || 'none') + '"]');
    if (fragRadio) fragRadio.checked = true;
    document.getElementById('sm-echPreset').value = '';
    renderSubPortChecks(sub.customPortsTLS || [], sub.customPortsNoTLS || []);
    smSelectionDraft = {
        customMode: sub.customServerMode === 'selected' ? 'selected' : 'all',
        selectedCustom: [...(sub.selectedCustomServers || [])],
        subMode: sub.subLinksMode === 'selected' ? 'selected' : 'all',
        selectedSubs: [...(sub.selectedSubLinks || [])]
    };
    ['sm-customIpList', 'sm-customDomainsWorker', 'sm-customDomainsPages'].forEach(id => document.getElementById(id).classList.remove('expanded'));
    ['sm-expand-ip', 'sm-expand-worker', 'sm-expand-pages'].forEach(id => { document.getElementById(id).textContent = 'Expand'; });

    syncSubModalVisibility();
    openModal('sub-modal');
    switchSubModalTab('general');
};

function collectSubFromModal() {
    const out = {
        id: editingSubIdx >= 0 ? state.subscriptions[editingSubIdx].id : ('sub_' + Math.random().toString(36).slice(2, 9)),
        genModes: Array.from(document.querySelectorAll('#sm-genModes input:checked')).map(c => c.value),
        allowedTransports: Array.from(document.querySelectorAll('#sm-allowedTransports input:checked')).map(c => c.value),
        fragmentMode: document.querySelector('input[name="sm-fragmentMode"]:checked')?.value || 'none',
        customPortsTLS: Array.from(document.querySelectorAll('#sm-customPortsTLS input:checked')).map(c => parseInt(c.value, 10)),
        customPortsNoTLS: Array.from(document.querySelectorAll('#sm-customPortsNoTLS input:checked')).map(c => parseInt(c.value, 10))
    };
    out.customServerMode = smSelectionDraft.customMode;
    out.selectedCustomServers = smSelectionDraft.customMode === 'selected' ? [...smSelectionDraft.selectedCustom] : [];
    out.subLinksMode = smSelectionDraft.subMode;
    out.selectedSubLinks = smSelectionDraft.subMode === 'selected' ? [...smSelectionDraft.selectedSubs] : [];
    Object.keys(SUB_VAL_DEFAULTS).forEach(k => {
        const raw = document.getElementById('sm-' + k).value;
        out[k] = k === 'extraServers' ? raw : raw.trim();
    });
    if (!out.name) out.name = 'Untitled Subscription';
    if (!out.path.startsWith('/')) out.path = '/' + out.path;
    if (out.path.length > 1) out.path = out.path.replace(/\\/+$/, '');
    if (out.fragmentMode === 'fnf' && out.coreType !== 'auto') out.coreType = 'xray';
    if (!out.fragmentFallbackDelay) out.fragmentFallbackDelay = '450ms';
    SUB_BOOL_MAP.forEach(([domKey, prop]) => {
        out[prop] = document.getElementById('sm-' + domKey).checked;
    });
    const rawIns = document.getElementById('sm-allowInsecure').value;
    out.allowInsecure = rawIns === 'original' ? 'original' : (rawIns === 'true');
    out.randomizeHeaders = out.headersMode === 'random';
    const readEdVal = (modeId, valId) => {
        const m = document.getElementById(modeId).value;
        return m === 'none' ? '' : (m === 'original' ? 'original' : document.getElementById(valId).value.trim());
    };
    out.earlyDataLength = readEdVal('sm-earlyDataLengthMode', 'sm-earlyDataLength');
    out.earlyDataName = readEdVal('sm-earlyDataNameMode', 'sm-earlyDataName');
    out.dialMode = readDialModeInputs('sm-dialModeSelect', 'sm-dialMode');
    out.dialModeV6 = readDialModeInputs('sm-dialModeV6Select', 'sm-dialModeV6');
    if (!out.allowedTransports.length) out.allowedTransports = ['ws'];
    SUB_POOL_KEYS.forEach(k => {
        out[k] = splitPoolEntries(document.getElementById('sm-' + k).value);
    });
    return out;
}

window.saveSubModal = () => {
    const sub = collectSubFromModal();
    if (sub.ipPoolMode !== 'direct' && !sub.genModes.length && !sub.extraServers.trim()) {
        return toast('Select at least one generation mode or add extra servers', 'error');
    }
    if (sub.portsMode === 'custom' && !sub.customPortsTLS.length && !sub.customPortsNoTLS.length) {
        return toast('Select at least one TLS or No-TLS port in Custom Ports', 'error');
    }
    if (sub.domainsMode !== 'direct' && sub.proxyAuthMode === 'token' && !sub.proxyTokenId) {
        return toast('Select or create a Managed Token', 'error');
    }
    const adminP = document.getElementById('cfg-adminPath').value.trim();
    if (sub.path === adminP) return toast('Subscription path cannot match Admin Path', 'error');

    const dup = state.subscriptions.findIndex((s, i) => i !== editingSubIdx && s.path === sub.path);
    if (dup !== -1) toast('Warning: another profile also uses path ' + sub.path, 'info');

    if (editingSubIdx === -1) state.subscriptions.push(sub);
    else state.subscriptions[editingSubIdx] = sub;

    markDirty(true);
    updateCounts();
    renderSubscriptions();
    closeModal('sub-modal');
};

document.getElementById('btn-new-sub').onclick = () => openSubModal(-1);

function syncNetworkAndSettingsToState() {
    commitIpPoolTextareaToState();
    state.domainsWorker = splitPoolEntries(document.getElementById('cfg-domainsWorker').value);
    state.domainsPages = splitPoolEntries(document.getElementById('cfg-domainsPages').value);
    state.alpnList = document.getElementById('cfg-alpnList').value.split(';').map(x => x.trim()).filter(Boolean);
    state.fpList = document.getElementById('cfg-fpList').value.split(',').map(x => x.trim()).filter(Boolean);
    state.portListTLS = Array.from(document.querySelectorAll('#tls-ports-grid input:checked')).map(c => parseInt(c.value, 10));
    state.portListNoTLS = Array.from(document.querySelectorAll('#notls-ports-grid input:checked')).map(c => parseInt(c.value, 10));
    state.telegramAllowedChatIds = splitPoolEntries(document.getElementById('cfg-telegramAllowedChatIds').value);
    CFG_STR_FIELDS.forEach(([k, domId, def]) => { state[k] = document.getElementById(domId).value.trim() || def; });
    state.defaultSublinkSpoof = readSpoofInputs('cfg-defaultSublinkSpoofSelect', 'cfg-defaultSublinkSpoofCustom');
    CFG_BOOL_FIELDS.forEach(([k, domId]) => { state[k] = document.getElementById(domId).checked; });

    renderIpPoolTextarea();
    document.getElementById('cfg-domainsWorker').value = state.domainsWorker.join(poolDisplayMode['cfg-domainsWorker'] === 'lines' ? '\\n' : ', ');
    document.getElementById('cfg-domainsPages').value = state.domainsPages.join(poolDisplayMode['cfg-domainsPages'] === 'lines' ? '\\n' : ', ');
    ['cfg-domainsWorker', 'cfg-domainsPages'].forEach(refreshExpandedHeight);
}

let pvTargetSub = null;
document.getElementById('pv-sim-ua').addEventListener('change', () => {
    if (pvTargetSub) runPreview(pvTargetSub, false);
});

async function runPreview(sub, open = true) {
    pvTargetSub = sub;
    syncNetworkAndSettingsToState();
    const isAuto = sub.coreType === 'auto';
    document.getElementById('pv-ua-bar').classList.toggle('hidden', !isAuto);
    document.getElementById('pv-title').textContent = 'Preview: ' + sub.name + ' (' + sub.path + ')';
    document.getElementById('pv-meta').textContent = 'Generating live output...';
    document.getElementById('pv-output').value = '';
    document.getElementById('pv-decoded-wrap').classList.add('hidden');
    if (open) openModal('preview-modal');

    try {
        const previewUa = isAuto ? document.getElementById('pv-sim-ua').value : '';
        const data = await api.json('/preview', { subscription: sub, draftConfig: state, previewUa });
        const effCore = data.effectiveCore || sub.coreType;
        const effFmt = data.outputFormat || sub.outputFormat;
        const extra = (data.isSingboxFull ? ' (Full Profile)' : '') + (data.clientLabel && isAuto ? (' · ' + data.clientLabel) : '');
        document.getElementById('pv-meta').textContent = 'Generated ' + data.count + ' node(s) · ' + (effCore === 'xray' ? 'Xray' : 'Sing-box') + ' · ' + effFmt + extra;
        document.getElementById('pv-output').value = data.output || '(empty output)';
        if (effFmt === 'base64') {
            document.getElementById('pv-decoded').value = data.plainText || '';
            document.getElementById('pv-decoded-wrap').classList.remove('hidden');
        }
    } catch (e) {
        document.getElementById('pv-meta').textContent = 'Error';
        document.getElementById('pv-output').value = e.message;
    }
}

window.previewSubscription = (idx) => runPreview(state.subscriptions[idx]);
window.previewFromEditor = () => runPreview(collectSubFromModal());

function renderNetworkAndSettings() {
    renderIpPoolTextarea();
    document.getElementById('cfg-domainsWorker').value = (state.domainsWorker || []).join(poolDisplayMode['cfg-domainsWorker'] === 'lines' ? '\\n' : ', ');
    document.getElementById('cfg-domainsPages').value = (state.domainsPages || []).join(poolDisplayMode['cfg-domainsPages'] === 'lines' ? '\\n' : ', ');
    document.getElementById('cfg-alpnList').value = (state.alpnList || []).join('; ');
    document.getElementById('cfg-fpList').value = (state.fpList || []).join(', ');
    document.getElementById('cfg-telegramAllowedChatIds').value = (state.telegramAllowedChatIds || []).join(', ');
    loadSpoofInputs('cfg-defaultSublinkSpoofSelect', 'cfg-defaultSublinkSpoofCustom', state.defaultSublinkSpoof || '');
    CFG_STR_FIELDS.forEach(([k, domId, def]) => { document.getElementById(domId).value = state[k] || def; });
    CFG_BOOL_FIELDS.forEach(([k, domId, def]) => { document.getElementById(domId).checked = state[k] !== undefined ? !!state[k] : def; });

    renderPortCheckboxes('tls-ports-grid', ALL_TLS_PORTS, state.portListTLS || [], () => markDirty(true));
    renderPortCheckboxes('notls-ports-grid', ALL_NOTLS_PORTS, state.portListNoTLS || [], () => markDirty(true));
    ['cfg-domainsWorker', 'cfg-domainsPages'].forEach(refreshExpandedHeight);
    renderPoolChips();
    ['cfg-ipList', 'cfg-domainsWorker', 'cfg-domainsPages'].forEach(updatePoolDedupeBadge);
}

const COMMON_ALPN_OPTIONS = ['http/1.1', 'h2', 'h3'];
const COMMON_FP_OPTIONS = ['chrome', 'firefox', 'safari', 'edge', 'ios', 'android', 'random'];

function renderPoolChips() {
    const groups = [
        ['cfg-alpnList', 'alpn-chips', ';', COMMON_ALPN_OPTIONS],
        ['cfg-fpList', 'fp-chips', ',', COMMON_FP_OPTIONS]
    ];
    groups.forEach(([inputId, boxId, sep, options]) => {
        const cur = document.getElementById(inputId).value.split(sep).map(x => x.trim().toLowerCase()).filter(Boolean);
        const box = document.getElementById(boxId);
        box.innerHTML = '';
        options.forEach(opt => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'chip-btn mono' + (cur.includes(opt.toLowerCase()) ? ' active' : '');
            b.textContent = opt;
            b.onclick = () => togglePoolChip(inputId, sep, opt);
            box.appendChild(b);
        });
    });
}

function togglePoolChip(inputId, sep, val) {
    const inp = document.getElementById(inputId);
    const list = inp.value.split(sep).map(x => x.trim()).filter(Boolean);
    const idx = list.findIndex(x => x.toLowerCase() === val.toLowerCase());
    if (idx !== -1) list.splice(idx, 1);
    else list.push(val);
    inp.value = list.join(sep === ';' ? '; ' : ', ');
    markDirty(true);
    renderPoolChips();
}

document.getElementById('cfg-enableProxyAuth').addEventListener('change', (e) => {
    state.enableProxyAuth = e.target.checked;
    if (e.target.checked) {
        if (!Array.isArray(state.proxyTokens)) state.proxyTokens = [];
        if (!state.proxyTokens.length) {
            const def = { id: '__global__', name: 'Default Global Token', token: generateSecureToken(22), enabled: true, expiresAt: 0, maxIps: 0, note: 'Default token', createdAt: new Date().toISOString() };
            state.proxyTokens.unshift(def);
            state.defaultProxyTokenId = def.id;
            toast('Created "Default Global Token" in Proxy Token Manager', 'info');
        } else if (!state.defaultProxyTokenId) {
            state.defaultProxyTokenId = state.proxyTokens[0].id;
        }
        renderTokens();
    }
    markDirty(true);
    updateCounts();
    renderSubscriptions();
});
document.getElementById('cfg-telegramEnabled').addEventListener('change', (e) => {
    if (e.target.checked && !document.getElementById('cfg-telegramWebhookSecret').value.trim()) {
        document.getElementById('cfg-telegramWebhookSecret').value = generateSecureToken(24);
    }
    markDirty(true);
});
document.getElementById('cfg-telegramMiniAppAutoLogin').addEventListener('change', () => markDirty(true));

window.toggleTgTokenVisibility = () => {
    const inp = document.getElementById('cfg-telegramBotToken');
    const btn = document.getElementById('tg-token-eye');
    const isPwd = inp.type === 'password';
    inp.type = isPwd ? 'text' : 'password';
    btn.textContent = isPwd ? 'Hide' : 'Show';
};

window.rotateTgSecret = () => {
    document.getElementById('cfg-telegramWebhookSecret').value = generateSecureToken(24);
    markDirty(true);
    toast('Webhook secret rotated — click "Save & Set Webhook" to apply');
};

window.runTelegramAction = async (action) => {
    const token = document.getElementById('cfg-telegramBotToken').value.trim();
    if (!token) return toast('Enter your Telegram Bot Token first', 'error');

    const statusBox = document.getElementById('tg-status-box');
    if (action === 'set') {
        const whPathInp = document.getElementById('cfg-telegramWebhookPath');
        let whPath = (whPathInp.value.trim() || '/tg-webhook');
        if (!whPath.startsWith('/')) whPath = '/' + whPath;
        if (whPath === (document.getElementById('cfg-adminPath').value.trim() || '/panel')) {
            return toast('Webhook Path cannot match Admin Panel Path', 'error');
        }
        const ok = await confirmDelete(
            'Save & Set Telegram Webhook',
            'Save all current settings and register this Worker URL as your Telegram Bot Webhook?',
            'https://' + location.host + whPath,
            'Save & Set Webhook',
            'primary'
        );
        if (!ok) return;
        whPathInp.value = whPath;
        if (!document.getElementById('cfg-telegramWebhookSecret').value.trim()) {
            document.getElementById('cfg-telegramWebhookSecret').value = generateSecureToken(24);
        }
        document.getElementById('cfg-telegramEnabled').checked = true;
        markDirty(true);
        await saveAll();
    } else if (action === 'remove') {
        const ok = await confirmDelete(
            'Remove Telegram Webhook',
            'Disconnect the Telegram Bot Webhook and reset the Open Panel chat menu button?',
            'Your bot will stop receiving updates until you set the webhook again.',
            'Remove Webhook',
            'danger'
        );
        if (!ok) return;
    }

    const endpointMap = { set: '/telegram/set-webhook', remove: '/telegram/remove-webhook', status: '/telegram/status' };
    const btnMap = { set: 'tg-set-btn', remove: 'tg-rem-btn', status: 'tg-stat-btn' };
    const btn = document.getElementById(btnMap[action]);
    const prevTxt = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Working...';
    statusBox.textContent = 'Contacting Telegram API...';

    try {
        const data = await api.json(endpointMap[action], {
            token,
            webhookPath: document.getElementById('cfg-telegramWebhookPath').value.trim(),
            webhookSecret: document.getElementById('cfg-telegramWebhookSecret').value.trim()
        });
        if (!data.ok) {
            const err = data.error || data.description || 'Telegram API error';
            statusBox.innerHTML = '<span class="badge badge-danger">Error</span> ' + escapeHtml(err);
            return toast(err, 'error');
        }
        if (action === 'set') {
            statusBox.innerHTML = '<span class="badge badge-success">Webhook Active</span> <span class="mono">' + escapeHtml(data.webhookUrl) + '</span>';
            toast('Telegram Webhook registered successfully!');
        } else if (action === 'remove') {
            statusBox.innerHTML = '<span class="badge badge-neutral">Webhook Removed</span>';
            toast('Telegram Webhook removed');
        } else {
            const botName = data.bot?.username ? ('@' + data.bot.username) : 'Bot';
            const whUrl = data.webhook?.url || '(not set)';
            const errTxt = data.webhook?.lastError ? (' · Last error: ' + data.webhook.lastError) : '';
            statusBox.innerHTML = '<span class="badge badge-success">' + escapeHtml(botName) + '</span> <span class="mono">' + escapeHtml(whUrl) + '</span>' + escapeHtml(errTxt);
        }
    } catch (e) {
        statusBox.innerHTML = '<span class="badge badge-danger">Error</span> ' + escapeHtml(e.message);
        toast('Telegram request failed: ' + e.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = prevTxt;
    }
};

['cfg-ipList', 'cfg-domainsWorker', 'cfg-domainsPages', 'cfg-alpnList', 'cfg-fpList', 'cfg-defaultWebsite', 'cfg-profileWebPageUrl', 'cfg-supportUrl', 'cfg-adminPath', 'cfg-newPassword', 'cfg-telegramBotToken', 'cfg-telegramAllowedChatIds', 'cfg-telegramWebhookPath', 'cfg-telegramWebhookSecret'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
        if (id === 'cfg-ipList') commitIpPoolTextareaToState();
        if (['cfg-ipList', 'cfg-domainsWorker', 'cfg-domainsPages'].includes(id)) {
            refreshExpandedHeight(id);
            updatePoolDedupeBadge(id);
        }
        if (id === 'cfg-alpnList' || id === 'cfg-fpList') renderPoolChips();
        markDirty(true);
    });
});

async function loadConfig() {
    const res = await fetch(ADMIN_PATH + '/config');
    if (res.status === 401) {
        showLogin();
        return;
    }
    if (!res.ok) throw new Error('Failed to load config');
    state = await res.json();
    savedSnapshot = JSON.stringify(state); savedComparable = buildComparableSnapshot(state, false);
    applyStateToUi();
    checkForUpdates(false);
    loadBackups();
    hydrateCustomServerGeoFromCache();
    hydrateSubMetaFromCache();
}

function applyStateToUi() {
    document.getElementById('cfg-newPassword').value = '';
    renderNetworkAndSettings();
    updateCounts();
    renderSubscriptions();
    renderSources();
    renderPresets();
    markDirty(false);
    renderGeoProviders();
    populateQcSelects();
    renderTokens();
}

let tokenFilter = 'all';
let editingTokenIdx = -1;
let tokenBindTarget = '';

function tsToDatetimeLocal(ms) {
    if (!ms || ms <= 0) return '';
    const d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function datetimeLocalToTs(str) {
    if (!str || !str.trim()) return 0;
    const t = new Date(str).getTime();
    return (t > 0 && !isNaN(t)) ? t : 0;
}

function applyExpiryPreset(presetId, inputId) {
    const v = document.getElementById(presetId).value;
    if (v === 'keep') return;
    const days = parseInt(v, 10);
    document.getElementById(inputId).value = days > 0 ? tsToDatetimeLocal(Date.now() + days * 86400000) : '';
}

function formatExpiryMeta(expiresAt) {
    if (!expiresAt || expiresAt <= 0) return { status: 'unlimited', short: 'Unlimited', cls: 'badge-neutral' };
    const diff = expiresAt - Date.now();
    if (diff <= 0) return { status: 'expired', short: 'Expired', cls: 'badge-danger' };
    const hrs = Math.ceil(diff / 3600000);
    const days = Math.ceil(diff / 86400000);
    const txt = diff < 86400000 ? (hrs + 'h left') : (days + 'd left');
    return { status: diff <= 3 * 86400000 ? 'expiring' : 'active', short: txt, cls: diff <= 3 * 86400000 ? 'badge-warning' : 'badge-success' };
}

function getTokenStateKind(tok) {
    if (tok.enabled === false) return 'disabled';
    if (tok.expiresAt > 0) {
        const diff = tok.expiresAt - Date.now();
        if (diff <= 0) return 'expired';
        if (diff <= 3 * 86400000) return 'expiring';
    }
    return 'active';
}

function populateTokenSelects(smVal = null, qcVal = null) {
    const tokens = state?.proxyTokens || [];
    const fill = (selId, wanted) => {
        const sel = document.getElementById(selId);
        if (!sel) return;
        const cur = wanted !== null ? wanted : sel.value;
        sel.innerHTML = '<option value="">-- Select Managed Token --</option>';
        tokens.forEach(t => {
            const o = document.createElement('option');
            o.value = t.id;
            const kind = getTokenStateKind(t);
            const tag = kind === 'disabled' ? ' [Disabled]' : (kind === 'expired' ? ' [Expired]' : (t.expiresAt ? ' [' + formatExpiryMeta(t.expiresAt).short + ']' : ' [Unlimited]'));
            o.textContent = t.name + tag;
            sel.appendChild(o);
        });
        if (cur && sel.querySelector('option[value="' + CSS.escape(cur) + '"]')) sel.value = cur;
        else sel.value = '';
    };
    fill('sm-proxyTokenId', smVal);
    fill('qc-proxyTokenId', qcVal);
}

function syncEditTokenButtons() {
    const smBtn = document.getElementById('sm-edit-tok-btn');
    if (smBtn) smBtn.disabled = !document.getElementById('sm-proxyTokenId')?.value;
    const qcBtn = document.getElementById('qc-edit-tok-btn');
    if (qcBtn) qcBtn.disabled = !document.getElementById('qc-proxyTokenId')?.value;
}
['sm-proxyTokenId', 'qc-proxyTokenId'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', syncEditTokenButtons);
});

window.editSelectedToken = (target) => {
    const selId = target === 'qc' ? 'qc-proxyTokenId' : 'sm-proxyTokenId';
    const tokId = document.getElementById(selId)?.value;
    if (!tokId) return toast('Select a token first', 'error');
    const idx = (state?.proxyTokens || []).findIndex(t => t.id === tokId);
    if (idx === -1) return toast('Token not found', 'error');
    openTokenModal(idx, target);
};

window.setTokenFilter = (f) => {
    tokenFilter = f;
    document.querySelectorAll('#tok-filter-bar .filter-pill').forEach(p => p.classList.toggle('active', p.dataset.filter === f));
    renderTokens();
};

document.getElementById('tok-search-input').addEventListener('input', () => renderTokens());

function renderTokens() {
    const el = document.getElementById('tokens-list');
    const tokens = state?.proxyTokens || [];
    const counts = { all: tokens.length, active: 0, expiring: 0, expired: 0, disabled: 0 };
    tokens.forEach(t => {
        const k = getTokenStateKind(t);
        if (k === 'active' || k === 'expiring') counts.active++;
        if (k === 'expiring') counts.expiring++;
        if (k === 'expired') counts.expired++;
        if (k === 'disabled') counts.disabled++;
    });
    const lbls = { all: 'All', active: 'Active', expiring: 'Expiring (<=3d)', expired: 'Expired', disabled: 'Disabled' };
    document.querySelectorAll('#tok-filter-bar .filter-pill').forEach(p => {
        const f = p.dataset.filter;
        p.textContent = lbls[f] + ' (' + counts[f] + ')';
    });

    populateTokenSelects();
    syncEditTokenButtons();
    const query = (document.getElementById('tok-search-input')?.value || '').trim().toLowerCase();
    const matched = tokens.map((t, idx) => ({ t, idx, kind: getTokenStateKind(t) })).filter(({ t, kind }) => {
        if (tokenFilter === 'active' && kind !== 'active' && kind !== 'expiring') return false;
        if (tokenFilter === 'expiring' && kind !== 'expiring') return false;
        if (tokenFilter === 'expired' && kind !== 'expired') return false;
        if (tokenFilter === 'disabled' && kind !== 'disabled') return false;
        if (!query) return true;
        const usedBy = (state.subscriptions || []).filter(s => s.proxyTokenId === t.id).map(s => s.name).join(' ');
        return (t.name + ' ' + (t.note || '') + ' ' + t.id + ' ' + usedBy).toLowerCase().includes(query);
    });

    if (!matched.length) {
        el.innerHTML = '<div class="empty-state">' + (tokens.length ? 'No tokens match current search/filter.' : 'No managed tokens yet. Click <strong>+ New Token</strong> to create a time-limited or revocable token for Subscriptions or Quick Convert.') + '</div>';
        return;
    }

    el.innerHTML = '';
    matched.forEach(({ t, idx, kind }) => {
        const row = document.createElement('div');
        row.className = 'backup-row' + (t.enabled === false ? ' disabled' : '');
        const expMeta = formatExpiryMeta(t.expiresAt);
        const statusBadge = kind === 'disabled'
            ? '<span class="badge badge-danger">Disabled</span>'
            : '<span class="badge ' + expMeta.cls + '">' + expMeta.short + '</span>';
        const ipBadge = t.maxIps > 0 ? '<span class="badge badge-info">Max ' + t.maxIps + ' IP (Soft)</span>' : '';
        const isDef = state.defaultProxyTokenId === t.id;
        const defBadge = isDef ? '<span class="badge badge-warning">Default</span>' : '';
        const usedSubs = (state.subscriptions || []).filter(s => s.proxyAuthMode === 'token' && s.proxyTokenId === t.id);
        const subBadge = usedSubs.length ? '<span class="badge badge-primary">' + usedSubs.length + ' Sub(s)</span>' : '<span class="badge badge-neutral">Quick Convert / Free</span>';
        const noteHtml = t.note ? '<span style="color:var(--text-muted);">· ' + escapeHtml(t.note) + '</span>' : '';
        const defBtn = isDef ? '' : '<button class="btn btn-sm" type="button" onclick="setDefaultManagedToken(' + idx + ')" title="Use as Default Global Token">Set Default</button>';

        row.innerHTML =
            '<div class="backup-info">' +
                '<div class="backup-title"><span class="tok-name-txt"></span> ' + defBadge + ' ' + statusBadge + ' ' + ipBadge + ' ' + subBadge + '</div>' +
                '<div class="backup-meta"><span class="mono">' + escapeHtml(t.token.slice(0, 6) + '…' + t.token.slice(-4)) + '</span>' + (t.expiresAt ? '<span>· Exp: ' + tsToDatetimeLocal(t.expiresAt).replace('T', ' ') + '</span>' : '') + ' ' + noteHtml + '</div>' +
            '</div>' +
            '<div class="backup-actions">' +
                '<label class="switch" title="Enable/Disable"><input type="checkbox" ' + (t.enabled !== false ? 'checked' : '') + ' onchange="toggleTokenEnabled(' + idx + ', this.checked)"></label>' +
                defBtn +
                '<button class="btn btn-sm" type="button" onclick="extendManagedToken(' + idx + ', 7)" title="Add 7 days">+7d</button>' +
                '<button class="btn btn-sm" type="button" onclick="extendManagedToken(' + idx + ', 30)" title="Add 30 days">+30d</button>' +
                '<button class="btn btn-sm" type="button" onclick="rotateManagedToken(' + idx + ')">Rotate</button>' +
                '<button class="btn btn-sm btn-soft" type="button" onclick="openTokenModal(' + idx + ')">Edit</button>' +
                '<button class="btn btn-sm btn-danger" type="button" onclick="deleteManagedToken(' + idx + ')">&#10005;</button>' +
            '</div>';
        row.querySelector('.tok-name-txt').textContent = t.name;
        el.appendChild(row);
    });
}

window.openTokenModal = (idx = -1, bindTarget = '') => {
    editingTokenIdx = idx;
    tokenBindTarget = bindTarget;
    const isNew = idx === -1;
    document.getElementById('tm-title').textContent = isNew ? 'Create Proxy Token' : 'Edit Proxy Token';
    const t = isNew
        ? { name: '', token: generateSecureToken(22), enabled: true, expiresAt: 0, maxIps: 0, note: '' }
        : state.proxyTokens[idx];
    document.getElementById('tm-name').value = t.name || '';
    document.getElementById('tm-token').value = t.token || generateSecureToken(22);
    document.getElementById('tm-expiresPreset').value = 'keep';
    document.getElementById('tm-expiresAt').value = tsToDatetimeLocal(t.expiresAt || 0);
    document.getElementById('tm-maxIps').value = t.maxIps || 0;
    document.getElementById('tm-enabled').checked = t.enabled !== false;
    document.getElementById('tm-note').value = t.note || '';
    openModal('token-modal');
    focusDesktopOnly(document.getElementById('tm-name'));
};

window.saveTokenModal = () => {
    const name = document.getElementById('tm-name').value.trim();
    const token = document.getElementById('tm-token').value.trim();
    if (!name) return toast('Token Name is required', 'error');
    if (!token) return toast('Secret Token is required', 'error');
    const maxIps = Math.max(0, Math.min(1000, parseInt(document.getElementById('tm-maxIps').value, 10) || 0));
    const rec = {
        id: editingTokenIdx >= 0 ? state.proxyTokens[editingTokenIdx].id : ('tok_' + generateSecureToken(8)),
        name,
        token,
        enabled: document.getElementById('tm-enabled').checked,
        expiresAt: datetimeLocalToTs(document.getElementById('tm-expiresAt').value),
        maxIps,
        note: document.getElementById('tm-note').value.trim(),
        createdAt: editingTokenIdx >= 0 ? (state.proxyTokens[editingTokenIdx].createdAt || new Date().toISOString()) : new Date().toISOString()
    };
    if (!Array.isArray(state.proxyTokens)) state.proxyTokens = [];
    if (editingTokenIdx === -1) state.proxyTokens.unshift(rec);
    else state.proxyTokens[editingTokenIdx] = rec;
    if (!state.defaultProxyTokenId && state.proxyTokens.length) state.defaultProxyTokenId = state.proxyTokens[0].id;

    markDirty(true);
    updateCounts();
    renderTokens();
    renderSubscriptions();
    if (tokenBindTarget === 'sm') {
        document.getElementById('sm-proxyAuthMode').value = 'token';
        populateTokenSelects(rec.id, null);
        syncSubModalVisibility();
    } else if (tokenBindTarget === 'qc') {
        document.getElementById('qc-proxyAuthMode').value = 'token';
        populateTokenSelects(null, rec.id);
        syncQcOptionsVisibility();
    }
    closeModal('token-modal');
    toast('Token saved (click Save Changes to persist to KV)');
};

window.toggleTokenEnabled = (idx, val) => {
    state.proxyTokens[idx].enabled = val;
    markDirty(true);
    updateCounts();
    renderTokens();
    renderSubscriptions();
};

window.setDefaultManagedToken = (idx) => {
    const t = state.proxyTokens[idx];
    if (!t) return;
    state.defaultProxyTokenId = t.id;
    markDirty(true);
    renderTokens();
    renderSubscriptions();
    toast('"' + t.name + '" set as Default Global Token');
};

window.extendManagedToken = (idx, days) => {
    const t = state.proxyTokens[idx];
    if (!t) return;
    const base = (t.expiresAt && t.expiresAt > Date.now()) ? t.expiresAt : Date.now();
    t.expiresAt = base + days * 86400000;
    markDirty(true);
    renderTokens();
    renderSubscriptions();
    toast('Extended "' + t.name + '" by +' + days + ' days');
};

window.rotateManagedToken = async (idx) => {
    const t = state.proxyTokens[idx];
    if (!t) return;
    const ok = await confirmDelete('Rotate Proxy Token', 'Rotating this secret revokes all existing WS links signed with this token once saved.', t.name, 'Rotate', 'warning');
    if (!ok) return;
    t.token = generateSecureToken(22);
    markDirty(true);
    renderTokens();
    toast('Token rotated — save changes to revoke old links');
};

window.deleteManagedToken = async (idx) => {
    const t = state.proxyTokens[idx];
    if (!t) return;
    const ok = await confirmDelete('Delete Proxy Token', 'Deleting this token will immediately revoke all WS links signed with it once saved.', t.name);
    if (!ok) return;
    const delId = t.id;
    state.proxyTokens.splice(idx, 1);
    if (state.defaultProxyTokenId === delId) state.defaultProxyTokenId = state.proxyTokens[0]?.id || '';
    (state.subscriptions || []).forEach(s => {
        if (s.proxyTokenId === delId) { s.proxyTokenId = ''; s.proxyAuthMode = 'inherit'; }
    });
    markDirty(true);
    updateCounts();
    renderTokens();
    renderSubscriptions();
};

let qcResult = null;
let qcActivePresetSub = null;

function populateQcSelects() {
    if (!state) return;
    const pSel = document.getElementById('qc-preset-select');
    const prevP = pSel.value;
    pSel.innerHTML = '<option value="">Default Settings</option>';
    (state.subscriptions || []).forEach((s, i) => {
        const o = document.createElement('option');
        o.value = String(i);
        o.textContent = 'From Sub: ' + s.name + ' (' + s.path + ')';
        pSel.appendChild(o);
    });
    if (prevP && pSel.querySelector('option[value="' + prevP + '"]')) pSel.value = prevP;

    const prevCs = document.getElementById('qc-fnfCsId').value || (state.csPresets?.[0]?.id || '');
    const prevFm = document.getElementById('qc-fnfFmId').value || (state.fmPresets?.[0]?.id || '');
    fillPresetSelects('qc-fnfCsId', 'qc-fnfFmId', prevCs, prevFm);
    if (!document.getElementById('qc-customPortsTLS').children.length) {
        renderPortCheckboxes('qc-customPortsTLS', ALL_TLS_PORTS, []);
        renderPortCheckboxes('qc-customPortsNoTLS', ALL_NOTLS_PORTS, []);
    }
    syncQcOptionsVisibility();
}

function syncQcOptionsVisibility() {
    const frag = document.getElementById('qc-fragmentMode').value;
    const coreSel = document.getElementById('qc-coreType');
    const isFnf = frag === 'fnf';
    if (isFnf) coreSel.value = 'xray';
    coreSel.disabled = isFnf;
    document.getElementById('qc-fnf-cs-wrap').classList.toggle('hidden', !isFnf);
    document.getElementById('qc-fnf-fm-wrap').classList.toggle('hidden', !isFnf);

    const ipMode = document.getElementById('qc-ipPoolMode').value;
    const domMode = document.getElementById('qc-domainsMode').value;
    const portMode = document.getElementById('qc-portsMode').value;
    const directDom = domMode === 'direct';
    const directIp = ipMode === 'direct';
    const showQcTok = !directDom && document.getElementById('qc-proxyAuthMode').value === 'token';
    document.getElementById('qc-proxy-mode-field').classList.toggle('hidden', directDom);
    document.getElementById('qc-proxy-token-wrap').classList.toggle('hidden', !showQcTok);
    document.getElementById('qc-proxy-mode-field').classList.toggle('span-full', !showQcTok);
    document.getElementById('qc-genmodes-wrap').classList.toggle('hidden', directIp && directDom);
    syncTransportChecks('qc-allowedTransports', directDom);
    const { customIp, customDom, customPorts } = syncPoolOverrideVisibility('qc');

    const modes = document.querySelectorAll('#qc-genModes input:checked').length;
    const fragMap = { none: 'None', tls_fragment: 'TLS Frag', tls_record_fragment: 'Record Frag', fnf: 'F&F' };
    const hasExtra = !!document.getElementById('qc-extraServers').value.trim();
    const hasSpoof = !!readSpoofInputs('qc-spoof-select', 'qc-spoof-custom');
    const ov = [
        directDom ? 'Direct' : (customDom ? 'Custom Dom' : ''),
        directIp ? 'Orig IP' : (customIp ? 'Custom IPs' : ''),
        portMode === 'direct' ? 'Orig Port' : (customPorts ? 'Custom Ports' : ''),
        hasExtra ? 'Extra' : '',
        showQcTok ? 'Timed Token' : '',
        hasSpoof ? 'Spoof UA' : ''
    ].filter(Boolean);
    document.getElementById('qc-dialMode').classList.toggle('hidden', document.getElementById('qc-dialModeSelect').value !== '__custom__');
    document.getElementById('qc-dialModeV6').classList.toggle('hidden', document.getElementById('qc-dialModeV6Select').value !== '__custom__');
    const dialModeVal = readDialModeInputs('qc-dialModeSelect', 'qc-dialMode');
    const dialModeV6Val = readDialModeInputs('qc-dialModeV6Select', 'qc-dialModeV6');
    if (dialModeVal || dialModeV6Val) ov.push(dialModeV6Val ? (dialModeVal ? 'dialMode+v6' : 'dialModeV6') : 'dialMode');
    document.getElementById('qc-opts-summary').textContent = (coreSel.value === 'xray' ? 'Xray' : 'Sing-box') + ' · ' + ((directIp && directDom) ? 'Direct' : (modes + ' mode(s)')) + ' · ' + (fragMap[frag] || frag) + (ov.length ? ' · ' + ov.join(' + ') : '');
}

window.toggleQcOptions = () => {
    const panel = document.getElementById('qc-opts-panel');
    const hidden = panel.classList.toggle('hidden');
    document.getElementById('qc-opts-btn').innerHTML = hidden ? 'Settings &#9662;' : 'Settings &#9652;';
    if (!hidden) ['qc-customIpList', 'qc-customDomainsWorker', 'qc-customDomainsPages'].forEach(resizeSubPoolBox);
};

document.getElementById('qc-fragmentMode').addEventListener('change', () => {
    if (document.getElementById('qc-fragmentMode').value === 'fnf' && document.getElementById('qc-fpMode').value === 'random_list') {
        document.getElementById('qc-fpMode').value = 'unsafe';
    }
    syncQcOptionsVisibility();
});
['qc-coreType', 'qc-fpMode', 'qc-alpnMode'].forEach(id => {
    document.getElementById(id).addEventListener('change', syncQcOptionsVisibility);
});
document.getElementById('qc-proxyAuthMode').addEventListener('change', syncQcOptionsVisibility);
document.getElementById('qc-extraServers').addEventListener('input', syncQcOptionsVisibility);
document.getElementById('qc-dialModeSelect').addEventListener('change', syncQcOptionsVisibility);
document.getElementById('qc-dialMode').addEventListener('input', syncQcOptionsVisibility);
document.getElementById('qc-dialModeV6Select').addEventListener('change', syncQcOptionsVisibility);
document.getElementById('qc-dialModeV6').addEventListener('input', syncQcOptionsVisibility);
bindPoolOverrideEvents('qc', syncQcOptionsVisibility);
document.querySelectorAll('#qc-genModes input').forEach(c => c.addEventListener('change', syncQcOptionsVisibility));

document.getElementById('qc-preset-select').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '') {
        qcActivePresetSub = null;
        document.getElementById('qc-coreType').value = 'singbox';
        loadSpoofInputs('qc-spoof-select', 'qc-spoof-custom', '');
        document.getElementById('qc-proxyAuthMode').value = 'inherit';
        document.getElementById('qc-proxyTokenId').value = '';
        document.getElementById('qc-fragmentMode').value = 'none';
        document.getElementById('qc-fpMode').value = 'random_list';
        document.getElementById('qc-alpnMode').value = 'random_list';
        document.getElementById('qc-echConfig').value = '';
        document.getElementById('qc-echDns').value = '';
        loadDialModeInputs('qc-dialModeSelect', 'qc-dialMode', '');
        loadDialModeInputs('qc-dialModeV6Select', 'qc-dialModeV6', '', true);
        document.getElementById('qc-extraServers').value = '';
        document.querySelectorAll('#qc-genModes input').forEach(c => { c.checked = c.value === 'ip_tls'; });
        document.getElementById('qc-allowInsecure').value = 'true';
        document.getElementById('qc-randomizeSniPrefix').checked = true;
        document.getElementById('qc-headersMode').value = 'random';
        document.querySelectorAll('#qc-allowedTransports input').forEach(c => { c.checked = c.value === 'ws'; });
        document.getElementById('qc-autoFlag').checked = true;
        document.getElementById('qc-dedupe').checked = true;
        document.getElementById('qc-ipPoolMode').value = 'global';
        document.getElementById('qc-customIpList').value = '';
        document.getElementById('qc-domainsMode').value = 'global';
        document.getElementById('qc-customDomainsWorker').value = '';
        document.getElementById('qc-customDomainsPages').value = '';
        document.getElementById('qc-portsMode').value = 'global';
        renderPortCheckboxes('qc-customPortsTLS', ALL_TLS_PORTS, []);
        renderPortCheckboxes('qc-customPortsNoTLS', ALL_NOTLS_PORTS, []);
    } else {
        const sub = state.subscriptions[parseInt(v, 10)];
        if (!sub) return;
        qcActivePresetSub = sub;
        document.getElementById('qc-coreType').value = sub.coreType === 'auto'
            ? (sub.fragmentMode === 'fnf' ? 'xray' : (sub.autoFallback === 'singbox' ? 'singbox' : 'xray'))
            : (sub.coreType || 'singbox');
        loadSpoofInputs('qc-spoof-select', 'qc-spoof-custom', '');
        document.getElementById('qc-proxyAuthMode').value = ['inherit', 'disabled', 'token'].includes(sub.proxyAuthMode) ? sub.proxyAuthMode : 'inherit';
        populateTokenSelects(null, sub.proxyTokenId || '');
        document.getElementById('qc-fragmentMode').value = sub.fragmentMode || 'none';
        document.getElementById('qc-fnfCsId').value = sub.fnfCsId || '';
        document.getElementById('qc-fnfFmId').value = sub.fnfFmId || '';
        document.getElementById('qc-fpMode').value = ['random_list', 'unsafe', 'none', 'omit', 'chrome', 'firefox', 'random'].includes(sub.fpMode) ? sub.fpMode : 'random_list';
        document.getElementById('qc-alpnMode').value = ['random_list', 'h3', 'h2', 'http/1.1', 'none'].includes(sub.alpnMode) ? sub.alpnMode : 'random_list';
        document.getElementById('qc-echConfig').value = sub.echConfig || '';
        document.getElementById('qc-echDns').value = sub.echDns || '';
        loadDialModeInputs('qc-dialModeSelect', 'qc-dialMode', sub.dialMode || '');
        loadDialModeInputs('qc-dialModeV6Select', 'qc-dialModeV6', sub.dialModeV6 || '', true);
        document.getElementById('qc-extraServers').value = sub.extraServers || '';
        document.querySelectorAll('#qc-genModes input').forEach(c => { c.checked = (sub.genModes || []).includes(c.value); });
        document.getElementById('qc-allowInsecure').value = sub.allowInsecure === 'original' ? 'original' : (sub.allowInsecure === false ? 'false' : 'true');
        document.getElementById('qc-randomizeSniPrefix').checked = sub.randomizeSniPrefix !== false;
        document.getElementById('qc-headersMode').value = ['random', 'original', 'none'].includes(sub.headersMode) ? sub.headersMode : (sub.randomizeHeaders !== false ? 'random' : 'none');
        const subTr = Array.isArray(sub.allowedTransports) && sub.allowedTransports.length ? sub.allowedTransports : ['ws'];
        document.querySelectorAll('#qc-allowedTransports input').forEach(c => { c.checked = subTr.includes(c.value); });
        document.getElementById('qc-ipPoolMode').value = sub.ipPoolMode || 'global';
        document.getElementById('qc-customIpList').value = (sub.customIpList || []).join(', ');
        document.getElementById('qc-domainsMode').value = sub.domainsMode || 'global';
        document.getElementById('qc-customDomainsWorker').value = (sub.customDomainsWorker || []).join(', ');
        document.getElementById('qc-customDomainsPages').value = (sub.customDomainsPages || []).join(', ');
        document.getElementById('qc-portsMode').value = sub.portsMode || 'global';
        renderPortCheckboxes('qc-customPortsTLS', ALL_TLS_PORTS, sub.customPortsTLS || []);
        renderPortCheckboxes('qc-customPortsNoTLS', ALL_NOTLS_PORTS, sub.customPortsNoTLS || []);
    }
    ['qc-customIpList', 'qc-customDomainsWorker', 'qc-customDomainsPages'].forEach(id => document.getElementById(id).classList.remove('expanded'));
    ['qc-expand-ip', 'qc-expand-worker', 'qc-expand-pages'].forEach(id => { document.getElementById(id).textContent = 'Expand'; });
    syncQcOptionsVisibility();
});

window.clearQuickConvert = () => {
    document.getElementById('qc-input').value = '';
    document.getElementById('qc-results-card').classList.add('hidden');
    qcResult = null;
};

window.runQuickConvert = async () => {
    const rawInput = document.getElementById('qc-input').value.trim();
    if (!rawInput) return toast('Paste at least one server link first', 'error');
    const ipPoolMode = document.getElementById('qc-ipPoolMode').value;
    const domainsMode = document.getElementById('qc-domainsMode').value;
    const proxyAuthMode = document.getElementById('qc-proxyAuthMode').value;
    const proxyTokenId = document.getElementById('qc-proxyTokenId').value;
    const genModes = Array.from(document.querySelectorAll('#qc-genModes input:checked')).map(c => c.value);
    const extraServers = document.getElementById('qc-extraServers').value;
    if (ipPoolMode !== 'direct' && !genModes.length && !extraServers.trim()) return toast('Select at least one generation mode or add extra servers', 'error');
    if (domainsMode !== 'direct' && proxyAuthMode === 'token' && !proxyTokenId) return toast('Select or create a Managed Token first', 'error');

    syncNetworkAndSettingsToState();
    const frag = document.getElementById('qc-fragmentMode').value;
    const options = {
        ...(qcActivePresetSub || {}),
        extraServers,
        proxyAuthMode,
        proxyTokenId,
        spoofUa: readSpoofInputs('qc-spoof-select', 'qc-spoof-custom'),
        coreType: frag === 'fnf' ? 'xray' : document.getElementById('qc-coreType').value,
        fragmentMode: frag,
        fnfCsId: document.getElementById('qc-fnfCsId').value,
        fnfFmId: document.getElementById('qc-fnfFmId').value,
        dialMode: readDialModeInputs('qc-dialModeSelect', 'qc-dialMode'),
        dialModeV6: readDialModeInputs('qc-dialModeV6Select', 'qc-dialModeV6'),
        fpMode: document.getElementById('qc-fpMode').value,
        alpnMode: document.getElementById('qc-alpnMode').value,
        echConfig: document.getElementById('qc-echConfig').value.trim(),
        echDns: document.getElementById('qc-echDns').value.trim(),
        genModes,
        allowedTransports: Array.from(document.querySelectorAll('#qc-allowedTransports input:checked')).map(c => c.value),
        allowInsecure: (() => { const v = document.getElementById('qc-allowInsecure').value; return v === 'original' ? 'original' : v === 'true'; })(),
        randomizeSniPrefix: document.getElementById('qc-randomizeSniPrefix').checked,
        headersMode: document.getElementById('qc-headersMode').value,
        randomizeHeaders: document.getElementById('qc-headersMode').value === 'random',
        autoFlag: document.getElementById('qc-autoFlag').checked,
        dedupe: document.getElementById('qc-dedupe').checked,
        ipPoolMode: document.getElementById('qc-ipPoolMode').value,
        customIpList: splitPoolEntries(document.getElementById('qc-customIpList').value),
        domainsMode: document.getElementById('qc-domainsMode').value,
        customDomainsWorker: splitPoolEntries(document.getElementById('qc-customDomainsWorker').value),
        customDomainsPages: splitPoolEntries(document.getElementById('qc-customDomainsPages').value),
        portsMode: document.getElementById('qc-portsMode').value,
        customPortsTLS: Array.from(document.querySelectorAll('#qc-customPortsTLS input:checked')).map(c => parseInt(c.value, 10)),
        customPortsNoTLS: Array.from(document.querySelectorAll('#qc-customPortsNoTLS input:checked')).map(c => parseInt(c.value, 10))
    };
    if (options.portsMode === 'custom' && !options.customPortsTLS.length && !options.customPortsNoTLS.length) {
        return toast('Select at least one TLS or No-TLS port in Custom Ports', 'error');
    }

    const btn = document.getElementById('qc-run-btn');
    btn.disabled = true; btn.textContent = 'Converting...';
    try {
        const callConvert = () => api.json('/convert', { rawInput, options, draftConfig: state });
        let data = await callConvert();
        if (options.autoFlag && data.pendingGeoHosts?.length) {
            const pending = data.pendingGeoHosts;
            for (let i = 0; i < pending.length; i += 15) {
                btn.textContent = 'Resolving GeoIP (' + Math.min(i + 15, pending.length) + '/' + pending.length + ')...';
                await api.json('/geo-lookup', { hosts: pending.slice(i, i + 15), draftProviders: state?.geoProviders }).catch(() => {});
            }
            btn.textContent = 'Finalizing...';
            data = await callConvert();
        }
        qcResult = data;
        renderQcResults(data);
        if (!data.tunnelableCount) toast('No matching servers found (check Allowed Transports or Sub Link Spoof UA)', 'info');
    } catch (e) {
        toast('Convert error: ' + e.message, 'error');
    } finally {
        btn.disabled = false; btn.textContent = 'Filter & Convert';
    }
};

function renderQcResults(data) {
    const card = document.getElementById('qc-results-card');
    card.classList.remove('hidden');
    const parts = [data.convertedCount + ' converted from ' + data.tunnelableCount + ' tunnelable WS server(s)'];
    if (data.fetchedSubsCount) parts.push(data.fetchedSubsCount + ' sub(s) fetched');
    if (data.failedSubsCount) parts.push(data.failedSubsCount + ' sub(s) failed');
    if (data.dedupedCount) parts.push(data.dedupedCount + ' duplicate(s) removed');
    if (data.skippedCount) parts.push(data.skippedCount + ' non-WS/unsupported skipped');
    document.getElementById('qc-stats').textContent = parts.join(' · ');
    document.getElementById('qc-all-output').value = data.plainAll || '';

    const list = document.getElementById('qc-items-list');
    if (!data.items || !data.items.length) {
        list.innerHTML = '<div class="empty-state">No tunnelable WebSocket servers could be converted. Only VMess, VLESS, and Trojan over WS can be relayed via Cloudflare.</div>';
        return;
    }
    list.innerHTML = '';
    data.items.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'qc-item';
        const geoBtnLabel = item.geo?.flag ? item.geo.flag : '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>';
        row.innerHTML =
            '<div class="qc-item-info">' +
                '<div class="qc-item-tag"></div>' +
                '<div class="qc-item-meta">' +
                    '<span class="badge badge-neutral">#' + (idx + 1) + '</span>' +
                    '<span class="badge badge-primary">' + item.protocol.toUpperCase() + '</span>' +
                    '<span class="badge ' + (item.tls ? 'badge-success' : 'badge-warning') + '">' + (item.tls ? 'TLS' : 'No-TLS') + '</span>' +
                    '<span class="mono">' + escapeHtml(item.server + ':' + item.port) + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="qc-item-actions">' +
                '<button class="btn btn-sm btn-icon qc-geo-btn" type="button" title="Server IP &amp; Country">' + geoBtnLabel + '</button>' +
                '<button class="btn btn-sm btn-soft qc-copy-btn" type="button">Copy</button>' +
                '<button class="btn btn-sm qc-b64-btn" type="button">Base64</button>' +
                '<button class="btn btn-sm btn-icon qc-qr-btn" type="button" title="QR Code"><svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h3v3h-3v-3zm4 0h3v3h-3v-3zm-4 4h3v3h-3v-3zm4 0h3v3h-3v-3z"/></svg></button>' +
            '</div>';
        row.querySelector('.qc-item-tag').textContent = item.tag;
        row.querySelector('.qc-geo-btn').onclick = async () => {
            if (item.geo?.ip) return openGeoModal(item.tag, item.originHost, item.geo);
            try {
                const d = await api.json('/geo-lookup', { hosts: [item.originHost], draftProviders: state?.geoProviders });
                item.geo = d.results?.[String(item.originHost || '').replace(/[\\[\\]]/g, '')] || null;
                openGeoModal(item.tag, item.originHost, item.geo);
            } catch (e) { toast('Geo lookup error: ' + e.message, 'error'); }
        };
        row.querySelector('.qc-copy-btn').onclick = () => copyText(item.plain);
        row.querySelector('.qc-b64-btn').onclick = () => copyText(item.base64);
        row.querySelector('.qc-qr-btn').onclick = () => openQrModal(item.tag, item.uri, item.protocol.toUpperCase() + ' · ' + item.server + ':' + item.port);
        list.appendChild(row);
    });
}

window.discardChanges = async () => {
    if (!dirty || !savedSnapshot) return;
    const ok = await confirmDelete('Discard Unsaved Changes', 'All unsaved edits across all tabs will be reverted to the last saved state.', '', 'Discard', 'warning');
    if (!ok) return;
    state = JSON.parse(savedSnapshot);
    applyStateToUi();
    toast('Unsaved changes discarded', 'info');
};

function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderReleaseNotes(md) {
    const text = escapeHtml(md || 'No release notes provided.');
    const lines = text.split(/\\r?\\n/);
    let html = '', inList = false;
    lines.forEach(rawLine => {
        const line = rawLine.trim();
        const fmt = (s) => s
            .replace(/\\x60([^\\x60]+)\\x60/g, '<code>$1</code>')
            .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
        if (/^#{1,3}\\s+/.test(line)) {
            if (inList) { html += '</ul>'; inList = false; }
            html += '<h3>' + fmt(line.replace(/^#{1,3}\\s+/, '')) + '</h3>';
        } else if (/^[-*]\\s+/.test(line)) {
            if (!inList) { html += '<ul>'; inList = true; }
            html += '<li>' + fmt(line.replace(/^[-*]\\s+/, '')) + '</li>';
        } else if (!line) {
            if (inList) { html += '</ul>'; inList = false; }
        } else {
            if (inList) { html += '</ul>'; inList = false; }
            html += '<p style="margin:4px 0;">' + fmt(line) + '</p>';
        }
    });
    if (inList) html += '</ul>';
    return html || '<p style="margin:0;">No release notes provided.</p>';
}

window.openUpdateModal = () => {
    if (!latestUpdateInfo) return;
    const d = latestUpdateInfo;
    document.getElementById('upd-title').textContent = d.name || ('Update ' + d.tagName);
    document.getElementById('upd-meta').textContent = d.updateAvailable ? 'A new release is available on GitHub' : 'You are on the latest release';
    document.getElementById('upd-cur-ver').textContent = 'Current: ' + (d.currentVersion || APP_VERSION);
    document.getElementById('upd-new-ver').textContent = 'Latest: ' + (d.tagName || APP_VERSION);
    document.getElementById('upd-date').textContent = d.publishedAt ? ('Published: ' + d.publishedAt.slice(0, 10)) : '';
    document.getElementById('upd-notes').innerHTML = renderReleaseNotes(d.body);
    document.getElementById('upd-github-link').href = d.htmlUrl || (GITHUB_REPO_URL + '/releases/latest');

    const assetsWrap = document.getElementById('upd-assets-wrap');
    const assetsBox = document.getElementById('upd-assets');
    assetsBox.innerHTML = '';
    const safeAssets = (d.assets || []).filter(a => /^https:\\/\\//i.test(a.url || ''));
    if (safeAssets.length) {
        safeAssets.forEach(a => {
            const link = document.createElement('a');
            link.className = 'btn btn-sm btn-soft mono';
            link.href = a.url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = a.name;
            assetsBox.appendChild(link);
        });
        assetsWrap.classList.remove('hidden');
    } else {
        assetsWrap.classList.add('hidden');
    }
    openModal('update-modal');
};

window.checkForUpdates = async (manual = false) => {
    const btn = document.getElementById('check-update-btn');
    if (manual && btn) { btn.disabled = true; btn.textContent = 'Checking...'; }
    try {
        const res = await fetch(ADMIN_PATH + '/check-update' + (manual ? '?force=1' : ''));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data.tagName) latestUpdateInfo = data;

        const badge = document.getElementById('update-badge-btn');
        const sbBadge = document.getElementById('sb-update-btn');
        if (data.updateAvailable) {
            document.getElementById('update-badge-tag').textContent = data.tagName;
            const sbTag = document.getElementById('sb-update-tag');
            if (sbTag) sbTag.textContent = data.tagName;
            badge.classList.remove('hidden');
            if (sbBadge) sbBadge.classList.remove('hidden');
            if (!document.getElementById('update-modal').classList.contains('hidden')) openUpdateModal();
            else if (manual) openUpdateModal();
        } else {
            badge.classList.add('hidden');
            if (sbBadge) sbBadge.classList.add('hidden');
            if (manual) {
                if (data.rateLimited) toast('GitHub rate limit reached; try again later', 'info');
                else if (data.error) toast('Update check failed: ' + data.error, 'error');
                else toast('You are running the latest version (' + APP_VERSION + ')');
            }
        }
    } catch (e) {
        if (manual) toast('Update check error: ' + e.message, 'error');
    } finally {
        if (manual && btn) { btn.disabled = false; btn.textContent = 'Check for Updates'; }
    }
};

async function saveAll() {
    syncNetworkAndSettingsToState();
    if (state.enableProxyAuth && !(state.proxyTokens || []).length) {
        return toast('Create at least one token in Proxy Token Manager before requiring Proxy Auth', 'error');
    }
    const payload = {
        ...state,
        customServers: (state.customServers || []).map(x => x.trim()).filter(Boolean),
        defaultSublink: (state.defaultSublink || []).map(x => x.trim()).filter(Boolean)
    };
    const newPass = document.getElementById('cfg-newPassword').value.trim();
    if (newPass) payload.newAdminPassword = newPass;

    const saveBtns = [document.getElementById('save-all-btn'), document.getElementById('float-save-btn')].filter(Boolean);
    try {
        saveBtns.forEach(b => { b.textContent = 'Saving...'; b.disabled = true; });
        const data = await api.json('/config', payload);
        state.customServers = payload.customServers;
        state.defaultSublink = payload.defaultSublink;
        savedSnapshot = JSON.stringify(state); savedComparable = buildComparableSnapshot(state, false);
        document.getElementById('cfg-newPassword').value = '';
        updateCounts();
        renderSources();
        markDirty(false);
        toast('All settings saved to Cloudflare KV!');
        if (data.adminPath && data.adminPath !== ADMIN_PATH) {
            toast('Admin path changed. Redirecting...', 'info');
            setTimeout(() => { location.pathname = data.adminPath; }, 900);
        }
    } catch (e) {
        toast('Save error: ' + e.message, 'error');
    } finally {
        saveBtns.forEach(b => { b.textContent = 'Save Changes'; b.disabled = false; });
    }
}
document.getElementById('save-all-btn').onclick = saveAll;

async function loadBackups() {
    const el = document.getElementById('kv-backups-list');
    try {
        const list = await api.json('/backups', null, 'GET');
        renderBackups(list);
    } catch {
        el.innerHTML = '<div class="empty-state">Could not load KV snapshots.</div>';
    }
}

function renderBackups(list) {
    const el = document.getElementById('kv-backups-list');
    if (!list || !list.length) {
        el.innerHTML = '<div class="empty-state">No KV snapshots saved yet. Click <strong>+ Save Snapshot</strong> or use <strong>Export JSON</strong>.</div>';
        return;
    }
    el.innerHTML = '';
    list.forEach(bk => {
        const row = document.createElement('div');
        row.className = 'backup-row';
        const dt = bk.createdAt ? bk.createdAt.slice(0, 16).replace('T', ' ') + ' UTC' : '';
        const sm = bk.summary || {};
        row.innerHTML =
            '<div class="backup-info">' +
                '<div class="backup-title"></div>' +
                '<div class="backup-meta">' +
                    '<span class="mono">' + dt + '</span>' +
                    '<span class="badge badge-neutral">' + (sm.subs || 0) + ' Subs</span>' +
                    '<span class="badge badge-neutral">' + (sm.sources || 0) + ' Sources</span>' +
                    '<span class="badge badge-neutral">' + (sm.ips || 0) + ' IPs</span>' +
                '</div>' +
            '</div>' +
            '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
                '<button class="btn btn-sm btn-soft" type="button" onclick="restoreKvSnapshot(\\'' + bk.id + '\\', \\'' + (bk.name || '').replace(/'/g, "\\\\'") + '\\')">Restore</button>' +
                '<button class="btn btn-sm" type="button" onclick="downloadKvSnapshot(\\'' + bk.id + '\\', \\'' + (bk.name || 'backup').replace(/'/g, "\\\\'") + '\\')">Download</button>' +
                '<button class="btn btn-sm btn-danger" type="button" onclick="deleteKvSnapshot(\\'' + bk.id + '\\', \\'' + (bk.name || '').replace(/'/g, "\\\\'") + '\\')">&#10005;</button>' +
            '</div>';
        row.querySelector('.backup-title').textContent = bk.name || 'Snapshot';
        el.appendChild(row);
    });
}

window.createKvSnapshot = async () => {
    syncNetworkAndSettingsToState();
    const nameInp = document.getElementById('backup-name-input');
    await api.withBtn(document.getElementById('create-snapshot-btn'), 'Saving...', async () => {
        try {
            await api.json('/backups', { name: nameInp.value.trim(), draftConfig: state });
            nameInp.value = '';
            toast('Snapshot saved to Cloudflare KV');
            await loadBackups();
        } catch (e) { toast('Snapshot failed: ' + e.message, 'error'); }
    });
};

window.restoreKvSnapshot = async (id, name) => {
    if (!(await confirmDelete('Restore Snapshot', 'This will overwrite your current configuration and save immediately.', name || id, 'Restore', 'primary'))) return;
    try {
        const data = await api.json('/backups/restore', { id });
        state = data.config;
        savedSnapshot = JSON.stringify(state); savedComparable = buildComparableSnapshot(state, false);
        applyStateToUi();
        toast('Configuration restored from snapshot!');
        if (data.adminPath && data.adminPath !== ADMIN_PATH) setTimeout(() => { location.pathname = data.adminPath; }, 900);
    } catch (e) { toast('Restore failed: ' + e.message, 'error'); }
};

window.downloadKvSnapshot = async (id, name) => {
    try {
        const res = await fetch(ADMIN_PATH + '/backups/download?id=' + encodeURIComponent(id));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        const blob = new Blob([text], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (name || 'edgerelay-snapshot').replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
        toast('Download failed: ' + e.message, 'error');
    }
};

window.deleteKvSnapshot = async (id, name) => {
    if (!(await confirmDelete('Delete KV Snapshot', 'Permanently delete this stored snapshot?', name || id))) return;
    try { await api.json('/backups?id=' + encodeURIComponent(id), null, 'DELETE'); toast('Snapshot deleted'); await loadBackups(); }
    catch (e) { toast('Delete failed: ' + e.message, 'error'); }
};

window.exportBackupFile = () => {
    syncNetworkAndSettingsToState();
    const { adminPassword, ...safeCfg } = state;
    const bundle = { app: 'EdgeRelay', version: APP_VERSION, exportedAt: new Date().toISOString(), config: safeCfg };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'edgerelay-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup JSON exported');
};

window.triggerImportBackup = () => {
    const inp = document.getElementById('backup-file-input');
    inp.value = '';
    inp.click();
};

document.getElementById('backup-file-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
        const parsed = JSON.parse(await file.text());
        const cfg = parsed?.config && typeof parsed.config === 'object' ? parsed.config : parsed;
        if (!cfg || typeof cfg !== 'object' || (!Array.isArray(cfg.subscriptions) && !Array.isArray(cfg.ipList) && !Array.isArray(cfg.customServers))) {
            throw new Error('Invalid EdgeRelay backup JSON file');
        }
        const summary = (cfg.subscriptions || []).length + ' Subs · ' + ((cfg.customServers || []).length + (cfg.defaultSublink || []).length) + ' Sources · ' + (cfg.ipList || []).length + ' IPs';
        const ok = await confirmDelete('Import Backup File', 'Restore configuration from "' + file.name + '" and save to Cloudflare KV?', summary, 'Import & Save', 'primary');
        if (!ok) return;

        const { adminPassword, newAdminPassword, ...safeImport } = cfg;
        const data = await api.json('/config', safeImport);
        await loadConfig();
        toast('Backup imported and saved!');
        if (data.adminPath && data.adminPath !== ADMIN_PATH) {
            setTimeout(() => { location.pathname = data.adminPath; }, 900);
        }
    } catch (err) {
        toast('Import error: ' + err.message, 'error');
    }
});

document.getElementById('clear-cache-btn').onclick = async () => {
    if (!(await confirmDelete('Clear Subscription Cache', 'All cached external subscription responses will be cleared and fetched fresh on the next request.', 'KV Cache Prefix: sub_cache:*', 'Clear Cache', 'primary'))) return;
    try { const data = await api.json('/clear-cache'); toast('Cleared ' + data.cleared + ' cached subscription(s)'); }
    catch (e) { toast('Error clearing cache: ' + e.message, 'error'); }
};

function showLogin() {
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');
}

function showApp() {
    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');
}

async function doLogin() {
    const pw = document.getElementById('login-password').value;
    try {
        const res = await fetch(ADMIN_PATH + '/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: pw })
        });
        if (!res.ok) throw new Error('Invalid password');
        document.getElementById('login-password').value = '';
        showApp();
        await loadConfig();
    } catch (e) {
        toast(e.message, 'error');
    }
}
document.getElementById('login-btn').onclick = doLogin;
document.getElementById('login-password').addEventListener('keypress', e => { if (e.key === 'Enter') doLogin(); });

const doLogout = async () => {
    await fetch(ADMIN_PATH + '/logout', { method: 'POST' });
    state = null;
    showLogin();
};
['logout-btn', 'sb-logout-btn'].forEach(id => { const b = document.getElementById(id); if (b) b.onclick = doLogout; });

window.addEventListener('beforeunload', (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
});

(async function init() {
    try {
        const res = await fetch(ADMIN_PATH + '/session');
        const data = await res.json();
        if (data.authenticated) {
            showApp();
            await loadConfig();
            return;
        }
        const tgInitData = new URLSearchParams((location.hash || '').replace(/^#/, '')).get('tgWebAppData');
        if (tgInitData) {
            const authRes = await fetch(ADMIN_PATH + '/telegram/miniapp-auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ initData: tgInitData })
            });
            if (authRes.ok) {
                showApp();
                await loadConfig();
                return;
            }
        }
        showLogin();
    } catch {
        showLogin();
    }
})();
/* @edgerelay-end: src/ui/app.js */
</script>
</body>
</html>`;
}
