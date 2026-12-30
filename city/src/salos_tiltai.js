// --- Bridges to the Nemunas island: "Bridge Plaza" in the west, the footbridge with folk railings, A. Mickeviciaus and Karmelitu road bridges, the white truss bridge to Freda ---
// Axes, ends and outlines come from the map; widths, railings and piers from photographs and street views; spans of the truss bridge and all island levels are estimates.
// Every bridge has its own frame: u metres along the axis from the avenue, v metres across it (U x V = up), y height above sea.
class NsBridge {
  constructor(id, name, a, b, p) { this.id = id; this.name = name; this.o = a; this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.X = (b[0] - a[0]) / this.L; this.Z = (b[1] - a[1]) / this.L; this.u0 = -.5; this.dep = .9; this.boxes = []; Object.assign(this, p); this.u1 ??= this.L; const c = this.xz(this.L / 2, 0); this.c = c; this.R = this.L / 2 + (this.wide || 12); }
  uv(x, z) { const a = x - this.o[0], b = z - this.o[1]; return [a * this.X + b * this.Z, a * this.Z - b * this.X]; }
  xz(u, v) { return [this.o[0] + this.X * u + this.Z * v, this.o[1] + this.Z * u - this.X * v]; }
  p(u, v, y) { return [this.o[0] + this.X * u + this.Z * v, y, this.o[1] + this.Z * u - this.X * v]; }
  near(x, z, m = 0) { return Math.hypot(x - this.c[0], z - this.c[1]) < this.R + m; }
}
const nsLin = (A, u) => { let i = 1; while (i < A.length - 1 && A[i][0] < u) i++; const [a, p] = A[i - 1], [b, q] = A[i]; return p + (q - p) * clamp((u - a) / (b - a || 1), 0, 1); };
const nsFall = (y0, y1, T, q, t) => { const s = (y0 - y1) / (T - q / 2); return t <= 0 ? y0 : y0 - (t < q ? s * t * t / 2 / q : s * (Math.min(t, T) - q / 2)); }; // level, then a rounded edge, then an even slope
const NS_STEP = { n: 11, run: .42 }, nsSt = (y0, rise, u) => y0 + rise * clamp(Math.ceil(u / NS_STEP.run - 1e-6), 0, NS_STEP.n) / NS_STEP.n;
let nsAll = null;
const nsB = () => {
  if (nsAll) return nsAll; const lv = (B, u) => mpSurf(...B.xz(u, 0)) ?? H0(...B.xz(u, 0)) + .1;
  // A: two horns grow out of the pavement and join in a deck 6 m wide
  const A = new NsBridge('A', 'Bridge Plaza', [1058.2, 321], [1077.3, 388.7], { yE: 27.5, dep: 1.2, wide: 14 });
  A.west = [[1027, 329.6], [1030, 328.7], [1031.9, 331.7], [1032.6, 332.9], [1036, 332.7], [1040, 332.8], [1044.2, 333.3], [1048.2, 334.3], [1052.2, 336.1], [1055.1, 337.9], [1057.5, 340], [1059.6, 342.9], [1061, 346.6], [1074.3, 389.6]].map(p => A.uv(...p)); A.east = [[1088.7, 311.7], [1090.4, 317.2], [1084.3, 320.4], [1078.9, 324], [1075.4, 327.5], [1072.6, 331.1], [1070.6, 334.9], [1069.6, 338.6], [1069.2, 342.4], [1069.4, 346.4], [1080.4, 388]].map(p => A.uv(...p));
  A.a = u => nsLin(A.west, u); A.b = u => nsLin(A.east, u); A.u0 = -.6; A.y0 = lv(A, -1.5); A.y = u => u < 12 ? A.y0 + .15 * mpStep(0, 12, u) : nsFall(A.y0 + .15, A.yE, A.L - 12, 14, u - 12);
  A.rails = [A.west.slice(2), A.east.slice(1)]; A.depth = (u, w) => .32 + (.28 + 1.25 * (1 - mpStep(2, 24, u)) + .75 * mpStep(56, 70, u)) * (1 - w * w); // w: -1..1 across the deck
  // M: asphalt deck between two flights of eleven steps with ramps for prams
  const M = new NsBridge('M', 'Pėsčiųjų tiltas į Nemuno salą', [1339.9, 298.3], [1337.1, 351.8], { hw: 2.8, dep: 1.25, s0: 1.5, d0: 1.5 + 4.62, d1: 51, rise: 1.7, yS: 31.6 }); M.L = M.u1 = 51 + 4.62; M.u0 = 1.5; M.y0 = lv(M, 0); M.yN = M.y0 + M.rise; M.yE = M.yS - M.rise;
  M.a = () => -M.hw; M.b = () => M.hw; M.yd = u => { const t = clamp((u - M.d0) / (M.d1 - M.d0), 0, 1); return M.yN + (M.yS - M.yN) * t + .5 * Math.sin(Math.PI * t); };
  M.y = (u, v = 0) => { if (u < M.d0) return Math.abs(v) > M.hw - .75 ? M.y0 + M.rise * clamp((u - M.s0) / 4.62, 0, 1) : nsSt(M.y0, M.rise, u - M.s0); if (u > M.d1) return Math.abs(v) > M.hw - .75 ? M.yS - M.rise * clamp((u - M.d1) / 4.62, 0, 1) : M.yE + M.rise - nsSt(0, M.rise, u - M.d1) + 0; return M.yd(u); };
  M.rails = [-1, 1].map(e => [[1.5, e * (M.hw - .1)], [M.L, e * (M.hw - .1)]]); M.boxes = [[0, 10.5, -2.7, 2.7, 10, 32], [46, 56, -2.7, 2.7, 10, 29.5]];
  // K and C: road bridges with bollards on the kerbs
  const road = (id, name, a, b, p) => { const Q = new NsBridge(id, name, a, b, p); Q.road = 1; Q.u0 = -.4; MS_.q(...Q.xz(-15, 0)); Q.y0 = mpY(MS_.s) + MPH.road + .03; Q.a ??= () => -Q.hw; Q.b ??= () => Q.hw; Q.yc = u => nsFall(Q.y0, Q.yE, Q.L - 4, 14, u - 4); Q.lift = u => .13 * (id === 'K' ? 1 : 1 - mpStep(Q.L - 3.4, Q.L - .8, u)); Q.y = (u, v = 0) => Q.yc(u) + (Math.abs(v) > Q.kerb ? Q.lift(u) : 0); return Q; };
  const K = road('K', 'Mickevičiaus g. tiltas', [1907.9, 526.1], [1849.5, 554.8], { hw: 6.1, kerb: 3.8, yE: 29.2, dep: 1, piers: [21.5, 43.5], pw: 3.4 });
  const flare = u => 7 * (1 - Math.sqrt(Math.max(0, 1 - clamp((u - 86) / 12.8, 0, 1) ** 2))), C = road('C', 'Karmelitų tiltas', [2078.2, 901], [1980, 890.8], { hw: 7.25, kerb: 5.1, yE: 29.6, dep: 1.05, piers: [20.5, 46.5, 72.5], pw: 4.1, a: u => -7.25 - flare(u), wide: 16 }); C.flare = flare;
  for (const Q of [K, C]) { const us = [0]; for (let u = 4; u < Q.L; u += 4) us.push(u); us.push(Q.L); if (Q === C) us.push(...[88, 90, 92, 94, 96, 97.5]); us.sort((a, b) => a - b); Q.rails = [us.map(u => [u, Q.a(u) + .1]), us.map(u => [u, Q.b(u) - .1])]; Q.boxes = Q.piers.map(u => [u - .75, u + .75, -Q.pw - .1, Q.pw + .1, 10, 28.4]); }
  // F: 258 m of white trusses over the main river, still being finished in 2026
  const F = new NsBridge('F', 'Pėsčiųjų ir dviračių tiltas į Žemąją Fredą', [1063.2, 453.7], [937, 651.7], { hw: 3, dep: .7, wide: 40 }); F.L = F.u1 = 257.6; F.u0 = 0; F.c = F.xz(129, 0); F.R = 140; F.yE = 26.1; F.yA = 26.2; F.crest = 29.5; F.V = [82, 173];
  F.a = () => -3; F.b = () => 3; F.y = u => { const g = (t, y) => { const T = 82, q = 30, s = (F.crest - y) / (T - q / 2); return t >= T ? F.crest : t > T - q ? F.crest - s * (T - t) ** 2 / 2 / q : y + s * t; }; return Math.min(g(u, F.yA), g(F.L - u, F.yE)); };
  F.rails = [-1, 1].map(e => [[0, e * 2.72], [F.L, e * 2.72]]); F.boxes = F.V.map(u => [u - 1.1, u + 1.1, -3.4, 3.4, 10, 24.5]); F.bot = u => { let d = 1.15 + .25 * Math.sin(Math.PI * clamp(u / F.L, 0, 1)); for (const c of F.V) d = Math.max(d, 4.3 - Math.abs(u - c) * .098); return Math.min(d, 1.15 + Math.min(u, F.L - u) * .09); };
  for (const Q of [A, M, K, C, F]) Q.segs = Q.rails.flatMap(P => P.slice(1).map((q, i) => [P[i][0], P[i][1], q[0], q[1]]));
  return nsAll = [A, M, K, C, F];
};
const nsOf = id => nsB().find(b => b.id === id), nsBoxed = (x, z) => x > 860 && x < 2125 && z > 295 && z < 965;

