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
