// --- Karaliaus Mindaugo prospektas: from the Vytautas the Great church to the M. K. Ciurlionis bridge (3.1 km) ---
// Two frames. Street: s = metres eastwards along the middle, d = metres from it (+ south, to the river). Path: q along the riverside path from the west, e = metres from its middle (+ to the water).
// Section, north to south: pavement, bays, carriageways, bays, verge, upper walk, crest, one plane slope, the walking and cycling path, a vertical wall, the Nemunas.
// Lanes, bays, crossings, signals, stairs and tree rows come from OpenStreetMap; src/prospektas.json is made from it.
const MP = __PROSPEKTAS__;
for (const k of ['x', 'z', 'kn', 'mn', 'ms', 'ks', 'us', 'cr', 'px', 'pz', 'pw', 'trees']) MP[k] = MP[k].map(v => v / 10); for (const k of ['Y', 'py', 'wy']) MP[k] = MP[k].map(v => v / 100);
// The Nemunas along the avenue is an even surface that falls 1.2 m in 3.2 km; the path runs 3 m above it on its wall
{ const L = q => 20.4 + 1.2 * Math.min(1, q / 3270); MP.wy = MP.px.map((_, i) => L(i * 4)); MP.py = MP.px.map((_, i) => L(i * 4) + 3 - 1.7 * clamp((i * 4 - 2960) / 170, 0, 1)); MP.Y = MP.Y.map((y, i) => i * 4 > 2880 && y < 29.2 ? 29.2 - (29.2 - y) * .68 : y); }
const mpStep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
class MpTrack { // nearest place on a line of stations 4 m apart, looked up through a lazy 6 m grid
  constructor(X, Z, R) { this.X = X; this.Z = Z; this.n = X.length; this.L = (this.n - 1) * 4; this.R = R; this.x0 = Math.min(...X) - R; this.z0 = Math.min(...Z) - R; this.w = Math.ceil((Math.max(...X) + R - this.x0) / 6); this.h = Math.ceil((Math.max(...Z) + R - this.z0) / 6); this.g = new Int16Array(this.w * this.h).fill(-2);
    this.tx = []; this.tz = []; for (let i = 0; i < this.n; i++) { const a = Math.max(0, i - 1), b = Math.min(this.n - 1, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); this.tx.push(dx / l); this.tz.push(dz / l); } this.s = this.d = this.a = this.out = 0; }
  at(A, s) { const i = clamp(Math.floor(s / 4), 0, this.n - 2), t = clamp(s / 4 - i, 0, 1); return A[i] + (A[i + 1] - A[i]) * t; }
  xz(s, d = 0) { const tx = this.at(this.tx, s), tz = this.at(this.tz, s), o = s < 0 ? s : s > this.L ? s - this.L : 0; return [this.at(this.X, s) + tx * o - tz * d, this.at(this.Z, s) + tz * o + tx * d]; }
  near(x, z, i0, i1, st) { let m = 1e12, k = -1; for (let i = Math.max(0, i0); i <= Math.min(this.n - 1, i1); i += st) { const v = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; if (v < m) { m = v; k = i; } } this.m = m; return k; }
  q(x, z) {
    const i = Math.floor((x - this.x0) / 6), j = Math.floor((z - this.z0) / 6); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false; const o = j * this.w + i; let k = this.g[o];
    if (k === -2) { const cx = this.x0 + i * 6 + 3, cz = this.z0 + j * 6 + 3; k = this.near(cx, cz, 0, this.n, 8); k = this.near(cx, cz, k - 8, k + 8, 1); if (this.m > (this.R + 5) ** 2) k = -1; this.g[o] = k; } if (k < 0) return false;
    k = this.near(x, z, k - 3, k + 3, 1); let s = k * 4 + (x - this.X[k]) * this.tx[k] + (z - this.Z[k]) * this.tz[k], tx, tz, dx, dz; this.out = 0;
    for (let r = 0; r < 2; r++) { if (s < 0) { this.out = -s; s = 0; } else if (s > this.L) { this.out = s - this.L; s = this.L; } tx = this.at(this.tx, s); tz = this.at(this.tz, s); dx = x - this.at(this.X, s); dz = z - this.at(this.Z, s); const f = dx * tx + dz * tz; if (s === 0 && f < 0) this.out = -f; else if (s === this.L && f > 0) this.out = f; else { this.out = 0; s += f; } }
    this.west = s === 0 && this.out > 0; this.s = s; this.d = -dx * tz + dz * tx; this.a = Math.hypot(this.d, this.out); return true; }
}
const MS_ = new MpTrack(MP.x, MP.z, 330), MQ_ = new MpTrack(MP.px, MP.pz, 150), mpAt = (k, s) => MS_.at(MP[k], s), mpPt = (k, q) => MQ_.at(MP[k], q);
const mpBay = (side, s) => { let w = 0; for (const b of MP.bays) if (b[0] === side && s > b[1] - 3 && s < b[2] + 3) w = Math.max(w, b[3] * Math.min(mpStep(b[1] - 2, b[1] + 1, s), 1 - mpStep(b[2] - 1, b[2] + 2, s))); return w; };
const mpKN = s => mpAt('kn', s) - mpBay(-1, s), mpKS = s => mpAt('ks', s) + mpBay(1, s), mpY = s => mpAt('Y', s);
const MPH = { road: .16, walk: .30, turf: .27 }, MP_W = 3.1, MP_HB = 2.1; // surface heights above the level Y, pavement width, half width of the path
// Passages under the street, in street coordinates. legs: [from, to] of the floor, 's' along the street in the band d0..d1 or 'd' across it in the band of the passage; steps or ramp
const MP_PASS = [
  { s: 17, w: 1.9, d0: -11.4, d1: 17.6, f: 3.7, legs: [['s', 18.9, 29.9, 1, -14.6, -11.4]], hall: [15.1, 18.9, -14.6, -11.4], south: 22.4 },
  { s: 518.6, w: 2, d0: -19, d1: 15.9, f: 3.7, legs: [['d', -19, -30, 1], ['s', 521.4, 532.4, 1, 15.9, 18.9], ['s', 515.8, 504.8, 1, 15.9, 18.9]], hall: [515.8, 521.4, 15.9, 18.9] },
  { s: 922, w: 2.5, d0: -20.4, d1: 20.6, f: 4.4, legs: [['s', 925.4, 938.6, 1, -24.2, -20.4], ['s', 918.6, 886, 0, -24.2, -20.4]], hall: [918.6, 925.4, -24.2, -20.4], plaza: [902, 944, 20.6, 24.2] },
  { s: 3040, w: 2, d0: -25.4, d1: 20.8, f: 3.2, legs: [['d', -25.4, -36.4, 1]], south: 24.6 }];