// ---------- earth ramps: P = [x, z, y] along the way down from the end of a deck; flat for hw to each side, then falling by side per metre; front: the bank under the deck ----------
const NS_EARTH = [
  { P: [[1077.5, 389.2, 27.46], [1078.4, 393.6], [1079.8, 399.7], [1081, 408.4], [1080.4, 415.1], [1078.8, 422.7, 24.4]], hw: 3.7, side: .3, front: .75 }, { P: [[1078.4, 393.6, 27.1], [1106, 389], [1116, 386.4, 23.6]], hw: 1.9, side: .3, front: .4, back: 0 },
  { P: [[1336.99, 353.9, 29.86], [1336, 366], [1335, 379], [1331, 432, 24.2]], hw: 3.4, side: .18, front: .8 },
  { P: [[1849.4, 554.9, 29.16], [1845, 557, 29.1]], hw: 7.5, side: .055, front: .8 },
  { P: [[1981.6, 895, 29.56], [1973.5, 873], [1964, 848], [1951, 815, 25.8]], hold: 7, hw: 7.6, side: .4, front: .8 },
  { P: [[1063, 454, 26.16], [1073.7, 434.1], [1078.8, 422.7, 24.4]], hw: 3.6, side: .4, front: .75 }, { P: [[924.4, 671.1, 26.06], [908, 698, 24.3]], hw: 3.6, side: .4, front: .75 }];
let nsRmp = null; const nsRamps = () => nsRmp ||= NS_EARTH.map(E => { const P = E.P.map(p => [...p]), S = [0]; { const dx = P[1][0] - P[0][0], dz = P[1][1] - P[0][1], l = Math.hypot(dx, dz), k = E.back ?? 1.6; P[0][0] -= dx / l * k; P[0][1] -= dz / l * k; } for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = S[S.length - 1], a = P[0][2], b = P[P.length - 1][2], m = E.hw + (a - 20) / E.side + 4; return { ...E, P, S, T, y: s => b + (a - b) * (1 - s / T), x0: Math.min(...P.map(p => p[0])) - Math.min(m, 85), x1: Math.max(...P.map(p => p[0])) + Math.min(m, 85), z0: Math.min(...P.map(p => p[1])) - Math.min(m, 85), z1: Math.max(...P.map(p => p[1])) + Math.min(m, 85) }; });
function nsRampAt(E, x, z) { // [across, along, metres before the start]
  let best = 1e9, s = 0, f = 0; const P = E.P; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = Math.hypot(dx, dz); let t = ((x - ax) * dx + (z - az) * dz) / l; const cr = Math.abs((x - ax) * dz - (z - az) * dx) / l; if (i === 1 && t < 0) { const w = cr - t * .02; if (w < best) { best = w; s = 0; f = -t; } continue; } const q = clamp(t, 0, l), d = Math.hypot(x - ax - dx * q / l, z - az - dz * q / l); if (d < best) { best = d; s = E.S[i - 1] + q; f = 0; } }
  return [best, s, f];
}
function nsGrade(x, z, h) {
  if (!nsBoxed(x, z)) return h; let g = h; const y0 = h;
  for (const E of nsRamps()) { if (x < E.x0 || x > E.x1 || z < E.z0 || z > E.z1) continue; const [a, s, f] = nsRampAt(E, x, z), k = Math.max(0, a - E.hw), t = E.y(Math.max(0, s - (E.hold ?? 1.6))) - E.side * (k < 2 ? k * k / 4 : k - 1) - E.front * f; if (t > g - .6) { const q = clamp((t - g + .6) / 1.2, 0, 1); g = q >= 1 ? t : g + .6 * q * q; } } /* rounded foot */
  g = nsApGrade(x, z, g);
  if (g > y0) for (const B of nsB()) if (B.near(x, z)) { const [u, v] = B.uv(x, z); if (u > B.u0 && u < B.u1 - .4 && v > B.a(u) - .4 && v < B.b(u) + .4) g = Math.min(g, Math.max(y0, B.y(u, 0) - (B.road ? .14 + .36 * mpStep(.5, 3.4, u) * mpStep(.4, 3, B.L - u) : .5))); }
  return g;
}

