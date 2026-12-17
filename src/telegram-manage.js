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