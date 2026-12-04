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