// ---------- walking ----------
function nsAt(x, z) { if (!nsBoxed(x, z)) return null; for (const B of nsB()) if (B.near(x, z)) { const [u, v] = B.uv(x, z); if (u > B.u0 && u < B.u1 && v > B.a(u) && v < B.b(u)) return [B, u, v]; } return null; }
function nsFloor(x, z) { const q = nsAt(x, z); if (q) { const y = q[0].y(q[1], q[2]); if (player.feet > y - .62) return y; } else if (nsBoxed(x, z)) { const y = nsApFloor(x, z); if (y !== null && player.feet > y - .62) return y; } return raFloor(x, z); }
const nsOn = (x, z) => { const q = nsAt(x, z); return !!q && q[1] > q[0].u0 + 2 && q[1] < q[0].u1 - 1 && player.feet > q[0].y(q[1], q[2]) - .62; };
function nsBlocked(x, z, r) {
  if (raBlocked(x, z, r)) return true; if (!nsBoxed(x, z)) return false; const f = player.feet;
  for (const B of nsB()) { if (!B.near(x, z, 2)) continue; const [u, v] = B.uv(x, z); if (u < B.u0 - 1 || u > B.u1 + 1) continue; const y = B.y(clamp(u, B.u0, B.u1), 0), on = f > y - .9;
    if (on && f < y + 1.4) { for (const s of B.segs) { const a = s[2] - s[0], b = s[3] - s[1], t = clamp(((u - s[0]) * a + (v - s[1]) * b) / (a * a + b * b), 0, 1); if (Math.hypot(u - s[0] - a * t, v - s[1] - b * t) < r + .07) return true; } if (B.road && Math.abs(Math.abs(v) - B.kerb) < r + .1 && u > 3.4 && u < B.L - 3) { const k = (u - 3.9) / 1.9, d = Math.abs(k - Math.round(k)) * 1.9; if (Math.hypot(d, Math.abs(v) - B.kerb) < r + .1) return true; } }
    if (!on) { for (const b of B.boxes) if (u > b[0] - r && u < b[1] + r && v > b[2] - r && v < b[3] + r && f < b[5] && f + 1.7 > b[4]) return true; if (u > B.u0 && u < B.u1 && v > B.a(u) - .1 && v < B.b(u) + .1 && f + 1.75 > y - B.dep) return true; } }
  return false;
}
const nsWaySkip = l => { const m = l.length >> 2 << 1, x = (l[0] + l[l.length - 2]) / 2, z = (l[1] + l[l.length - 1]) / 2; return nsB().some(B => B.id !== 'F' && Math.hypot(x - B.c[0], z - B.c[1]) < 8); };
const nsTreeSkip = (x, z) => { if (raTreeSkip(x, z)) return true; if (!nsBoxed(x, z)) return false; for (const B of nsB()) if (B.near(x, z, 8)) { const [u, v] = B.uv(x, z), w = clamp(u, B.u0, B.u1); if (u > B.u0 - 3 && u < B.u1 + 5 && v > B.a(w) - 5 && v < B.b(w) + 5) return true; } for (const E of nsRamps()) if (x > E.x0 && x < E.x1 && z > E.z0 && z < E.z1) { const q = nsRampAt(E, x, z); if (q[0] < Math.min(E.hw, 3.6) + 2.4 && q[2] < 14) return true; } { const q = nsApron(x, z); if (q && !q.cap && q.k < 2.4 && q.f < 3) return true; } return false; };
const nsName = (x, z) => { const q = nsAt(x, z); return q && player.feet > q[0].y(q[1], q[2]) - .7 ? q[0].name : raName(x, z); };
function nsLawnCut(g) { // no grass where a deck lies close over the ground
  raLawnCut(g); if (G.x1 < 860 || G.x0 > 2110 || G.z1 < 295 || G.z0 > 965) return; g.fillStyle = '#000'; const f = P => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); };
  for (const B of nsB()) for (const [a, b] of [[B.u0, B.u0 + 7], [B.u1 - 7, B.u1 + .5]]) { const P = [], Q = []; for (let i = 0; i <= 7; i++) { const u = a + (b - a) * i / 7; P.push(B.xz(u, B.a(clamp(u, B.u0, B.u1)))); Q.push(B.xz(u, B.b(clamp(u, B.u0, B.u1)))); } f([...P, ...Q.reverse()]); }
  nsApLawn(g); g.lineWidth = 4; g.strokeStyle = '#000'; for (const i of [0, 2]) { g.beginPath(); nsRamps()[i].P.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); }
}

