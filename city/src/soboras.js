// --- St Michael the Archangel church (Soboras), Nepriklausomybės aikštė: a hand-built model with a walkable interior ---
// Local frame: u runs east along the axis (west portal at u = -22, apse at the east end), v across it, y up from the plinth top.
const SOB = { x: 2257.3, z: 18.3, a: Math.atan2(2.0, 26.9), towers: [[2271.8, 4.9], [2244.9, 2.9], [2242.6, 31.6], [2269.7, 33.6]] };
let sobGroup = null; const SOB_GLOW = []; // interior finishes: daylight bounce by day, lamps at night
const SOB_C = Math.cos(SOB.a), SOB_S = Math.sin(SOB.a);
function sobLocal(x, z) { const dx = x - SOB.x, dz = z - SOB.z; return [dx * SOB_C + dz * SOB_S, -dx * SOB_S + dz * SOB_C]; }
function sobWorld(u, v) { return [SOB.x + u * SOB_C - v * SOB_S, SOB.z + u * SOB_S + v * SOB_C]; }
// Plan: a Greek cross of 18 m arms; a lower block fills each re-entrant corner and carries an open belfry (mapped centres);
// the east arm ends in a five-sided apse. A = arm half width, I = inner face of the arm walls, C = corner blocks' outer faces.
const SOBP = (() => { const tc = SOB.towers.map(([x, z]) => sobLocal(x, z)).reduce((s, [u, v]) => s + Math.abs(u) + Math.abs(v), 0) / 8;
  return { A: 9, I: 8.3, T: 0.7, tc, C: Math.round((tc + 4.3) * 10) / 10, W: -22, N: 22, E: 21, apo: 7.6, aV: 7.6 / Math.cos(Math.PI / 10), K: 11.3, B: 10.2 }; })();
// Openings in facade coordinates (x across the facade from its centre, y up): [xc, sill, width, height]
const SOBL = { door: 1.3, doorH: 4.6, frontWin: [0, 7.0, 2.5, 6.6], tymWin: [0, 16.2, 2.6, 5.4], lunette: [0, 16.0, 3.4], cornerWin: [0, 4.4, 2.4, 5.8], apseWin: [0, 4.3, 1.7, 5.3], drumWin: [0, 1.3, 1.6, 6.0], bell: [0, 0.6, 1.55, 4.6] };

// ---- walking: floor heights, stairs and walls in the local frame ----
let SOBD = null;
// the square is levelled around the church: flat under the plinth and stairs, easing back to the natural slope by 49 m
let SOB_LV = null, SOB_LVB = false;
function sobGrade(x, z, h) {
  const dx = x - SOB.x, dz = z - SOB.z; if (SOB_LVB || dx * dx + dz * dz > 2600) return h;
  if (SOB_LV === null) { SOB_LVB = true; let sum = 0, n = 0; for (let r = 0; r <= 32; r += 4) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; sum += Hraw(SOB.x + r * Math.cos(a), SOB.z + r * Math.sin(a)); n++; } SOB_LV = sum / n; SOB_LVB = false; }
  const [u, v] = sobLocal(x, z), t = clamp((49 - Math.hypot(u - 1.85, v)) / 16, 0, 1); return h + (SOB_LV - h) * t * t * (3 - 2 * t);
}
function sobIn(poly, u, v) { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > v) !== (d > v) && u < (c - a) * (v - b) / (d - b) + a) r = !r; } return r; }
function sobData() {
  if (SOBD) return SOBD;
  const { A, I, T, C, W, N, E, aV } = SOBP, f = 2.7, m = 1.4;
  const ap = []; for (let k = 0; k <= 5; k++) { const t = (90 - 36 * k) * Math.PI / 180; ap.push([E + aV * Math.cos(t), aV * Math.sin(t)]); }
  const out = [[W, -A], [W, A], [-C, A], [-C, C], [-A, C], [-A, N], [A, N], [A, C], [C, C], [C, A], [E, A], ...ap, [E, -A], [C, -A], [C, -C], [A, -C], [A, -N], [-A, -N], [-A, -C], [-C, -C], [-C, -A]];
  const pl = [[W - f, -A - m], [W - f, A + m], [-C - m, A + m], [-C - m, C + m], [-A - m, C + m], [-A - m, N + f], [A + m, N + f], [A + m, C + m], [C + m, C + m], [C + m, A + m], [E, A + m]];
  for (let k = 0; k <= 12; k++) { const t = (90 - 15 * k) * Math.PI / 180; pl.push([E + (aV + m) * Math.cos(t), (aV + m) * Math.sin(t)]); }
  pl.push([E, -A - m], [C + m, -A - m], [C + m, -C - m], [A + m, -C - m], [A + m, -N - f], [-A - m, -N - f], [-A - m, -C - m], [-C - m, -C - m], [-C - m, -A - m]);
  let gmin = 1e9, gmax = -1e9; for (const [u, v] of pl) { const [x, z] = sobWorld(u, v), h = H(x, z); gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); }
  const top = Math.max(gmax + 0.35, (gmin + gmax) / 2 + 1.35);
  const stairs = [[W - f, 0, -1, 0], [0, N + f, 0, 1], [0, -N - f, 0, -1]].map(([ou, ov, nu, nv]) => { const [x, z] = sobWorld(ou + nu * 2.5, ov + nv * 2.5), drop = Math.max(0.05, top - H(x, z)), n = Math.min(10, Math.max(1, Math.ceil(drop / 0.3))); return { ou, ov, nu, nv, n, rise: drop / n, run: 0.42, hw: 7.6 }; });
  // wall slabs: outer face p -> q, outward normal n, thickness t (doors and the chapel arches are gaps)
  const walls = [], wall = (p, q, n, t = T) => walls.push({ p, q, n, t });
  wall([W, -A], [W, -SOBL.door], [-1, 0]); wall([W, SOBL.door], [W, A], [-1, 0]);
  for (const s of [-1, 1]) { wall([-A, s * N], [-SOBL.door, s * N], [0, s]); wall([SOBL.door, s * N], [A, s * N], [0, s]); wall([E, s * A], [E, s * 6.9], [1, 0]); }
  const mid = (I + C) / 2;
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const end = su < 0 ? -W : E;
    wall([su * C, sv * A], [su * end, sv * A], [0, sv]); wall([su * A, sv * C], [su * A, sv * N], [su, 0]);
    wall([su * C, sv * A], [su * C, sv * C], [su, 0]); wall([su * A, sv * C], [su * C, sv * C], [0, sv]);
    wall([su * I, sv * I], [su * (mid - 2.5), sv * I], [0, -sv]); wall([su * (mid + 2.5), sv * I], [su * C, sv * I], [0, -sv]);
    wall([su * I, sv * I], [su * I, sv * (mid - 2.5)], [-su, 0]); wall([su * I, sv * (mid + 2.5)], [su * I, sv * C], [-su, 0]);
  }
  for (let k = 0; k < 5; k++) { const t = (72 - 36 * k) * Math.PI / 180; wall(ap[k], ap[k + 1], [Math.cos(t), Math.sin(t)]); }
  // portico columns and the organ-loft posts; pews, altar, ambo and crucifix
  const cols = [[-17.3, -3.2, 0.3], [-17.3, 3.2, 0.3]];
  for (const [cu, cv, nu, nv] of [[W, 0, -1, 0], [0, N, 0, 1], [0, -N, 0, -1]]) for (const x of [-5.95, -4.15, 4.15, 5.95]) for (const z of [0.8, 2.1]) cols.push([cu + nu * z + nv * x, cv + nv * z - nu * x, 0.42]);
  const boxes = [[-1.4, N - 0.75, 1.4, N + 0.05], [-1.4, -N - 0.05, 1.4, -N + 0.75], [-17.35, 0.95, 3.5, 6.7], [-17.35, -6.7, 3.5, -0.95], [12.95, -1.55, 14.2, 1.55], [8.55, -5.45, 9.45, -4.55], [9.2, 5.7, 9.8, 6.3]];
  return SOBD = { out, pl, top, base: gmin, stairs, walls, cols, boxes };
}
function sobStep(D, u, v) {
  for (const s of D.stairs) { const d = (u - s.ou) * s.nu + (v - s.ov) * s.nv, lat = Math.abs((u - s.ou) * s.nv - (v - s.ov) * s.nu);
    if (d >= 0 && d < s.n * s.run && lat <= s.hw) return D.top - (Math.floor(d / s.run) + 1) * s.rise; }
  return null;
}
function sobRaise(D, u, v) { if (u < 6.4 || Math.abs(v) > SOBP.I || !sobIn(D.out, u, v)) return 0; return u < 7.0 ? 0.15 : u < 7.6 ? 0.3 : 0.45; }
function sobSite(x, z) {
  if (Math.abs(x - SOB.x) > 40 || Math.abs(z - SOB.z) > 40) return false;
  const [u, v] = sobLocal(x, z), D = sobData(); return sobIn(D.pl, u, v) || sobStep(D, u, v) !== null;
}
function sobFloor(x, z) {
  const [u, v] = sobLocal(x, z), D = sobData();
  if (sobIn(D.pl, u, v)) return D.top + sobRaise(D, u, v);
  const s = sobStep(D, u, v); return s === null ? H(x, z) : Math.max(H(x, z), s);
}
function sobBlocked(x, z, r) {
  if (Math.abs(x - SOB.x) > 40 || Math.abs(z - SOB.z) > 40) return false;
  const [u, v] = sobLocal(x, z), D = sobData();
  if (r !== 0.32) return sobIn(D.pl, u, v) || sobStep(D, u, v) !== null; // spawns and props stay off the church
  if (!sobSite(x, z)) return false;
  if (sobFloor(x, z) - player.feet > 0.45) return true;
  for (const w of D.walls) { const dx = w.q[0] - w.p[0], dv = w.q[1] - w.p[1], L = Math.hypot(dx, dv), a = ((u - w.p[0]) * dx + (v - w.p[1]) * dv) / L, d = (u - w.p[0]) * w.n[0] + (v - w.p[1]) * w.n[1];
    if (a > -r && a < L + r && d < r && d > -w.t - r) return true; }
  for (const [cu, cv, cr] of D.cols) if (Math.hypot(u - cu, v - cv) < cr + r) return true;
  for (const [u0, v0, u1, v1] of D.boxes) if (u > u0 - r && u < u1 + r && v > v0 - r && v < v1 + r) return true;
  return false;
}

