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