// ---------- surfaces ----------
let nsSeen = 0; const NS_ASPH = [1.42, 1.42, 1.42], NS_WALK = [1.62, 1.6, 1.56];
function nsMats() {
  return mat('salostiltai', () => {
    nsSeen = 1; const fine = quality.facadeSize > 1000, P = pdMats(), L = laMats(), std = p => new THREE.MeshStandardMaterial({ metalness: 0, roughness: 1, vertexColors: true, ...p }), tx = (s, p = {}) => std({ map: s.map, normalMap: s.normal, roughnessMap: s.rough, ...p });
    const conc = tx(setTex(paintSet(4, 4, fine ? 170 : 90, (g, F) => { const r = rng(91); lmRect(g, F, ['#dcdad4', 150, 205], 0, 0, 4, 4); for (let i = 0; i < 60; i++) { g.globalAlpha = .05; g.fillStyle = F([r() < .6 ? '#a9a59b' : '#f2f0ea', 150, 205]); const x = r() * 4, y = r() * 4; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + r() * .5, y + r() * .3, .1 + r() * .5, .08 + r() * .3, r() * 3, 0, 7); g.fill(); } } for (let i = 0; i < 9000; i++) { g.globalAlpha = .35 * r(); const d = .004 + .012 * r() * r(); lmRect(g, F, [r() < .7 ? '#96928a' : '#f7f5f0', r() < .2 ? 105 : 150, 220], r() * 4, r() * 4, d, d); } for (let i = 0; i < 26; i++) { const x = r() * 4, y = r() * 2.4; for (let k = 0; k < 8; k++) { g.globalAlpha = .06 * (1 - k / 8); lmRect(g, F, ['#7d786d', 148, 225], x, y + k * .16, .02 + .05 * r(), .17); } } g.globalAlpha = 1; }), .25, .25));
    const plate = tx(setTex(paintSet(4, 4, fine ? 220 : 110, (g, F) => { const r = rng(92); lmRect(g, F, ['#77736b', 88, 235], 0, 0, 4, 4); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const v = 196 + r() * 30 | 0, x = i + (j % 2) * .5 + .005; lmRect(g, F, [`rgb(${v},${v - 2},${v - 8})`, 148 + r() * 8, 208], x, j * .5 + .005, .99, .49); if (x > 3.01) lmRect(g, F, [`rgb(${v},${v - 2},${v - 8})`, 150, 208], x - 4, j * .5 + .005, .99, .49); } for (let i = 0; i < 16000; i++) { g.globalAlpha = .4 * r(); const d = .004 + .01 * r(); lmRect(g, F, [r() < .6 ? '#8b867b' : '#f3f1ea', 146, 215], r() * 4, r() * 4, d, d); } for (let i = 0; i < 50; i++) { g.globalAlpha = .05; g.fillStyle = F(['#5f5a50', 146, 222]); g.beginPath(); g.ellipse(r() * 4, r() * 4, .1 + r() * .5, .06 + r() * .3, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }), .25, .25), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const asph = P.roadM.clone(); asph.vertexColors = true; asph.polygonOffset = true; asph.polygonOffsetFactor = -1; asph.polygonOffsetUnits = -3;
    const paint = std({ roughness: .75, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), soff = conc.clone(); soff.emissive = new THREE.Color(0x4a22c8); soff.emissiveIntensity = 0; soff.side = THREE.DoubleSide;
    const poolv = L.pool.clone(); poolv.color = new THREE.Color(0); const led = std({ color: 0xffffff, emissive: 0xfff4e2, emissiveIntensity: 0, roughness: .4 });
    return { conc, plate, asph, slab: mpMats().slabM, paint, soff, poolv, led, pool: L.pool, steel: std({ roughness: .42, metalness: .62 }), dark: std({ roughness: .55, metalness: .45 }), white: std({ roughness: .4, metalness: .12 }), rock: tx({ map: conc.map, normal: conc.normalMap, rough: conc.roughnessMap }), haze: std({ transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, roughness: .5, metalness: .5 }), flat: new Set(['paint', 'poolv', 'pool', 'led', 'haze', 'plate', 'asph']) };
  });
}
function nsNight(n) { raNight(n); if (!nsSeen) return; const M = nsMats(); M.led.emissiveIntensity = 2.4 * n; M.soff.emissive.setRGB(.42 - .28 * n, .4 - .35 * n, .37 + .3 * n); M.soff.emissiveIntensity = .2 - .06 * n; M.poolv.color.setRGB(2.4 * n, 1.1 * n, 6 * n); M.poolv.visible = n > .004; }

// ---------- building kit ----------
class NsKit extends LaKit {
  // smooth skin through rows of points {p, t}; up: the front looks to U x V
  sheet(m, c, R, up = 1) { const P = [], T = [], I = [], n = R[0].length; R.forEach((r, i) => r.forEach((q, j) => { P.push(...q.p); T.push(...q.t); if (i && j) { const a = (i - 1) * n + j - 1, b = a + 1, d = a + n, e = d + 1; up > 0 ? I.push(a, d, e, a, e, b) : I.push(a, e, d, a, b, e); } })); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); this.geo(m, c, g); }
  // a section Q [out, up] (counter-clockwise) drawn along world points L; e = 1: out is to the V side of the walk along L
  sweep(m, c, L, Q, e = 1, s = 1, ends = 1) {
    const n = L.length, N = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dz / l * e, -dx / l * e]; }), at = (i, q) => [L[i][0] + N[i][0] * q[0], L[i][1] + q[1], L[i][2] + N[i][1] * q[0]]; let w = 0;
    for (let i = 1; i < n; i++) { const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]); let h = 0; for (let k = 0; k < Q.length; k++) { const q = Q[k], r = Q[(k + 1) % Q.length], d = Math.hypot(r[0] - q[0], r[1] - q[1]), A = at(i - 1, q), B = at(i, q), C = at(i, r), D = at(i - 1, r), U = [[w / s, h / s], [(w + l) / s, h / s], [(w + l) / s, (h + d) / s], [w / s, (h + d) / s]]; e > 0 ? this.quad(m, c, A, D, C, B, 1, [U[0], U[3], U[2], U[1]]) : this.quad(m, c, A, B, C, D, 1, U); h += d; } w += l; }
    if (ends && Q.length > 2) for (const [i, f] of [[0, -1], [n - 1, 1]]) { const P = Q.map(q => at(i, q)), t = L[Math.min(n - 1, i + 1)], b = L[Math.max(0, i - 1)], dx = t[0] - b[0], dz = t[2] - b[2], l = Math.hypot(dx, dz) || 1, o = Q.map(q => [q[0] / s, q[1] / s]); if (f * e < 0) { P.reverse(); o.reverse(); } P.reverse(); o.reverse(); this.poly(m, c, P, [f * dx / l, 0, f * dz / l], o); }
  }
  stick(m, c, a, b, w = .02) { // thin bar with three faces
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-4) return; const t = d.map(v => v / l), up = Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const k = Math.hypot(...s); s = s.map(v => v / k); const q = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], R = [0, 1, 2].map(i => { const A = i * 2.0944 + .5; return s.map((v, j) => (v * Math.cos(A) + q[j] * Math.sin(A)) * w * .62); });
    for (let i = 0; i < 3; i++) { const o = R[i], p = R[(i + 1) % 3], v = (P, Q) => [P[0] + Q[0], P[1] + Q[1], P[2] + Q[2]]; this.quad(m, c, v(a, o), v(a, p), v(b, p), v(b, o), 1); }
  }
  cube(m, c, F, x0, x1, y0, y1, z0, z1, s = 4) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const X = Math.abs(n.getX(i)) > .5, Y = Math.abs(n.getY(i)) > .5; u.setXY(i, (X ? p.getZ(i) : p.getX(i)) / s, (Y ? p.getZ(i) : p.getY(i)) / s); } this.geo(m, c, g, F); }
}
const nsRect = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]];
const nsWalk = (B, P, st, dy = 0) => { // points at even steps along a line of [u, v] on the deck: world point and heading
  const O = [], D = typeof dy === 'function' ? dy : () => dy; let q = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], du = P[i][0] - a, dv = P[i][1] - b, l = Math.hypot(du, dv); for (; q <= l; q += st) { const u = a + du * q / l, v = b + dv * q / l; O.push({ u, v, p: B.p(u, v, B.y(u, 0) + D(u)), t: [(B.X * du + B.Z * dv) / l, (B.Z * du - B.X * dv) / l] }); } q -= l; } return O; };
const nsFine = (P, st) => { const O = [P[0]]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], n = Math.max(1, Math.ceil(Math.hypot(P[i][0] - a, P[i][1] - b) / st)); for (let k = 1; k <= n; k++) O.push([a + (P[i][0] - a) * k / n, b + (P[i][1] - b) * k / n]); } return O; };
function nsDrape(K, m, c, P, hw, dy = .06, s = 1) { // a path laid on the ground along world points
  const L = nsFine(P, 1.2), R = []; let w = 0; L.forEach((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; if (i) w += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); const h = typeof hw === 'function' ? hw(w) : hw; R.push([-1, -.5, 0, .5, 1].map(k => { const x = p[0] + nx * h * k, z = p[1] + nz * h * k; return { p: [x, H(x, z) + dy, z], t: s > 1 ? [k * h / 16 + .5, w / 32] : [k * h, w] }; })); }); K.sheet(m, c, R, 1);
}
function nsCableRail(K, N, B, P, e, o = {}) { // posts, cables and a flat hand rail
  const c = o.c || 0x2d3033, W = nsWalk(B, P, o.st || 1.9, o.dy || 0), L = nsFine(P, 2).map(([u, v]) => B.p(u, v, B.y(u, 0) + (o.dy ? o.dy(u) : 0))), h = o.h || 1.1; K.sweep('dark', o.top || c, L, nsRect(-.07, .07, h - .045, h), e, 1);
  for (const q of W) { const F = new THREE.Matrix4().makeRotationY(Math.atan2(q.t[0], q.t[1])).setPosition(...q.p); N.cube('dark', c, F, -.035, .035, -.18, h - .04, -.012, .012); N.cube('dark', c, F, -.07, .07, 0, .015, -.06, .06); }
  for (const y of [.16, .32, .48, .64, .8, .94]) for (let i = 1; i < W.length; i++) { const a = W[i - 1].p, b = W[i].p; N.stick('steel', 0xb9bcbe, [a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], .012); }
}
function nsRocks(K, seed, n, f) { const r = rng(seed); for (let i = 0; i < n; i++) { const [x, z] = f(r, i), y = H(x, z); if (y > 26) continue; const s = .22 + .5 * r() * r(), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const h = .8 + .34 * ih(Math.round(p.getX(k) * 9) + seed + i, Math.round(p.getY(k) * 9), Math.round(p.getZ(k) * 9)); p.setXYZ(k, p.getX(k) * h, p.getY(k) * h, p.getZ(k) * h); } g.computeVertexNormals(); K.geo('rock', [0x9a938a, 0xa87f72, 0x7f7d7c, 0xb9b2a6, 0x8d7468][i % 5], g, new THREE.Matrix4().compose(new THREE.Vector3(x, y + s * .15, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(s * 1.25, s * .8, s)), 3); } }

