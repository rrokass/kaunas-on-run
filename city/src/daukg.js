// ---------- S. Daukanto g.: from K. Donelaicio g. over Laisves al. and Kestucio g. to the stairs of the footbridge ----------
// Street metres: u runs south from the crossing with K. Donelaicio g., v + is east. House outlines, benches, racks and trees: OpenStreetMap (tools/data/daukanto_osm.json);
// the bands of the paving and the rows of trees were measured on the national aerial photograph (ORT10LT). One level dkY(u) across the whole width.
const DK = (() => { const ax = 1770, az = -203, l = Math.hypot(-30.6, 493); return { x: ax, z: az, ux: -30.6 / l, uz: 493 / l, N: 165.8, S: 206.9, K0: 361, K1: 379.9, end: 490.4, u: 0, v: 0 }; })();
const dkXZ = (u, v = 0) => [DK.x + DK.ux * u + DK.uz * v, DK.z + DK.uz * u - DK.ux * v], dkUV = (x, z) => { const a = x - DK.x, b = z - DK.z; return [a * DK.ux + b * DK.uz, a * DK.uz - b * DK.ux]; };
const DK_KNOT = [[0, 33.07], [12, 33.07], [18, 33], [30, 32.76], [60, 32.25], [100, 32], [140, 31.97], [165.8, 31.98], [206.9, 31.98], [235, 31.87], [270, 31.61], [310, 31.42], [350, 31.31], [372, 31.29], [400, 31.33], [440, 31.48], [480, 31.63], [500, 31.67], [520, 31.68]];
const DK_Y = (() => { const K = DK_KNOT, n = K.length, m = K.map((p, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }), T = new Float32Array(261); let j = 0; for (let i = 0; i < T.length; i++) { const s = i * 2; while (j < n - 2 && s > K[j + 1][0]) j++; const [a, p] = K[j], [b, q] = K[j + 1], h = b - a, t = (s - a) / h, t2 = t * t, t3 = t2 * t; T[i] = p * (2 * t3 - 3 * t2 + 1) + h * m[j] * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + h * m[j + 1] * (t3 - t2); } return T; })();
const dkY = u => { const q = clamp(u / 2, 0, 259.99), i = q | 0; return DK_Y[i] + (DK_Y[i + 1] - DK_Y[i]) * (q - i); };
// what belongs to the street: [u from, u to, west edge, east edge]
const DK_R = [[10.05, 58.9, -46, 54.6], [58.9, 165.8, -9.8, 11.5], [206.9, 361, -10.8, 9.75], [361, 379.9, -46, 46], [379.9, 462, -12.1, 10.7], [462, 490.4, -15.4, 5.4]];
// distance past the edge of the street (0 or less: on it)
function dkOut(u, v) { let d = 1e9; for (const [a, b, c, e] of DK_R) { const p = Math.max(a - u, u - b), q = Math.max(c - v, v - e), r = p > 0 && q > 0 ? Math.hypot(p, q) : Math.max(p, q); if (r < d) d = r; } return d; }
const dkNear = (x, z, m = 0) => x > 1690 - m && x < 1830 + m && z > -200 - m && z < 294 + m;
const dkZone = (x, z, m = 0) => { if (!dkNear(x, z)) return false; const [u, v] = dkUV(x, z); DK.u = u; DK.v = v; return u > 10.05 && dkOut(u, v) < m && !laZone(x, z); };
const DK_KC = v => 371 + .011 * v, DK_KW = 3.75; // middle and half width of the carriageway of Kestucio g.
const dkRoadY = (u, v) => { const o = Math.abs(u - DK_KC(v)) - DK_KW; return o > .15 ? 0 : -(.02 + .1 * mpStep(9, 16, Math.abs(v - 1.4))) * (1 - mpStep(0, .15, o)); };
const dkSurf = (x, z) => dkZone(x, z) ? dkY(DK.u) + (DK.u > 361 && DK.u < 379.9 ? dkRoadY(DK.u, DK.v) : 0) : null;
function dkGrade(x, z, h) {
  if (!dkNear(x, z, 20)) return h; const [u, v] = dkUV(x, z); if (u < 10.05) return h; const d = dkOut(u, v); if (d > 15 || laZone(x, z)) return h;
  const Y = dkY(u), w = u > DK.end - 2 ? 1 - mpStep(DK.end - 2, DK.end + 9, u) : 1, g = d < .8 ? Y - (d < -1.3 ? .24 : .08) : Y - .08 + (h - Y + .08) * mpStep(.8, 15, d); return h + (g - h) * w; }
const dkTrim = (data, key) => trimWays(data, key, (x, z, m) => dkNear(x, z, (m || 0) - 20), (x, z) => dkZone(x, z), null, [1690, 1830, -200, 294]);
const dkTreeSkip = (x, z) => dkZone(x, z, .6) && !(DK.u < 58 && (DK.v < -10 || DK.v > 11.6)), dkHere = (m = 0) => !(G.x1 < 1690 - m || G.x0 > 1830 + m || G.z1 < -200 - m || G.z0 > 294 + m);
const dkName = (x, z) => { if (!dkZone(x, z, .5)) return ''; const { u, v } = DK; return u < 58 ? v > -9.5 && v < 11.5 ? 'S. Daukanto g. · VDU' : 'Studentų skveras' : u > 361 && u < 379.9 ? Math.abs(v) < 13 ? 'S. Daukanto g. · Kęstučio g.' : 'Kęstučio g.' : 'S. Daukanto g.'; };
function dkPoly(g, a, b, c, d) { const P = [dkXZ(a, c), dkXZ(b, c), dkXZ(b, d), dkXZ(a, d)]; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); }
function dkLawnCut(g) { if (!dkHere()) return; g.fillStyle = '#000'; for (const [a, b, c, d] of DK_R) a < 20 ? (dkPoly(g, a, b, -10.5, 11.8), dkPoly(g, 42, b, c, d)) : dkPoly(g, a, b, c - .6, d + .6); }
function dkTile(g) { if (!dkHere()) return; g.fillStyle = '#c9cfd8'; for (const [a, b, c, d] of DK_R) if (a > 20) dkPoly(g, a, b, c, d); dkPoly(g, 10, 59, -10, 11.5); dkPoly(g, 42, 59, -46, 54.6); g.fillStyle = '#8d949c'; dkPoly(g, 367.3, 374.7, -46, 46); g.fillStyle = '#4f7a45'; for (const v of [-4.6, 7.4]) { dkPoly(g, 12, 160, v - 1.3, v + 1.3); dkPoly(g, 212, 358, v - 1.3, v + 1.3); dkPoly(g, 386, 482, v - 1.3, v + 1.3); } }
