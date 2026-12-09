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
    return {
        text:
            `<b>🔌 Input Sources</b>\n` +
            `───────────────────\n` +
            `📝 Custom Servers (WS): <b>${csCount}</b>\n` +
            `🔗 External Sub Links: <b>${slCount}</b>\n\n` +
            `Select a category to view, add, edit, or delete:`,
        kb: {
            inline_keyboard: [
                [{ text: `📝 Custom Servers (${csCount})`, callback_data: 'cs:0' }],
                [{ text: `🔗 External Sub Links (${slCount})`, callback_data: 'sl:0' }],
                [{ text: '🏠 Menu', callback_data: 'menu' }]
            ]
        }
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
            `Remove Duplicates: <b>${dedupeOn ? '✅ ON' : '⛔ OFF'}</b>\n` +
            infoLines + `\nURL:\n<code>${tgEscapeHtml(urlStr)}</code>`,
        kb: {
            inline_keyboard: [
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

async function handleManageCallback(cb, env, ctx, config) {
    const token = config.telegramBotToken;
    const chatId = String(cb.message?.chat?.id || '');
    const msgId = cb.message?.message_id;
    const data = String(cb.data || '');

    if (data === 'noop') { await tgAnswer(token, cb.id); return true; }
    if (data === 'src') { const v = tgBuildSourcesHub(config); await tgEdit(token, chatId, msgId, v.text, v.kb); await tgAnswer(token, cb.id); return true; }
    if (data === 'net') { const v = tgBuildNetworkHub(config); await tgEdit(token, chatId, msgId, v.text, v.kb); await tgAnswer(token, cb.id); return true; }
    if (data === 'dom') { const v = tgBuildDomainsHub(config); await tgEdit(token, chatId, msgId, v.text, v.kb); await tgAnswer(token, cb.id); return true; }
    if (data === 'ports') { const v = tgBuildPortsView(config); await tgEdit(token, chatId, msgId, v.text, v.kb); await tgAnswer(token, cb.id); return true; }

    if (data.startsWith('cs:')) {
        const v = tgBuildCustomServersView(config, parseInt(data.slice(3), 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('cs_v:')) {
        const v = tgBuildCustomServerDetail(config, parseInt(data.slice(5), 10));
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('cs_flds:')) {
        const v = tgBuildCustomServerFields(config, parseInt(data.slice(8), 10));
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('cs_ftls:')) {
        const idx = parseInt(data.slice(8), 10);
        const raw = (config.customServers || [])[idx];
        const m = tgParseCustomMeta(raw);
        if (m) {
            config.customServers[idx] = tgUpdateCustomField(raw, 'tls', !m.tls);
            config = await saveConfig(env, config);
        }
        const v = tgBuildCustomServerFields(config, idx);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, 'TLS toggled');
        return true;
    }
    if (data.startsWith('cs_f:')) {
        const [, idxStr, field] = data.split(':');
        const idx = parseInt(idxStr, 10);
        const labels = {
            name: 'Name / Remarks (send - to clear)', id: 'UUID / Password',
            addr: 'Server Address (IP or domain)', port: 'Server Port (1-65535)',
            host: 'WS Host (send - to clear)', path: 'WS Path (e.g. /ws)', sni: 'TLS SNI (send - to clear)'
        };
        if (!labels[field]) { await tgAnswer(token, cb.id); return true; }
        const curMeta = tgParseCustomMeta((config.customServers || [])[idx]);
        const curVal = curMeta ? (curMeta[field] || '') : '';
        const st = await tgGetState(env, chatId);
        st.mode = 'cs_field'; st.targetIdx = idx; st.targetField = field;
        await tgSetState(env, chatId, st);
        await tgEdit(token, chatId, msgId, `✏️ Server <b>#${idx + 1}</b> — <b>${labels[field]}</b>\nCurrent: <code>${tgEscapeHtml(curVal || '(empty)')}</code>\n\nSend the new value or /cancel:`, {
            inline_keyboard: [[{ text: '✖ Cancel', callback_data: `cs_flds:${idx}` }]]
        });
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('cs_geo:') || data.startsWith('cs_flag:')) {
        const isFlag = data.startsWith('cs_flag:');
        const idx = parseInt(data.slice(isFlag ? 8 : 7), 10);
        const raw = (config.customServers || [])[idx];
        const m = tgParseCustomMeta(raw);
        if (!m?.addr) { await tgAnswer(token, cb.id, 'Invalid server address', true); return true; }
        await tgAnswer(token, cb.id, 'Looking up GeoIP...');
        const host = m.addr.replace(/[\[\]]/g, '');
        const res = await lookupGeoBatch(env, ctx, [host], config, 12);
        const geo = res[host] || null;
        if (isFlag && geo?.flag) {
            const cur = cleanStr(m.name);
            const cleaned = startsWithFlagEmoji(cur) ? cur.replace(/^[\u{1F1E6}-\u{1F1FF}]{2}\s*/u, '') : cur;
            config.customServers[idx] = tgRenameCustomLink(raw, `${geo.flag} ${cleaned}`.trim());
            config = await saveConfig(env, config);
        }
        const v = tgBuildCustomServerDetail(config, idx, geo);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        return true;
    }
    if (data === 'cs_flagall' || data === 'cs_flagall_ok') {
        const targets = [];
        (config.customServers || []).forEach((raw, idx) => {
            const m = tgParseCustomMeta(raw);
            if (m?.addr && !startsWithFlagEmoji(m.name)) targets.push({ idx, raw, m, host: m.addr.replace(/[\[\]]/g, '') });
        });
        if (!targets.length) { await tgAnswer(token, cb.id, 'All servers already have flags!', true); return true; }
        if (data === 'cs_flagall') {
            const v = tgConfirmView(`🚩 Detect countries and prepend flag emojis to <b>${targets.length}</b> unflagged custom server(s)?`, '🚩 Yes, Auto Flag', 'cs_flagall_ok', 'cs:0');
            await tgEdit(token, chatId, msgId, v.text, v.kb);
            await tgAnswer(token, cb.id);
            return true;
        }
        await tgAnswer(token, cb.id, `Detecting countries for ${targets.length} server(s)...`);
        const geoMap = await lookupGeoBatch(env, ctx, targets.map(t => t.host), config, 34);
        let updated = 0;
        for (const t of targets) {
            const geo = geoMap[t.host];
            if (geo?.flag) {
                config.customServers[t.idx] = tgRenameCustomLink(t.raw, `${geo.flag} ${t.m.name}`.trim());
                updated++;
            }
        }
        if (updated > 0) config = await saveConfig(env, config);
        const v = tgBuildCustomServersView(config, 0);
        await tgEdit(token, chatId, msgId, `✅ Flagged <b>${updated}</b> / ${targets.length} server(s).\n\n` + v.text, v.kb);
        return true;
    }
    if (data === 'cs_add' || data.startsWith('cs_ed:') || data.startsWith('cs_ren:')) {
        const st = await tgGetState(env, chatId);
        if (data === 'cs_add') {
            st.mode = 'add_srv';
            await tgSetState(env, chatId, st);
            await tgEdit(token, chatId, msgId, '📝 Send one or more <b>WebSocket</b> server links (<code>vless://</code>, <code>vmess://</code>, <code>trojan://</code>) to add.\n\nSend /cancel to abort.', { inline_keyboard: [[{ text: '✖ Cancel', callback_data: 'cs:0' }]] });
        } else if (data.startsWith('cs_ed:')) {
            const idx = parseInt(data.slice(6), 10);
            const curRaw = (config.customServers || [])[idx] || '';
            st.mode = 'ed_srv'; st.targetIdx = idx;
            await tgSetState(env, chatId, st);
            await tgEdit(token, chatId, msgId, `✏️ Replace Custom Server <b>#${idx + 1}</b>\nCurrent:\n<code>${tgEscapeHtml(tgShort(curRaw, 450))}</code>\n\nSend the new link or /cancel:`, { inline_keyboard: [[{ text: '✖ Cancel', callback_data: `cs_v:${idx}` }]] });
        } else {
            const idx = parseInt(data.slice(7), 10);
            const curName = tgParseCustomMeta((config.customServers || [])[idx])?.name || '';
            st.mode = 'ren_srv'; st.targetIdx = idx;
            await tgSetState(env, chatId, st);
            await tgEdit(token, chatId, msgId, `🏷 Rename Custom Server <b>#${idx + 1}</b>\nCurrent: <code>${tgEscapeHtml(curName || '(none)')}</code>\n\nSend the new name or /cancel:`, { inline_keyboard: [[{ text: '✖ Cancel', callback_data: `cs_v:${idx}` }]] });
        }
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('cs_del:')) {
        const idx = parseInt(data.slice(7), 10);
        await tgEdit(token, chatId, msgId, `⚠️ Delete Custom Server <b>#${idx + 1}</b>?`, {
            inline_keyboard: [[{ text: '🗑 Yes, Delete', callback_data: `cs_delok:${idx}` }, { text: 'Cancel', callback_data: `cs_v:${idx}` }]]
        });
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('cs_delok:')) {
        const idx = parseInt(data.slice(9), 10);
        if (config.customServers?.[idx] !== undefined) {
            config.customServers.splice(idx, 1);
            config = await saveConfig(env, config);
        }
        const v = tgBuildCustomServersView(config, Math.floor(idx / TG_PAGE_SIZE));
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, 'Server deleted!');
        return true;
    }

    if (data.startsWith('sl:')) {
        const v = tgBuildSubLinksView(config, parseInt(data.slice(3), 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('sl_v:')) {
        const idx = parseInt(data.slice(5), 10);
        const urlStr = (config.defaultSublink || [])[idx] || '';
        const metaMap = urlStr ? await readSubMetaMap(env) : {};
        const v = tgBuildSubLinkDetail(config, idx, metaMap[urlStr] || null);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('sl_dedup:')) {
        const idx = parseInt(data.slice(9), 10);
        const urlStr = (config.defaultSublink || [])[idx];
        if (!urlStr) { await tgAnswer(token, cb.id, 'Not found', true); return true; }
        if (!config.sublinkDedupe || typeof config.sublinkDedupe !== 'object') config.sublinkDedupe = {};
        if (config.sublinkDedupe[urlStr] === false) delete config.sublinkDedupe[urlStr];
        else config.sublinkDedupe[urlStr] = false;
        config = await saveConfig(env, config);
        const v = tgBuildSubLinkDetail(config, idx);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, config.sublinkDedupe[urlStr] === false ? 'Dedupe OFF for this link' : 'Dedupe ON for this link');
        return true;
    }
    if (data.startsWith('sl_det:')) {
        const idx = parseInt(data.slice(7), 10);
        const urlStr = (config.defaultSublink || [])[idx];
        if (!urlStr) { await tgAnswer(token, cb.id, 'Not found', true); return true; }
        await tgAnswer(token, cb.id, 'Fetching title & traffic info...');
        const meta = await detectSubLinkMeta(urlStr, env, ctx, true);
        if (meta.name) {
            if (!config.sublinkNames || typeof config.sublinkNames !== 'object') config.sublinkNames = {};
            config.sublinkNames[urlStr] = meta.name;
            config = await saveConfig(env, config);
        }
        const v = tgBuildSubLinkDetail(config, idx, meta);
        const note = (meta.name || meta.userinfo) ? '✅ Updated subscription info!\n\n' : 'ℹ️ No title or traffic headers found.\n\n';
        await tgEdit(token, chatId, msgId, note + v.text, v.kb);
        return true;
    }
    if (data === 'sl_add' || data.startsWith('sl_ren:')) {
        const st = await tgGetState(env, chatId);
        if (data === 'sl_add') {
            st.mode = 'add_sub';
            await tgSetState(env, chatId, st);
            await tgEdit(token, chatId, msgId, '🔗 Send external subscription URL(s) (<code>https://...</code>). Optional label: <code>URL | Name</code>\n\nSend /cancel to abort.', { inline_keyboard: [[{ text: '✖ Cancel', callback_data: 'sl:0' }]] });
        } else {
            const idx = parseInt(data.slice(7), 10);
            const subUrl = (config.defaultSublink || [])[idx] || '';
            const curLbl = (config.sublinkNames || {})[subUrl] || '';
            st.mode = 'ren_sub'; st.targetIdx = idx;
            await tgSetState(env, chatId, st);
            await tgEdit(token, chatId, msgId, `🏷 Rename External Sub Link <b>#${idx + 1}</b>\nCurrent: <code>${tgEscapeHtml(curLbl || '(unnamed)')}</code>\n\nSend a new label (or <code>-</code> to clear, /cancel to abort):`, { inline_keyboard: [[{ text: '✖ Cancel', callback_data: `sl_v:${idx}` }]] });
        }
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('sl_del:')) {
        const idx = parseInt(data.slice(7), 10);
        await tgEdit(token, chatId, msgId, `⚠️ Delete External Sub Link <b>#${idx + 1}</b>?`, {
            inline_keyboard: [[{ text: '🗑 Yes, Delete', callback_data: `sl_delok:${idx}` }, { text: 'Cancel', callback_data: `sl_v:${idx}` }]]
        });
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('sl_delok:')) {
        const idx = parseInt(data.slice(9), 10);
        const removed = config.defaultSublink?.[idx];
        if (removed !== undefined) {
            config.defaultSublink.splice(idx, 1);
            if (config.sublinkNames?.[removed] && !config.defaultSublink.includes(removed)) delete config.sublinkNames[removed];
            if (config.sublinkDedupe && (removed in config.sublinkDedupe) && !config.defaultSublink.includes(removed)) delete config.sublinkDedupe[removed];
            config = await saveConfig(env, config);
        }
        const v = tgBuildSubLinksView(config, Math.floor(idx / TG_PAGE_SIZE));
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, 'Sub link deleted!');
        return true;
    }

    if (data.startsWith('ip:')) {
        const [, filter, pageStr] = data.split(':');
        const v = tgBuildIpPoolView(config, filter || 'all', parseInt(pageStr, 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('ip_v:')) {
        const [, idxStr, filter, pageStr] = data.split(':');
        const v = tgBuildIpDetail(config, parseInt(idxStr, 10), filter || 'all', parseInt(pageStr, 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data === 'ip_add' || data.startsWith('ip_ed:')) {
        const st = await tgGetState(env, chatId);
        if (data === 'ip_add') {
            st.mode = 'add_ip';
            await tgSetState(env, chatId, st);
            await tgEdit(token, chatId, msgId, '🌐 Send IP(s), CIDR(s), or domain(s) (comma or newline separated) to add to Global Pool.\n\nSend /cancel to abort.', { inline_keyboard: [[{ text: '✖ Cancel', callback_data: 'ip:all:0' }]] });
        } else {
            const idx = parseInt(data.slice(6), 10);
            st.mode = 'ed_ip'; st.targetIdx = idx;
            await tgSetState(env, chatId, st);
            await tgEdit(token, chatId, msgId, `✏️ Current: <code>${tgEscapeHtml(config.ipList?.[idx] || '')}</code>\nSend the new IP / CIDR / Domain value:\n\nSend /cancel to abort.`, { inline_keyboard: [[{ text: '✖ Cancel', callback_data: `ip_v:${idx}:all:0` }]] });
        }
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('ip_del:')) {
        const [, idxStr, filter, pageStr] = data.split(':');
        const idx = parseInt(idxStr, 10);
        const val = config.ipList?.[idx];
        if (val === undefined) { await tgAnswer(token, cb.id, 'Not found', true); return true; }
        const v = tgConfirmView(`⚠️ Remove <code>${tgEscapeHtml(val)}</code> from IP / Domain Pool?`, '🗑 Yes, Delete', `ip_delok:${idx}:${filter || 'all'}:${pageStr || 0}`, `ip_v:${idx}:${filter || 'all'}:${pageStr || 0}`);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('ip_delok:')) {
        const [, idxStr, filter, pageStr] = data.split(':');
        const idx = parseInt(idxStr, 10);
        if (config.ipList?.[idx] !== undefined) {
            config.ipList.splice(idx, 1);
            config = await saveConfig(env, config);
        }
        const v = tgBuildIpPoolView(config, filter || 'all', parseInt(pageStr, 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, 'Removed from pool!');
        return true;
    }
    if (data === 'ip_dedup') {
        const all = config.ipList || [];
        const dupCount = all.length - new Set(all.map(tgPoolNormalize).filter(Boolean)).size;
        if (!dupCount) { await tgAnswer(token, cb.id, 'No duplicates found', true); return true; }
        const v = tgConfirmView(`🧹 Remove <b>${dupCount}</b> duplicate entry(s) from the Global IP / Domain Pool?`, '🧹 Yes, Dedupe', 'ip_dedup_ok', 'ip:all:0');
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data === 'ip_dedup_ok') {
        const seen = new Set();
        const before = (config.ipList || []).length;
        config.ipList = (config.ipList || []).filter(item => {
            const k = tgPoolNormalize(item);
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
        });
        const removed = before - config.ipList.length;
        if (removed > 0) config = await saveConfig(env, config);
        const v = tgBuildIpPoolView(config, 'all', 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, removed ? `Removed ${removed} duplicate(s)!` : 'No duplicates found');
        return true;
    }

    if (data.startsWith('dom_l:')) {
        const [, kind, pageStr] = data.split(':');
        const v = tgBuildDomainListView(config, kind, parseInt(pageStr, 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('dom_add:')) {
        const kind = data.slice(8);
        const st = await tgGetState(env, chatId);
        st.mode = kind === 'p' ? 'add_dom_p' : 'add_dom_w';
        await tgSetState(env, chatId, st);
        await tgEdit(token, chatId, msgId, `☁️ Send ${kind === 'p' ? 'Pages' : 'Worker'} domain(s) (comma or newline separated).\n\nSend /cancel to abort.`, { inline_keyboard: [[{ text: '✖ Cancel', callback_data: `dom_l:${kind}:0` }]] });
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('dom_del:')) {
        const [, kind, idxStr, pageStr] = data.split(':');
        const idx = parseInt(idxStr, 10);
        const arr = kind === 'p' ? config.domainsPages : config.domainsWorker;
        const dom = arr?.[idx];
        if (!dom) { await tgAnswer(token, cb.id, 'Not found', true); return true; }
        const v = tgConfirmView(`⚠️ Remove ${kind === 'p' ? 'Pages' : 'Worker'} domain <code>${tgEscapeHtml(dom)}</code>?`, '🗑 Yes, Remove', `dom_delok:${kind}:${idx}:${pageStr || 0}`, `dom_l:${kind}:${pageStr || 0}`);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id);
        return true;
    }
    if (data.startsWith('dom_delok:')) {
        const [, kind, idxStr, pageStr] = data.split(':');
        const idx = parseInt(idxStr, 10);
        const arr = kind === 'p' ? config.domainsPages : config.domainsWorker;
        if (arr?.[idx] !== undefined) {
            arr.splice(idx, 1);
            config = await saveConfig(env, config);
        }
        const v = tgBuildDomainListView(config, kind, parseInt(pageStr, 10) || 0);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, 'Domain removed!');
        return true;
    }

    if (data.startsWith('pt:')) {
        const [, kind, portStr] = data.split(':');
        const port = parseInt(portStr, 10);
        const key = kind === 'n' ? 'portListNoTLS' : 'portListTLS';
        const cur = new Set(config[key] || []);
        if (cur.has(port)) cur.delete(port); else cur.add(port);
        config[key] = [...cur];
        config = await saveConfig(env, config);
        const v = tgBuildPortsView(config);
        await tgEdit(token, chatId, msgId, v.text, v.kb);
        await tgAnswer(token, cb.id, `Port ${port} ${cur.has(port) ? 'enabled' : 'disabled'}`);
        return true;
    }

    return false;
}

async function handleManageTextInput(st, text, chatId, env, config) {
    const token = config.telegramBotToken;
    const mode = st.mode;
    if (!mode) return false;

    const clearMode = async () => { delete st.mode; delete st.targetIdx; delete st.targetField; await tgSetState(env, chatId, st); };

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