// --- Savanoriu pr. and Taikos pr.: each avenue one KovoNet, from its asphalt to the first metres of every side street ---
// Lines, lanes, crossings, lamp posts: prospektai.json (tools/make_prospektai.js, OpenStreetMap). The junctions with Kovo 11-osios g. and Draugystes ziedas stay in kovo_net.js; both sides run out to the same old level there.
// Level: the town's ground along the axis, freed of single bumps and evened out over some 100 m; one height across the whole street. Side streets run out to their own old level.
const PR_ = __PROSPEKTAI__;
class ProspektNet extends KovoNet {
  constructor(key, title, tag) {
    const D = PR_[key]; for (const w of D.walk) { w.b_ = w.b; delete w.b; } KN_[key] = D; super(key, { title, tag, K: 7, names: Object.fromEntries(D.road.filter(r => !r.main && r.name).map(r => [r.k, r.name])) });
    const A = D.axis, n = A.length / 2; this.ax = new Float64Array(n); this.az = new Float64Array(n); for (let i = 0; i < n; i++) { this.ax[i] = A[i * 2] / 100; this.az[i] = A[i * 2 + 1] / 100; }
    this.occ = new Set(); for (const l of [...this.road, ...this.walk]) for (let i = 0; i < l.m; i += 3) { const a = Math.floor(l.X[i] / 48), b = Math.floor(l.Z[i] / 48); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) this.occ.add((a + u) * 4096 + b + v); }
    this.P = D.lamps.map(([x, z, tx, tz, e]) => ({ x: x / 100, z: z / 100, tx, tz, e })); this.LP = { 1: [], [-1]: [] }; this.P.forEach((p, i) => this.LP[p.e].push(i)); this.cell = new Map();
    this.T = { d: 0, s: 0, out: 0, xz: (i, d = 0) => { const p = this.P[i]; return [p.x - p.tz * d, p.z + p.tx * d]; } }; this.base = (x, z) => this.along(x, z);
    this.way = { T: { xz: (s, d) => { const i = clamp(s / 10 | 0, 0, n - 2), t = s / 10 - i, dx = this.ax[i + 1] - this.ax[i], dz = this.az[i + 1] - this.az[i], l = Math.hypot(dx, dz); return [this.ax[i] + dx * t - dz / l * d, this.az[i] + dz * t + dx / l * d]; } }, y: s => this.level0()[clamp(Math.round(s / 10), 0, n - 1)] };
  }
  get oo() { return -.95; } // for avLamps: a post is its own place (`o` is the net's cell)
  y(x, z) { return z === undefined ? this.along(this.P[x].x, this.P[x].z) : super.y(x, z); }
  find(x, z) { return this.occ.has(Math.floor(x / 48) * 4096 + Math.floor(z / 48)) ? super.find(x, z) : null; }
  tile(i, j) { return this.occ.has(Math.floor((i * 16 + 8) / 48) * 4096 + Math.floor((j * 16 + 8) / 48)) ? super.tile(i, j) : null; }
  level0() { // heights every 10 m
    if (this.Y0) return this.Y0; const n = this.ax.length, R = new Float64Array(n), was = knBusy; knBusy = true; try { for (let i = 0; i < n; i++) R[i] = roadCentreY(this.ax[i], this.az[i]); } finally { knBusy = was; }
    const M = R.map((_, i) => { const q = []; for (let k = -3; k <= 3; k++) q.push(R[clamp(i + k, 0, n - 1)]); return q.sort((a, b) => a - b)[3]; });
    return this.Y0 = M.map((_, i) => { let v = 0, w = 0; const m = Math.min(12, i, n - 1 - i); for (let k = -m; k <= m; k++) { const g = Math.exp(-k * k / 40); v += g * M[i + k]; w += g; } return v / w; }); }
  along(x, z) { const Y = this.level0(), n = Y.length, id = Math.floor(x / 16) * 4096 + Math.floor(z / 16); let c = this.cell.get(id); if (c === undefined) { const u = Math.floor(x / 16) * 16 + 8, v = Math.floor(z / 16) * 16 + 8; let m = 1e18; for (let i = 0; i < n; i++) { const d = (this.ax[i] - u) ** 2 + (this.az[i] - v) ** 2; if (d < m) { m = d; c = i; } } this.cell.set(id, c); }
    let m = 1e18, y = Y[c]; for (let i = Math.max(0, c - 4), e = Math.min(n - 1, c + 4); i < e; i++) { const dx = this.ax[i + 1] - this.ax[i], dz = this.az[i + 1] - this.az[i], t = clamp(((x - this.ax[i]) * dx + (z - this.az[i]) * dz) / (dx * dx + dz * dz), 0, 1), d = (x - this.ax[i] - dx * t) ** 2 + (z - this.az[i] - dz * t) ** 2; if (d < m) { m = d; y = Y[i] + (Y[i + 1] - Y[i]) * t; } } return y; }
  inMain(x, z) { return this.road.some(r => r.main && r.X.some((v, i) => Math.abs(v - x) < 14 && Math.abs(r.Z[i] - z) < 14) && r.near(x, z) < .4); }
  extra({ K, M, pen, dash, sign, N }) {
    const by = l => { for (let i = 0; i < l.m; i += 4) if (l.X[i] > G.x0 - 60 && l.X[i] < G.x1 + 60 && l.Z[i] > G.z0 - 60 && l.Z[i] < G.z1 + 60) return true; return false; }, c = v => () => v;
    for (const l of N.road) { if (!by(l)) continue; const p = pen(l);
      if (l.main && l.two) for (const [a, b, n] of l.n) { const e = Math.min(b, l.L), up = Math.ceil(n / 2), w = s => (2 * l.half(s) - .5) / n, mid = s => (up - n / 2) * w(s) * -1; if (n < 3) { dash(l, a, e, c(0), 4, 0); continue; } for (const v of [-.14, .14]) dash(l, a, e, s => mid(s) + v, 4, 0); for (let i = 1; i < up; i++) dash(l, a, e, s => mid(s) + i * w(s), 3, 5); for (let i = 1; i < n - up; i++) dash(l, a, e, s => mid(s) - i * w(s), 3, 5); }
      if (!l.main && l.two && !l.svc && l.L > 14) for (let s = 0; s < l.L - 2; s += 4) if (p.A.here(s) && !N.inMain(...l.xz(s)) && !N.inMain(...l.xz(s + 2))) p.solid(s, s + 2, c(0));
      if (l.main && l.wire) for (const e of l.two ? [1, -1] : [1]) for (let s = 0; s < l.L - 1; s += 18) { const t = Math.min(l.L, s + 18), q = l.xz((s + t) / 2); if (!inChunk(...q)) continue; for (const v of [1.9, 2.5]) { const a = l.xz(s, e * (l.half(s) - v)), b = l.xz(t, e * (l.half(t) - v)); K.rod(M.wire || avMats().wire, [a[0], N.along(...a) + 6.1, a[1]], [b[0], N.along(...b) + 6.1, b[1]], .014, 4); } }
      if (l.main) for (let s = 60; s < l.L - 20; s += 420) sign(N.side(l, s, 1), [kvN(M, N.tag, 1.7)], 2); }
    for (const x of N.cross) { const l = N.by[x.r]; if (!x.sig || !l.main || !by(l)) continue; const h = l.half(x.u), dirs = l.two ? [1, -1] : [1]; for (const e of dirs) { const s = x.u - e * 4; if (s < 1 || s > l.L - 1) continue; const p = pen(l); if (N.over(l, ...l.xz(s, e * h / 2))) continue; p.stop(s, l.two && e > 0 ? .3 : -h + .2, l.two && e < 0 ? -.3 : h - .2); const o = N.side(l, s, e, e, .85); if (o.here()) avLight(o, K, M, 0, 0, 1, Math.min(6.4, h - 1)); } }
    for (const p of N.P) if (inChunk(p.x, p.z)) { const y = N.top(p.x, p.z) - .29; avPost({ o: () => -.95, y: () => y, frame: (s, d, Y) => new THREE.Matrix4().makeBasis(new THREE.Vector3(p.tx, 0, p.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-p.tz, 0, p.tx)).setPosition(p.x, Y, p.z), T: { xz: () => [p.x, p.z] }, LP: { 1: [], [-1]: [] }, lamps: {} }, K, { ...avMats(), ...M }, 0, p.e, true); }
  }
}
KVN.svp = new ProspektNet('svp', 'Savanorių pr.', 'SAVANORIŲ PR.'); KVN.tkp = new ProspektNet('tkp', 'Taikos pr.', 'TAIKOS PR.'); AVS.push(KVN.svp, KVN.tkp);
Object.assign(AV_VIEW, { savanoriu: [KVN.svp.way, 1500, 4, 0, 1620, 0, 2], 'savanoriu-vidurys': [KVN.svp.way, 3300, 4, 0, 3420, 0, 2], 'savanoriu-virsus': [KVN.svp.way, 6200, 4, 0, 6320, 0, 2], 'savanoriu-air': [KVN.svp.way, 2900, -30, 45, 3060, 0, 0], taikos: [KVN.tkp.way, 1200, 4, 0, 1320, 0, 2], 'taikos-rytai': [KVN.tkp.way, 4200, 4, 0, 4320, 0, 2], 'taikos-air': [KVN.tkp.way, 3300, -30, 45, 3460, 0, 0] });
if (window.__W) window.__pr = { KVN, PR_, H, Hraw, groundAt };
