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
const TG_TRANSPORT_ITEMS = [['ws', 'WS'], ['httpupgrade', 'HTTPUpgrade'], ['xhttp', 'XHTTP'], ['grpc', 'gRPC']];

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
        return [{
            text: `${s.enabled !== false ? '✅' : '⛔'} ${tgShort(s.name, 24)} (${s.coreType === 'xray' ? 'Xray' : 'SB'} · ${s.path})`,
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
        `Core: <b>${sub.coreType === 'xray' ? 'Xray (URIs)' : 'Sing-box (JSON)'}</b> · Format: <b>${sub.outputFormat}</b>\n` +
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
                { text: isFnf ? '🔒 Core: Xray (F&F)' : `🔄 Core: ${sub.coreType === 'xray' ? 'Xray' : 'Sing-box'}`, callback_data: `subcore:${idx}` },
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
    const tokOverride = prefs.proxyAuthMode === 'token' && prefs.proxyTokenId
        ? { proxyAuthMode: 'token', proxyTokenId: prefs.proxyTokenId }
        : (prefs.proxyAuthMode && prefs.proxyAuthMode !== 'inherit' ? { proxyAuthMode: prefs.proxyAuthMode, proxyTokenId: '' } : {});
    if (presetSub) {
        return {
            presetSub,
            prefs,
            options: { ...presetSub, ...tokOverride, autoFlag, dedupe: prefs.dedupe !== false, outputFormat: prefs.outputFormat || presetSub.outputFormat || 'plain' }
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
            fpMode: isFnf ? 'unsafe' : 'random_list',
            genModes: prefs.genModes?.length ? prefs.genModes : ['ip_tls'],
            allowedTransports: normalizeTransports(prefs.allowedTransports),
            ipPoolMode: prefs.ipPoolMode || 'global',
            domainsMode: prefs.domainsMode || 'global',
            portsMode: prefs.portsMode || 'global',
            proxyAuthMode: prefs.proxyAuthMode || 'inherit',
            proxyTokenId: prefs.proxyTokenId || '',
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
    const modeName = presetSub
        ? `Sub Preset: ${presetSub.name} (${presetSub.coreType === 'xray' ? 'Xray' : 'Sing-box'})`
        : `Custom (${options.coreType === 'xray' ? 'Xray' : 'Sing-box'} · ${options.fragmentMode})`;
    const tokObj = options.proxyAuthMode === 'token' ? (config.proxyTokens || []).find(t => t.id === options.proxyTokenId) : null;
    const tokName = options.domainsMode === 'direct' ? 'N/A (Direct)' : (tokObj ? `${tokObj.name} (${tgFormatExpiryShort(tokObj.expiresAt)})` : (options.proxyAuthMode || 'inherit'));
    const poolSummary = `IP=${options.ipPoolMode || 'global'} · Dom=${options.domainsMode === 'direct' ? 'Direct' : (options.domainsMode || 'global')} · Port=${options.portsMode || 'global'}`;
    const text =
        `<b>⚡ Quick Convert (Saved)</b>\n` +
        `───────────────────\n` +
        `📌 Mode: <b>${tgEscapeHtml(modeName)}</b>\n` +
        `🌐 Pools: <code>${poolSummary}</code>\n` +
        `🔑 Token: <b>${tgEscapeHtml(tokName)}</b>\n` +
        `📦 Output: <b>${prefs.outputFormat === 'base64' ? 'Base64' : 'Plain'}</b> · ` +
        `🚩 Flag: <b>${prefs.autoFlag ? 'ON' : 'OFF'}</b> · ` +
        `🧹 Dedupe: <b>${prefs.dedupe ? 'ON' : 'OFF'}</b>\n\n` +
        `<i>Saved permanently — paste any link, subscription URL, Base64, or JSON anywhere in chat to convert instantly!</i>`;

    const rows = [
        ...(hasLast ? [[{ text: '🔄 Re-convert Last Input', callback_data: 'conv_rerun' }]] : []),
        [{ text: '📌 Select Preset', callback_data: 'conv_presets' }, { text: '⚙️ Custom Settings', callback_data: 'conv_cfg' }],
        [{ text: '🔑 Proxy Token', callback_data: 'conv_tok' }, { text: `📦 Output: ${prefs.outputFormat === 'base64' ? 'Base64' : 'Plain'}`, callback_data: 'conv_t:outputFormat' }],
        [
            { text: `🚩 Auto Flag: ${prefs.autoFlag ? 'ON' : 'OFF'}`, callback_data: 'conv_t:autoFlag' },
            { text: `🧹 Dedupe: ${prefs.dedupe ? 'ON' : 'OFF'}`, callback_data: 'conv_t:dedupe' }
        ],
        [{ text: '🏠 Menu', callback_data: 'menu' }]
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
        rows.push([{ text: `${prefs.presetSubId === s.id ? '✓ ' : ''}📋 ${tgShort(s.name, 26)} (${s.coreType === 'xray' ? 'Xray' : 'SB'})`, callback_data: `conv_set:${s.id}` }]);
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
        `Method: <b>${fragLabel}</b> · Modes: <code>${tgEscapeHtml((p.genModes || []).join(', '))}</code>`;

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
        return tgSend(token, chatId, `ℹ️ No tunnelable WebSocket servers found (${res.skippedCount} non-WS/unsupported skipped).`, {
            inline_keyboard: [[{ text: '⚙️ Convert Settings', callback_data: 'conv' }, { text: '🏠 Menu', callback_data: 'menu' }]]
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
    const token = config.telegramBotToken;
    const chatId = String(cb.message?.chat?.id || '');
    const msgId = cb.message?.message_id;
    const data = String(cb.data || '');
    const host = url.host;

    if (['menu', 'subs', 'src', 'net', 'conv', 'auth', 'tools', 'snaps'].includes(data) || data.startsWith('subs:')) {
        await tgClearPromptMode(env, chatId).catch(() => {});
    }
    if (await handleManageCallback(cb, env, ctx, config)) return;
    if (await handleSubEditorCallback(cb, env, config)) return;

    if (data === 'menu' || data === 'menu_open') {
        await tgClearState(env, chatId).catch(() => {});
        const v = tgBuildMainView(config, host);
        if (data === 'menu_open') await tgSend(token, chatId, v.text, v.kb);
        else await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'subs' || data.startsWith('subs:')) {
        const page = data.startsWith('subs:') ? (parseInt(data.slice(5), 10) || 0) : 0;
        const v = tgBuildSubsListView(config, page);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('sub:')) {
        const v = tgBuildSubDetailView(config, parseInt(data.slice(4), 10), host);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('subtog:')) {
        const idx = parseInt(data.slice(7), 10);
        const sub = (config.subscriptions || [])[idx];
        if (!sub) return tgAnswer(token, cb.id, 'Subscription not found', true);
        sub.enabled = sub.enabled === false;
        const saved = await saveConfig(env, config);
        const v = tgBuildSubDetailView(saved, idx, host);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, sub.enabled ? 'Enabled!' : 'Disabled!');
    }
    if (data.startsWith('subcore:')) {
        const idx = parseInt(data.slice(8), 10);
        const sub = (config.subscriptions || [])[idx];
        if (!sub) return tgAnswer(token, cb.id, 'Not found', true);
        if (sub.fragmentMode === 'fnf') return tgAnswer(token, cb.id, 'Locked to Xray while F&F mode is active', true);
        sub.coreType = sub.coreType === 'xray' ? 'singbox' : 'xray';
        const saved = await saveConfig(env, config);
        const v = tgBuildSubDetailView(saved, idx, host);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, `Core switched to ${sub.coreType}`);
    }
    if (data.startsWith('subfmt:')) {
        const idx = parseInt(data.slice(7), 10);
        const sub = (config.subscriptions || [])[idx];
        if (!sub) return tgAnswer(token, cb.id, 'Not found', true);
        sub.outputFormat = sub.outputFormat === 'base64' ? 'plain' : 'base64';
        const saved = await saveConfig(env, config);
        const v = tgBuildSubDetailView(saved, idx, host);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, `Format switched to ${sub.outputFormat}`);
    }
    if (data.startsWith('subdup:')) {
        const idx = parseInt(data.slice(7), 10);
        const orig = (config.subscriptions || [])[idx];
        if (!orig) return tgAnswer(token, cb.id, 'Not found', true);
        const copy = structuredClone(orig);
        copy.id = 'sub_' + generateRandomToken(6);
        copy.name = orig.name + ' (Copy)';
        const taken = new Set((config.subscriptions || []).map(s => normalizePath(s.path).toLowerCase()));
        let nextPath = orig.path + '-copy';
        let n = 2;
        while (taken.has(nextPath.toLowerCase())) nextPath = `${orig.path}-copy-${n++}`;
        copy.path = nextPath;
        config.subscriptions.push(copy);
        const saved = await saveConfig(env, config);
        const v = tgBuildSubDetailView(saved, saved.subscriptions.length - 1, host);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Subscription duplicated!');
    }
    if (data.startsWith('subdel:')) {
        const idx = parseInt(data.slice(7), 10);
        const sub = (config.subscriptions || [])[idx];
        if (!sub) return tgAnswer(token, cb.id, 'Not found', true);
        await tgEdit(token, chatId, msgId, `⚠️ Delete subscription <b>${tgEscapeHtml(sub.name)}</b> (<code>${tgEscapeHtml(sub.path)}</code>)?`, {
            inline_keyboard: [[{ text: '🗑 Yes, Delete', callback_data: `subdelok:${idx}` }, { text: 'Cancel', callback_data: `sub:${idx}` }]]
        });
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('subdelok:')) {
        const idx = parseInt(data.slice(9), 10);
        if (config.subscriptions?.[idx]) {
            config.subscriptions.splice(idx, 1);
            config = await saveConfig(env, config);
        }
        const v = tgBuildSubsListView(config, Math.floor(idx / TG_PAGE_SIZE));
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Subscription deleted!');
    }
    if (data.startsWith('subfile:')) {
        const idx = parseInt(data.slice(8), 10);
        const sub = (config.subscriptions || [])[idx];
        if (!sub) return tgAnswer(token, cb.id, 'Not found', true);
        await tgAnswer(token, cb.id, 'Generating config file...');
        const fakeReq = new Request(`https://${host}${sub.path}`);
        const built = await buildSubscriptionContent(fakeReq, env, ctx, config, sub);
        if (!built.output || !built.count) {
            return tgSend(token, chatId, `⚠️ <b>${tgEscapeHtml(sub.name)}</b> generated 0 nodes. Check Sources &amp; Generation Modes.`);
        }
        const ext = (sub.coreType === 'singbox' && sub.outputFormat === 'plain') ? 'json' : 'txt';
        const safeName = (sub.name || 'sub').replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'sub';
        return tgSendDocument(token, chatId, `${safeName}.${ext}`, built.output, built.contentType, `📄 <b>${tgEscapeHtml(sub.name)}</b> (${built.count} nodes)`);
    }
    if (data.startsWith('subqr:')) {
        const idx = parseInt(data.slice(6), 10);
        const sub = (config.subscriptions || [])[idx];
        if (!sub) return tgAnswer(token, cb.id, 'Not found', true);
        const fullUrl = `https://${host}${sub.path}${sub.name ? '#' + encodeURIComponent(sub.name) : ''}`;
        await tgAnswer(token, cb.id, 'Generating QR...');
        const png = encodeQrPng(fullUrl);
        return tgSendPhoto(token, chatId, 'subscription-qr.png', png, `<b>${tgEscapeHtml(sub.name)}</b>\n<code>${tgEscapeHtml(fullUrl)}</code>`);
    }
    const tgHasLastConv = async () => !!(await env.KV.get(`tg_last_conv:${chatId}`).catch(() => null));
    if (data === 'conv' || data === 'conv_open') {
        const v = tgBuildConvertView(config, await tgHasLastConv());
        if (data === 'conv_open') await tgSend(token, chatId, v.text, v.kb);
        else await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'conv_rerun') {
        const rawLast = await env.KV.get(`tg_last_conv:${chatId}`);
        if (!rawLast) return tgAnswer(token, cb.id, 'Last input expired (30m). Paste links again.', true);
        const last = JSON.parse(rawLast);
        await tgAnswer(token, cb.id, 'Re-converting with current settings...');
        return tgRunConvertAndReply(token, chatId, last.rawInput, env, ctx, config, host);
    }
    if (data === 'conv_presets') {
        const v = tgBuildConvertPresetsView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'conv_cfg') {
        const v = tgBuildConvertSettingsView(config, await tgHasLastConv());
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'conv_modes') {
        const v = tgBuildConvertModesView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'conv_trs') {
        const v = tgBuildConvertTransportsView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('conv_tr:')) {
        const tr = data.slice(8);
        const prefs = tgGetConvertPrefs(config);
        prefs.presetSubId = '';
        const set = new Set(normalizeTransports(prefs.allowedTransports));
        if (set.has(tr)) {
            if (set.size <= 1) return tgAnswer(token, cb.id, 'Keep at least 1 transport active', true);
            set.delete(tr);
        } else if (ALL_TRANSPORTS.includes(tr)) set.add(tr);
        prefs.allowedTransports = [...set];
        config.telegramConvertPrefs = prefs;
        config = await saveConfig(env, config);
        const v = tgBuildConvertTransportsView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Transports updated!');
    }
    if (data === 'conv_tok') {
        const v = tgBuildConvertTokenView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('conv_tokset:')) {
        const val = data.slice(12);
        const prefs = tgGetConvertPrefs(config);
        if (val.startsWith('t:')) {
            const tok = (config.proxyTokens || [])[parseInt(val.slice(2), 10)];
            if (tok) { prefs.proxyAuthMode = 'token'; prefs.proxyTokenId = tok.id; }
        } else {
            prefs.proxyAuthMode = val;
            prefs.proxyTokenId = '';
        }
        config.telegramConvertPrefs = prefs;
        config = await saveConfig(env, config);
        const v = tgBuildConvertView(config, await tgHasLastConv());
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Convert token updated!');
    }
    if (data.startsWith('conv_set:')) {
        const id = data.slice(9);
        const prefs = tgGetConvertPrefs(config);
        prefs.presetSubId = id === 'custom' ? '' : id;
        config.telegramConvertPrefs = prefs;
        config = await saveConfig(env, config);
        const v = tgBuildConvertView(config, await tgHasLastConv());
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Preset saved permanently!');
    }
    if (data.startsWith('conv_t:')) {
        const key = data.slice(7);
        const prefs = tgGetConvertPrefs(config);
        const isCustomOnly = ['ipPoolMode', 'domainsMode', 'portsMode', 'coreType', 'fragmentMode', 'allowInsecure', 'randomizeSniPrefix', 'randomizeHeaders'].includes(key);
        if (isCustomOnly) prefs.presetSubId = '';
        if (['ipPoolMode', 'domainsMode', 'portsMode'].includes(key)) {
            prefs[key] = prefs[key] === 'direct' ? 'global' : 'direct';
        } else if (key === 'coreType') {
            if (prefs.fragmentMode === 'fnf') return tgAnswer(token, cb.id, 'Core is locked to Xray in F&F mode', true);
            prefs.coreType = prefs.coreType === 'xray' ? 'singbox' : 'xray';
        } else if (key === 'outputFormat') {
            prefs.outputFormat = prefs.outputFormat === 'base64' ? 'plain' : 'base64';
        } else if (key === 'fragmentMode') {
            const order = ['none', 'tls_fragment', 'tls_record_fragment', 'fnf'];
            prefs.fragmentMode = order[(order.indexOf(prefs.fragmentMode) + 1) % order.length];
            if (prefs.fragmentMode === 'fnf') prefs.coreType = 'xray';
        } else if (['autoFlag', 'dedupe', 'allowInsecure', 'randomizeSniPrefix', 'randomizeHeaders'].includes(key)) {
            prefs[key] = !prefs[key];
        }
        config.telegramConvertPrefs = prefs;
        config = await saveConfig(env, config);
        const hasL = await tgHasLastConv(); const v = isCustomOnly ? tgBuildConvertSettingsView(config, hasL) : tgBuildConvertView(config, hasL);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Saved!');
    }
    if (data.startsWith('conv_m:')) {
        const m = data.slice(7);
        const prefs = tgGetConvertPrefs(config);
        prefs.presetSubId = '';
        const set = new Set(prefs.genModes || ['ip_tls']);
        if (set.has(m)) {
            if (set.size <= 1) return tgAnswer(token, cb.id, 'Keep at least 1 generation mode active', true);
            set.delete(m);
        } else set.add(m);
        prefs.genModes = [...set];
        config.telegramConvertPrefs = prefs;
        config = await saveConfig(env, config);
        const v = tgBuildConvertModesView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Modes updated!');
    }
    if (data === 'conv_reset') {
        const v = tgConfirmView('⚠️ Reset all Quick Convert settings back to defaults?', '↺ Yes, Reset', 'conv_reset_ok', 'conv_cfg');
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'conv_reset_ok') {
        config.telegramConvertPrefs = structuredClone(DEFAULT_TG_CONVERT_PREFS);
        config = await saveConfig(env, config);
        const v = tgBuildConvertSettingsView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Reset to defaults!');
    }
    if (data === 'conv_file' || data === 'conv_b64' || data === 'conv_geo' || data === 'conv_qr' || data === 'conv_reflag') {
        const rawLast = await env.KV.get(`tg_last_conv:${chatId}`);
        if (!rawLast) return tgAnswer(token, cb.id, 'Last conversion expired (10m). Paste links again.', true);
        const last = JSON.parse(rawLast);
        if (data === 'conv_reflag') {
            await tgAnswer(token, cb.id, 'Re-converting with country flags...');
            return tgRunConvertAndReply(token, chatId, last.rawInput, env, ctx, config, host, true);
        }
        if (data === 'conv_file') {
            await tgAnswer(token, cb.id, 'Sending file...');
            const isSb = last.coreType === 'singbox';
            return tgSendDocument(token, chatId, `edgerelay-converted.${isSb ? 'json' : 'txt'}`, last.plainAll, isSb ? 'application/json' : 'text/plain', '📄 Converted Output (Plain)');
        }
        if (data === 'conv_b64') {
            await tgAnswer(token, cb.id);
            if (last.base64All.length <= 3400) return tgSend(token, chatId, `<b>📦 Base64 Output</b>\n\n<pre>${tgEscapeHtml(last.base64All)}</pre>`);
            return tgSendDocument(token, chatId, 'edgerelay-converted-b64.txt', last.base64All, 'text/plain', '📦 Converted Output (Base64)');
        }
        if (data === 'conv_qr') {
            if (!last.firstUri) return tgAnswer(token, cb.id, 'No single URI available for QR', true);
            await tgAnswer(token, cb.id, 'Generating QR...');
            const png = encodeQrPng(last.firstUri);
            return tgSendPhoto(token, chatId, 'server-qr.png', png, `<b>${tgEscapeHtml(last.firstTag || 'Converted Server')}</b>`);
        }
        if (data === 'conv_geo') {
            await tgAnswer(token, cb.id, 'Resolving GeoIP...');
            const items = last.geoItems || [];
            const missing = [...new Set(items.filter(g => g.host && !g.cc).map(g => g.host.replace(/[\[\]]/g, '')))];
            const liveMap = missing.length ? await lookupGeoBatch(env, ctx, missing, config, 24) : {};
            const lines = [];
            items.forEach((g, idx) => {
                const cleanHost = (g.host || '').replace(/[\[\]]/g, '');
                if (!cleanHost) return;
                const live = liveMap[cleanHost];
                const cc = g.cc || live?.countryCode || '';
                const flag = g.flag || live?.flag || '';
                const country = g.country || live?.countryName || '';
                const ip = g.ip || live?.ip || '?';
                const loc = cc ? `${flag ? flag + ' ' : ''}${country || cc} (${cc})` : 'Unknown';
                const ipPart = ip && ip !== cleanHost ? ` → <code>${tgEscapeHtml(ip)}</code>` : '';
                lines.push(`${idx + 1}. <code>${tgEscapeHtml(tgShort(cleanHost, 28))}</code>${ipPart} · <b>${tgEscapeHtml(loc)}</b>`);
            });
            let out = `<b>🌍 Origin Server GeoIP (${lines.length})</b>\n\n` + (lines.join('\n') || 'No origin hosts found.');
            if (out.length > 4000) out = out.slice(0, 3960) + '\n… <i>(truncated)</i>';
            return tgSend(token, chatId, out);
        }
    }
    if (data === 'auth') {
        const v = tgBuildAuthView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'auth_tog') {
        const nextState = !config.enableProxyAuth;
        const v = tgConfirmView(
            `⚠️ <b>${nextState ? 'Enable' : 'Disable'} Global Proxy Auth?</b>\n${nextState ? 'All relay WS connections will require a valid token.' : 'Relay WS connections will no longer require the global token.'}`,
            nextState ? '🔒 Yes, Enable' : '🔓 Yes, Disable',
            'auth_tog_ok',
            'auth'
        );
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'auth_tog_ok') {
        config.enableProxyAuth = !config.enableProxyAuth;
        if (config.enableProxyAuth && !(config.proxyTokens || []).length) {
            const def = normalizeProxyToken({ id: '__global__', name: 'Default Global Token', token: tgRandomSecret(22) });
            config.proxyTokens = [def];
            config.defaultProxyTokenId = def.id;
        } else if (config.enableProxyAuth && !config.defaultProxyTokenId && config.proxyTokens.length) {
            config.defaultProxyTokenId = config.proxyTokens[0].id;
        }
        const saved = await saveConfig(env, config);
        const v = tgBuildAuthView(saved);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, saved.enableProxyAuth ? 'Global Proxy Auth ON' : 'Global Proxy Auth OFF');
    }
    if (data.startsWith('tok_def:')) {
        const idx = parseInt(data.slice(8), 10);
        const t = (config.proxyTokens || [])[idx];
        if (!t) return tgAnswer(token, cb.id, 'Not found', true);
        config.defaultProxyTokenId = t.id;
        config = await saveConfig(env, config);
        const v = tgBuildTokenDetailView(config, idx);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, `"${t.name}" set as Default!`);
    }
    if (data.startsWith('toks:')) {
        const [, flt, pStr] = data.split(':');
        const v = tgBuildTokensListView(config, flt || 'all', parseInt(pStr, 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('tok_v:')) {
        const v = tgBuildTokenDetailView(config, parseInt(data.slice(6), 10));
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'tok_new') {
        const st = await tgGetState(env, chatId);
        st.mode = 'tok_new';
        await tgSetState(env, chatId, st);
        await tgEdit(token, chatId, msgId, '🔑 Send a name/label for the new Proxy Token (e.g. <code>Ali VIP</code>).\n\nSend /cancel to abort.', { inline_keyboard: [[{ text: '✖ Cancel', callback_data: 'toks:all:0' }]] });
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('tok_ext:')) {
        const [, idxStr, daysStr] = data.split(':');
        const idx = parseInt(idxStr, 10), days = parseInt(daysStr, 10);
        const t = (config.proxyTokens || [])[idx];
        if (!t) return tgAnswer(token, cb.id, 'Token not found', true);
        if (days === 0) t.expiresAt = 0;
        else t.expiresAt = ((t.expiresAt && t.expiresAt > Date.now()) ? t.expiresAt : Date.now()) + days * 86400000;
        config = await saveConfig(env, config);
        const v = tgBuildTokenDetailView(config, idx);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, days === 0 ? 'Set to Unlimited' : `Extended +${days}d`);
    }
    if (data.startsWith('tok_tog:')) {
        const idx = parseInt(data.slice(8), 10);
        const t = (config.proxyTokens || [])[idx];
        if (!t) return tgAnswer(token, cb.id, 'Token not found', true);
        t.enabled = t.enabled === false;
        config = await saveConfig(env, config);
        const v = tgBuildTokenDetailView(config, idx);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, t.enabled ? 'Token enabled' : 'Token disabled');
    }
    if (data.startsWith('tok_ip:')) {
        const idx = parseInt(data.slice(7), 10);
        const curIps = (config.proxyTokens || [])[idx]?.maxIps || 0;
        const st = await tgGetState(env, chatId);
        st.mode = 'tok_ip'; st.targetIdx = idx;
        await tgSetState(env, chatId, st);
        await tgEdit(token, chatId, msgId, `👥 Current Soft Max IPs: <code>${curIps}</code>${curIps === 0 ? ' (Unlimited)' : ''}\n\nSend new value (<code>0</code> = Unlimited, e.g. <code>2</code>) or /cancel:`, { inline_keyboard: [[{ text: '✖ Cancel', callback_data: `tok_v:${idx}` }]] });
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('tok_rot:')) {
        const idx = parseInt(data.slice(8), 10);
        const t = (config.proxyTokens || [])[idx];
        if (!t) return tgAnswer(token, cb.id, 'Not found', true);
        const v = tgConfirmView(`⚠️ Rotate secret for token <b>${tgEscapeHtml(t.name)}</b>?\nAll WS links signed with it will stop working!`, '🔄 Yes, Rotate', `tok_rotok:${idx}`, `tok_v:${idx}`);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('tok_rotok:')) {
        const idx = parseInt(data.slice(10), 10);
        const t = (config.proxyTokens || [])[idx];
        if (!t) return tgAnswer(token, cb.id, 'Not found', true);
        t.token = tgRandomSecret(22);
        config = await saveConfig(env, config);
        const v = tgBuildTokenDetailView(config, idx);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Secret rotated!', true);
    }
    if (data.startsWith('tok_del:')) {
        const idx = parseInt(data.slice(8), 10);
        const t = (config.proxyTokens || [])[idx];
        if (!t) return tgAnswer(token, cb.id, 'Not found', true);
        const v = tgConfirmView(`⚠️ Permanently delete token <b>${tgEscapeHtml(t.name)}</b>?\nAll WS links signed with it will be revoked!`, '🗑 Yes, Delete', `tok_delok:${idx}`, `tok_v:${idx}`);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('tok_delok:')) {
        const idx = parseInt(data.slice(10), 10);
        const t = (config.proxyTokens || [])[idx];
        if (t) {
            const delId = t.id;
            config.proxyTokens.splice(idx, 1);
            (config.subscriptions || []).forEach(s => { if (s.proxyTokenId === delId) { s.proxyTokenId = ''; s.proxyAuthMode = 'inherit'; } });
            config = await saveConfig(env, config);
        }
        const v = tgBuildTokensListView(config, 'all', 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Token deleted!');
    }
    if (data === 'tools') {
        const v = tgBuildToolsView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'edit_web') {
        const st = await tgGetState(env, chatId);
        st.mode = 'edit_web';
        await tgSetState(env, chatId, st);
        await tgEdit(token, chatId, msgId, `🌐 Current Fallback Website:\n<code>${tgEscapeHtml(config.defaultWebsite || '')}</code>\n\nSend the new URL (e.g. <code>https://example.com</code>) or /cancel:`, {
            inline_keyboard: [[{ text: '✖ Cancel', callback_data: 'tools' }]]
        });
        return tgAnswer(token, cb.id);
    }
    if (data === 'snaps') {
        const v = await tgBuildSnapshotsView(env);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'snap_new') {
        const { adminPassword, ...safeCfg } = config;
        const list = await tgReadSnapshots(env);
        list.unshift({
            id: 'bk_' + generateRandomToken(8),
            name: 'TG ' + new Date().toISOString().slice(0, 16).replace('T', ' '),
            createdAt: new Date().toISOString(),
            version: APP_VERSION,
            summary: { subs: (safeCfg.subscriptions || []).length, sources: (safeCfg.customServers || []).length + (safeCfg.defaultSublink || []).length, ips: (safeCfg.ipList || []).length },
            config: safeCfg
        });
        await env.KV.put('edgerelay_backups', JSON.stringify(list.slice(0, 10)));
        const v = await tgBuildSnapshotsView(env);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Snapshot saved!');
    }
    if (data.startsWith('snap_res:')) {
        const idx = parseInt(data.slice(9), 10);
        const list = await tgReadSnapshots(env);
        const bk = list[idx];
        if (!bk) return tgAnswer(token, cb.id, 'Snapshot not found', true);
        await tgEdit(token, chatId, msgId, `⚠️ Restore snapshot <b>${tgEscapeHtml(bk.name)}</b>?\nThis overwrites your current config (Admin Password is preserved).`, {
            inline_keyboard: [[{ text: '♻️ Yes, Restore', callback_data: `snap_resok:${idx}` }, { text: 'Cancel', callback_data: 'snaps' }]]
        });
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('snap_resok:')) {
        const idx = parseInt(data.slice(11), 10);
        const list = await tgReadSnapshots(env);
        const bk = list[idx];
        if (!bk?.config) return tgAnswer(token, cb.id, 'Snapshot not found', true);
        await saveConfig(env, { ...DEFAULT_CONFIG, ...bk.config, adminPassword: config.adminPassword });
        const v = await tgBuildSnapshotsView(env);
        await tgEdit(token, chatId, msgId, '✅ Configuration restored!\n\n' + v.text, v.kb);
        return tgAnswer(token, cb.id, 'Restored!', true);
    }
    if (data.startsWith('snap_del:')) {
        const idx = parseInt(data.slice(9), 10);
        const list = await tgReadSnapshots(env);
        const bk = list[idx];
        if (!bk) return tgAnswer(token, cb.id, 'Snapshot not found', true);
        const v = tgConfirmView(`⚠️ Permanently delete snapshot <b>${tgEscapeHtml(bk.name || 'Snapshot')}</b>?`, '🗑 Yes, Delete', `snap_del_ok:${idx}`, 'snaps');
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data.startsWith('snap_del_ok:')) {
        const idx = parseInt(data.slice(12), 10);
        const list = await tgReadSnapshots(env);
        if (list[idx]) {
            list.splice(idx, 1);
            await env.KV.put('edgerelay_backups', JSON.stringify(list));
        }
        const v = await tgBuildSnapshotsView(env);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id, 'Snapshot deleted!');
    }
    if (data === 'clear_sub') {
        const v = tgConfirmView('⚠️ Clear all cached external subscription responses (<code>sub_cache:*</code>)?', '🧹 Yes, Clear', 'clear_sub_ok', 'tools');
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'clear_sub_ok') {
        let cleared = 0;
        const list = await env.KV.list({ prefix: 'sub_cache:' });
        await Promise.all(list.keys.map(k => { cleared++; return env.KV.delete(k.name); }));
        const v = tgBuildToolsView(config);
        await tgEdit(token, chatId, msgId, `✅ Cleared <b>${cleared}</b> cached subscription(s).\n\n${v.text}`, v.kb);
        return tgAnswer(token, cb.id, `Cleared ${cleared} cached sub(s)!`);
    }
    if (data === 'clear_geo') {
        const v = tgConfirmView('⚠️ Clear all cached GeoIP lookups (7-day KV map)?', '🗺 Yes, Clear', 'clear_geo_ok', 'tools');
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return tgAnswer(token, cb.id);
    }
    if (data === 'clear_geo_ok') {
        await env.KV.delete('geo_cache_map');
        const v = tgBuildToolsView(config);
        await tgEdit(token, chatId, msgId, `✅ GeoIP cache cleared.\n\n${v.text}`, v.kb);
        return tgAnswer(token, cb.id, 'GeoIP cache cleared!');
    }
    if (data === 'backup') {
        await tgAnswer(token, cb.id, 'Preparing backup JSON...');
        const { adminPassword, ...safeCfg } = config;
        const bundle = { app: 'EdgeRelay', version: APP_VERSION, exportedAt: new Date().toISOString(), config: safeCfg };
        const fname = `edgerelay-backup-${new Date().toISOString().slice(0, 10)}.json`;
        return tgSendDocument(token, chatId, fname, JSON.stringify(bundle, null, 2), 'application/json', `💾 EdgeRelay Backup (${APP_VERSION}, password excluded)`);
    }
    if (data === 'check_upd') {
        await tgAnswer(token, cb.id, 'Checking GitHub...');
        const info = await checkLatestRelease(env, ctx, true);
        if (info.error) return tgSend(token, chatId, `⚠️ Update check failed: ${tgEscapeHtml(info.error)}`);
        if (info.updateAvailable) {
            return tgSend(token, chatId, `🆕 <b>Update Available!</b>\nCurrent: <code>${tgEscapeHtml(APP_VERSION)}</code> → Latest: <code>${tgEscapeHtml(info.tagName)}</code>\n\n🔗 ${tgEscapeHtml(info.htmlUrl || GITHUB_REPO_URL)}`);
        }
        return tgSend(token, chatId, `✅ You are running the latest version (<code>${tgEscapeHtml(APP_VERSION)}</code>).`);
    }
    return tgAnswer(token, cb.id);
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
                if (!label) label = await detectSubLinkTitle(subUrl, env, ctx);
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