// ---------- the bridges ----------
function* nsBuildA(B, K, N, Z) {
  const us = []; for (let u = B.u0; u < 22; u += .8) us.push(u); for (let u = 22; u < B.L; u += 1.5) us.push(u); us.push(B.L); const nv = 12;
  K.sheet('plate', 0xf1efe9, us.map(u => { const a = B.a(u), b = B.b(u); return [...Array(nv + 1)].map((_, j) => { const v = a + (b - a) * j / nv; return { p: B.p(u, v, B.y(u)), t: [v, u] }; }); })); yield;
  // the shell under the deck: thin at the edges and in mid-span, deep where it grows out of the banks
  K.sheet('soff', 0xe9e6df, us.map(u => { const a = B.a(u) + .1, b = B.b(u) - .1; return [...Array(17)].map((_, j) => { const w = -Math.cos(Math.PI * j / 16), v = (a + b) / 2 + (b - a) / 2 * w; return { p: B.p(u, v, B.y(u) - B.depth(u, w)), t: [v, u] }; }); }), -1);
  for (const [k, P] of B.rails.entries()) { const e = k ? 1 : -1, L = nsFine(P, .7), W = L.map(([u, v]) => B.p(u, v, B.y(u)));
    K.sweep('conc', 0xe6e3dc, W, nsRect(-.24, -.02, -.34, .035), e); K.sweep('steel', 0xc9cccd, W, [[-.1, 1.06], [.1, 1.06], [.1, 1.1], [-.1, 1.115]], e); K.sweep('steel', 0xaeb2b4, W, nsRect(.02, .05, -.92, -.86), e); K.sweep('led', 0xf4f1ea, W, nsRect(-.05, -.015, 1.035, 1.06), e, 1, 0); yield;
    // two layers of thin leaning bars from the hand rail down past the edge of the deck
    const Q = nsWalk(B, P, .115); let i = 0; for (const q of Q) { const nx = q.t[1] * e, nz = -q.t[0] * e; for (const [n0, n1, l] of [[.0, .075, .24], [-.035, .03, -.24]]) { const p = (n, y, s) => [q.p[0] + nx * n + q.t[0] * s, q.p[1] + y, q.p[2] + nz * n + q.t[1] * s]; N.stick('steel', n1 > .05 ? 0xc2c6c8 : 0xa4a9ac, p(n0, 1.06, l * .55), p(n1, -.9, -l * .55), .021); } if (++i % 260 === 0) yield; }
    Z.sweep('haze', 0xb5b9bb, W, [[.04, -.9], [.04, 1.06]], e, 1, 0); }
  // end walls: the horns by the pavement and the abutment on the island
  for (const [q, w] of [[B.west[2], 3.2], [B.east[1], 2.6]]) { const [x, , z] = B.p(q[0], q[1], 0), F = new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(x, B.y(q[0]), z); K.cube('conc', 0xe2dfd8, F, q[1] < 0 ? -.1 : -w, q[1] < 0 ? w : .1, -2.4, -.02, -.45, .25); }
  { const F = new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(...B.p(B.L, 0, B.yE)); K.cube('conc', 0xdeded6, F, -3.35, 3.35, -4.6, -.03, -.5, .02); for (const e of [-1, 1]) K.cube('conc', 0xe2dfd8, F, e * 3.28 - .14, e * 3.28 + .14, -3.6, .1, -4.2, 1.6); K.cube('steel', 0x8b8f92, F, -3.1, 3.1, -.02, .012, -.1, .06); } yield;
  nsDrape(K, 'plate', 0xe7e4dd, [B.xz(B.L - .05, 0), ...NS_EARTH[0].P.slice(1).map(p => [p[0], p[1]])], w => 1.7 + 1.3 * Math.max(0, 1 - w / 7)); nsDrape(K, 'plate', 0xe2dfd8, [[1078.4, 393.6], [1092, 391.3], [1106, 389], [1111, 388]], 1.35);
  // light below at night; boulders on the island bank
  for (const u of [12, 17.5]) { const F = [B.p(u - 6.5, -6.5, 0), B.p(u + 6.5, -6.5, 0), B.p(u + 6.5, 6.5, 0), B.p(u - 6.5, 6.5, 0)].map(p => [p[0], mpPt('py', (MQ_.q(p[0], p[2]), MQ_.s)) + .2, p[2]]); K.quad('poolv', 0xffffff, ...F, 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); } yield;
  nsRocks(K, 41, 90, (r, i) => B.xz(43 + 7 * r() + 1.5 * r(), -17 + 34 * i / 90 + r())); yield;
}
function* nsBuildM(B, K, N) {
  const hw = B.hw, us = []; for (let u = B.d0; u < B.d1; u += 1.5) us.push(u); us.push(B.d1); const c = [1.75, 1.6, 1.42], st = NS_STEP.run, ri = B.rise / NS_STEP.n;
  K.sheet('asph', c, us.map(u => [-1, -.5, 0, .5, 1].map(k => ({ p: B.p(u, k * (hw - .32), B.yd(u) + .02 - .02 * Math.abs(k)), t: [k * (hw - .32) / 16 + .53, u / 32] })))); { const L = us.map(u => B.p(u, .05, B.yd(u) + .022)); K.sweep('dark', 0x37332f, L, nsRect(-.02, .02, -.01, .002), 1, 1, 0); }
  for (const e of [-1, 1]) { const L = us.map(u => B.p(u, e * hw, B.yd(u))); K.sweep('conc', 0xc4c0b6, L, nsRect(-.34, .04, -.22, .06), e, 1); K.sweep('dark', 0x34373a, L, nsRect(-.5, -.24, -1.18, -.22), e, 1); K.sweep('dark', 0x2f3235, L, nsRect(-.62, -.12, -1.24, -1.18), e, 1); for (const q of nsWalk(B, [[B.d0 + .4, e * (hw - .24)], [B.d1 - .4, e * (hw - .24)]], 1.5)) { const F = new THREE.Matrix4().makeRotationY(Math.atan2(q.t[0], q.t[1])).setPosition(...q.p); K.cube('dark', 0x3a3d40, F, e > 0 ? 0 : -.1, e > 0 ? .1 : 0, -1.18, -.22, -.012, .012); } }
  K.sheet('dark', 0x4b4d4e, us.map(u => [-1, 1].map(k => ({ p: B.p(u, k * (hw - .4), B.yd(u) - .25), t: [k, u] }))), -1); for (let u = B.d0 + 2; u < B.d1; u += 3) { const F = new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(...B.p(u, 0, B.yd(u))); K.cube('dark', 0x35383b, F, -2.4, 2.4, -.95, -.25, -.08, .08); } yield;
  // both flights: concrete steps between two ramps
  for (const [u0, s, top] of [[B.d0, -1, B.yN], [B.d1, 1, B.yS]]) { const F = q => new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(...B.p(q, 0, 0)), end = u0 + s * NS_STEP.n * st, z = (a, b) => s > 0 ? [a, b] : [-b, -a];
    for (let i = 0; i < NS_STEP.n; i++) { const y = top - (i + 1) * ri + (i === NS_STEP.n - 1 ? .015 : 0), M = F(u0); K.cube('conc', i % 2 ? 0xc9c5bb : 0xbfbbb0, M, -hw + .72, hw - .72, y - .6, y + ri - ri, ...z(i * st, (i + 1) * st + .02)); K.cube('conc', 0xaaa69b, M, -hw + .72, hw - .72, y - .025, y + .004, ...z((i + 1) * st - .03, (i + 1) * st + .024)); }
    for (const e of [-1, 1]) { const L = s > 0 ? [B.p(u0, e * (hw - .36), top), B.p(end, e * (hw - .36), top - B.rise)] : [B.p(end, e * (hw - .36), top - B.rise), B.p(u0, e * (hw - .36), top)]; K.sweep('conc', 0xd3cfc5, L, nsRect(-.37, .37, -.8, .012), e, 1); }
    // the triangular plastered blocks under the ends
    const y1 = top - 1.24, a = s < 0 ? 1 : 44.5, b = s < 0 ? 11 : B.L, T = s < 0 ? [[1, y1 + .1], [11, y1 + .1], [8.2, 24.5], [1, 24.5]] : [[44.5, y1 + .1], [B.L - .6, y1 - .9], [B.L - .6, 22], [48, 22]];
    for (const e of [-1, 1]) { const P = T.map(([u, y]) => B.p(u, e * (hw - .3), y)), n = [B.Z * e, 0, -B.X * e]; if (e < 0) P.reverse(); K.poly('conc', 0xdcd8ce, P, n, (e < 0 ? [...T].reverse() : T).map(q => [q[0], q[1]])); } for (let i = 0; i < 4; i++) { const p = T[i], q = T[(i + 1) % 4]; K.quad('conc', 0xd3cfc4, B.p(p[0], -hw + .3, p[1]), B.p(p[0], hw - .3, p[1]), B.p(q[0], hw - .3, q[1]), B.p(q[0], -hw + .3, q[1]), 1); K.quad('conc', 0xd3cfc4, B.p(p[0], -hw + .3, p[1]), B.p(q[0], -hw + .3, q[1]), B.p(q[0], hw - .3, q[1]), B.p(p[0], hw - .3, p[1]), 1); } } yield;
  // wrought railing: upright bars, every 1.2 m a rhombus with a ring over a spray of three chevrons
  const d = 0x24272a, y = u => u < B.d0 ? B.y0 + B.rise * clamp((u - B.s0) / 4.62, 0, 1) : u > B.d1 ? B.yS - B.rise * clamp((u - B.d1) / 4.62, 0, 1) : B.yd(u);
  for (const e of [-1, 1]) { const v = e * (hw - .1), L = nsFine([[B.s0, v], [B.d0, v], [B.d1, v], [B.L, v]], 1.5).map(([u]) => B.p(u, v, y(u))); K.sweep('dark', d, L, nsRect(-.035, .035, 1.06, 1.12), e, 1); K.sweep('dark', d, L, nsRect(-.02, .02, .96, .985), e, 1); K.sweep('dark', d, L, nsRect(-.02, .02, .1, .13), e, 1);
    const at = (u, h) => B.p(u, v, y(u) + h), bar = (a, b, w = .016) => N.stick('dark', d, a, b, w), n = Math.floor((B.L - B.s0 - .1) / 1.2), m = (B.L - B.s0) / n; for (let i = 0; i < n; i++) { const o = B.s0 + i * m; bar(at(o, 0), at(o, 1.08), .045); for (let k = 1; k <= 7; k++) { const q = o + k * m / 8; if (k === 4) continue; if (k === 3 || k === 5) { bar(at(q, .12), at(q, .2)); continue; } bar(at(q, .12), at(q, .97)); } const q = o + m / 2, w = .17; bar(at(q, .12), at(q, .5), .022); for (const [a, b, c1, f] of [[0, .5, w, .72], [w, .72, 0, .94], [0, .94, -w, .72], [-w, .72, 0, .5]]) bar(at(q + a, b), at(q + c1, f), .028); for (let k = 0; k < 10; k++) { const a = k * .6283, b = a + .6283; bar(at(q + .085 * Math.cos(a), .72 + .085 * Math.sin(a)), at(q + .085 * Math.cos(b), .72 + .085 * Math.sin(b)), .02); } for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const h = .18 + k * .1; for (const f of [1, -1]) { const Q = [at(q, h), at(q + s * w, h + .13), at(q + s * w, h + .19), at(q, h + .06)]; N.quad('dark', d, ...(f > 0 ? Q : Q.reverse()), 1); } } } yield; }
  nsDrape(K, 'plate', 0xdedad1, [B.xz(B.L - .03, 0), [1336.6, 360], [1336, 366], [1335, 379]], w => 1.75 + 1 * Math.max(0, 1 - w / 5)); nsDrape(K, 'plate', 0xd6d2c8, [B.xz(-.6, 0), B.xz(1.55, 0)], hw - .05, .05);
  nsRocks(K, 43, 26, (r, i) => B.xz(38 + 5 * r(), -13 + i + r())); yield;
}
function nsArrow(K, B, u, v, s = 1, d = -1) { const y = q => B.yc(q) + .012, P = L => K.poly('paint', 0xf1f1ec, L.map(([a, b]) => B.p(u + d * a * s, v + b * s * -d, y(u + d * a * s))), [0, 1, 0], L.map(() => [0, 0])); P([[0, -.08], [2.6, -.08], [2.6, .08], [0, .08]]); P([[2.6, -.36], [4, 0], [2.6, .36]]); }
function* nsRoad(B, K, N) {
  const us = []; for (let u = -.4; u < B.L; u += 1.6) us.push(u); us.push(B.L); const kb = B.kerb, edge = e => nsFine(e < 0 ? B.rails[0].map(([u, v]) => [u, v - .1]) : B.rails[1].map(([u, v]) => [u, v + .1]), 2), Yc = u => B.yc(u), lift = B.lift;
  K.sheet('asph', NS_ASPH, us.map(u => [-1, -.6, -.2, .2, .6, 1].map(k => ({ p: B.p(u, k * kb, Yc(u) + .001), t: [k * kb / 16 + .5, (u + 9) / 32] }))));
  for (const e of [-1, 1]) { K.sheet('asph', NS_WALK, us.map(u => { const o = e < 0 ? B.a(u) + .22 : B.b(u) - .22; return [e * kb, (e * kb + o) / 2, o].map(v => ({ p: B.p(u, v, Yc(u) + lift(u)), t: [v / 16 + .1, u / 32] })); }), e);
    const L = nsFine([[-.4, e * kb], [B.L - (B.id === 'K' ? 0 : 1), e * kb]], 2).map(([u, v]) => B.p(u, v, Yc(u) + lift(u))); K.sweep('conc', 0xd9d6ce, L, nsRect(-.14, .12, -.2, .018), e); }
  // slab: thin at the edges, deeper over the middle
  for (const e of [-1, 1]) { const L = edge(e).map(([u, v]) => B.p(u, v, Yc(u) + lift(u))); K.sweep('conc', 0xc3c0b8, L, nsRect(-.24, 0, -.42, .03), e); }
  K.sheet('conc', 0x8e8d89, us.map(u => { const a = B.a(u) + .05, b = B.b(u) - .05; return [a, a + 1.9, a + 2.6, (a + b) / 2, b - 2.6, b - 1.9, b].map((v, j) => ({ p: B.p(u, v, Yc(u) - [.36, .82, .92, .95, .92, .82, .36][j]), t: [v, u] })); }), -1); yield;
  // piers: walls of dark sheet piles standing in the water
  const F0 = (u, y = 0) => new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(...B.p(u, 0, y));
  for (const u of B.piers) { const w = B.pw, t = .5, P = [], n = Math.round(w * 2 / .6), top = Yc(u) - .85, x = i => -w + i * 2 * w / n; for (let i = 0; i <= n; i++) for (const q of i < n ? [0, .32, .5, .82] : [0]) P.push([x(i) + q * 2 * w / n, t + (q === .32 || q === .82 ? .19 * (q < .5 ? 0 : 1) : q === .5 ? .19 : 0)]); const O = [...P, ...P.map(([a, b]) => [-a, -b])]; for (let i = 0; i < O.length; i++) { const [a, b] = O[i], [c, d] = O[(i + 1) % O.length]; K.quad('dark', 0x3a3634, B.p(u + b, a, 14), B.p(u + d, c, 14), B.p(u + d, c, top), B.p(u + b, a, top), 1); K.quad('dark', 0x5b4335, B.p(u + b * 1.004, a * 1.001, 14), B.p(u + d * 1.004, c * 1.001, 14), B.p(u + d * 1.004, c * 1.001, 21), B.p(u + b * 1.004, a * 1.001, 21), 1); } K.cube('conc', 0x9a9893, F0(u), -w - .25, w + .25, top - .1, top + .5, -.9, .9); const [px, pz] = B.xz(u, 0); if (!WATER.piers.some(p => Math.hypot(p[0] - px, p[1] - pz) < 1)) WATER.piers.push([px, pz, 2.2]); }
  K.cube('conc', 0xa9a69f, F0(3.2), -B.hw + .5, B.hw - .5, 25, Yc(3) - .6, -2.4, .6); K.cube('conc', 0xa9a69f, F0(B.L), -B.hw + .25, B.hw - .25, 21.5, B.yE - .06, -1, .05); for (const e of [-1, 1]) K.cube('conc', 0xb5b2aa, F0(B.L), e * B.hw - .2, e * B.hw + .2, 21.5, B.yE + .1, -5, .3); yield;
  // bollards on both kerbs, railings, joints
  for (const e of [-1, 1]) { for (let u = 3.9; u < B.L - 3; u += 1.9) { const p = B.p(u, e * kb, Yc(u) + lift(u)); N.geo('dark', 0x4a4d50, new THREE.LatheGeometry([[.001, .47], [.06, .455], [.1, .41], [.115, .35], [.115, .05], [.14, .04], [.14, 0]].reverse().map(q => new THREE.Vector2(...q)), 12), new THREE.Matrix4().setPosition(...p)); } const P = B.rails[e < 0 ? 0 : 1]; nsCableRail(K, N, B, P.filter(q => q[0] <= B.L).map(q => [Math.max(.4, q[0]), q[1]]), e, { dy: lift, top: 0x26292c }); yield; }
  for (const u of [.15, B.L - .15]) { const L = [-B.hw + .3, 0, B.hw - .3].map(v => B.p(u, v, Yc(u))); K.sweep('dark', 0x3c3e40, L, nsRect(-.09, .09, -.05, .014), 1); }
  const line = (v, a, b, w = .06) => { const L = nsFine([[a, v], [b, v]], 2); K.sheet('paint', 0xf1f1ec, L.map(([u]) => [-w, w].map(q => ({ p: B.p(u, v + q, Yc(u) + .012), t: [q, u] })))); };
  if (B.id === 'K') { for (const v of [-3.4, 3.4]) line(v, -.3, B.L - .3); for (let u = 6; u < B.L - 6; u += 6) line(0, u, u + 3); nsArrow(K, B, 12, -1.7); }
  else { for (const v of [-4.75, 4.75]) line(v, -.3, B.L - (v < 0 ? 12 : 2)); for (let u = 22; u < B.L - 12; u += 6) for (const v of [-1.6, 1.6]) line(v, u, u + 3); line(-1.6, -.3, 20); line(1.6, -.4, 20); for (const v of [-3.2, 0]) nsArrow(K, B, 14, v); nsArrow(K, B, 24, 3.2, 1, 1); for (let u = 3; u < 17; u += 1.7) { const w = 1.35 * (1 - (u - 3) / 15); K.poly('paint', 0xf1f1ec, [[u, 3.2 - w], [u + .4, 3.2 - w], [u + 1.3, 3.2 + w], [u + .9, 3.2 + w]].map(([a, v]) => B.p(a, v, Yc(a) + .012)), [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]]); } }
  yield;
}
function* nsBuildK(B, K, N) { yield* nsRoad(B, K, N); yield* nsBuildNear(B, K); yield* nsBuildFar(B, K); nsRocks(K, 44, 30, (r, i) => B.xz(54 + 5 * r(), -18 + i * 1.2)); yield; }
function* nsBuildC(B, K, N) {
  yield* nsRoad(B, K, N); yield* nsBuildNear(B, K); nsDrape(K, 'asph', NS_ASPH, [B.xz(B.L - 6.2, -5.5), B.xz(B.L + 0, -13), [1973.5, 868], [1964, 848], [1951, 815], [1946, 800]], w => 5.2 + 2.2 * Math.max(0, 1 - w / 14), .055, 16); nsDrape(K, 'asph', NS_ASPH, [B.xz(B.L - .05, .4), B.xz(B.L + 7, -1.5)], w => 7 - w * .3, .05, 16);
  yield;
}
function* nsBuildF(B, K, N) {
  const us = [], c = 0xeeeeec; for (let u = 0; u < B.L; u += 3) us.push(u); us.push(B.L);
  K.sheet('conc', 0xb9b7b1, us.map(u => [-1, -.5, 0, .5, 1].map(k => ({ p: B.p(u, k * 2.7, B.y(u) - .012 * Math.abs(k)), t: [k * 2.7, u] })))); K.sheet('dark', 0x8d9091, us.map(u => [-1, 1].map(k => ({ p: B.p(u, k * 2.7, B.y(u) - .22), t: [k, u] }))), -1); for (const e of [-1, 1]) K.sweep('conc', 0xa9a7a1, us.map(u => B.p(u, e * 2.7, B.y(u))), nsRect(-.12, 0, -.22, .05), e); { const L = us.map(u => B.p(u, .7, B.y(u) + .002)); K.sweep('paint', 0xf1f1ec, L, nsRect(-.05, .05, -.005, .004), 1, 1, 0); } yield;
  // two openwork girders: the upper chord is the top of the parapet, the lower one drops to the piers
  const n = Math.round(B.L / 3.2), st = B.L / n; for (const e of [-1, 1]) { const v = e * 2.92, top = u => B.y(u) + 1.22, bot = u => B.y(u) - B.bot(u), pt = []; for (let i = 0; i <= n; i++) pt.push(i * st); K.sweep('white', c, pt.map(u => B.p(u, v, top(u))), nsRect(-.14, .14, -.24, 0), e); K.sweep('white', c, pt.map(u => B.p(u, v, bot(u))), nsRect(-.16, .16, -.16, .16), e); K.sweep('white', 0xe2e3e2, pt.map(u => B.p(u, v, B.y(u) - .1)), nsRect(-.1, .1, -.14, .1), e); K.sweep('led', 0xf4f2ea, pt.map(u => B.p(u, v - e * .15, B.y(u) + .92)), nsRect(-.02, .02, -.025, .025), e, 1, 0);
    pt.forEach((u, i) => { K.rod('white', c, B.p(u, v, bot(u)), B.p(u, v, top(u) - .1), .075, 6); if (i) { const p = pt[i - 1], f = i % 2; K.rod('white', c, B.p(f ? p : u, v, bot(f ? p : u)), B.p(f ? u : p, v, top(f ? u : p) - .12), .085, 6); } }); yield;
    for (const y of [.2, .38, .56, .74]) for (let i = 1; i <= n; i++) N.stick('steel', 0xc4c7c8, B.p(pt[i - 1], v - e * .13, B.y(pt[i - 1]) + y), B.p(pt[i], v - e * .13, B.y(pt[i]) + y), .014); }
  for (let i = 0; i <= n; i++) { const u = i * st, y = B.y(u); K.cube('white', 0xdfe0df, new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(...B.p(u, 0, y)), -2.9, 2.9, -.5, -.22, -.09, .09); if (B.bot(u) > 1.9) { K.rod('white', c, B.p(u, -2.92, y - B.bot(u)), B.p(u, 2.92, y - B.bot(u)), .08, 6); if (i % 2) K.rod('white', c, B.p(u, -2.92, y - B.bot(u)), B.p(u, 2.92, y - .4), .05, 5); } } yield;
  for (const u of B.V) { const y = B.y(u) - B.bot(u) - .16, F = new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(...B.p(u, 0, 0)); for (const e of [-1, 1]) K.cube('dark', 0x55585a, F, e * 2.92 - .3, e * 2.92 + .3, y - .3, y, -.35, .35); const g = new THREE.CylinderGeometry(1, 1.12, y - .3 - 14, 28, 1).scale(1.02, 1, 1).translate(0, (y - .3 + 14) / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sign(Math.round(p.getX(i) * 50)) * 2.6); g.computeVertexNormals(); K.geo('conc', 0xb7b4ac, g, F, 1); const q = B.xz(u, 0); if (!WATER.piers.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1)) WATER.piers.push([q[0], q[1], 2.4]); }
  for (const [u, y, s] of [[0, B.yA, 1], [B.L, B.yE, -1]]) { const F = new THREE.Matrix4().makeRotationY(Math.atan2(B.X, B.Z)).setPosition(...B.p(u, 0, y)); K.cube('conc', 0xc6c3bb, F, -3.5, 3.5, -5, -.04, Math.min(0, s * 1), Math.max(0, s * 1)); for (const e of [-1, 1]) K.cube('conc', 0xcfccc4, F, e * 3.45 - .16, e * 3.45 + .16, -4, .15, Math.min(-s * 4, s * 1.5), Math.max(-s * 4, s * 1.5)); }
  nsDrape(K, 'asph', 0xd8d5cf, [B.xz(.05, 0), [1068, 445], [1073.7, 434.1], [1078.8, 422.7]], 2.4, .06, 16); nsDrape(K, 'asph', 0xd8d5cf, [B.xz(B.L - .05, 0), [908, 698], [893, 723.6]], 2.4, .06, 16); yield;
}

