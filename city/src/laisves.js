// --- Laisves aleja (Liberty avenue): Savanoriu pr. to the Soboras, 1.26 km ---
// One straight frame: s = metres eastwards along the middle, d = metres from it (+ south). One height laY(s) across the whole width, from wall to wall.
const LA = { x: 1028.2, z: -67.7, ux: .997602, uz: .069215, a: -64, b: 1195, s: 0, d: 0 };
const LA_KNOT = [[-110, 32.4], [-64, 32.42], [0, 32.5], [100, 32.62], [200, 32.55], [300, 32.5], [480, 32.5], [600, 32.25], [735, 31.98], [800, 32.16], [880, 32.42], [1000, 32.78], [1100, 33], [1195, 33.24], [1250, 33.3]];
const LA_Y = (() => { const K = LA_KNOT, n = K.length, m = K.map((p, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }), T = new Float32Array(700); let j = 0; for (let i = 0; i < T.length; i++) { const s = i * 2 - 112; while (j < n - 2 && s > K[j + 1][0]) j++; const [a, p] = K[j], [b, q] = K[j + 1], h = b - a, t = Math.min(1, Math.max(0, (s - a) / h)), t2 = t * t, t3 = t2 * t; T[i] = p * (2 * t3 - 3 * t2 + 1) + h * m[j] * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + h * m[j + 1] * (t3 - t2); } return T; })();
const laY = s => { const q = Math.min(698.99, Math.max(0, (s + 112) / 2)), i = q | 0; return LA_Y[i] + (LA_Y[i + 1] - LA_Y[i]) * (q - i); };
const laXZ = (s, d = 0) => [LA.x + LA.ux * s - LA.uz * d, LA.z + LA.uz * s + LA.ux * d];
const laQ = (x, z) => { const a = x - LA.x, b = z - LA.z, s = a * LA.ux + b * LA.uz, d = b * LA.ux - a * LA.uz; if (s < -150 || s > 1260 || d < -110 || d > 90) return false; LA.s = s; LA.d = d; return true; };
// how far the level paving reaches on each side: behind the house fronts, and further out where a street or a square opens. [from, to, side, reach, kind of paving]
const LA_OPEN = [[126, 141, 1, 26, 'pave'], [188.2, 300, -1, 45.8, 'plaza'], [361.6, 381.4, -1, 24, 'pave'], [471.8, 491.6, -1, 17.5, 'pave'], [472.4, 487.8, 1, 19.5, 'pave'], [722.4, 743, -1, 19.5, 'pave'], [721.8, 741, 1, 19.5, 'pave'], [866.2, 877.6, -1, 40, 'pave'], [979.4, 998.6, -1, 17, 'pave'], [979.4, 999, 1, 19.5, 'pave'], [1174.8, 1198, -1, 34, 'plaza'], [1174.6, 1198, 1, 30, 'plaza']];
// beside the new surface of E. Ozeskienes g. the paving ends at its pavement: [metre of the aleja, how far north]
const ozLa = s => { if (s <= -24.01 || s >= 6.6) return 1e9; const T = [[-24.01, 3.62], [-20.5, 3.66], [-15.5, 3.95], [-11.2, 6.7], [-7.8, 9.2], [.8, 14.9], [6.6, 19.4]]; let i = 1; while (T[i][0] < s) i++; const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (s - a) / (b - a); };
const laW = (s, e) => e < 0 && s > -24.01 && s < 6.6 ? Math.min(ozLa(s) - 1.1, s < 2 ? 14.2 : 17) : laW0(s, e), laW0 = (s, e) => { for (const o of LA_OPEN) if (o[2] === e && s > o[0] && s < o[1]) return o[3]; return e < 0 ? (s < 2 ? 14.2 : s < 36 ? 17 : 19) : 18.6; };
const laEnd = s => s < LA.a ? LA.a - s : s > LA.b ? s - LA.b : 0;
// asphalt of the junction with Savanoriu pr. and E. Ozeskienes g. on the north side of the western end
const laRoad = (s, d) => s < 2 && d < -3.6 && d > -14.4 - (s > -14 ? (s + 14) * .5 : 0) && s < -8 - (d + 3.6) * .85;
function laGrade(x, z, h) {
  if (!laQ(x, z)) return h; const s = LA.s, d = LA.d, e = d < 0 ? -1 : 1, a = Math.abs(d), o = laEnd(s); if (o > 13) return h;
  let W = laW(s, e); if (a > W && a < 64) for (const q of LA_OPEN) if (q[2] === e && a < q[3] && s > q[0] - 9 && s < q[1] + 9) { const g = Math.max(q[0] - s, s - q[1]); W = Math.max(W, a - Math.max(g, 0)); }
  let lo = .24; for (const q of LA_OPEN) if (q[2] === e && s > q[0] - 7 && s < q[1] + 7 && a > q[3] - 8) lo = .07; if (o > 0 || s < LA.a + 8) lo = .07;
  const f = a - W; if (f > 24) return h; const Y = laY(s), g = f < 1.2 ? Y - lo : Y - .05 + (h - Y + .05) * mpStep(1.2, 24, f), w = 1 - mpStep(1, 13, o); return h + (g - h) * w; }
