// Makes city/src/ozeskienes.json: the ground of the slope between E. Ozeskienes g. and Savanoriu pr. as a grid of 10 m, decimetres.
// The height model of the game counts tree tops and roofs as ground (8-11 m too high at Maironio g.). Source here: the contour lines of the national map 1:50 000
// (TOP50LKS, geoportal.lt; tools/data/ozeskienes_contours.json). The game lies above the map by some 5 m at the foot of the slope and meets it at the top: OFF is that difference, read where no trees stand.
const fs = require('fs'), path = require('path'), C = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/ozeskienes_contours.json'), 'utf8'));
const at = (f, u) => { if (u <= f[0]) return f[1]; for (let i = 2; i < f.length; i += 2) if (u <= f[i]) return f[i - 1] + (f[i + 1] - f[i - 1]) * (u - f[i - 2]) / (f[i] - f[i - 2]); return f.at(-1); };
const OFF = [30, 5.3, 35, 4.9, 40, 4.2, 45, 3, 50, 2, 60, .6, 70, -.4];
const P = require('./ozeskienes_profiles.js');
const X0 = 1090, Z0 = -500, S = 5, W = 125, Hh = 63, T = new Float64Array(W * Hh).fill(42), F = new Uint8Array(W * Hh), sum = new Float64Array(W * Hh), n = new Float64Array(W * Hh);
const put = (x, z, h) => { const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); if (i < 0 || j < 0 || i >= W || j >= Hh) return; const o = j * W + i; sum[o] += h; n[o]++; };
const walk = (L, f, st = 1.5) => { let u = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < l; t += st) f(a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l, u + t); u += l; } return u; };
const S0 = []; for (const k in P) { const L = walk(P[k].p, (x, z, u) => { put(x, z, at(P[k].y, u)); S0.push([x, z]); }); console.log(k, 'length', L.toFixed(1)); }
for (const [h, L] of C) walk(L, (x, z) => { if (!S0.some(q => Math.hypot(q[0] - x, q[1] - z) < 26)) put(x, z, h + at(OFF, h)); }); // a line on the small map is good to some 15 m, so close to a street the street counts
for (let i = 0; i < W; i++) put(X0 + i * S, -190, 34.6);
for (let o = 0; o < W * Hh; o++) if (n[o]) { F[o] = 1; T[o] = sum[o] / n[o]; }
for (let k = 0; k < 4000; k++) for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const o = j * W + i; if (F[o]) continue; const m = (T[j * W + Math.max(0, i - 1)] + T[j * W + Math.min(W - 1, i + 1)] + T[Math.max(0, j - 1) * W + i] + T[Math.min(Hh - 1, j + 1) * W + i]) / 4; T[o] += (m - T[o]) * 1.85; }
for (let k = 0; k < 2; k++) { const Q = T.slice(); for (let j = 1; j < Hh - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i; T[o] = (Q[o] * 2 + Q[o - 1] + Q[o + 1] + Q[o - W] + Q[o + W]) / 6; } }
const h = [], c = (W + 1) / 2; for (let j = 0; j < Hh; j += 2) for (let i = 0; i < W; i += 2) h.push(Math.round(T[j * W + i] * 10));
let p = 0; const d = h.map(v => { const r = v - p; p = v; return r; }), out = path.join(__dirname, '../city/src/ozeskienes.json'); fs.writeFileSync(out, JSON.stringify({ x: X0, z: Z0, s: 10, c, d, L: P }));
console.log(d.length, 'values', fs.statSync(out).size, 'bytes, min', Math.min(...h) / 10, 'max', Math.max(...h) / 10); for (let j = 0; j < h.length / c; j += 3) console.log(String(Z0 + j * 10).padStart(5), Array.from({ length: Math.ceil(c / 4) }, (_, i) => (h[j * c + i * 4] / 10).toFixed(0)).join(' '));
