// Rebuilds the ground around Tunelio g., Dainu slenis and the ravines of Azuolynas in the 20 m height grid.
//   node patch_tunelio.js        reads data/dem/terrain-before-tunelio.png, writes ../city/terrain.png
// The satellite model had filled these narrow wooded valleys by up to 15 m. Here the surface is stretched between the official
// height contours, the street profile that follows from them, and the valley floor and rim given by the counted steps of the stands.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const at = f => path.join(__dirname, f), S = JSON.parse(fs.readFileSync(at('data/dem/tunelio.json')));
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
const T = decode(fs.readFileSync(at('data/dem/terrain-before-tunelio.png'))), X0 = -9200, Z0 = -9600, C = 10; // solved on 10 m cells
const old = (x, z) => { const fx = (x - X0) / 20, fz = (z - Z0) / 20, i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * T.w + i, g = T.g; return (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + T.w] * (1 - a) + g[o + T.w + 1] * a) * b; };
const R = { x0: 2900, x1: 4640, z0: -820, z1: 1160 }, w = (R.x1 - R.x0) / C + 1, h = (R.z1 - R.z0) / C + 1, step = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));
// street profile: metres along the carriageway into the city's upper terrace, height above sea level
const PROFILE = [[0, 34.6], [131, 35], [400, 37], [700, 39.2], [860, 40.2], [1000, 41.8], [1200, 44.7], [1444, 50], [1627, 60], [1700, 64], [1780, 67], [1914, 68.3]];
const lin = s => { let i = 1; while (i < PROFILE.length - 1 && PROFILE[i][0] < s) i++; const [a, b] = PROFILE[i - 1], [c, d] = PROFILE[i]; return b + (d - b) * Math.max(0, Math.min(1, (s - a) / (c - a))); }, prof = s => { let v = 0, k = 0; for (let d = -80; d <= 80; d += 10) { const q = 1 - Math.abs(d) / 90; v += q * lin(s + d); k += q; } return v / k; };
const sum = new Float64Array(w * h), cnt = new Float64Array(w * h), put = (x, z, v, k = 1) => { const i = Math.round((x - R.x0) / C), j = Math.round((z - R.z0) / C); if (i < 0 || j < 0 || i >= w || j >= h) return; sum[j * w + i] += v * k; cnt[j * w + i] += k; };
const walk = (P, st, f) => { let s = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - b, L = Math.hypot(dx, dz); for (let q = 0; q < L; q += st) f(a + dx * q / L, b + dz * q / L, s + q, -dz / L, dx / L); s += L; } };
const road = new Uint8Array(w * h); for (const P of [S.up, S.down]) walk(P, 4, (x, z, s, nx, nz) => { for (const d of [-10, 0, 10]) { const i = Math.round((x + nx * d - R.x0) / C), j = Math.round((z + nz * d - R.z0) / C); if (i >= 0 && j >= 0 && i < w && j < h) road[j * w + i] = 1; put(x + nx * d, z + nz * d, prof(s), 50); } });
for (const [v, l] of S.contours) walk(l, 4, (x, z) => { const i = Math.round((x - R.x0) / C), j = Math.round((z - R.z0) / C); if (!(road[j * w + i])) put(x, z, v); });
// Dainu slenis: floor 51.8, rim 69.1 (108 steps of 16 cm), stand by the stage 59.2 (46 steps)
for (let a = 0; a < 40; a++) { put(3526 + a, 236, 51.8, 30); put(3512 + a * 1.6, 164 + Math.max(0, a - 12) * .8, 69.3, 30); put(3505 + a * 1.3, 256 + Math.min(16, a * .8), 59.2, 30); }
const fix = new Uint8Array(w * h), g = new Float64Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i, e = !i || !j || i === w - 1 || j === h - 1; g[o] = cnt[o] && !e ? sum[o] / cnt[o] : old(R.x0 + i * C, R.z0 + j * C); fix[o] = e || cnt[o] ? 1 : 0; }
const solve = (n, soft) => { for (let k = 0; k < n; k++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const o = j * w + i; if (fix[o]) continue; let v = (g[o - 1] + g[o + 1] + g[o - w] + g[o + w]) / 4; if (soft && soft[o] > -1e8) v = v * .985 + soft[o] * .015; g[o] += (v - g[o]) * (k < n * .7 ? 1.7 : 1); } };
solve(1500); // then let the old model shape the plateaus where it agrees with the contours
const soft = g.map((v, o) => { const q = old(R.x0 + o % w * C, R.z0 + (o / w | 0) * C); return Math.abs(q - v) < 2.6 ? q : -1e9; }); solve(500, soft);
for (let k = 0; k < 2; k++) { const c = g.slice(); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const o = j * w + i; if (!road[o]) g[o] = c[o] * .5 + (c[o - 1] + c[o + 1] + c[o - w] + c[o + w]) * .125; } }
let mx = 0, mn = 0, n = 0; for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const x = R.x0 + i * C, z = R.z0 + j * C, o = Math.round((z - Z0) / 20) * T.w + Math.round((x - X0) / 20), q = step(Math.min(x - R.x0, R.x1 - x, z - R.z0, R.z1 - z) / 160), d = (g[j * w + i] - T.g[o]) * q; T.g[o] += d; mx = Math.max(mx, d); mn = Math.min(mn, d); if (Math.abs(d) > 1) n++; }
fs.writeFileSync(at('../city/terrain.png'), encode(T.w, T.h, T.g)); console.log('changed by', mn.toFixed(1), 'to', mx.toFixed(1), 'm;', n, 'cells by more than 1 m');