const laZone = (x, z, m = 0) => { if (!laQ(x, z)) return false; const s = LA.s; if (s < LA.a - m || s > LA.b + 3 + m) return false; const e = LA.d < 0 ? -1 : 1, a = Math.abs(LA.d); return a < laW(s, e) + 1.1 + m; };
const LA_ISLE = [[-67, -11, -1.7, 2.9], [6, 127, -5, 4.9], [140.4, 476, -5, 4.9], [488, 723, -5, 4.9], [743, 982, -5, 4.9], [997, 1171, -5, 4.9]];
const LA_FT = { s: 732.8, d: -.2, r: 5.4, h: .62 }; // the fountain
function laSurf(x, z) {
  if (!laQ(x, z)) return null; if (LA.s > 120 && LA.s < 168 && LA.d < -19) for (const f of laFloors) { const y = f(LA.s, LA.d, laY(LA.s)); if (y !== null) return y; } if (!laZone(x, z)) return null; const s = LA.s, Y = laY(s); if (s > LA.b - 3) return Math.max(Y, H(x, z)); for (const f of laFloors) { const y = f(s, LA.d, Y); if (y !== null) return y; } return Y; }
const laFloors = []; // steps and landings of single houses: (s, d, level) => height or null
const laTrim = (data, key) => trimWays(data, key, (x, z, m) => { const p = Math.max(0, (m || 0) - 150); return x > 940 - p && x < 2240 + p && z > -160 - p && z < 90 + p; }, (x, z) => laZone(x, z), null, [940, 2240, -170, 100]);
const laTreeSkip = (x, z) => laZone(x, z, .4), laName = (x, z) => poIn(x, z) && player.feet < laY(LA.s) + 6 ? 'Centrinis paštas' : laZone(x, z, .5) ? LA.d < -21 && LA.s > 188 && LA.s < 300 ? 'Savivaldybės aikštė' : Math.abs(LA.d - LA_FT.d) < 7 && Math.abs(LA.s - LA_FT.s) < 8 ? 'Laisvės alėja · fontanas' : 'Laisvės alėja' : '';
const laLawns = [[197.6, 210, -37.6, -18.6], [277.6, 291.4, -37.6, -18.9]];
const laLawnY = (x, z) => { if (!laZone(x, z)) return null; const s = LA.s, d = LA.d; return laLawns.some(q => s > q[0] && s < q[1] && d > q[2] && d < q[3]) ? laY(s) + .06 : null; };
const laNear = (m = 0) => { let r = false; if (G.x1 < 940 - m || G.x0 > 2240 + m || G.z1 < -170 - m || G.z0 > 100 + m) return r; return true; };
function laPoly(g, a, b, c, d) { const P = [laXZ(a, c), laXZ(b, c), laXZ(b, d), laXZ(a, d)]; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); }
function laLawnCut(g) { if (!laNear()) return; g.fillStyle = '#000'; laPoly(g, LA.a - 1, LA.b + 3, -20.4, 19.8); for (const o of LA_OPEN) o[2] < 0 ? laPoly(g, o[0], o[1], -o[3] - 1, -19) : laPoly(g, o[0], o[1], 18, o[3] + 1); g.fillStyle = '#fff'; for (const q of laLawns) laPoly(g, q[0] + .3, q[1] - .3, q[2] + .3, q[3] - .3); }
function laTile(g) { if (!laNear()) return; g.fillStyle = '#c9cfd8'; laPoly(g, LA.a, LA.b, -13.4, 14.6); for (const o of LA_OPEN) o[2] < 0 ? laPoly(g, o[0], o[1], -o[3], -13) : laPoly(g, o[0], o[1], 14, o[3]); g.fillStyle = '#4f7a45'; for (const [a, b] of LA_ISLE) { laPoly(g, a + 2, b - 2, -4.6, -2); laPoly(g, a + 2, b - 2, 1.6, 4.2); } g.fillStyle = '#3b6f8c'; laPoly(g, LA_FT.s - 4.6, LA_FT.s + 4.6, LA_FT.d - 4.6, LA_FT.d + 4.6); }

