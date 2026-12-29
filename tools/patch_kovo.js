// Lowers the ground on both sides of Kovo 11-osios g. between no. 29 and the Girstutis centre together with the street (the hollow in make_kovo.js), in the 20 m height grid.
//   node patch_kovo.js        reads data/dem/terrain-before-kovo.png, writes ../city/terrain.png and ../city/src/kovo.json
// Full depth up to 40 m from the middle of the street, nothing beyond 240 m.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), at = f => path.join(__dirname, f), { F } = require('./make_kovo.js');
function decode(buf) {
  let p = 8, w, h, ct, id = []; while (p < buf.length) { const len = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (t === 'IDAT') id.push(d); p += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(id)), n = ct === 6 ? 4 : 3, st = w * n, px = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)], s = y * (st + 1) + 1, o = y * st; for (let i = 0; i < st; i++) { const x = raw[s + i], a = i >= n ? px[o + i - n] : 0, b = y ? px[o - st + i] : 0, c = y && i >= n ? px[o - st + i - n] : 0; let v; if (f === 0) v = x; else if (f === 1) v = x + a; else if (f === 2) v = x + b; else if (f === 3) v = x + (a + b >> 1); else { const q = a + b - c, A = Math.abs(q - a), B = Math.abs(q - b), C = Math.abs(q - c); v = x + (A <= B && A <= C ? a : B <= C ? b : c); } px[o + i] = v & 255; } }
  const g = new Float64Array(w * h); for (let i = 0; i < w * h; i++) g[i] = (px[i * n] * 256 + px[i * n + 1] - 10000) / 10; return { w, h, g };
}
function encode(w, h, g) {
  const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) { const o = y * (w * 3 + 1); raw[o] = 1; let p = [0, 0, 0]; for (let x = 0; x < w; x++) { const v = Math.round(g[y * w + x] * 10) + 10000, c = [v >> 8, v & 255, 0]; for (let k = 0; k < 3; k++) raw[o + 1 + x * 3 + k] = c[k] - p[k] & 255; p = c; } }
  const tab = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const v of b) c = tab[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; };
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); }, H = Buffer.alloc(13); H.writeUInt32BE(w, 0); H.writeUInt32BE(h, 4); H[8] = 8; H[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', H), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const T = decode(fs.readFileSync(at('data/dem/terrain-before-kovo.png'))), A = F.ka, step = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t)); let n = 0, most = 0;
for (let j = 0; j < T.h; j++) for (let i = 0; i < T.w; i++) {
  const x = -9200 + i * 20, z = -9600 + j * 20; if (x < 5360 || x > 5870 || z < -1300 || z > -740) continue; const [s, d] = A.sd([x, z]), q = Math.min(A.n - 1.001, Math.max(0, s / 4)), k = q | 0, dip = (A.Y0[k] - A.Y[k]) * (1 - q + k) + (A.Y0[k + 1] - A.Y[k + 1]) * (q - k), v = dip * (1 - step((Math.abs(d) - 40) / 200)); if (Math.abs(v) < .05) continue; T.g[j * T.w + i] -= v; n++; most = Math.max(most, v);
}
fs.writeFileSync(at('../city/terrain.png'), encode(T.w, T.h, T.g)); console.log('ground lowered in', n, 'cells, at most', most.toFixed(2), 'm');
