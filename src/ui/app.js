const ADMIN_PATH = __ADMIN_PATH__;
const APP_VERSION = __APP_VERSION__;
const GITHUB_REPO_URL = __GITHUB_REPO_URL__;
const ALL_TLS_PORTS = __ALL_TLS_PORTS__;
const ALL_NOTLS_PORTS = __ALL_NOTLS_PORTS__;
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
const formatHostForUri = (a) => !a ? '' : (a.includes(':') ? '[' + a.replace(/[\[\]]/g, '') + ']' : a);
const splitPoolEntries = (val) => (val || '').split(/[,\r\n]+/).map(x => x.trim()).filter(Boolean);

function normalizePoolKey(item) {
    const s = String(item || '').trim().toLowerCase();
    return s.includes(':') ? s.replace(/[\[\]]/g, '') : s;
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
        tx.value = items.join(poolDisplayMode[dedupeTargetId] === 'lines' ? '\n' : ', ');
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
    if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?:\/[0-9]{1,2})?$/.test(s)) return 'ipv4';
    const clean = s.replace(/[\[\]]/g, '').split('/')[0];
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
        return p?.address ? p.address.replace(/[\[\]]/g, '') : '';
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
        tx.value = items.join(nextMode === 'lines' ? '\n' : ', ');
        refreshExpandedHeight(id);
    }
};

function renderIpPoolTextarea() {
    const allItems = state?.ipList || [];
    const visible = ipFilter === 'all' ? allItems : allItems.filter(x => classifyPoolItem(x) === ipFilter);
    const sep = poolDisplayMode['cfg-ipList'] === 'lines' ? '\n' : ', ';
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

    const sep = poolDisplayMode[poolAddTargetId] === 'lines' ? '\n' : ', ';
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
    return (b / Math.pow(1024, i)).toFixed(i >= 3 ? 2 : 1).replace(/\.0+$/, '') + ' ' + units[i];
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
    const urls = [...new Set((state?.defaultSublink || []).map(x => (x || '').trim()).filter(u => /^https?:\/\/\S+$/i.test(u)))];
    if (!urls.length) return;
    try {
        const data = await api.json('/sublink-meta', { urls, cacheOnly: true });
        Object.assign(subMetaCache, data.meta || {});
        if (Object.keys(data.meta || {}).length) renderSources();
    } catch {}
}

window.refreshAllSublinkMeta = async () => {
    const urls = [...new Set((state?.defaultSublink || []).map(x => (x || '').trim()).filter(u => /^https?:\/\/\S+$/i.test(u)))];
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
        if (!/^https?:\/\/\S+$/i.test(u) || state.sublinkNames[u]) continue;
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
            const cleanAddr = (p?.address || '').replace(/[\[\]]/g, '').toLowerCase();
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
        el.innerHTML = '<div class="empty-state">No matches for your search. <button type="button" class="btn btn-sm btn-soft" style="margin-left:8px;" onclick="clearSourceSearch(\'' + kind + '\')">Clear</button></div>';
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
                const cleanAddr = (p.address || '').replace(/[\[\]]/g, '').toLowerCase();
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
                '<button class="btn btn-sm btn-danger" type="button" onclick="deleteSourceItem(\'' + kind + '\', ' + idx + ')">&#10005;</button>' +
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
                if (/^https?:\/\/\S+$/i.test(u) && !(state.sublinkNames || {})[u]) {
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
    document.getElementById('bulk-textarea').value = arr.join('\n');
    openModal('bulk-modal');
};

window.saveBulkModal = () => {
    let lines = document.getElementById('bulk-textarea').value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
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
        const geo = data.results?.[p.address.replace(/[\[\]]/g, '')] || null;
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
        targets.push({ idx, p, host: p.address.replace(/[\[\]]/g, '') });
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
            const geo = data.results?.[addr.replace(/[\[\]]/g, '')] || null;
            if (!geo?.countryCode) {
                info.textContent = 'Could not resolve country for ' + addr;
                info.classList.remove('hidden');
                return toast('Could not resolve country', 'info');
            }
            info.textContent = (geo.flag ? geo.flag + ' ' : '') + (geo.countryName || geo.countryCode) + ' (' + geo.countryCode + ')' + (geo.ip ? ' · IP: ' + geo.ip : '');
            info.classList.remove('hidden');
            if (geo.flag) {
                const nameInp = document.getElementById('srv-name'), cur = nameInp.value.trim(), cp = cur.codePointAt(0) || 0;
                const cleaned = (cp >= 0x1F1E6 && cp <= 0x1F1FF) ? cur.replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '') : cur;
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
                    '<button class="btn btn-sm btn-primary" type="button" onclick="openPresetModal(\'' + kind + '\', ' + idx + ')">Edit</button>' +
                    '<button class="btn btn-sm btn-danger" type="button" onclick="deletePreset(\'' + kind + '\', ' + idx + ')">&#10005;</button>' +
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
    if (out.path.length > 1) out.path = out.path.replace(/\/+$/, '');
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
    document.getElementById('cfg-domainsWorker').value = state.domainsWorker.join(poolDisplayMode['cfg-domainsWorker'] === 'lines' ? '\n' : ', ');
    document.getElementById('cfg-domainsPages').value = state.domainsPages.join(poolDisplayMode['cfg-domainsPages'] === 'lines' ? '\n' : ', ');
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
    document.getElementById('cfg-domainsWorker').value = (state.domainsWorker || []).join(poolDisplayMode['cfg-domainsWorker'] === 'lines' ? '\n' : ', ');
    document.getElementById('cfg-domainsPages').value = (state.domainsPages || []).join(poolDisplayMode['cfg-domainsPages'] === 'lines' ? '\n' : ', ');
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
                item.geo = d.results?.[String(item.originHost || '').replace(/[\[\]]/g, '')] || null;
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
    const lines = text.split(/\r?\n/);
    let html = '', inList = false;
    lines.forEach(rawLine => {
        const line = rawLine.trim();
        const fmt = (s) => s
            .replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        if (/^#{1,3}\s+/.test(line)) {
            if (inList) { html += '</ul>'; inList = false; }
            html += '<h3>' + fmt(line.replace(/^#{1,3}\s+/, '')) + '</h3>';
        } else if (/^[-*]\s+/.test(line)) {
            if (!inList) { html += '<ul>'; inList = true; }
            html += '<li>' + fmt(line.replace(/^[-*]\s+/, '')) + '</li>';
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
    const safeAssets = (d.assets || []).filter(a => /^https:\/\//i.test(a.url || ''));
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
                '<button class="btn btn-sm btn-soft" type="button" onclick="restoreKvSnapshot(\'' + bk.id + '\', \'' + (bk.name || '').replace(/'/g, "\\'") + '\')">Restore</button>' +
                '<button class="btn btn-sm" type="button" onclick="downloadKvSnapshot(\'' + bk.id + '\', \'' + (bk.name || 'backup').replace(/'/g, "\\'") + '\')">Download</button>' +
                '<button class="btn btn-sm btn-danger" type="button" onclick="deleteKvSnapshot(\'' + bk.id + '\', \'' + (bk.name || '').replace(/'/g, "\\'") + '\')">&#10005;</button>' +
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