// ---------- raw geometry collected by material: positions, normals, texture metres and a colour per corner ----------
const laCol = {}, laC = h => laCol[h] ||= (c => { const l = c.r * .3 + c.g * .59 + c.b * .11, k = .2; return [c.r + (l - c.r) * k, c.g + (l - c.g) * k, c.b + (l - c.b) * k]; })(new THREE.Color(h));
class LaKit {
  constructor() { this.b = new Map(); }
  bin(m) { let b = this.b.get(m); if (!b) this.b.set(m, b = { p: [], n: [], u: [], c: [], i: [] }); return b; }
  poly(m, c, P, n, U) { const b = this.bin(m), k = b.p.length / 3, C = typeof c === 'number' ? laC(c) : c; P.forEach((p, i) => { b.p.push(p[0], p[1], p[2]); b.n.push(n[0], n[1], n[2]); b.u.push(U[i][0], U[i][1]); b.c.push(C[0], C[1], C[2]); }); for (let i = 1; i < P.length - 1; i++) b.i.push(k, k + i, k + i + 1); }
  quad(m, c, A, B, C, D, s = 8, U) { // counter-clockwise from the front; texture in metres / s
    const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = D[0] - A[0], by = D[1] - A[1], bz = D[2] - A[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz); if (l < 1e-9) { const cx = C[0] - A[0], cy = C[1] - A[1], cz = C[2] - A[2]; nx = ay * cz - az * cy; ny = az * cx - ax * cz; nz = ax * cy - ay * cx; l = Math.hypot(nx, ny, nz) || 1; }
    if (!U) { const w = Math.hypot(ax, ay, az) / s, h = Math.hypot(bx, by, bz) / s, o = (A[0] + A[2]) * .37 % 1, v = A[1] / s; U = [[o, v], [o + w, v], [o + w, v + h], [o, v + h]]; } this.poly(m, c, [A, B, C, D], [nx / l, ny / l, nz / l], U); }
  geo(m, c, g, F, s = 0) { // a ready three.js geometry
    if (F) g.applyMatrix4(F); const b = this.bin(m), k = b.p.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, C = typeof c === 'number' ? laC(c) : c; for (let i = 0; i < p.count; i++) { b.p.push(p.getX(i), p.getY(i), p.getZ(i)); b.n.push(n.getX(i), n.getY(i), n.getZ(i)); u && !s ? b.u.push(u.getX(i), u.getY(i)) : b.u.push((p.getX(i) + p.getZ(i)) / (s || 8), p.getY(i) / (s || 8)); b.c.push(C[0], C[1], C[2]); } if (g.index) for (const i of g.index.array) b.i.push(k + i); else for (let i = 0; i < p.count; i++) b.i.push(k + i); g.dispose(); }
  rod(m, c, a, b, r, n = 6, r1 = r) { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(); if (L < 1e-4) return; this.geo(m, c, new THREE.CylinderGeometry(r1, r, L, n, 1).translate(0, L / 2, 0), new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1))); }
  flush(M, to = TGT) { for (const [k, b] of this.b) { if (!b.i.length) continue; const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F('position', b.p, 3); F('normal', b.n, 3); F('uv', b.u, 2); F('color', b.c, 3); g.setIndex(b.i); const m = M[k], q = new THREE.Mesh(g, m); q.castShadow = !m.transparent && !M.flat.has(k) && k !== 'win' && k !== 'seam'; /* these lie in the walls and roofs */ q.receiveShadow = true; q.name = 'la-' + k; to.add(q); } this.b.clear(); }
}
// a wall seen from outside, from its left end a to its right end b: u along it, y up, z out of it
class LaF {
  constructor(K, a, b, y = 0) { this.K = K; this.a = a; this.b = b; this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.tx = (b[0] - a[0]) / this.L; this.tz = (b[1] - a[1]) / this.L; this.y = y; }
  p(u, y, z = 0) { return [this.a[0] + this.tx * u - this.tz * z, this.y + y, this.a[1] + this.tz * u + this.tx * z]; }
  m(u = 0, y = 0, z = 0) { const [X, Y, Z] = this.p(u, y, z); return new THREE.Matrix4().makeBasis(new THREE.Vector3(this.tx, 0, this.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-this.tz, 0, this.tx)).setPosition(X, Y, Z); }
  sub(u0, z0, u1, z1, y = 0) { const A = this.p(u0, 0, z0), B = this.p(u1, 0, z1); return new LaF(this.K, [A[0], A[2]], [B[0], B[2]], this.y + y); }
  q(m, c, u0, y0, u1, y1, z = 0, s = 8, U) { if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return; this.K.quad(m, c, this.p(u0, y0, z), this.p(u1, y0, z), this.p(u1, y1, z), this.p(u0, y1, z), s, U); }
  box(m, c, u0, u1, y0, y1, z0, z1, f = 31, s = 8) { // f: 1 front, 2 left, 4 right, 8 top, 16 underside, 32 back
    const K = this.K, P = (u, y, z) => this.p(u, y, z); if (f & 1) K.quad(m, c, P(u0, y0, z1), P(u1, y0, z1), P(u1, y1, z1), P(u0, y1, z1), s); if (f & 2) K.quad(m, c, P(u0, y0, z0), P(u0, y0, z1), P(u0, y1, z1), P(u0, y1, z0), s); if (f & 4) K.quad(m, c, P(u1, y0, z1), P(u1, y0, z0), P(u1, y1, z0), P(u1, y1, z1), s);
    if (f & 8) K.quad(m, c, P(u0, y1, z1), P(u1, y1, z1), P(u1, y1, z0), P(u0, y1, z0), s); if (f & 16) K.quad(m, c, P(u0, y0, z0), P(u1, y0, z0), P(u1, y0, z1), P(u0, y0, z1), s); if (f & 32) K.quad(m, c, P(u1, y0, z0), P(u0, y0, z0), P(u0, y1, z0), P(u1, y1, z0), s); }
  mould(m, c, u0, u1, Q, cap = 1) { // Q: [out, y] from the foot to the top
    for (let i = 1; i < Q.length; i++) { const [a, p] = Q[i - 1], [b, q] = Q[i]; this.K.quad(m, c, this.p(u0, p, a), this.p(u1, p, a), this.p(u1, q, b), this.p(u0, q, b)); }
    if (cap) for (const [u, k] of [[u0, 1], [u1, -1]]) { const n = [-k * this.tx, 0, -k * this.tz]; for (let i = 1; i < Q.length; i++) { const [a, p] = Q[i - 1], [b, q] = Q[i], P = [this.p(u, p, 0), this.p(u, p, a), this.p(u, q, b), this.p(u, q, 0)]; this.K.poly(m, c, k > 0 ? P : P.reverse(), n, [[0, 0], [.1, 0], [.1, .1], [0, .1]]); } } }
  fan(m, c, P, z = 0, U) { this.K.poly(m, c, P.map(([u, y]) => this.p(u, y, z)), [-this.tz, 0, this.tx], U || P.map(([u, y]) => [u / 8, y / 8])); } // convex, counter-clockwise
  text(t, u, y, h, z = .06, col = 0xffffff, w) { const L = laSigns[t]; if (!L) return; const W = w || h * L[4], [a, b, c, d] = L; this.q('sign', col, u - W / 2, y - h / 2, u + W / 2, y + h / 2, z, 1, [[a, b], [c, b], [c, d], [a, d]]); }
}
const laSigns = {};