// ---------- streaming ----------
const NSG = { g: {}, jobs: [], pend: null }, NS_MAKE = { A: nsBuildA, M: nsBuildM, K: nsBuildK, C: nsBuildC, F: nsBuildF };
function* nsMake(B, R) { const M = nsMats(); yield; const K = new NsKit(), N = new NsKit(), Z = new NsKit(); yield* NS_MAKE[B.id](B, K, N, Z); const G0 = new THREE.Group(), D = new THREE.Group(), E = new THREE.Group(); K.flush(M, G0); yield; N.flush(M, D); Z.flush(M, E); R.add(G0, D, E); R.userData.near = D; R.userData.far = E; R.traverse(o => { if (o.geometry) { o.geometry.userData.keep = true; if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } } }); }
function placeSala() { if (CK.level > 2) return; for (const B of nsB()) { if (!inChunk(...B.c)) continue; let R = NSG.g[B.id]; if (!R) { R = NSG.g[B.id] = new THREE.Group(); R.name = B.name; NSG.jobs.push(nsMake(B, R)); } TGT.add(R); } raPlace(); }
function nsAnimate(t) {
  if (NSG.jobs.length && myTurn(NSG.pend)) { const t0 = performance.now(), ms = NSG.pend ? 60 : 6; while (NSG.jobs.length && performance.now() - t0 < ms) if (jobStep(NSG.jobs[0], 'NSG.jobs[0]').done) NSG.jobs.shift(); }
  for (const B of nsB()) { const R = NSG.g[B.id]; if (!R || !R.parent || !R.userData.near) continue; const [u, v] = B.uv(camera.position.x, camera.position.z), d = Math.hypot(Math.max(-u, u - B.L, 0), v, Math.max(0, camera.position.y - 40)); R.userData.near.visible = d < 210; R.userData.far.visible = d >= 210; }
  raAnimate(t);
}
function nsLamps() { raLamps(); const B = nsOf('A'); if (inChunk(...B.c)) for (const u of [10, 26, 42, 58]) CK.lamps.push(...((p) => [p[0], p[1] - 3.6, p[2], 0])(B.p(u, 0, B.y(u)))); const F = nsOf('F'); if (inChunk(...F.c)) for (let u = 12; u < F.L; u += 26) CK.lamps.push(...((p) => [p[0], p[1] - 3.6, p[2], 0])(F.p(u, 0, F.y(u)))); }
const NS_SEE = { 'sala-plaza': ['A', 1, 14, 34, -1, 30], 'sala-plaza-apacia': [1035, 340.5, 1066, 338, 27.6], 'sala-pesciuju': ['M', 7.5, -.6, 40, .4, 33.6], 'sala-pesciuju-krantas': [1312, 311.6, 1339, 326, 29.5], 'sala-mickeviciaus': ['K', -2, -4.8, 40, 1, 30.8], 'sala-mickeviciaus-krantas': [1868, 482.5, 1880, 542, 27.5], 'sala-karmelitu': ['C', -2, -6.2, 60, 0, 30.6], 'sala-freda': ['F', 12, -.8, 90, .5, 29.8], ...RA_SEE };
function visitSala(name) {
  const s = NS_SEE[name] || NS_SEE['sala-plaza']; let x, z, X, Z, h, up; if (typeof s[0] === 'string') { const B = nsOf(s[0]); [x, z] = B.xz(s[1], s[2]); [X, Z] = B.xz(s[3], s[4]); h = s[5]; } else [x, z, X, Z, h, up] = s;
  if (flying !== !!up) toggleFly(); const g = nsAt(x, z), y = up || (g ? g[0].y(g[1], g[2]) : H(x, z)) + .3; player.feet = y; travel(x, z); player.x = x; player.z = z; player.feet = y; if (!up) { player.feet = groundAt(x, z); player.ground = true; } player.vy = 0; player.yaw = Math.atan2(x - X, z - Z); player.pitch = Math.atan2(h - player.feet - 1.7, Math.hypot(X - x, Z - z));
}