// ---- painted plaster: albedo, height and roughness drawn once in metres ----
function normalRect(hc, k) { // height canvas -> normal map, any size, wrapping
  const W = hc.width, Hh = hc.height, src = hc.getContext('2d').getImageData(0, 0, W, Hh).data, c = cv(W, Hh), g = c.getContext('2d'), im = g.createImageData(W, Hh), d = im.data, q = k / 255;
  for (let y = 0, o = 0; y < Hh; y++) { const r = y * W, u = (y ? y - 1 : Hh - 1) * W, b = (y < Hh - 1 ? y + 1 : 0) * W; for (let x = 0; x < W; x++, o += 4) { const dx = (src[(r + (x < W - 1 ? x + 1 : 0)) * 4] - src[(r + (x ? x - 1 : W - 1)) * 4]) * q, dy = (src[(b + x) * 4] - src[(u + x) * 4]) * q, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1); d[o] = 127.5 - dx * l; d[o + 1] = 127.5 + dy * l; d[o + 2] = 127.5 + l; d[o + 3] = 255; } }
  g.putImageData(im, 0, 0); return c;
}
// Builders that work beside the game (jobStep) get their canvases at once and the painting is done after them, one piece in every picture.
const PAINT = { lazy: false, q: [], slow: [] };
function jobStep(it, name) { const t0 = performance.now(); try { if (PAINT.q.length) { paintStep(); return { done: false }; } PAINT.lazy = true; return it.next(); } finally { PAINT.lazy = false; if (window.__W && performance.now() - t0 > 14) PAINT.slow.push([name, PAINT.q.length, Math.round(performance.now() - t0)]); } }
const paintLater = f => { if (!SLICE.on) return f(); const p = PAINT.lazy; PAINT.lazy = true; try { return f(); } finally { PAINT.lazy = p; } }; // inside a block that is built beside the game
MATF.f = paintLater;
if (window.__W) window.__paint = () => PAINT;
const GREY = Array.from({ length: 256 }, (_, i) => 'rgb(' + i + ',' + i + ',' + i + ')'), greyOf = v => GREY[v < 0 ? 0 : v > 255 ? 255 : Math.round(v)] || GREY[0]; let paintDirt = null;
const paintDirtOf = () => paintDirt ||= field(256, (u, v, x, y) => { const n = 200 + fbm(u * 8, v * 8, 8, 4, 41) * 55; return [n, n, n - 4]; });
// t = [colour, height 0-255, roughness 0-255]
function paintSet(wM, hM, ppm, draw, k = 3) {
  const W = Math.round(wM * ppm), Hh = Math.round(hM * ppm), out = {};
  const jobs = [];
  for (const mode of ['a', 'h', 'r']) {
    const c = out[mode] = cv(W, Hh); jobs.push(() => { const g = c.getContext('2d', { willReadFrequently: mode === 'h' }); g.setTransform(ppm, 0, 0, -ppm, 0, Hh);
    const F = mode === 'a' ? t => t[0] : mode === 'h' ? t => greyOf(t[1]) : t => greyOf(t[2]);
    draw(g, F, mode); });
  }
  jobs.push(() => { const g = out.a.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.18; g.globalCompositeOperation = 'multiply';
  g.drawImage(paintDirtOf(), 0, 0, W, Hh); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; });
  if (!PAINT.lazy) { for (const f of jobs) f(); return { a: out.a, n: normalRect(out.h, k), r: out.r, h: out.h }; }
  const n = cv(W, Hh); jobs.push(() => { n.getContext('2d').drawImage(normalRect(out.h, k), 0, 0); for (const c of [out.a, n, out.r, out.h]) for (const t of c.paints || []) t.needsUpdate = true; }); if (PW.w) paintAway(out, n, W, Hh, ppm, draw, k, jobs); else PAINT.q.push(...jobs); return { a: out.a, n, r: out.r, h: out.h };
}
function setTex(s, rx = 1, ry = 1) { const f = (c, srgb) => { const t = tex(c, srgb); if (PAINT.lazy) (c.paints ||= []).push(t); t.repeat.set(rx, ry); return t; }; return { map: f(s.a, true), normal: f(s.n, false), rough: f(s.r, false), height: s.h ? f(s.h, false) : null }; }
const PLS = ['#efece4', 150, 205], RAI = ['#f7f5ef', 205, 195], DEEP = ['#d8d3c8', 95, 215], GLS = ['#29323a', 35, 40], FRM = ['#f9f7f2', 220, 185], LAT = ['#b9b3a7', 80, 225], DARK = ['#62676c', 120, 170];
function archP(g, xc, y0, w, h) { g.beginPath(); g.moveTo(xc - w / 2, y0); g.lineTo(xc - w / 2, y0 + h - w / 2); g.arc(xc, y0 + h - w / 2, w / 2, Math.PI, 0, true); g.lineTo(xc + w / 2, y0); g.closePath(); }
function lattice(g, F, x, y, w, h) { g.fillStyle = F(RAI); g.fillRect(x - 0.12, y - 0.12, w + 0.24, h + 0.24); g.fillStyle = F(LAT); g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = F(RAI); g.lineWidth = 0.07; for (let t = -h; t < w + h; t += 0.32) { g.beginPath(); g.moveTo(x + t, y); g.lineTo(x + t + h, y + h); g.moveTo(x + t, y + h); g.lineTo(x + t + h, y); g.stroke(); } g.restore(); }
function arcade(g, F, w, y) { g.strokeStyle = F(RAI); g.lineWidth = 0.08; for (let x = 0.25; x < w; x += 0.5) { g.beginPath(); g.arc(x, y, 0.22, Math.PI, 0, true); g.stroke(); } }
// shared with the other hand-built landmarks
const WOOD = ['#4a3426', 90, 175], OPEN = ['#1c2024', 25, 245];
function archWin(g, F, xc, y0, w, h, glass = GLS) {
  winRec('arch', xc, y0, w, h);
  archP(g, xc, y0, w + 0.5, h + 0.3); g.fillStyle = F(FRM); g.fill(); archP(g, xc, y0 + 0.15, w, h); g.fillStyle = F(glass); g.fill();
  if (glass === GLS) { g.fillStyle = F(FRM); g.fillRect(xc - 0.03, y0 + 0.15, 0.06, h - w / 2); g.fillRect(xc - w / 2, y0 + h * 0.62, w, 0.06); }
  g.fillStyle = F(RAI); g.fillRect(xc - 0.18, y0 + h + 0.05, 0.36, 0.4);
}
function cornice(g, F, w, y0, y1) { g.fillStyle = F(RAI); g.fillRect(0, y0, w, y1 - y0); g.fillStyle = F(DEEP); for (let x = 0.1; x < w; x += 0.3) g.fillRect(x, y0 - 0.18, 0.15, 0.18); g.fillStyle = F(DEEP); g.fillRect(0, y0 + (y1 - y0) * 0.45, w, 0.06); }
function worldUV(geo, su, sv) { const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const u = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i); uv.setXY(i, u / su, p.getY(i) / sv); } uv.needsUpdate = true; return geo; }
function crossGeo(h) { const parts = [new THREE.BoxGeometry(0.2, h, 0.2).translate(0, h / 2, 0), new THREE.BoxGeometry(h * 0.48, 0.18, 0.18).translate(0, h * 0.7, 0), new THREE.SphereGeometry(0.28, 12, 8).translate(0, 0, 0)];
  for (const [x, y] of [[0, h], [-h * 0.24, h * 0.7], [h * 0.24, h * 0.7]]) parts.push(new THREE.SphereGeometry(0.11, 8, 6).translate(x, y, 0));
  return mergeGeometries(parts.map(g => g.toNonIndexed())); }
