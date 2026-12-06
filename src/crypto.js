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
