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
            result[key] = key === 'path' ? decodeURIComponent(val) : val;
            if (key === 'security' || key === 'tls') result.tls = (val === 'tls' || val === '1');
        });
    }
    result.address = result.add;
    return cleanParsedServer(result);
}

function extractOutboundFromJson(out) {
    if (!out || typeof out !== 'object') return { status: 'ignore' };
    if (out.type) {
        if (['direct', 'block', 'dns', 'selector', 'urltest'].includes(out.type)) return { status: 'ignore' };
        if (['vless', 'vmess', 'trojan'].includes(out.type) && out.transport?.type === 'ws' && !out.tls?.reality?.enabled) {
            const parsed = {
                add: out.server, port: out.server_port, id: out.uuid || out.password, password: out.password,
                path: out.transport?.path || '', host: out.transport?.headers?.Host || out.transport?.headers?.host || '',
                tls: out.tls?.enabled || false, sni: out.tls?.server_name || '', net: 'ws', type: 'ws'
            };
            if (out.type === 'vmess') parsed.ps = out.tag || '';
            else parsed.name = out.tag || '';
            return { status: 'ok', item: { parsed: cleanParsedServer(parsed), type: out.type } };
        }
        return { status: 'skip' };
    }
    if (out.protocol) {
        if (['freedom', 'blackhole', 'dns', 'loopback'].includes(out.protocol)) return { status: 'ignore' };
        const stream = out.streamSettings || {};
        if (['vless', 'vmess', 'trojan'].includes(out.protocol) && stream.network === 'ws' && stream.security !== 'reality') {
            const ws = stream.wsSettings || {};
            const tlsSet = stream.tlsSettings || {};
            const flat = out.settings?.address ? out.settings : null;
            const target = flat || (out.protocol === 'trojan' ? out.settings?.servers?.[0] : out.settings?.vnext?.[0]);
            const cred = flat
                ? (out.protocol === 'trojan' ? flat.password : (flat.id || flat.users?.[0]?.id))
                : (out.protocol === 'trojan' ? target?.password : target?.users?.[0]?.id);
            if (!target?.address || !target?.port || !cred) return { status: 'skip' };
            const host = ws.host || ws.headers?.Host || ws.headers?.host || '';
            const parsed = {
                add: target.address, port: target.port, id: cred, password: out.protocol === 'trojan' ? cred : '',
                path: ws.path || '', host, tls: stream.security === 'tls', sni: tlsSet.serverName || host || '', net: 'ws', type: 'ws'
            };
            if (out.protocol === 'vmess') parsed.ps = out.tag || '';
            else parsed.name = out.tag || '';
            return { status: 'ok', item: { parsed: cleanParsedServer(parsed), type: out.protocol } };
        }
        return { status: 'skip' };
    }
    return { status: 'ignore' };
}

function parseConfigSource(rawText, depth = 0) {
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
                    const res = extractOutboundFromJson(out);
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
                    } else {
                        parsed = decodeUriConfig(link);
                        type = parsed.protocol;
                    }
                    if (((type === 'vmess' && parsed.net === 'ws') || (type !== 'vmess' && parsed.type === 'ws')) && parsed.security !== 'reality') {
                        tunnelable.push({ parsed, type });
                    } else skippedCount++;
                } catch { skippedCount++; }
                continue;
            }
            if (depth < 2 && !rawLine.includes(' ') && /^[A-Za-z0-9+/\-_]{20,}={0,2}$/.test(rawLine)) {
                try {
                    const decoded = Base64.decode(rawLine);
                    if (decoded.includes('://') || decoded.startsWith('{') || decoded.startsWith('[')) {
                        const subRes = parseConfigSource(decoded, depth + 1);
                        tunnelable.push(...subRes.tunnelable);
                        subLinks.push(...subRes.subLinks);
                        skippedCount += subRes.skippedCount;
                        continue;
                    }
                } catch {}
            }
            if (/^[a-z0-9+.-]+:\/\//i.test(rawLine)) skippedCount++;
        }
    }
    return { tunnelable, skippedCount, subLinks };
}
