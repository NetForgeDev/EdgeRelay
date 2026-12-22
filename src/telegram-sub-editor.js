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