function sobBand(g, F, cx, cy, r0, r1, col) { g.beginPath(); g.arc(cx, cy, r1, 0, Math.PI, false); g.arc(cx, cy, r0, Math.PI, 0, true); g.closePath(); g.fillStyle = F(col); g.fill(); }
function sobFrame(g, F, xc, y0, w, h, k = 0.35) { // moulded surround, shadow line and keystone around an opening
  archP(g, xc, y0 - 0.16, w + 2 * k, h + k + 0.16); g.fillStyle = F(RAI); g.fill();
  archP(g, xc, y0 - 0.03, w + 0.14, h + 0.08); g.fillStyle = F(DEEP); g.fill();
  g.fillStyle = F(RAI); g.fillRect(xc - 0.2, y0 + h + k - 0.05, 0.4, 0.42); g.fillRect(xc - w / 2 - k - 0.1, y0 - 0.3, w + 2 * k + 0.2, 0.2);
}
function sobRosette(g, F, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = F(RAI); g.fill(); g.fillStyle = F(DEEP); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2); g.fill(); } g.beginPath(); g.arc(x, y, r * 0.2, 0, Math.PI * 2); g.fillStyle = F(RAI); g.fill(); }
// flamed red-brown granite slabs laid in 0.6 m courses (plinth cladding and stair treads); one tile is 6 x 1.8 m
function sobGranite() {
  const wM = 6, hM = 1.8, pal = ['#9c7a6c', '#a7836f', '#b08e80', '#957569', '#a3897c', '#8d7064', '#b5978a', '#9f7e73', '#ab8b7b'];
  return paintSet(wM, hM, 96, (g, F, mode) => {
    let sd = 911; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.fillStyle = F(['#4a3831', 55, 235]); g.fillRect(0, 0, wM, hM);
    for (let row = 0; row < 3; row++) { const y0 = row * 0.6; let x = -rnd() * 1.1;
      while (x < wM) { const L = 0.75 + rnd() * 0.95, a = Math.max(x, 0), b = Math.min(x + L, wM), c = pal[Math.floor(rnd() * pal.length)], h = 165 + Math.floor(rnd() * 35), r = 140 + Math.floor(rnd() * 50);
        g.fillStyle = F([c, h, r]); g.fillRect(a + 0.01, y0 + 0.01, b - a - 0.02, 0.58); x += L; } }
    if (mode !== 'a') return;
    for (let i = 0; i < 16000; i++) { const k = rnd(); g.fillStyle = k < 0.42 ? 'rgba(45,28,22,0.38)' : k < 0.78 ? 'rgba(226,206,194,0.32)' : 'rgba(110,108,112,0.4)'; g.fillRect(rnd() * wM, rnd() * hM, 0.008 + rnd() * 0.014, 0.008 + rnd() * 0.014); }
    for (let i = 0; i < 26; i++) { const l = 0.15 + rnd() * 0.45; g.fillStyle = 'rgba(55,40,34,0.13)'; g.fillRect(rnd() * wM, rnd() * hM, 0.04 + rnd() * 0.08, -l); }
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(205,190,178,0.16)'; g.fillRect(rnd() * wM, rnd() * hM, 0.3 + rnd() * 0.7, 0.05 + rnd() * 0.12); }
  }, 2.5);
}
// doors: the outer leaves (red-brown, 2 x 6 raised panels each with a cross), the inner leaves (honey oak,
// a boss panel, a tall glazed panel behind carved fretwork, a small light on top) and the carved interlace of the inner portal
function sobDoorTex() {
  const RED = ['#6b3427', 120, 120], REDL = ['#77392b', 150, 112], REDH = ['#83432f', 182, 100], REDD = ['#40201a', 80, 150], CRS = ['#8f4c34', 230, 90];
  const grain = (g, w, h, c) => { let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 160; i++) { g.fillStyle = c + (0.04 + rnd() * 0.06) + ')'; g.fillRect(rnd() * w, 0, 0.004 + rnd() * 0.01, h); } };
  const out = paintSet(1.3, 4.55, 120, (g, F, mode) => {
    g.fillStyle = F(RED); g.fillRect(0, 0, 1.3, 4.55); if (mode === 'a') grain(g, 1.3, 4.55, 'rgba(30,10,6,');
    const pw = 0.5, ph = 0.56;
    for (let r = 0; r < 6; r++) for (const x0 of [0.1, 0.7]) { const y0 = 0.4 + r * 0.66, cx = x0 + pw / 2, cy = y0 + ph / 2, a = 0.17, t = 0.05;
      g.fillStyle = F(REDD); g.fillRect(x0 - 0.018, y0 - 0.018, pw + 0.036, ph + 0.036);
      g.fillStyle = F(REDL); g.fillRect(x0, y0, pw, ph);
      for (let k = 1; k <= 3; k++) { const d = k * 0.02; g.fillStyle = F(['#7d3e2d', 150 + k * 11, 108]); g.fillRect(x0 + d, y0 + d, pw - 2 * d, ph - 2 * d); }
      g.fillStyle = F(REDD); g.fillRect(cx - t - 0.014, cy - a - 0.014, 2 * t + 0.028, 2 * a + 0.028); g.fillRect(cx - a - 0.014, cy - t - 0.014, 2 * a + 0.028, 2 * t + 0.028);
      g.fillStyle = F(CRS); g.fillRect(cx - t, cy - a, 2 * t, 2 * a); g.fillRect(cx - a, cy - t, 2 * a, 2 * t);
      for (const [dx, dy] of [[0, a], [0, -a], [a, 0], [-a, 0]]) g.fillRect(cx + dx - 0.05, cy + dy - 0.05, 0.1, 0.1); }
  }, 4);
  const W1 = ['#9c6539', 140, 120], W2 = ['#ba8048', 210, 100], WD = ['#52321b', 85, 150], GL = ['#192024', 60, 25];
  const inn = paintSet(1.3, 4.55, 120, (g, F, mode) => {
    g.fillStyle = F(W1); g.fillRect(0, 0, 1.3, 4.55); if (mode === 'a') grain(g, 1.3, 4.55, 'rgba(40,20,8,');
    g.fillStyle = F(WD); g.fillRect(0.12, 0.25, 1.06, 0.95); g.fillStyle = F(W1); g.fillRect(0.16, 0.29, 0.98, 0.87);
    for (const cx of [0.4, 0.9]) for (let k = 0; k < 7; k++) { const d = 0.17 - k * 0.024; g.fillStyle = F(['#a36b3d', 140 + k * 14, 115]); g.fillRect(cx - d, 0.72 - d, 2 * d, 2 * d); }
    g.fillStyle = F(WD); g.fillRect(0.12, 1.42, 1.06, 2.2); g.fillStyle = F(GL); g.fillRect(0.17, 1.47, 0.96, 2.1);
    g.fillStyle = F(W2); const cx = 0.65; g.fillRect(cx - 0.035, 1.55, 0.07, 1.95); g.fillRect(cx - 0.26, 3.05, 0.52, 0.06); g.fillRect(cx - 0.18, 3.27, 0.36, 0.05);
    for (const [x, y] of [[cx, 3.5], [cx - 0.26, 3.08], [cx + 0.26, 3.08], [cx - 0.18, 3.3], [cx + 0.18, 3.3]]) for (const [dx, dy] of [[0, 0.05], [-0.045, -0.01], [0.045, -0.01]]) { g.beginPath(); g.arc(x + dx, y + dy, 0.04, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = F(W2); g.lineWidth = 0.045;
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx, 2.85); g.bezierCurveTo(cx + sd * 0.42, 2.7, cx + sd * 0.05, 2.2, cx + sd * 0.38, 1.9); g.bezierCurveTo(cx + sd * 0.48, 1.75, cx + sd * 0.3, 1.55, cx + sd * 0.15, 1.62); g.stroke();
      g.beginPath(); g.arc(cx + sd * 0.27, 2.3, 0.08, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(cx, 2.6); g.quadraticCurveTo(cx + sd * 0.25, 2.55, cx + sd * 0.3, 2.75); g.stroke(); }
    g.fillStyle = F(WD); g.fillRect(0.12, 3.82, 1.06, 0.55); g.fillStyle = F(GL); g.fillRect(0.17, 3.87, 0.96, 0.45);
  }, 4);
  const carve = paintSet(0.5, 0.5, 200, (g, F) => { g.fillStyle = F(['#7a4c27', 60, 170]); g.fillRect(0, 0, 0.5, 0.5); g.strokeStyle = F(['#b98450', 215, 105]); g.lineWidth = 0.034;
    for (const [x, y] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5], [0.25, 0.25]]) { g.beginPath(); g.arc(x, y, 0.19, 0, Math.PI * 2); g.stroke(); }
    for (const [x, y] of [[0.25, 0], [0, 0.25], [0.5, 0.25], [0.25, 0.5]]) { g.beginPath(); g.arc(x, y, 0.07, 0, Math.PI * 2); g.stroke(); } }, 5);
  return { out, inn, carve };
}
function makeSoborasTextures() {
  const S = {}, L = SOBL, P = SOBP;
  // string course, dark capital band, main cornice and attic common to all the 15 m walls
  const base = (g, F, w, top = 15, attic = true) => {
    g.fillStyle = F(PLS); g.fillRect(0, 0, w, top + 0.02);
    g.fillStyle = F(RAI); g.fillRect(0, 0, w, 0.42); g.fillRect(0, 3.25, w, 0.22);
    g.fillStyle = F(DARK); g.fillRect(0, 10.55, w, 0.45); g.fillStyle = F(RAI); g.fillRect(0, 10.45, w, 0.1); g.fillRect(0, 11.0, w, 0.55);
    g.fillStyle = F(DEEP); for (let x = 0.08; x < w; x += 0.3) g.fillRect(x, 11.55, 0.14, 0.14);
    if (attic) arcade(g, F, w, top - 1.35);
    g.fillStyle = F(RAI); g.fillRect(0, top - 0.75, w, 0.75);
  };
  const front = kind => paintSet(18, 24, 32, (g, F) => {
    base(g, F, 18); g.fillStyle = F(PLS); g.fillRect(0, 15, 18, 9);
    sobBand(g, F, 9, 15, 8.2, 9.0, RAI); sobBand(g, F, 9, 15, 7.85, 8.2, DEEP);
    g.fillStyle = F(RAI); g.fillRect(0, 0, 0.75, 15); g.fillRect(17.25, 0, 0.75, 15);
    if (kind === 'E') { for (const x of [0.75, 15.0]) { g.fillStyle = F(DEEP); g.fillRect(x + 0.4, 4.2, 1.4, 5.6); } return; }
    archP(g, 9, 0, 4.4, 6.85); g.fillStyle = F(RAI); g.fill(); archP(g, 9, 0, 3.0, 6.2); g.fillStyle = F(DEEP); g.fill();
    // tympanum: coffered soffit band, a round medallion between two rosettes and acanthus scrolls in relief
    g.beginPath(); g.arc(9, L.doorH, 1.3, 0, Math.PI, false); g.closePath(); g.fillStyle = F(RAI); g.fill(); sobBand(g, F, 9, L.doorH, 1.12, 1.3, DEEP);
    g.fillStyle = F(RAI); for (let i = 0; i < 9; i++) { const a = (i + 0.5) * Math.PI / 9; g.save(); g.translate(9 + Math.cos(a) * 1.21, L.doorH + Math.sin(a) * 1.21); g.rotate(a); g.fillRect(-0.05, -0.08, 0.1, 0.16); g.restore(); }
    g.beginPath(); g.arc(9, L.doorH + 0.68, 0.46, 0, Math.PI * 2); g.fillStyle = F(DEEP); g.fill(); g.beginPath(); g.arc(9, L.doorH + 0.68, 0.4, 0, Math.PI * 2); g.fillStyle = F(FRM); g.fill();
    for (const sd of [-1, 1]) { sobRosette(g, F, 9 + sd * 0.78, L.doorH + 0.42, 0.17); g.strokeStyle = F(DEEP); g.lineWidth = 0.05; g.beginPath(); g.moveTo(9 + sd * 0.42, L.doorH + 0.95); g.bezierCurveTo(9 + sd * 0.7, L.doorH + 1.05, 9 + sd * 0.95, L.doorH + 0.85, 9 + sd * 0.82, L.doorH + 0.68); g.stroke(); }
    g.fillStyle = F(RAI); g.fillRect(7.6, L.doorH - 0.08, 2.8, 0.16);
    for (const s of [-1, 1]) { sobRosette(g, F, 9 + s * 2.8, 7.1, 0.45); archP(g, 9 + s * 7.45, 4.2, 0.9, 4.6); g.fillStyle = F(DEEP); g.fill(); }
    const fw = L.frontWin; sobFrame(g, F, 9, fw[1], fw[2], fw[3], 0.45);
    if (kind === 'W') { const t = L.tymWin; sobFrame(g, F, 9, t[1], t[2], t[3], 0.4); g.fillStyle = F(RAI); for (const x of [4.4, 13.6]) { g.fillRect(x - 0.13, 18.0, 0.26, 1.7); g.fillRect(x - 0.6, 19.05, 1.2, 0.26); } }
    else { const [, y0, r] = L.lunette; sobBand(g, F, 9, y0, r - 0.05, r + 0.5, RAI); g.fillStyle = F(RAI); g.fillRect(9 - r - 0.6, y0 - 0.3, 2 * r + 1.2, 0.3); }
  });
  S.frontW = front('W'); S.frontN = front('N'); S.frontE = front('E');
  const cw = P.C - P.A;
  S.corner = paintSet(cw, 15, 40, (g, F) => { const xc = cw / 2, w = L.cornerWin; base(g, F, cw, 15, false);
    g.fillStyle = F(RAI); g.fillRect(0, 0, 0.6, 15); g.fillRect(cw - 0.6, 0, 0.6, 15);
    lattice(g, F, xc - 1.25, 1.0, 2.5, 1.8); sobFrame(g, F, xc, w[1], w[2], w[3], 0.42);
    g.fillStyle = F(DEEP); g.fillRect(xc - 2.4, 12.05, 4.8, 1.7); g.fillStyle = F(RAI); for (let x = xc - 2.25; x < xc + 2.3; x += 0.3) g.fillRect(x, 12.15, 0.12, 1.5); });
  const aw = 2 * P.apo * Math.tan(Math.PI / 10);
  S.apse = paintSet(aw, 14.6, 44, (g, F) => { const xc = aw / 2, w = L.apseWin; base(g, F, aw, 14.6, false);
    g.fillStyle = F(DEEP); g.fillRect(xc - 1.2, 1.0, 2.4, 1.7); sobRosette(g, F, xc - 0.6, 1.85, 0.5); sobRosette(g, F, xc + 0.6, 1.85, 0.5);
    sobFrame(g, F, xc, w[1], w[2], w[3], 0.3); g.fillStyle = F(DEEP); g.fillRect(xc - 1.6, 12.1, 3.2, 1.3); });
  const dw = 2 * 9 * Math.tan(Math.PI / 12);
  S.drum = paintSet(dw, 9, 44, (g, F) => { const xc = dw / 2, w = L.drumWin; g.fillStyle = F(PLS); g.fillRect(0, 0, dw, 9); g.fillStyle = F(RAI); g.fillRect(0, 0, dw, 0.5);
    sobFrame(g, F, xc, w[1], w[2], w[3], 0.3); arcade(g, F, dw, 8.1); g.fillStyle = F(RAI); g.fillRect(0, 8.4, dw, 0.6); });
  const bw = 2 * 3.3 * Math.tan(Math.PI / 8);
  S.bell = paintSet(bw, 6.2, 56, (g, F) => { const xc = bw / 2, w = L.bell; g.fillStyle = F(PLS); g.fillRect(0, 0, bw, 6.2); sobFrame(g, F, xc, w[1], w[2], w[3], 0.22); arcade(g, F, bw, 5.55); g.fillStyle = F(RAI); g.fillRect(0, 5.8, bw, 0.4); g.fillRect(0, 0, bw, 0.3); });
  S.ped = paintSet(3.2, 3.2, 48, (g, F) => { g.fillStyle = F(PLS); g.fillRect(0, 0, 3.2, 3.2); g.fillStyle = F(RAI); g.fillRect(0, 0, 3.2, 0.3); g.fillRect(0, 2.75, 3.2, 0.45); archP(g, 1.6, 0.6, 1.0, 1.9); g.fillStyle = F(DEEP); g.fill(); });
  S.podium = paintSet(4, 2.2, 48, (g, F) => { g.fillStyle = F(PLS); g.fillRect(0, 0, 4, 2.2); g.fillStyle = F(RAI); g.fillRect(0, 0, 4, 0.25); g.fillRect(0, 1.85, 4, 0.35); for (const x of [0.5, 1.5, 2.5, 3.5]) { archP(g, x, 0.45, 0.55, 1.2); g.fillStyle = F(DEEP); g.fill(); } });
  S.stub = paintSet(4, 15, 40, (g, F) => { base(g, F, 4); g.fillStyle = F(DEEP); g.fillRect(1.2, 4.6, 1.6, 5.2); });
  S.metal = paintSet(2, 2, 128, (g, F) => { g.fillStyle = F(['#9aa5ae', 128, 100]); g.fillRect(0, 0, 2, 2); for (let i = 0; i < 40; i++) { const x = ih(i, 3, 5) * 2, y = ih(i, 4, 5) * 2, w = 0.02 + ih(i, 5, 5) * 0.05; g.fillStyle = F([ih(i, 6, 5) > 0.5 ? '#a2adb5' : '#909ca5', 128, 85 + ih(i, 7, 5) * 40]); g.fillRect(x, y, w, 0.6); } g.fillStyle = F(['#b3bdc4', 215, 80]); g.fillRect(0, 0, 0.05, 2); g.fillRect(1, 0, 0.05, 2); g.fillStyle = F(['#8b979f', 90, 110]); g.fillRect(0, 0.99, 2, 0.03); }, 2.5);
  // folded zinc lozenges of the domes
  S.zinc = paintSet(2, 2, 128, (g, F) => {
    g.fillStyle = F(['#a3b2be', 127, 131]); g.fillRect(0, 0, 2, 2);
    for (let j = 0; j <= 4; j++) for (let i = -1; i <= 2; i++) {
      const x = i + (j % 2) * 0.5, y = j * 0.5, p = ih(i === 2 ? 0 : i, j % 4, 9);
      g.beginPath(); g.moveTo(x, y + 0.5); g.lineTo(x + 0.5, y); g.lineTo(x, y - 0.5); g.lineTo(x - 0.5, y); g.closePath();
      g.fillStyle = F([['#9caebc', '#abbbc6', '#a4b5c1', '#9fb1bf'][Math.floor(p * 4)], 125 + p * 8, 105 + p * 43]); g.fill();
      g.strokeStyle = F(['#5b6f7c', 82, 163]); g.lineWidth = 0.016; g.stroke();
      g.fillStyle = F(['#b2c2cb', 178, 98]); g.fillRect(x - 0.012, y - 0.447, 0.024, 0.024);
    }
  }, 1.65);
  return S;
}
// interior finishes, glass and the painted half dome
function sobInteriorTex() {
  const X = {};
  { const c = cv(128, 480), g = c.getContext('2d'), y = m => 480 - m * 32; // walls: 4 m x 15 m, white above a grey dado
    g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 128, 480); g.fillStyle = '#d3cec3'; g.fillRect(0, y(3.9), 128, 3.9 * 32);
    g.fillStyle = '#b9b3a7'; g.fillRect(0, y(0.35), 128, 0.35 * 32); g.fillStyle = '#ebe8e1'; g.fillRect(0, y(4.15), 128, 8); g.fillStyle = '#aaa498'; g.fillRect(0, y(3.9), 128, 2);
    g.strokeStyle = '#c7c2b7'; g.lineWidth = 2; g.strokeRect(10, y(3.4), 108, 2.6 * 32); g.strokeStyle = '#dedad1'; g.lineWidth = 3; g.strokeRect(16, y(10.2), 96, 5.4 * 32);
    g.fillStyle = '#e2ded5'; g.fillRect(0, y(11.3), 128, 11); g.fillStyle = '#c3bdb1'; g.fillRect(0, y(10.95), 128, 2);
    X.wall = tex(c, true); X.wall.wrapT = THREE.ClampToEdgeWrapping; }
  { const c = cv(256), g = c.getContext('2d'), s = 128, k = s * 0.2929, rand = rng(71); // octagon and dot encaustic tiles, 1.2 m repeat
    g.fillStyle = '#3c2a1d'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * s, y = j * s; g.beginPath(); g.moveTo(x + k, y + 3); g.lineTo(x + s - k, y + 3); g.lineTo(x + s - 3, y + k); g.lineTo(x + s - 3, y + s - k); g.lineTo(x + s - k, y + s - 3); g.lineTo(x + k, y + s - 3); g.lineTo(x + 3, y + s - k); g.lineTo(x + 3, y + k); g.closePath(); g.fillStyle = (i + j) % 2 ? '#a8743f' : '#dcb262'; g.fill(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rand() > 0.5 ? '255,240,210' : '60,40,20'},${0.05 + rand() * 0.07})`; g.fillRect(rand() * 256, rand() * 256, 2 + rand() * 5, 2 + rand() * 5); }
    X.floor = tex(c, true); }
  { const c = cv(64, 128), g = c.getContext('2d'); g.fillStyle = '#d8b878'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#4b2f1e'; g.fillRect(0, 0, 7, 128); g.fillRect(57, 0, 7, 128);
    for (const y of [32, 96]) { g.fillStyle = '#6e4127'; g.beginPath(); g.arc(32, y, 20, 0, Math.PI * 2); g.fill(); g.fillStyle = '#e4b766'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.arc(32 + Math.cos(a) * 11, y + Math.sin(a) * 11, 5.5, 0, Math.PI * 2); g.fill(); } }
    X.rug = tex(c, true); }
  { const c = cv(1024, 512), g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 512), rand = rng(5); // apse conch
    sky.addColorStop(0, '#24467f'); sky.addColorStop(0.7, '#5d8cc4'); sky.addColorStop(1, '#9cc0e2'); g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(255,244,210,.7)'; g.fillRect(rand() * 1024, rand() * 300, 2, 2); }
    const glow = g.createRadialGradient(512, 300, 10, 512, 300, 170); glow.addColorStop(0, 'rgba(255,236,170,.95)'); glow.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = glow; g.fillRect(300, 100, 424, 400);
    g.fillStyle = '#d9b75c'; g.beginPath(); g.arc(512, 210, 34, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f3e1c2'; g.beginPath(); g.arc(512, 210, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fbf6ea'; g.beginPath(); g.moveTo(512, 228); g.lineTo(470, 440); g.lineTo(554, 440); g.closePath(); g.fill(); g.fillStyle = '#c8433a'; g.fillRect(500, 260, 24, 160);
    for (const s of [-1, 1]) { const x = 512 + s * 230; g.fillStyle = '#f1e8d6'; g.beginPath(); g.moveTo(x, 300); g.lineTo(x - 28, 440); g.lineTo(x + 28, 440); g.closePath(); g.fill(); g.fillStyle = '#e8dcc2';
      g.beginPath(); g.moveTo(x, 320); g.quadraticCurveTo(x + s * 110, 250, x + s * 60, 420); g.closePath(); g.fill(); g.fillStyle = '#d9b75c'; g.beginPath(); g.arc(x, 285, 18, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#c9a24f'; g.fillRect(0, 474, 1024, 38); g.fillStyle = '#8e6b2b'; for (let x = 8; x < 1024; x += 32) g.fillRect(x, 486, 16, 14);
    X.fresco = tex(c, true); }
  { const c = cv(2048, 64), g = c.getContext('2d'); g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 2048, 64); g.fillStyle = '#b48c3e'; g.fillRect(0, 4, 2048, 3); g.fillRect(0, 57, 2048, 3);
    g.font = 'bold 38px Georgia, serif'; g.textBaseline = 'middle'; g.fillStyle = '#a57d33'; const t = 'TU ESI PETRAS – UOLA, IR ANT ŠITOS UOLOS AŠ PASTATYSIU SAVO BAŽNYČIĄ  ✠  '; let x = 20; while (x < 2048) { g.fillText(t, x, 33); x += g.measureText(t).width; }
    X.text = tex(c, true); X.text.repeat.set(-2, 1); }
  { const c = cv(16, 48), g = c.getContext('2d'); for (const [i, col] of ['#fdb913', '#006a44', '#c1272d'].entries()) { g.fillStyle = col; g.fillRect(0, i * 16, 16, 16); } X.banner = tex(c, true, false); X.banner.magFilter = THREE.NearestFilter; }
  // leaded glass: colour and alpha (lead opaque, panes clear)
  const leaded = (w, h, draw) => { const out = []; for (const [bg, ink] of [['#6f8796', '#2a2f33'], ['#585858', '#ffffff']]) { const c = cv(w, h), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; draw(g); out.push(tex(c, ink !== '#ffffff', false)); } return { map: out[0], alpha: out[1] }; };
  X.glass = leaded(128, 384, g => { g.lineWidth = 2; for (let k = -400; k < 520; k += 22) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 230, 384); g.moveTo(k + 230, 0); g.lineTo(k, 384); g.stroke(); }
    g.lineWidth = 7; g.strokeRect(3, 3, 122, 378); g.lineWidth = 5; g.beginPath(); g.moveTo(64, 60); g.lineTo(64, 384); g.moveTo(0, 150); g.lineTo(128, 150); g.stroke(); g.beginPath(); g.arc(64, 44, 26, 0, Math.PI * 2); g.stroke(); });
  X.fan = leaded(256, 128, g => { g.lineWidth = 4; for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 140, 128 + Math.sin(a) * 140); g.stroke(); } for (const r of [40, 86, 124]) { g.beginPath(); g.arc(128, 128, r, Math.PI, 0); g.stroke(); } });
  const stained = (pal, seed, medal) => { const c = cv(128, 384), g = c.getContext('2d'), rand = rng(seed); g.lineWidth = 3; g.strokeStyle = '#2b2624';
    for (let y = 0; y < 384; y += 32) for (let x = 0; x < 128; x += 32) { g.fillStyle = pal[Math.floor(rand() * pal.length)]; g.fillRect(x, y, 32, 32); g.strokeRect(x, y, 32, 32); g.fillStyle = pal[Math.floor(rand() * pal.length)]; g.beginPath(); g.moveTo(x + 16, y + 2); g.lineTo(x + 30, y + 16); g.lineTo(x + 16, y + 30); g.lineTo(x + 2, y + 16); g.closePath(); g.fill(); g.stroke(); }
    if (medal) for (const y of [110, 250]) { g.fillStyle = medal; g.beginPath(); g.arc(64, y, 40, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#f8edd0'; g.beginPath(); g.arc(64, y, 18, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.lineWidth = 7; g.strokeRect(3, 3, 122, 378); return tex(c, true, false); };
  X.apseGlass = stained(['#23488f', '#2f62b5', '#c0392b', '#e0a93a', '#1f7a5a', '#7d3c98'], 11, '#e8c25a');
  X.drumGlass = stained(['#4f7fb8', '#9cc0e0', '#dfe9f3', '#3a5f94', '#c8d9ec'], 23, null);
  return X;
}
function domeGeo(R, H, seg = 48) { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, R * Math.pow(Math.cos(t), 0.8) * (1 + 0.05 * Math.sin(2 * t))), H * Math.sin(t))); } return [new THREE.LatheGeometry(pts, seg), pts]; }

function buildSoboras() {
  const P = SOBP, L = SOBL, D = sobData(), { A, I, T: TK, C, W, N, E, K } = P, top = D.top, night0 = 0.04 + 1.5 * night;
  const S = makeSoborasTextures(), X = sobInteriorTex(), grp = new THREE.Group(), bins = new Map(), quiet = new Set();
  const put = (m, g) => { if (!bins.has(m)) bins.set(m, []); bins.get(m).push(g.index ? g.toNonIndexed() : g); return g; };
  const at = (g, M) => M ? g.applyMatrix4(M) : g;
  const cyl = (a, b, h, s = 16, open = false, t0 = 0, tl = Math.PI * 2) => new THREE.CylinderGeometry(a, b, h, s, 1, open, t0, tl);
  const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  // a wall run: local x along the wall, z out of the facade; origin at the foot of the outer face
  const runM = (cu, cv, nu, nv, y = 0) => new THREE.Matrix4().makeRotationY(Math.atan2(nu, nv)).setPosition(cu, y, cv);
  const facetM = (cu, cv, apo, phi, y) => runM(cu + apo * Math.cos(phi), cv + apo * Math.sin(phi), Math.cos(phi), Math.sin(phi), y);
  // triangles with a chosen facing (winding follows the normal)
  const tris = () => { const pos = [], nor = [], uv = []; return { tri(a, b, c, n, ta = [0, 0], tb = [1, 0], tc = [1, 1]) {
      const ns = Array.isArray(n[0]) ? n : [n, n, n], m = [(ns[0][0] + ns[1][0] + ns[2][0]), (ns[0][1] + ns[1][1] + ns[2][1]), (ns[0][2] + ns[1][2] + ns[2][2])];
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      let q = [[a, ns[0], ta], [b, ns[1], tb], [c, ns[2], tc]]; if (x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0) q = [q[0], q[2], q[1]];
      for (const [p, nn, t] of q) { pos.push(...p); nor.push(...nn); uv.push(...t); } },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; } }; };

  // ---- materials ----
  const lit = (m, glow = 0x2b2722) => { m.emissive = new THREE.Color(glow); m.emissiveIntensity = night0; facadeMats.push(m); return m; };
  const plaster = (raw, rx = 1, ry = 1, extra = {}) => { const s = setTex(raw, rx, ry), m = lit(new THREE.MeshStandardMaterial(Object.assign({ color: 0xdedbd6, map: s.map, normalMap: s.normal, roughnessMap: s.rough, roughness: 1, metalness: 0 }, extra))); if (s.height) pomH(m, s.height, 0.22, 'sob'); return m; };
  const mFrontW = plaster(S.frontW), mFrontN = plaster(S.frontN), mFrontE = plaster(S.frontE), mCorner = plaster(S.corner), mApse = plaster(S.apse), mDrum = plaster(S.drum), mBell = plaster(S.bell), mStub = plaster(S.stub), mPed = plaster(S.ped, 8, 1), mPod = plaster(S.podium, 16, 1);
  const mWhite = lit(new THREE.MeshStandardMaterial({ color: 0xe9e6de, roughness: 0.7, normalMap: T.groundN, normalScale: new THREE.Vector2(0.15, 0.15) }));
  const mDark = new THREE.MeshStandardMaterial({ color: 0x5b5f64, roughness: 0.55, metalness: 0.1 });
  const mCap = new THREE.MeshStandardMaterial({ color: 0x34383d, metalness: 0.35, roughness: 0.45 });
  const mIron = new THREE.MeshStandardMaterial({ color: 0x26282b, metalness: 0.6, roughness: 0.45 });
  const gs = setTex(sobGranite()), mStone = new THREE.MeshStandardMaterial({ map: gs.map, normalMap: gs.normal, roughnessMap: gs.rough, roughness: 1, normalScale: new THREE.Vector2(0.8, 0.8) });
  const mHole = new THREE.MeshStandardMaterial({ color: 0x15110f, roughness: 0.95 });
  const metal = (rx, ry) => { const s = setTex(S.metal, rx, ry); return new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normal, roughnessMap: s.rough, roughness: 1, metalness: 0.22, color: 0xf4f4f2 }); };
  const seam = new THREE.MeshStandardMaterial({ color: 0x6d8190, metalness: 0.4, roughness: 0.48 });
  const zinc = (rx, ry) => { const s = setTex(S.zinc, rx, ry); return new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normal, roughnessMap: s.rough, roughness: 1, metalness: 0.28, color: 0xe2e6e9 }); };
  const mainZinc = zinc(27, 7), sideZinc = zinc(13, 4), apseZinc = zinc(10, 3), mRoof = metal(1, 1);
  const warm = 0x6a5640, glow = (m, c = 0x9a8060) => { m.emissive = new THREE.Color(c); m.emissiveIntensity = 0.24 + 0.7 * night; SOB_GLOW.push(m); return m; };
  const mIn = glow(new THREE.MeshStandardMaterial({ map: X.wall, color: 0xfffaf2, roughness: 0.88 }));
  const mVault = glow(new THREE.MeshStandardMaterial({ color: 0xf6f1e8, roughness: 0.9, side: THREE.DoubleSide, normalMap: T.groundN, normalScale: new THREE.Vector2(0.06, 0.06) }));
  const mRev = lit(new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: 0.8 }));
  const mFloor = glow(new THREE.MeshStandardMaterial({ map: X.floor, roughness: 0.42 }), 0x5a4630);
  const mRug = glow(new THREE.MeshStandardMaterial({ map: X.rug, roughness: 0.6 }), 0x5a4630);
  const mFresco = glow(new THREE.MeshStandardMaterial({ map: X.fresco, emissiveMap: X.fresco, roughness: 0.9, side: THREE.BackSide }), 0xffffff);
  const mText = glow(new THREE.MeshStandardMaterial({ map: X.text, roughness: 0.8, side: THREE.BackSide }));
  const mInW = glow(new THREE.MeshStandardMaterial({ color: 0xf1ede5, roughness: 0.7, normalMap: T.groundN, normalScale: new THREE.Vector2(0.15, 0.15) })), mInR = glow(new THREE.MeshStandardMaterial({ color: 0xf3efe7, roughness: 0.8 }));
  const mWood = new THREE.MeshStandardMaterial({ color: 0x6a3a1f, roughness: 0.5 });
  const DT = sobDoorTex(), woodSet = (raw, rx = 1, ry = 1) => { const t = setTex(raw, rx, ry); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughnessMap: t.rough, roughness: 1 }); };
  const mDoorOut = lit(woodSet(DT.out)), mDoorIn = glow(woodSet(DT.inn), 0x7a5634), mCarvW = glow(woodSet(DT.carve, 2, 2), 0x7a5634);
  const mDoorRed = lit(new THREE.MeshStandardMaterial({ color: 0x6b3427, roughness: 0.55 })), mOak = glow(new THREE.MeshStandardMaterial({ color: 0xa36a3c, roughness: 0.5 }), 0x7a5634);
  const mGilt = glow(new THREE.MeshStandardMaterial({ color: 0xc9a45a, metalness: 0.8, roughness: 0.35 }), 0x806030);
  const mBrass = new THREE.MeshStandardMaterial({ color: 0xc09a52, metalness: 0.85, roughness: 0.32 });
  const mBulb = new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffd9a0, emissiveIntensity: 1.6 });
  const mCarpet = new THREE.MeshStandardMaterial({ color: 0x8e1d1f, roughness: 0.95 });
  const mMarble = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.3 });
  const mPipe = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.25 });
  const mBronze = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.85, roughness: 0.4 });
  const mBanner = new THREE.MeshStandardMaterial({ map: X.banner, roughness: 0.85, side: THREE.DoubleSide });
  const fin = paneFinish(true).roughnessMap;
  const glass = (map, alpha) => new THREE.MeshStandardMaterial({ map, alphaMap: alpha, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.12, metalness: 0.25, roughnessMap: fin });
  const mGlass = glass(X.glass.map, X.glass.alpha), mFan = glass(X.fan.map, X.fan.alpha);
  const stainedM = map => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.38, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2 });
  const mStA = stainedM(X.apseGlass), mStD = stainedM(X.drumGlass);
  for (const m of [mGlass, mFan, mStA, mStD, mBulb, mFloor, mRug, mCarpet]) quiet.add(m);

  // ---- walls with real openings: outer face, inner face and reveals ----
  const archPath = (xc, y0, w, h) => { const p = new THREE.Path(), r = w / 2; p.moveTo(xc - r, y0); p.lineTo(xc + r, y0); p.lineTo(xc + r, y0 + h - r); p.absarc(xc, y0 + h - r, r, 0, Math.PI, false); p.lineTo(xc - r, y0); return p; };
  const rectPath = (x0, y0, x1, y1) => { const p = new THREE.Path(); p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.lineTo(x0, y0); return p; };
  function reveal(path, t) {
    const pts = path.getPoints(24), b = tris(); if (pts[0].distanceTo(pts[pts.length - 1]) > 1e-4) pts.push(pts[0].clone());
    let cx = 0, cy = 0; for (const p of pts) { cx += p.x; cy += p.y; } cx /= pts.length; cy /= pts.length; let s = 0;
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], c = pts[i + 1], dx = c.x - a.x, dy = c.y - a.y, l = Math.hypot(dx, dy); if (l < 1e-5) continue;
      let nx = -dy / l, ny = dx / l; if (nx * ((a.x + c.x) / 2 - cx) + ny * ((a.y + c.y) / 2 - cy) > 0) { nx = -nx; ny = -ny; }
      const n = [nx, ny, 0], q = [[a.x, a.y, 0], [c.x, c.y, 0], [c.x, c.y, -t], [a.x, a.y, -t]], u = [[s, 0], [s + l, 0], [s + l, t], [s, t]];
      b.tri(q[0], q[1], q[2], n, u[0], u[1], u[2]); b.tri(q[0], q[2], q[3], n, u[0], u[2], u[3]); s += l; }
    return b.geo();
  }
  function panel(w, h, holes, M, ext, int, o = {}) {
    const sh = o.shape || (() => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0); return s; })(), t = o.t || TK;
    sh.holes = holes;
    const f = new THREE.ShapeGeometry(sh, 24), p = f.attributes.position, uv = f.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (o.tile) uv.setXY(i, x / o.tile[0], y / o.tile[1]); else uv.setXY(i, (x + w / 2) / w, y / h); }
    const b = f.clone(), bp = b.attributes.position, bn = b.attributes.normal, bu = b.attributes.uv;
    for (let i = 0; i < bp.count; i++) { bp.setZ(i, -t); bn.setXYZ(i, 0, 0, -1); bu.setXY(i, bp.getX(i) / 4, bp.getY(i) / 15); }
    const ix = b.index.array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = k; }
    put(ext, at(f, M)); if (int) put(int, at(b, M));
    for (const hp of holes) put(o.rev || mRev, at(reveal(hp, t), M));
  }
  function pane(path, bx, M, mat, d) { const g = new THREE.ShapeGeometry(new THREE.Shape(path.getPoints(24)), 1), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - bx[0]) / (bx[2] - bx[0]), (p.getY(i) - bx[1]) / (bx[3] - bx[1]));
    put(mat, at(g.translate(0, 0, -d), M)); }
  const win = (k, M, mat, d = 0.3) => { const [xc, y0, w, h] = k; if (mat) pane(archPath(xc, y0, w, h), [xc - w / 2, y0, xc + w / 2, y0 + h], M, mat, d); return archPath(xc, y0, w, h); };
  const ring = (M, xc, yc, r, tube, z, mat = mWhite, seg = 28) => put(mat, at(new THREE.TorusGeometry(r, tube, 6, seg, Math.PI).translate(xc, yc, z), M));
  const ledge = (M, x0, x1, y0, y1, pr, mat = mWhite) => put(mat, at(box(x1 - x0, y1 - y0, pr, (x0 + x1) / 2, (y0 + y1) / 2, pr / 2 - 0.02), M));
  const cornices = (M, w, ext = 0.45, skip = 0, top = 15) => {
    for (const [x0, x1] of skip ? [[-w / 2 - ext, -skip], [skip, w / 2 + ext]] : [[-w / 2 - ext, w / 2 + ext]]) { ledge(M, x0, x1, 10.5, 11.0, 0.12, mDark); ledge(M, x0, x1, 11.0, 11.6, 0.32); }
    ledge(M, -w / 2 - ext, w / 2 + ext, top - 0.7, top - 0.4, 0.3); ledge(M, -w / 2 - ext - 0.1, w / 2 + ext + 0.1, top - 0.4, top + 0.1, 0.5);
  };
  // column with a cubic Byzantine capital and a white abacus; x, z in the frame of M
  function column(M, x, z, y0, y1, rc) { const capH = rc * 2.1, sh = y1 - y0 - capH - 0.45;
    put(mWhite, at(box(rc * 2.5, 0.3, rc * 2.5, x, y0 + 0.15, z), M)); put(mWhite, at(cyl(rc * 1.12, rc * 1.2, 0.15, 14).translate(x, y0 + 0.375, z), M));
    put(mWhite, at(cyl(rc * 0.9, rc, sh, 14).translate(x, y0 + 0.45 + sh / 2, z), M)); put(mWhite, at(cyl(rc * 1.05, rc * 1.05, 0.1, 14).translate(x, y1 - capH - 0.05, z), M));
    put(mDark, at(cyl(rc * 1.75, rc * 1.0, capH * 0.8, 4).rotateY(Math.PI / 4).translate(x, y1 - capH * 0.6, z), M)); put(mWhite, at(box(rc * 2.6, capH * 0.2, rc * 2.6, x, y1 - capH * 0.1, z), M)); }
  // archivolt over an arched opening: two rolls and slim colonnettes
  function archivolt(M, k, r0, r1, z = 0.14) { const [xc, y0, w, h] = k, yc = y0 + h - w / 2; ring(M, xc, yc, r0, 0.09, z); ring(M, xc, yc, r1, 0.12, z + 0.04);
    for (const s of [-1, 1]) { put(mWhite, at(cyl(0.1, 0.11, yc - y0, 8).translate(xc + s * (r0 + 0.04), (y0 + yc) / 2, z + 0.02), M)); put(mDark, at(box(0.3, 0.22, 0.3, xc + s * (r0 + 0.04), yc - 0.05, z + 0.02), M)); } }

  // ---- granite plinth and stairs ----
  const Pd = top - D.base + 1.5, shp = new THREE.Shape(D.pl.map(([u, v]) => new THREE.Vector2(u, -v)));
  // granite in metres: courses run level from the top edge, slabs on the walk surfaces run along the facade
  const graniteUV = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const [u, v] = f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); uv.setXY(i, u / 6, v / 1.8); } uv.needsUpdate = true; return g; };
  put(mStone, graniteUV(new THREE.ExtrudeGeometry(shp, { depth: Pd, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -Pd, 0).toNonIndexed(),
    (x, y, z, nx, ny, nz) => Math.abs(ny) > 0.6 ? [z, x] : [(x * nz - z * nx) / (Math.hypot(nx, nz) || 1), y]));
  // each step is one course: the tread is a single slab row, the riser the upper part of the course below it
  for (const s of D.stairs) for (let k = 0; k < s.n; k++) { const d = (k + 1) * s.run, y1 = -(k + 1) * s.rise, w = 2 * s.hw + 0.4 * k, g = box(Math.abs(s.nu) ? d : w, Pd + y1, Math.abs(s.nu) ? w : d);
    put(mStone, graniteUV(g.translate(s.ou + s.nu * d / 2, (y1 - Pd) / 2, s.ov + s.nv * d / 2).toNonIndexed(), (x, y, z, nx, ny, nz) => {
      const dd = (x - s.ou) * s.nu + (z - s.ov) * s.nv, lat = (x - s.ou) * s.nv - (z - s.ov) * s.nu;
      if (Math.abs(ny) > 0.6) return [lat + k * 2.3, ((k + 1) * s.run - dd) / s.run * 0.6 + k * 0.6];
      return [Math.abs(nx * s.nu + nz * s.nv) > 0.6 ? lat + k * 2.3 : dd, y - y1 + 1.8 - 0.6 * (k % 3)]; })); }
  // barred cellar lights where the plinth stands tall above the square
  for (let i = 0; i < D.pl.length; i++) { const [a, b] = [D.pl[i], D.pl[(i + 1) % D.pl.length]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 4) continue;
    const tu = (b[0] - a[0]) / L, tv = (b[1] - a[1]) / L; let nu = tv, nv = -tu; if (sobIn(D.pl, (a[0] + b[0]) / 2 + nu * 0.3, (a[1] + b[1]) / 2 + nv * 0.3)) { nu = -nu; nv = -nv; }
    const cnt = Math.floor((L - 1.5) / 4.6); for (let j = 0; j < cnt; j++) { const t = (L - (cnt - 1) * 4.6) / 2 + j * 4.6, cu = a[0] + tu * t, cv = a[1] + tv * t;
      if (sobStep(D, cu + nu * 0.4, cv + nv * 0.4) !== null || sobStep(D, cu + nu * 0.4 + tu * 1.2, cv + nv * 0.4 + tv * 1.2) !== null || sobStep(D, cu + nu * 0.4 - tu * 1.2, cv + nv * 0.4 - tv * 1.2) !== null) continue;
      const [wx, wz] = sobWorld(cu + nu * 0.5, cv + nv * 0.5); if (top - H(wx, wz) < 1.0) continue;
      const M = runM(cu, cv, nu, nv, -0.2);
      put(mHole, at(new THREE.PlaneGeometry(0.8, 0.46).translate(0, -0.25, 0.006), M));
      for (let q = -3; q <= 3; q++) put(mIron, at(box(0.022, 0.46, 0.022, q * 0.11, -0.25, 0.03), M));
      put(mIron, at(box(0.8, 0.022, 0.022, 0, -0.25, 0.03), M)); } }

  // ---- the three portal fronts (west, north, south): arched gable, portico of paired columns ----
  const gableShape = () => { const s = new THREE.Shape(); s.moveTo(-9, 0); s.lineTo(9, 0); s.lineTo(9, 15); s.absarc(0, 15, 9, 0, Math.PI, false); s.lineTo(-9, 0); return s; };
  const gableTrim = M => { for (const [r, t, z] of [[8.95, 0.34, 0.12], [8.45, 0.14, 0.2], [8.0, 0.22, 0.24], [7.55, 0.12, 0.16]]) ring(M, 0, 15, r, t, z, mWhite, 48);
    for (let i = 0; i < 33; i++) { const a = (i + 0.5) * Math.PI / 33 - Math.PI / 2; put(mWhite, at(box(0.58, 0.47, 0.23).translate(0, 8.22, 0).rotateZ(a).translate(0, 15, 0.12), M)); } };
  // the carved oak portal round each door on the inside: pedestals, turned columns, an arch of interlace with a
  // crest of points and a cross, a gilt medallion in the tympanum; under the organ loft (west) it stops at the lintel
  function sobPortal(M, low) { const zi = -TK, zc = zi - 0.25, ip = g => at(g, M);
    for (const s of [-1, 1]) { const x = s * 1.8;
      put(mOak, ip(box(0.62, 1.5, 0.5, x, 0.75, zc))); put(mOak, ip(box(0.72, 0.14, 0.6, x, 0.07, zc))); put(mOak, ip(box(0.7, 0.1, 0.58, x, 1.5, zc)));
      put(mCarvW, ip(box(0.36, 0.7, 0.02, x, 0.8, zc - 0.26)));
      put(mOak, ip(cyl(0.15, 0.17, 2.85, 14).translate(x, 1.55 + 1.425, zc))); put(mOak, ip(new THREE.SphereGeometry(0.22, 14, 8).scale(1, 0.75, 1).translate(x, 2.45, zc)));
      for (const y of [1.65, 2.2, 2.7, 3.9, 4.32]) put(mOak, ip(cyl(0.2, 0.2, 0.1, 14).translate(x, y, zc)));
      put(mCarvW, ip(box(0.52, 0.45, 0.48, x, 4.63, zc))); put(mOak, ip(box(0.64, 0.13, 0.58, x, 4.92, zc))); }
    put(mOak, ip(box(3.15, 0.2, 0.32, 0, 4.72, zi - 0.16)));
    if (low) { put(mCarvW, ip(box(4.2, 0.7, 0.06, 0, 5.3, zi - 0.03))); put(mGilt, ip(cyl(0.28, 0.28, 0.04, 28).rotateX(Math.PI / 2).translate(0, 5.3, zi - 0.07))); return; }
    const yc = 4.98, rI = 1.45, rO = 2.05, band = new THREE.Shape(); band.absarc(0, 0, rO, 0, Math.PI, false); band.absarc(0, 0, rI, Math.PI, 0, true); band.closePath();
    put(mCarvW, ip(new THREE.ExtrudeGeometry(band, { depth: 0.28, bevelEnabled: false, curveSegments: 24 }).translate(0, yc, zi - 0.33)));
    for (const r of [rI, rO]) put(mOak, ip(new THREE.TorusGeometry(r, 0.05, 6, 32, Math.PI).translate(0, yc, zi - 0.34)));
    for (let i = 0; i <= 12; i++) { const a = i * Math.PI / 12; put(mOak, ip(new THREE.ConeGeometry(0.12, 0.3, 4).rotateY(Math.PI / 4).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * (rO + 0.12), yc + Math.sin(a) * (rO + 0.12), zi - 0.2))); }
    const ty = new THREE.Shape(); ty.absarc(0, 0, rI, 0, Math.PI, false); ty.closePath(); put(mCarvW, ip(new THREE.ShapeGeometry(ty, 16).rotateY(Math.PI).translate(0, yc, zi - 0.05)));
    put(mCarvW, ip(box(2.9, 0.18, 0.06, 0, 4.9, zi - 0.03)));
    put(mGilt, ip(cyl(0.5, 0.5, 0.05, 32).rotateX(Math.PI / 2).translate(0, yc + 0.66, zi - 0.1))); put(mOak, ip(new THREE.TorusGeometry(0.52, 0.06, 8, 32).translate(0, yc + 0.66, zi - 0.11)));
    const cy = yc + rO + 0.25; put(mOak, ip(box(0.15, 1.1, 0.12, 0, cy + 0.55, zi - 0.2))); put(mOak, ip(box(0.66, 0.15, 0.12, 0, cy + 0.72, zi - 0.2)));
    for (const [dx, dy] of [[0, 1.1], [0.33, 0.72], [-0.33, 0.72]]) put(mOak, ip(box(0.16, 0.16, 0.12).rotateZ(Math.PI / 4).translate(dx, cy + dy, zi - 0.2)));
    put(mOak, ip(new THREE.TorusGeometry(0.16, 0.035, 6, 20).translate(0, cy + 0.72, zi - 0.2))); }
  for (const [cu, cv, nu, nv, kind] of [[W, 0, -1, 0, 'W'], [0, N, 0, 1, 'N'], [0, -N, 0, -1, 'S']]) {
    const M = runM(cu, cv, nu, nv), holes = [rectPath(-L.door, 0, L.door, L.doorH), win(L.frontWin, M, mGlass)];
    if (kind === 'W') holes.push(win(L.tymWin, M, mGlass)); else { const [xc, y0, r] = L.lunette, p = new THREE.Path(); p.moveTo(xc - r, y0); p.lineTo(xc + r, y0); p.absarc(xc, y0, r, 0, Math.PI, false); pane(p, [xc - r, y0, xc + r, y0 + r], M, mFan, 0.3); holes.push(p); }
    panel(18, 24, holes, M, kind === 'W' ? mFrontW : mFrontN, mIn, { shape: gableShape() });
    cornices(M, 18, 0.45, 1.95); gableTrim(M);
    archivolt(M, L.frontWin, 1.45, 1.72); if (kind === 'W') archivolt(M, L.tymWin, 1.5, 1.78); else { ring(M, 0, L.lunette[1], L.lunette[2] + 0.2, 0.14, 0.12, mWhite, 40); ledge(M, -3.9, 3.9, L.lunette[1] - 0.3, L.lunette[1], 0.3); }
    for (const r of [1.62, 1.95]) ring(M, 0, L.doorH, r, 0.12, 0.16);
    for (const s of [-1, 1]) { put(mWhite, at(cyl(0.13, 0.15, L.doorH, 10).translate(s * 1.78, L.doorH / 2, 0.16), M));
      for (const x of [4.15, 5.95]) for (const z of [0.8, 2.1]) column(M, s * x, z, 0, 10.5, 0.4);
      put(mDark, at(box(2.9, 0.5, 2.3, s * 5.05, 10.75, 1.45), M)); put(mWhite, at(box(3.3, 0.62, 2.75, s * 5.05, 11.31, 1.4), M)); put(mWhite, at(box(3.0, 3.1, 0.35, s * 5.05, 13.15, 0.16), M));
      // door leaves: outer face panelled, inner face glazed and carved; the west pair stands open into the church
      const open = kind === 'W', leaf = g => g.translate(-s * 0.65, 0, 0).rotateY(open ? s * -1.22 : 0).translate(s * 1.3, 0, open ? -TK - 0.06 : -0.25);
      put(mDoorOut, at(leaf(new THREE.PlaneGeometry(1.3, 4.55).translate(0, 2.275, 0.052)), M)); put(mDoorIn, at(leaf(new THREE.PlaneGeometry(1.3, 4.55).rotateY(Math.PI).translate(0, 2.275, -0.052)), M));
      put(mDoorRed, at(leaf(box(1.28, 4.53, 0.09, 0, 2.275, 0)), M)); put(mBrass, at(leaf(box(0.04, 0.34, 0.05, -s * 0.5, 1.75, 0.09)), M));
      put(mBrass, at(leaf(new THREE.SphereGeometry(0.035, 8, 6).translate(-s * 0.5, 1.95, 0.1)), M)); }
    // dentilled wooden lintel over the door, the round medallion of the tympanum in relief
    put(mDoorRed, at(box(2.84, 0.26, 0.16, 0, L.doorH + 0.13, 0.06), M)); for (let i = 0; i < 17; i++) put(mDoorRed, at(box(0.08, 0.09, 0.07, -1.28 + i * 0.16, L.doorH + 0.2, 0.17), M));
    put(mWhite, at(cyl(0.4, 0.4, 0.06, 32).rotateX(Math.PI / 2).translate(0, L.doorH + 0.68, 0.03), M)); ring(M, 0, L.doorH + 0.68, 0.43, 0.035, 0.04, mWhite, 32);
    if (kind !== 'W') { // the closed pair: twisted astragal on the meeting stiles
      const tw = new THREE.CylinderGeometry(0.075, 0.075, 4.3, 12, 64), tp = tw.attributes.position;
      for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), rr = Math.hypot(x, z); if (rr < 1e-4) continue; const k = 1 + 0.3 * Math.cos(3 * Math.atan2(z, x) - y * 9); tp.setXYZ(i, x * k, y, z * k); }
      tw.computeVertexNormals(); put(mDoorRed, at(tw.translate(0, 2.3, -0.12), M));
      for (const y of [0.1, 4.47]) put(mDoorRed, at(cyl(0.11, 0.11, 0.18, 12).translate(0, y, -0.12), M)); put(mBrass, at(box(0.05, 0.5, 0.06, 0, 2.1, -0.04), M)); }
    sobPortal(M, kind === 'W');
  }
  // east end: the gable over the apse; the triumphal arch inside is the opening
  { const M = runM(E, 0, 1, 0), ri = 6.9, h = new THREE.Path(); h.moveTo(-ri, 0); h.lineTo(ri, 0); h.lineTo(ri, K); h.absarc(0, K, ri, 0, Math.PI, false); h.lineTo(-ri, 0);
    panel(18, 24, [h], M, mFrontE, mIn, { shape: gableShape() }); gableTrim(M);
    for (const s of [-1, 1]) { const x0 = s < 0 ? -9.45 : 7.7, x1 = s < 0 ? -7.7 : 9.45; ledge(M, x0, x1, 10.5, 11.0, 0.12, mDark); ledge(M, x0, x1, 11.0, 11.6, 0.32); ledge(M, x0, x1, 14.3, 14.6, 0.3); ledge(M, x0 - 0.1, x1 + 0.1, 14.6, 15.1, 0.5); } }

  // ---- corner blocks, their outer columns, and the short arm walls beyond them ----
  const cw = C - A, mid = (A + C) / 2;
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    for (const [cu, cv, nu, nv] of [[su * C, sv * mid, su, 0], [su * mid, sv * C, 0, sv]]) { const M = runM(cu, cv, nu, nv); panel(cw, 15, [win(L.cornerWin, M, mGlass)], M, mCorner, mIn); cornices(M, cw); archivolt(M, L.cornerWin, 1.42, 1.66); }
    column(null, su * C, sv * C, 0, 10.5, 0.5);
    const end = su < 0 ? -W : E, sl = end - C, Ms = runM(su * (C + end) / 2, sv * A, 0, sv); panel(sl, 15, [], Ms, mStub, mIn, { tile: [4, 15] }); cornices(Ms, sl, 0.3);
    const Mn = runM(su * A, sv * (C + N) / 2, su, 0); panel(N - C, 15, [], Mn, mStub, mIn, { tile: [4, 15] }); cornices(Mn, N - C, 0.3);
  }

  // ---- apse: five bays with stained glass, paired colonnettes and a zinc half dome ----
  const aw = 2 * P.apo * Math.tan(Math.PI / 10) + 0.02;
  for (let i = 0; i < 5; i++) { const M = facetM(E, 0, P.apo, (-72 + 36 * i) * Math.PI / 180, 0);
    panel(aw, 14.6, [win(L.apseWin, M, mStA)], M, mApse, mIn); cornices(M, aw, 0.25, 0, 14.6); archivolt(M, L.apseWin, 1.05, 1.28);
    for (const s of [-1, 1]) column(M, s * (aw / 2 - 0.32), 0.3, 3.3, 10.5, 0.24); }
  put(apseZinc, new THREE.SphereGeometry(7.95, 40, 12, Math.PI / 2, Math.PI, 0, Math.PI / 2).scale(1, 0.6, 1).translate(E, 14.6, 0));
  put(seam, cyl(8.2, 8.25, 0.35, 40, false, 0, Math.PI).translate(E, 14.75, 0));

  // ---- roofs: low zinc gables behind the arches, flat leads over the corner blocks with iron railings ----
  { const B = P.B, gable = (u0, u1, along) => { const b = tris(), ev = 9.35, ey = 15.08, ry = 23.4, sl = Math.hypot(ev, ry - ey);
      for (const s of [-1, 1]) { const n = [0, ev / sl, s * (ry - ey) / sl], q = [[u0, ey, s * ev], [u1, ey, s * ev], [u1, ry, 0], [u0, ry, 0]];
        b.tri(q[0], q[1], q[2], n, [u0 / 2, 0], [u1 / 2, 0], [u1 / 2, sl / 2]); b.tri(q[0], q[2], q[3], n, [u0 / 2, 0], [u1 / 2, sl / 2], [u0 / 2, sl / 2]); }
      const g = b.geo(); return along ? g.rotateY(-Math.PI / 2) : g; };
    put(mRoof, gable(W + 0.35, -B, false)); put(mRoof, gable(B, E - 0.35, false)); put(mRoof, gable(B, N - 0.35, true)); put(mRoof, gable(-N + 0.35, -B, true));
    for (const su of [-1, 1]) for (const sv of [-1, 1]) { put(mRoof, new THREE.PlaneGeometry(C - A, C - A).rotateX(-Math.PI / 2).translate(su * mid, 15.0, sv * mid));
      put(mVault, new THREE.PlaneGeometry(C - A - TK, C - A - TK).rotateX(Math.PI / 2).translate(su * (A + C - TK) / 2, 14.3, sv * (A + C - TK) / 2));
      for (const [ax, fixed] of [[0, su * (A + 0.45)], [1, sv * (A + 0.45)]]) { const a0 = A + 0.45, a1 = C - 0.3, sg = ax ? su : sv;
        const g = ax ? (x, y) => [sg * x, y, fixed] : (x, y) => [fixed, y, sg * x];
        put(mIron, box(...(ax ? [a1 - a0, 0.05, 0.05] : [0.05, 0.05, a1 - a0])).translate(...g((a0 + a1) / 2, 15.95)));
        for (let x = a0; x <= a1 + 1e-6; x += 0.45) { put(mIron, box(0.04, 0.95, 0.04).translate(...g(x, 15.5))); put(mIron, new THREE.TorusGeometry(0.16, 0.018, 4, 10).rotateY(ax ? 0 : Math.PI / 2).translate(...g(x + 0.225, 15.45))); } } }
    // square base of the drum over the crossing: its walls stand on the crossing arches
    for (const [nu, nv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = new THREE.Shape(), n = 28;
      for (let i = 0; i <= n; i++) { const x = -B + 2 * B * i / n, y = Math.abs(x) < I ? Math.max(15, K + Math.sqrt(I * I - x * x) + 0.08) : 15; i ? s.lineTo(x, y) : s.moveTo(x, y); }
      s.lineTo(B, 23.8); s.lineTo(-B, 23.8); s.closePath(); panel(2 * B, 23.8, [], runM(nu * B, nv * B, nu, nv), mStub, null, { shape: s, tile: [4, 15] });
      ledge(runM(nu * B, nv * B, nu, nv), -B - 0.3, B + 0.3, 23.4, 23.8, 0.3); }
    const sq = new THREE.Shape([new THREE.Vector2(-B, -B), new THREE.Vector2(B, -B), new THREE.Vector2(B, B), new THREE.Vector2(-B, B)]), hole = new THREE.Path(); hole.absarc(0, 0, B - 0.05, 0, Math.PI * 2, true); sq.holes = [hole];
    put(mRoof, new THREE.ShapeGeometry(sq, 48).rotateX(-Math.PI / 2).translate(0, 23.8, 0)); }

  // ---- drum: podium, twelve windowed bays between paired columns, cornice and the great dome ----
  put(mPod, cyl(P.B, P.B, 2.2, 64, true).translate(0, 24.9, 0));
  put(mWhite, cyl(10.55, 10.55, 0.6, 64, true).translate(0, 26.3, 0)); put(mWhite, new THREE.RingGeometry(8.9, 10.55, 64).rotateX(-Math.PI / 2).translate(0, 26.6, 0));
  const dw = 2 * 9 * Math.tan(Math.PI / 12) + 0.02;
  for (let i = 0; i < 12; i++) { const M = facetM(0, 0, 9, i * Math.PI / 6, 26.6);
    panel(dw, 9, [win(L.drumWin, M, mStD)], M, mDrum, mVault); archivolt(M, L.drumWin, 1.0, 1.22);
    for (const s of [-1, 1]) column(M, s * (dw / 2 - 0.3), 0.28, 0.45, 7.0, 0.21); }
  for (let i = 0; i < 144; i++) put(mWhite, box(0.18, 0.2, 0.33).translate(0, 35.6, 9.43).rotateY(i * Math.PI / 72));
  put(seam, cyl(9.96, 9.96, 0.15, 64, true).translate(0, 36.55, 0)); put(mWhite, cyl(9.9, 9.4, 1.0, 48, true).translate(0, 36.1, 0));
  function cupola(x, y, z, r, h, large) {
    const [shell, points] = domeGeo(r, h, large ? 72 : 48); put(large ? mainZinc : sideZinc, shell.translate(x, y, z));
    const n = large ? 32 : 16;
    for (let i = 0; i < n; i++) { const t = i * Math.PI * 2 / n, curve = new THREE.CatmullRomCurve3(points.slice(0, 23).map(p => new THREE.Vector3(x + (p.x + 0.035) * Math.sin(t), y + p.y, z + (p.x + 0.035) * Math.cos(t)))); put(seam, new THREE.TubeGeometry(curve, large ? 20 : 12, large ? 0.071 : 0.049, 4)); }
    put(seam, cyl(r + 0.04, r + 0.13, 0.32, n * 2, true).translate(x, y, z));
    const k = large ? 1 : 0.54;
    for (const [a, b, c, d] of [[1.03, 1.49, 0.22, 0.02], [0.47, 1.03, 0.43, 0.32], [0.36, 0.55, 0.13, 0.61], [0.135, 0.36, 0.48, 0.9]]) put(mCap, cyl(a * k, b * k, c * k, 20).translate(x, y + h + d * k, z));
    const b0 = y + h + 1.17 * k; put(mCap, new THREE.SphereGeometry(0.24 * k, 12, 8).translate(x, b0, z));
    if (large) { put(mCap, box(0.092, 3.54, 0.092, x, b0 + 1.77, z)); put(mCap, box(1.43, 0.094, 0.094, x, b0 + 2.67, z)); for (const [u, v] of [[-0.76, 2.67], [0.76, 2.67], [0, 3.58], [0, 2.67]]) put(mCap, new THREE.TorusGeometry(0.125, 0.042, 6, 12).translate(x + u, b0 + v, z)); }
    else { put(mCap, box(0.06, 1.5, 0.06, x, b0 + 0.75, z)); put(mCap, box(0.62, 0.06, 0.06, x, b0 + 1.1, z)); }
  }
  cupola(0, 36.6, 0, 9.5, 9.6, true);

  // ---- four open belfries on octagonal pedestals ----
  const bw = 2 * 3.3 * Math.tan(Math.PI / 8) + 0.02, bellG = new THREE.LatheGeometry([[0.02, 1.0], [0.3, 0.95], [0.38, 0.62], [0.48, 0.2], [0.62, 0.02], [0.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) { const tu = su * P.tc, tv = sv * P.tc;
    put(mPed, cyl(4.2, 4.2, 3.2, 8, true, -Math.PI / 8).translate(tu, 16.6, tv)); put(mWhite, cyl(4.45, 4.3, 0.4, 8, false, -Math.PI / 8).translate(tu, 18.4, tv));
    for (let k = 0; k < 8; k++) { const M = facetM(tu, tv, 3.3, k * Math.PI / 4, 18.6); panel(bw, 6.2, [win(L.bell, M, null)], M, mBell, mRev, { t: 0.5 }); archivolt(M, L.bell, 0.9, 1.08, 0.1);
      for (const s of [-1, 1]) column(M, s * (bw / 2 - 0.2), 0.2, 0.3, 4.9, 0.15); }
    put(mWhite, cyl(4.15, 3.75, 0.8, 8, false, -Math.PI / 8).translate(tu, 25.2, tv));
    put(mBronze, bellG.clone().scale(1.3, 1.3, 1.3).translate(tu, 20.6, tv)); put(mWood, box(0.2, 0.2, 5.6, tu, 22.0, tv));
    cupola(tu, 25.6, tv, 3.9, 4.1, false); }

  // ---- interior ----
  put(mFloor, (() => { const g = new THREE.ShapeGeometry(new THREE.Shape(D.out.map(([u, v]) => new THREE.Vector2(u, -v))), 4), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.2, p.getY(i) / 1.2); return g.rotateX(-Math.PI / 2).translate(0, 0.02, 0); })());
  put(mRug, (() => { const g = new THREE.PlaneGeometry(1.6, 27.6), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 27.6 / 3.2); return g.rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(-7.4, 0.03, 0); })());
  // sanctuary: two steps up to a platform that runs into the apse, carpet, altar
  { const fp = [[7.6, -I], [E, -I]]; for (let k = 0; k <= 10; k++) { const t = (-90 + 18 * k) * Math.PI / 180; fp.push([E + 7.26 * Math.cos(t), 7.26 * Math.sin(t)]); } fp.push([E, I], [7.6, I]);
    put(mFloor, new THREE.ExtrudeGeometry(new THREE.Shape(fp.map(([u, v]) => new THREE.Vector2(u, -v))), { depth: 0.45, bevelEnabled: false }).rotateX(-Math.PI / 2));
    put(mFloor, box(0.6, 0.15, 2 * I, 6.7, 0.075, 0)); put(mFloor, box(0.6, 0.3, 2 * I, 7.3, 0.15, 0));
    put(mCarpet, box(11.6, 0.01, 7.0, 13.4, 0.455, 0)); put(mCarpet, box(1.2, 0.01, 3.0, 7.0, 0.31, 0));
    put(mMarble, box(1.1, 1.0, 2.8, 13.55, 0.95, 0)); put(mMarble, box(1.3, 0.08, 3.0, 13.55, 1.49, 0)); put(mCarpet, box(0.02, 0.75, 2.3, 12.99, 0.98, 0));
    for (let i = 0; i < 6; i++) { const v = -1.2 + i * 0.48; put(mBrass, cyl(0.05, 0.07, 0.12, 8).translate(13.75, 1.59, v)); put(mMarble, cyl(0.035, 0.035, 0.38, 8).translate(13.75, 1.84, v)); put(mBulb, new THREE.SphereGeometry(0.03, 6, 4).scale(1, 1.8, 1).translate(13.75, 2.07, v)); }
    put(mWood, box(0.8, 1.15, 0.8, 9.0, 1.02, -5.0)); put(mBrass, box(0.5, 0.04, 0.6, 8.85, 1.62, -5.0));
    put(mWood, box(0.6, 0.3, 0.6, 9.5, 0.6, 6.0)); put(mWood, box(0.2, 4.3, 0.2, 9.5, 2.9, 6.0)); put(mWood, box(0.18, 0.18, 1.9, 9.5, 4.1, 6.0)); put(mMarble, box(0.1, 1.4, 0.32, 9.38, 3.4, 6.0)); }
  // pews in the nave and under the dome, facing the altar
  for (let k = 0; k < 20; k++) { const u0 = -17.2 + k * 1.05; for (const s of [-1, 1]) { const vc = s * 3.8, len = 5.6;
    put(mWood, box(0.44, 0.06, len, u0 + 0.36, 0.45, vc)); put(mWood, box(0.06, 0.5, len, u0 + 0.1, 0.74, vc)); put(mWood, box(0.08, 0.06, len, u0 + 0.55, 0.14, vc));
    for (const e of [1.035, 6.565]) put(mWood, box(0.62, 0.98, 0.07, u0 + 0.3, 0.49, s * e)); } }
  // side walls between the arms and the corner chapels: one tall arch into each chapel
  for (const su of [-1, 1]) for (const sv of [-1, 1]) { const len = C - I, cc = (I + C) / 2, op = archPath(0, 0, 5.0, 9.0);
    panel(len, 14.3, [op], runM(su * cc, sv * I, 0, -sv), mIn, mIn, { tile: [4, 15] });
    panel(len, 14.3, [archPath(0, 0, 5.0, 9.0)], runM(su * I, sv * cc, -su, 0), mIn, mIn, { tile: [4, 15] });
    for (const [x, z] of [[su * (I + 0.6), sv * (I - 0.15)], [su * (I - 0.15), sv * (I + 0.6)]]) { put(mInR, box(Math.abs(z) < I ? 1.2 : 0.3, 10.3, Math.abs(z) < I ? 0.3 : 1.2, x, 5.15, z)); put(mInW, box(Math.abs(z) < I ? 1.5 : 0.5, 0.7, Math.abs(z) < I ? 0.5 : 1.5, x, 10.65, z)); } }
  // vaults over the arms, pendentives and transverse arches; the drum and its painted dome inside
  put(mVault, cyl(I, I, -I - W - TK, 40, true, 0, Math.PI).rotateZ(Math.PI / 2).translate((W + TK - I) / 2, K, 0));
  put(mVault, cyl(I, I, E - TK - I, 40, true, 0, Math.PI).rotateZ(Math.PI / 2).translate((I + E - TK) / 2, K, 0));
  for (const s of [-1, 1]) put(mVault, cyl(I, I, N - TK - I, 40, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, K, s * (I + N - TK) / 2));
  { const b = tris(), R = I * Math.SQRT2, ns = 12, nr = 6, P3 = (th, r) => [r * Math.cos(th), K + Math.sqrt(Math.max(0, R * R - r * r)), r * Math.sin(th)], NN = p => { const d = [-p[0], K - p[1], -p[2]], l = Math.hypot(...d); return d.map(x => x / l); };
    for (let q = 0; q < 4; q++) for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++) { const t0 = q * Math.PI / 2 + i * Math.PI / 2 / ns, t1 = t0 + Math.PI / 2 / ns, rm = th => I / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th))), rr = (th, k) => I + (rm(th) - I) * k / nr;
      const a = P3(t0, rr(t0, j)), c = P3(t1, rr(t1, j)), d = P3(t1, rr(t1, j + 1)), e = P3(t0, rr(t0, j + 1)); b.tri(a, c, d, [NN(a), NN(c), NN(d)]); b.tri(a, d, e, [NN(a), NN(d), NN(e)]); }
    put(mVault, b.geo()); }
  for (const [rot, x, z] of [[Math.PI / 2, I, 0], [Math.PI / 2, -I, 0], [0, 0, I], [0, 0, -I], [Math.PI / 2, -15, 0], [Math.PI / 2, 14.5, 0], [0, 0, 15], [0, 0, -15]]) put(mInW, new THREE.TorusGeometry(I - 0.12, Math.abs(x) === I || Math.abs(z) === I ? 0.32 : 0.2, 6, 40, Math.PI).rotateY(rot).translate(x, K, z));
  for (const s of [-1, 1]) for (const [a, b] of [[W + TK, -I], [I, E - TK]]) { put(mInW, box(b - a, 0.32, 0.3, (a + b) / 2, 11.12, s * (I - 0.14))); put(mInW, box(0.3, 0.32, N - TK - I, s * (I - 0.14), 11.12, a < 0 ? (-N + TK - I) / 2 : (I + N - TK) / 2)); }
  put(mVault, cyl(I, I, 7.0, 64, true).translate(0, 23.1, 0)); put(mText, cyl(I - 0.02, I - 0.02, 0.75, 64, true).translate(0, 25.65, 0));
  put(mVault, new THREE.RingGeometry(7.5, 8.62, 64).rotateX(-Math.PI / 2).translate(0, 26.6, 0)); put(mInW, cyl(7.5, 7.5, 0.3, 64, true).translate(0, 26.47, 0));
  put(mIron, new THREE.TorusGeometry(7.55, 0.035, 4, 96).rotateX(Math.PI / 2).translate(0, 27.55, 0)); put(mIron, new THREE.TorusGeometry(7.55, 0.025, 4, 96).rotateX(Math.PI / 2).translate(0, 26.75, 0));
  for (let i = 0; i < 120; i++) { const a = i * Math.PI / 60; put(mIron, cyl(0.018, 0.018, 0.85, 4).translate(7.55 * Math.cos(a), 27.15, 7.55 * Math.sin(a))); }
  put(mVault, new THREE.SphereGeometry(8.6, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1).translate(0, 35.6, 0)); put(mBrass, new THREE.TorusGeometry(1.2, 0.12, 6, 32).rotateX(Math.PI / 2).translate(0, 43.6, 0));
  put(mFresco, new THREE.SphereGeometry(7.26, 40, 12, Math.PI / 2, Math.PI, 0, Math.PI / 2).translate(E, K, 0));
  // organ loft over the west door
  put(mInR, box(4.3, 0.4, 2 * I, -19.15, 6.2, 0)); put(mInW, box(0.25, 1.05, 2 * I, -17.1, 6.92, 0)); put(mBrass, box(0.28, 0.06, 2 * I, -17.1, 7.42, 0));
  for (const s of [-1, 1]) { column(null, -17.3, s * 3.2, 0, 6.0, 0.25); put(mWood, box(1.3, 1.1, 4.6, -20.5, 6.95, s * 4.7));
    for (let j = 0; j < 14; j++) { const h = 1.6 + j * 0.2; put(mPipe, cyl(0.09, 0.09, h, 10).translate(-20.4, 7.5 + h / 2, s * (2.65 + j * 0.31))); put(mCap, box(0.03, 0.12, 0.1, -20.31, 7.7, s * (2.65 + j * 0.31))); } }
  // brass ring chandeliers on long rods, and the national banner under the dome
  const chand = (cu, cy, cv, R, hang) => { put(mIron, cyl(0.025, 0.025, hang - cy, 6).translate(cu, (hang + cy) / 2, cv));
    for (const [r, y] of [[R, cy], [R * 0.55, cy + 0.35], [R * 0.25, cy + 0.7]]) put(mBrass, new THREE.TorusGeometry(r, 0.035, 6, 48).rotateX(Math.PI / 2).translate(cu, y, cv));
    const n = Math.round(R * 12); for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; put(mBrass, box(R * 1.15, 0.022, 0.022).translate(R * 0.575, 0, 0).rotateY(-a).translate(cu, cy + 0.05, cv)); put(mBulb, new THREE.SphereGeometry(0.06, 6, 4).translate(cu + (R + 0.14) * Math.cos(a), cy + 0.1, cv + (R + 0.14) * Math.sin(a))); }
    put(mBrass, new THREE.SphereGeometry(0.25, 12, 8).translate(cu, cy - 0.12, cv)); };
  chand(0, 9.0, 0, 2.4, 43.6); chand(-14.5, 8.0, 0, 1.6, 19.5); chand(13.5, 8.5, 0, 1.6, 19.5);
  put(mBanner, new THREE.PlaneGeometry(2.0, 11).rotateY(Math.PI / 2).translate(1.6, 19.5, -3.2)); put(mBrass, cyl(0.04, 0.04, 2.3, 6).rotateX(Math.PI / 2).translate(1.6, 25.05, -3.2));

  // ---- seats in the wider corners of Nepriklausomybės aikštė ----
  const timber = new THREE.MeshStandardMaterial({ color: 0x906147, roughness: 0.8 });
  grp.userData.seats = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const i of [0, 1, 2]) {
    const u = a * (29 + i * 3.8), v = b * (34 - i * 2.7), [x, z] = sobWorld(u, v), y = H(x, z) - top + 0.12;
    grp.userData.seats.push([x, z]);
    put(mCap, cyl(1.11, 1.03, 0.56, 24).translate(u, y + 0.12, v));
    for (let j = 0; j < 28; j++) put(timber, box(0.24, 0.09, 0.43).translate(0, 0, 1.1).rotateY(j * Math.PI / 14).translate(u, y + 0.435, v));
  }
  for (const [m, parts] of bins) { const o = new THREE.Mesh(mergeGeometries(parts), m); o.castShadow = !quiet.has(m); o.receiveShadow = true; if (m.transparent) o.renderOrder = 2; grp.add(o); }
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; o.userData.glazed = true; });
  grp.rotation.y = -SOB.a; grp.position.set(SOB.x, top, SOB.z); grp.userData.top = top;
  return grp;
}
function placeSoboras() {
  if (!sobGroup) { sobGroup = buildSoboras(); sobGroup.userData.noNoise = true; }
  TGT.add(sobGroup);
  for (const [x, z] of sobGroup.userData.seats) {
    const ring = [];
    for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6; ring.push(x + 1.31 * Math.cos(a), z + 1.31 * Math.sin(a)); }
    const seat = { x0: x - 1.31, x1: x + 1.31, z0: z - 1.31, z1: z + 1.31, r: [ring], ck: CK.key };
    for (let i = Math.floor((x - 1.7) / 40); i <= Math.floor((x + 1.7) / 40); i++) for (let j = Math.floor((z - 1.7) / 40); j <= Math.floor((z + 1.7) / 40); j++) {
      const k = i + ',' + j; if (!colGrid.has(k)) colGrid.set(k, []); colGrid.get(k).push(seat); CK.col.add(k);
    }
  }
}
