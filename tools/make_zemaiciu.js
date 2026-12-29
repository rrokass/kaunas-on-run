// Makes city/src/zemaiciu.json: the ground of the hill between K. Donelaicio g. and Ausros g. as a grid of 10 m, decimetres.
// The height model of the game counts tree tops and roofs as ground (5-12 m too high on this slope). Source here: the contour lines of the national map 1:50 000
// (TOP50LKS, geoportal.lt; tools/data/zemaiciu_contours.json) and even profiles along the streets, tied to those lines and to the counted steps of the stairs (OpenStreetMap: 26 + 10).
const fs = require('fs'), path = require('path'), C = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/zemaiciu_contours.json'), 'utf8')), P = require('./zemaiciu_profiles.js');
const X0 = 2040, Z0 = -660, S = 5, W = 109, Hh = 101, T = new Float64Array(W * Hh).fill(50), F = new Uint8Array(W * Hh), sum = new Float64Array(W * Hh), n = new Float64Array(W * Hh);
const put = (x, z, h) => { const i = Math.round((x - X0) / S), j = Math.round((z - Z0) / S); if (i < 0 || j < 0 || i >= W || j >= Hh) return; const o = j * W + i; sum[o] += h; n[o]++; };
const walk = (L, f, st = 1.5) => { let u = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < l; t += st) f(a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l, u + t); u += l; } };
const at = (f, u) => { if (u <= f[0]) return f[1]; for (let i = 2; i < f.length; i += 2) if (u <= f[i]) return f[i - 1] + (f[i + 1] - f[i - 1]) * (u - f[i - 2]) / (f[i] - f[i - 2]); return f.at(-1); };
const S0 = []; for (const k in P) walk(P[k].p, (x, z, u) => { put(x, z, at(P[k].y, u)); S0.push([x, z]); });
for (const [h, L] of C) walk(L, (x, z) => { if (!S0.some(q => Math.hypot(q[0] - x, q[1] - z) < 24)) put(x, z, h); }); // a line on the small map is good to some 15 m, so close to a street the street counts
for (let i = 0; i < W; i++) { put(X0 + i * S, Z0, 76); put(X0 + i * S, -160, 34.4); }
for (let o = 0; o < W * Hh; o++) if (n[o]) { F[o] = 1; T[o] = sum[o] / n[o]; }
for (let k = 0; k < 4000; k++) for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const o = j * W + i; if (F[o]) continue; const m = (T[j * W + Math.max(0, i - 1)] + T[j * W + Math.min(W - 1, i + 1)] + T[Math.max(0, j - 1) * W + i] + T[Math.min(Hh - 1, j + 1) * W + i]) / 4; T[o] += (m - T[o]) * 1.85; }
for (let k = 0; k < 2; k++) { const Q = T.slice(); for (let j = 1; j < Hh - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i; T[o] = (Q[o] * 2 + Q[o - 1] + Q[o + 1] + Q[o - W] + Q[o + W]) / 6; } } // the bends at the lines are eased
const h = []; for (let j = 0; j < Hh; j += 2) for (let i = 0; i < W; i += 2) h.push(Math.round(T[j * W + i] * 10));
let p = 0; const d = h.map(v => { const r = v - p; p = v; return r; }); fs.writeFileSync(path.join(__dirname, '../city/src/zemaiciu.json'), JSON.stringify({ x: X0, z: Z0, s: 10, c: (W + 1) / 2, d, L: P }));
console.log(d.length, 'values', fs.statSync(path.join(__dirname, '../city/src/zemaiciu.json')).size, 'bytes, min', Math.min(...h) / 10, 'max', Math.max(...h) / 10); for (let j = 0; j < 51; j += 3) console.log(String(Z0 + j * 10).padStart(5), Array.from({ length: 19 }, (_, i) => (h[j * 55 + i * 3] / 10).toFixed(0)).join(' '));