const mpF = P => mpY(P.s) - P.f, mpLeg = (P, l, t) => { const F = mpF(P), top = l[0] === 'd' ? H0top(l, P) : mpY(l[2]) + MPH.walk; return l[3] ? F + (top - F) * Math.min(1, Math.ceil(clamp(t, 0, 1) * mpSteps(top - F) - 1e-6) / mpSteps(top - F)) : F + (top - F) * clamp(t, 0, 1); }, H0top = (l, P) => mpY(P.s) + .2, mpSteps = h => Math.max(1, Math.round(h / .165));
// what lies under (s, d): floor of a passage, trench or the plaza; m widens the outline for the digging
function mpUnder(s, d, m = 0) {
  for (const P of MP_PASS) { if (Math.abs(s - P.s) > 46) continue; const F = mpF(P);
    if (Math.abs(s - P.s) < P.w + m && d > P.d0 - .05 && d < P.d1 + .05) return { y: F, P, in: 1 };
    if (P.hall && s > P.hall[0] - m && s < P.hall[1] + m && d > P.hall[2] - m && d < P.hall[3] + m) return { y: F, P };
    if (P.south && Math.abs(s - P.s) < P.w + m && d >= P.d1 && d < P.south) return { y: F, P };
    if (P.plaza && s > P.plaza[0] - m && s < P.plaza[1] + m && d >= P.plaza[2] - .3 - m && d < P.plaza[3]) return { y: F, P };
    for (const l of P.legs) { const [k, a, b] = l, u = k === 's' ? s : d, t = (u - a) / (b - a), off = k === 's' ? d > l[4] - m && d < l[5] + m : Math.abs(s - P.s) < P.w + m; if (off && t >= -.02 && t < 1 + (m ? m / Math.abs(b - a) * .4 : 0)) return { y: mpLeg(P, l, t), P, leg: l }; } }
  return null;
}
const mpF0 = s => 45 + 110 * mpStep(1900, 1960, s) * (1 - mpStep(2290, 2380, s)), mpR0 = s => 85 + 235 * (mpStep(620, 900, s) - mpStep(2290, 2460, s)) - 30 * mpStep(2900, 3000, s); // level this far north of the middle, back on the mapped ground there
function mpDry() { // the mapped river overlaps the embankment in places: no water behind the wall
  for (let j = Math.floor((170 - BZ0) / WM.s); BZ0 + j * WM.s < 1690; j++) for (let i = Math.floor((-10 - BX0) / WM.s); BX0 + i * WM.s < 2660; i++) { const o = j * WM.w + i; if (WM.d[o] && MQ_.q(BX0 + (i + .5) * WM.s, BZ0 + (j + .5) * WM.s) && MQ_.out < 2 && MQ_.d > -45 && MQ_.d < -.5) WM.d[o] = 0; }
}
let mpSh = null; // where the far bank of the channel begins, metres from the path, read once from the water mask; 999: open river
const mpBanks = () => { if (mpSh) return mpSh; const A = MP.px.map((_, i) => { for (let e = MP.pw[i] + 8; e < 146; e += 1) { let dry = 0; for (let k = 0; k < 9; k += 2) if (water(...MQ_.xz(i * 4, e + k)) < .4) dry++; if (dry === 5) return e; } return 999; }); return mpSh = A.map((v, i) => { if (v > 900) return v; let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const u = A[i + k]; if (u < 900) { s += u; n++; } } return s / n; }); };
// Nemunas island: level with the water at its western tip by the Vytautas bridge, a steep green bank 4 to 5 m high at the bridges and Akropolis
function mpShore(q, e, s, W, h) {
  const B = mpBanks(), i = clamp(Math.round(q / 4), 0, B.length - 1), t = e - B[i], w = W + 1.1; if (B[i] > 900) return w + (h - w) * mpStep(60, 146, e); if (t < 0) return w;
  const v = mpStep(900, 1650, s), top = w + .5 + 3.1 * v, land = h + Math.max(0, top - h) * (1 - mpStep(22, 80, t)), g = Math.min(land, w + t * (.09 + .47 * v)); return Math.max(w - .2, g + (h - g) * mpStep(60, 146, e) * mpStep(30, 60, t));
}
const mpWall = (x, z) => x > -5 && x < 2660 && z > 200 && z < 1680 && MQ_.q(x, z) && MQ_.out < 2 && MQ_.d > -4 && MQ_.d < mpPt('pw', MQ_.s) + 9; // the wall stands in deep water: no reeds, no boulders
const mpRiver = (x, z) => x > -200 && x < 2800 && z > 170 && z < 1800 && MQ_.q(x, z) && MQ_.d > -30 ? [mpPt('wy', MQ_.s), (1 - mpStep(100, 146, MQ_.d)) * (1 - mpStep(20, 120, MQ_.out))] : null;
function mpGrade(x, z, h) {
  if (x < -40 || x > 2680 || z < -140 || z > 1720) return h; const ST = mpStairs(); if (!MS_.q(x, z)) return h; const s = MS_.s, d = MS_.d, a = MS_.a, out = MS_.out, west = MS_.west, Y = mpY(s);
  if (d > 0 || west) {
    if (MQ_.q(x, z)) { const q = MQ_.s, e = MQ_.d, off = MQ_.out, we = mpPt('pw', q), P = mpPt('py', q), W = mpPt('wy', q), end = 1 - mpStep(8, 40, off);
      if (e > we - .3) return mpIsle(x, z, h + (mpShore(q, e, s, W, h) - h) * (1 - mpStep(8, 120, off)));
      if (end && e > -MP_HB && e <= we - .3) { const t = (e + MP_HB) / (we + MP_HB - .3), g = P - .55 + (W + .5 - P + .55) * t; return g + (h - g) * (1 - end); }
      if (end && e <= -MP_HB) { const dp = -e - MP_HB, c = mpAt('cr', s) + (s < 14 ? 6 * (1 - mpStep(6, 14, s)) : 0); let g = null;
        if (d > c) { const D = dp + d - c, top = Y + .2, r = top - P; g = P + .1 + (r - .1) * Math.min(1, dp / D); if (!out) for (const t of ST) { const u = Math.abs(s - t.s); if (u < t.w + 2.6 && d < t.d1 + 1) g -= .5 * (1 - mpStep(t.w + .5, t.w + 2.6, u)) * mpStep(0, 2, d - c); } }
        const old = Math.min(h, P + .1 + .8 * dp), w = west ? mpStep(3, 24, out) : 1 - end; if (g !== null) { const u = mpDig && mpUnder(s, d, 2.2); if (u && !out) g = Math.min(g, u.y - .45); if (!out && mpDig) for (const Q of MP_PASS) if (Q.plaza && s > Q.plaza[0] - 2 && s < Q.plaza[1] + 2 && d >= Q.plaza[3]) g = Math.min(g, mpF(Q) - .5 + (P - mpF(Q)) * clamp((d - Q.plaza[3]) / Math.max(1, d + dp - Q.plaza[3]), 0, 1)); return g + (old - g) * w; } if (west && out > 10) return old; } }
    else if (d > mpAt('cr', s) + 1) return mpIsle(x, z, h);
  }
  const w0 = out ? 1 - mpStep(west ? 2 : 6, west ? 22 : 44, out) : 1; if (!w0) return h; let g; const kn = mpKN(s) - MP_W, us = mpAt('us', s);
  if (d < kn + .6) g = Y + .2 + (h - Y - .2) * mpStep(mpF0(s), mpR0(s), a); else g = d < us + .2 ? Y - .12 : Y + .26;
  if (mpDig && !out && d < 40 && d > -40) { const u = mpUnder(s, d, 2.2); if (u) g = Math.min(g, u.y - .45); }
  return h + (g - h) * w0;
}
// north end of the S. Daukantas bridge on the island: a ramp of earth meets the deck
const MD = { a: [1739.4, 278.2], b: [1737.3, 308.7], t: [1732.8, 392], c: [1728.5, 465.6], yc: 29.4 };
function mpIsle(x, z, h) { const dx = x - MD.c[0], dz = z - MD.c[1]; if (Math.abs(dx) > 50 || dz < -14 || dz > 90) return h; const r = dz < 0 ? 1.1 * Math.hypot(dx, dz) + 0 : Math.max(0, Math.abs(dx) - 3.8) * .55 + dz * .125; return Math.max(h, MD.yc - r); }
const mpZone = (x, z, m = 0) => { if (x < -20 || x > 2640 || z < 150 || z > 1680) return false; if (vjHull(x, z) || x < 70 && vjHull(x + 1.8, z + .8)) return true; if (MQ_.q(x, z) && Math.abs(MQ_.d) < 4.4 + m && MQ_.out < 2) return true; if (MS_.q(x, z) && !MS_.out && MS_.d < 0 && MS_.d > -46 && mpUnder(MS_.s, MS_.d, 5.4)) return true; return MS_.q(x, z) && MS_.out < (MS_.west ? .01 : 1) && MS_.d > mpKN(MS_.s) - MP_W - m && (MS_.d < mpAt('cr', MS_.s) + m || !!MS_.s && MQ_.q(x, z) && MQ_.d < mpPt('pw', MQ_.s) && MQ_.d > -30); };
function mpTrim(data, key) { // the mapped lines of the street give way to this model; side streets end at its pavement
  const [i, j] = key.split('_').map(Number), x0 = i * CH, z0 = j * CH; if (x0 > 2660 || x0 + CH < -30 || z0 > 1690 || z0 + CH < 130) return data;
  const km = [], r = []; for (const w of data.r) { const [l, w10, k, name, br] = w; if (br) { r.push(w); continue; } const n = l.length; let near = false; for (let p = 0; p < n && !near; p += 2) near = l[p] > -900 && l[p] < 27000 && l[p + 1] > 1100 && l[p + 1] < 17200; if (!near) { r.push(w); continue; }
    let cur = null, cut = false; const parts = [], put = (x, z) => { (cur ||= (parts.push([]), parts[parts.length - 1])).push(Math.round(x * 10), Math.round(z * 10)); };
    for (let p = 0; p < n - 2; p += 2) { const ax = l[p] / 10, az = l[p + 1] / 10, bx = l[p + 2] / 10, bz = l[p + 3] / 10, L = Math.hypot(bx - ax, bz - az), N = Math.max(1, Math.ceil(L)); let was = mpZone(ax, az); if (!was) { if (!cur) put(ax, az); } else cut = true;
      for (let q = 1; q <= N; q++) { const X = ax + (bx - ax) * q / N, Z = az + (bz - az) * q / N, on = mpZone(X, Z); if (on !== was) { let u = (q - 1) / N, v = q / N; for (let t = 0; t < 6; t++) { const c = (u + v) / 2; mpZone(ax + (bx - ax) * c, az + (bz - az) * c) === was ? u = c : v = c; } put(ax + (bx - ax) * u, az + (bz - az) * u); if (on) cur = null; cut = true; was = on; } } if (!was) put(bx, bz); }
    if (!cut) { r.push(w); continue; } if (k === 0 && /Mindaugo/.test(name)) km.push(w); for (const q of parts) { let L = 0; for (let p = 0; p < q.length - 2; p += 2) L += Math.hypot(q[p + 2] - q[p], q[p + 3] - q[p + 1]); if (L > 25) r.push([q, ...w.slice(1)]); } }
  const mid = p => { let x = 0, z = 0; const o = p[0][0] || p[0]; for (let q = 0; q < o.length; q += 2) { x += o[q]; z += o[q + 1]; } return [x / o.length / 5, z / o.length / 5]; };
  return { ...data, r, km, a: data.a.filter(e => e[1] !== 17 || !mpZone(...mid(e[0]), 1)) };
}
// surfaces to walk on; null where the ordinary ground is on top
function mpSurf(x, z, feet = 1e9) {
  if (x < -5 || x > 2640 || z < 170 || z > 1680) return null; const on = MS_.q(x, z), s = MS_.s, d = MS_.d, out = MS_.out, west = MS_.west;
  if (on && x > 1700 && x < 1760 && z > 270 && z < 470) { const y = mdFloor(x, z); if (y !== null && feet > y - .62) return y; }
  if (on && !out) { const u = mpUnder(s, d); if (u && (!u.in || feet < u.y + 2.2)) return u.y + .02; }
  if (MQ_.q(x, z) && MQ_.out < 1 && MQ_.d >= -MP_HB && MQ_.d < mpPt('pw', MQ_.s)) return mpPt('py', MQ_.s) + .16;
  if (!on || out > (west ? .01 : 1)) return null; const Y = mpY(s), kn = mpKN(s), ks = mpKS(s), us = mpAt('us', s);
  { const u = mpUnder(s, d, 4.9); if (u && (d < kn - MP_W || d > us + 1.6)) return mpTop(s, d) + .07; } if (d < kn - MP_W || d > mpAt('cr', s) + 24) return null;
  for (const t of mpStairs()) if (Math.abs(s - t.s) < t.w) { const v = (d - t.d0) / (t.d1 - t.d0); if (v > -.02 && v < 1) return t.y0 + (t.y1 - t.y0) * Math.ceil(clamp(v, 0, 1) * t.n) / t.n; }
  if (d < us + 1.6 && d > kn - MP_W) { if (d >= kn && d <= ks) return Y + (mpMed(s) && d > mpAt('mn', s) && d < mpAt('ms', s) ? .34 : MPH.road); for (const g of mpGaps(d < 0 ? -1 : 1)) if (s > g[0] && s < g[1]) return Y + (d < 0 ? MPH.road + .2 * clamp((kn - d) / MP_W, 0, 1) : MPH.road + .04); return Y + (d < 0 ? mpDrop(s, -1) : d > us - 1.6 ? MPH.walk : MPH.turf); }
  const P = MP_PASS.find(p => p.plaza && s > p.plaza[0] && s < p.plaza[1]); if (P && d >= P.plaza[3] && MQ_.q(x, z) && MQ_.d < -MP_HB) { const F = mpF(P), y1 = mpPt('py', MQ_.s) + .16, D = d - P.plaza[3] - MQ_.d - MP_HB, n = Math.round((F - y1) / .45), v = (d - P.plaza[3]) / D; return Math.abs(s - P.s) < 2 ? F + (y1 - F) * Math.ceil(v * n * 3) / (n * 3) : F + (y1 - F) * Math.ceil(v * n) / n; }
  return null;
}
const mpFloor = (x, z) => mpSurf(x, z, player.feet) ?? -1e9;
let mpSt = null; const MP_STAIR = [61.5, 438.8, 540, 1474.5, 1722.8, 2300.8, 2527, 2948.3];
const mpStairs = () => mpSt ||= MP_STAIR.map(s => { let d1 = mpAt('cr', s) + 4; for (; d1 < 60; d1 += .1) { const [x, z] = MS_.xz(s, d1); if (MQ_.q(x, z) && MQ_.d > -MP_HB) break; } const d0 = mpAt('cr', s) - .4, y0 = mpY(s) + MPH.walk, y1 = mpPt('py', MQ_.s) + .16; return { s, w: 1.25, d0, d1, y0, y1, n: Math.round((y0 - y1) / .168) }; }).concat(MP_PASS.filter(P => P.south).map(P => { let d1 = P.south; for (; d1 < 60; d1 += .1) { const [x, z] = MS_.xz(P.s, d1); if (MQ_.q(x, z) && MQ_.d > -MP_HB) break; } const y0 = mpF(P), y1 = mpPt('py', MQ_.s) + .16; return { s: P.s, w: P.w, d0: P.south, d1, y0, y1, n: Math.round((y0 - y1) / .168) }; }));
let mpGp = null; const mpGaps = side => (mpGp ||= { [-1]: MP.joins.map(j => { const w = j[2] / 2 * Math.hypot(1, j[1]) + .8, k = 3.2 * j[1]; return [j[0] - w + Math.min(0, k), j[0] + w + Math.max(0, k), j]; }).sort((a, b) => a[0] - b[0]), 1: [[-6.5, VJ.sE, null], [1913.9, 1935.2, null], [2335.8, 2361.5, null]] })[side];
const MP_ZEBRA = [1396.2, 1894.5, 2318, 2871];
const mpDrop = (s, side) => { let f = 0; for (const c of MP_ZEBRA) f = Math.max(f, 1 - mpStep(2, 4, Math.abs(s - c))); for (const g of mpGaps(side)) if (g[2] || g[0] > 0) f = Math.max(f, 1 - mpStep(0, 1.6, Math.max(g[0] - s, s - g[1]))); return MPH.walk - .11 * f; };
const mpTunnel = (x, z) => x > -5 && x < 2640 && z > 170 && z < 1680 && MS_.q(x, z) && !MS_.out && player.feet < mpY(MS_.s) - 1.2 && !!mpUnder(MS_.s, MS_.d); // below the avenue: nothing that stands on it is in the way
function mpBlocked(x, z, r) {
  if (x > 1700 && x < 1770 && z > 260 && z < 470 && r === .32 && mdBlocked(x, z, r)) return true;
  if (r !== .32 || x < -5 || x > 2640 || z < 170 || z > 1680) return false; if (MQ_.q(x, z) && MQ_.out < 1) { const P = mpPt('py', MQ_.s); if (Math.abs(MQ_.d - mpPt('pw', MQ_.s) + .15) < .2 + r && player.feet < P + 1.1 && player.feet > P - .5) return true; }
  if (!MS_.q(x, z) || MS_.out) return false; const s = MS_.s, d = MS_.d; for (const P of MP_PASS) { if (Math.abs(s - P.s) > 46) continue; const F = mpF(P), low = player.feet < mpY(s) - .55, a = mpUnder(s, d, r), b = mpUnder(s, d, -r); if (low && a && !b && player.feet < a.y + 1.5) { const h = mpSurf(x, z, player.feet); if (h === null || h > player.feet + .7) return true; }
    if (!low && a && !b && !a.in && mpY(s) - a.y > .8 && player.feet > a.y + .7) return true; }
  return false;
}
const mpBridgeY = (x, z, y) => x > 2480 && x < 2560 && z > 1440 && z < 1520 ? Math.max(y, 31.7) : y; // the M. K. Ciurlionis bridge clears the avenue
const mpTreeSkip = (x, z) => mpZone(x, z, .6), mpPaveSkip = (x, z) => mpZone(x, z) && !(x < 88 && z < 246 && (vjHull(x, z) || vjHull(x + 1.8, z + .8))), mpName = (x, z) => { if (x < -5 || x > 2640 || z < 170 || z > 1680) return ''; if (MQ_.q(x, z) && MQ_.a < 5 && player.feet < mpPt('py', MQ_.s) + 3) return 'Nemuno krantinės takas'; return MS_.q(x, z) && !MS_.out && MS_.d > mpKN(MS_.s) - MP_W && MS_.d < mpAt('cr', MS_.s) ? 'Karaliaus Mindaugo pr.' : ''; };
function mpLine(T, a, b, f, st = 4) { const L = []; for (let s = a; s < b; s += st) L.push(T.xz(s, f(s))); L.push(T.xz(b, f(b))); return L; }
const mpNear = () => !(G.x1 < -30 || G.x0 > 2640 || G.z1 < 170 || G.z0 > 1660);
function mpLawnCut(g) {
  if (!mpNear()) return; const poly = L => { g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); }, L = MS_.L, Q = MQ_.L;
  g.fillStyle = '#000'; poly([...mpLine(MS_, -8, L, s => mpKN(s) - MP_W), ...mpLine(MS_, 0, L, s => mpAt('cr', s)).reverse()]);
  g.fillStyle = '#ff1e00'; poly([...mpLine(MS_, 9, L, s => mpAt('us', s) + 2.3), ...mpLine(MQ_, 100, 3176, () => -MP_HB + .5).reverse()]); poly([...mpLine(MQ_, 0, 96, () => -MP_HB - 9), ...mpLine(MQ_, 0, 96, () => -MP_HB).reverse()]); g.fillStyle = '#fff'; // the slope: short turf that hides the soil even where it is steep
  for (const [a, b] of mpTurfRuns()) poly([...mpLine(MS_, a + .4, b - .4, s => mpKS(s) + .5), ...mpLine(MS_, a + .4, b - .4, s => mpAt('us', s) - 2).reverse()]);
  { const B = mpBanks(), edge = (q, t) => MQ_.xz(q, B[clamp(Math.round(q / 4), 0, B.length - 1)] + t); let a = -1; g.fillStyle = '#ff1e00'; // the island's bank: grass down to the water
    for (let i = 0; i <= B.length; i++) { const on = i < B.length && B[i] < 900; if (on && a < 0) a = i; if (!on && a >= 0) { if (i - a > 3) for (const [u, v, op] of [[-1, 6, 'source-over'], [5, 24, 'darken']]) { g.globalCompositeOperation = op; const L = []; for (let k = a; k < i; k++) L.push(edge(k * 4, u)); for (let k = i - 1; k >= a; k--) L.push(edge(k * 4, v)); poly(L); } a = -1; } } g.globalCompositeOperation = 'source-over'; }
  g.fillStyle = '#000'; poly([...mpLine(MQ_, 0, Q, () => -MP_HB + .5), ...mpLine(MQ_, 0, Q, q => mpPt('pw', q) + .5).reverse()]); for (const t of mpStairs()) poly([MS_.xz(t.s - t.w - .3, t.d0), MS_.xz(t.s + t.w + .3, t.d0), MS_.xz(t.s + t.w + .3, t.d1), MS_.xz(t.s - t.w - .3, t.d1)]);
  for (const P of MP_PASS) { if (P.plaza) poly([MS_.xz(P.plaza[0] - 9, 19), MS_.xz(P.plaza[1] + 9, 19), MS_.xz(P.plaza[1] + 9, 34), MS_.xz(P.plaza[0] - 9, 34)]); for (const l of P.legs) { const [a, b] = [Math.min(l[1], l[2]) - 3, Math.max(l[1], l[2]) + 3]; if (l[0] === 's') poly([MS_.xz(a, l[4] - 3), MS_.xz(b, l[4] - 3), MS_.xz(b, l[5] + 3), MS_.xz(a, l[5] + 3)]); else poly([MS_.xz(P.s - P.w - 3, a), MS_.xz(P.s + P.w + 3, a), MS_.xz(P.s + P.w + 3, b), MS_.xz(P.s - P.w - 3, b)]); } }
}
let mpTR = null; const mpTurfRuns = () => { if (mpTR) return mpTR; const R = [], bad = s => mpUnderDeck(s) || mpAt('us', s) - 1.6 - mpKS(s) < .75 || mpGaps(1).some(g => s > g[0] - 1 && s < g[1] + 1) || MP_ZEBRA.some(c => Math.abs(s - c) < 4) || MP_BUS.some(b => b[1] > 0 && Math.abs(s - b[0]) < 13); let a = null; for (let s = 10; s <= MS_.L; s += 1) { const no = bad(s) || s % 16 < 1.6 || s >= MS_.L - 1; if (!no && a === null) a = s; if (no && a !== null) { if (s - a > 3) R.push([a, s]); a = null; } } return mpTR = R; };
const MP_BUS = [[66, 1], [276, -1], [1651, 1], [1273, -1]];
function mpTrees(P) { if (!mpNear()) return; const T = MP.trees; for (let i = 0; i < T.length; i += 2) { const x = T[i], z = T[i + 1]; if (!inChunk(x, z) || !MS_.q(x, z)) continue; const s = MS_.s, d = MS_.d; if (d > mpKN(s) - 1 && d < mpAt('us', s) + 1.7 || mpStairs().some(t => Math.abs(t.s - s) < 2.6 && d > t.d0 - 1) || MP_PASS.some(p => p.plaza && s > p.plaza[0] - 8 && s < p.plaza[1] + 8 && d > 0) || Math.abs(s - 1690) < 19 && d > 0) continue; P.add(x, z, ih(Math.round(x), Math.round(z), 5) < .6 ? 'lime' : 'maple', d > 0 ? .62 : .78); }
  for (const [a, b] of mpTurfRuns()) for (let s = a + 4; s < b - 3; s += 9) if (mpAt('us', s) - 1.6 - mpKS(s) > 1.7 && s > 1980 && s < 2030) { const [x, z] = MS_.xz(s, (mpAt('us', s) - 1.6 + mpKS(s)) / 2); if (inChunk(x, z)) P.add(x, z, 'lime', .5); } }
