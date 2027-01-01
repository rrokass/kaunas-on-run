// ---------- ordinary houses that differ from each other ----------
// The map gives the plan, the height and "pitched or flat". Everything else here (kind of roof and its material, wall, door, dormers, chimney, balcony, curtains) is chosen from the
// place of the house, so it is invented, but it is the same on every visit and the same at every level of detail. Nothing here needs more draw commands than one or two per block.
const VAR_ON = new URLSearchParams(location.search).get('vary') !== '0'; // ?vary=0 brings the old houses back, to compare
const vary = (x, z, i) => ih(Math.round(x), Math.round(z), 900 + i), varPick = (a, q) => a[Math.min(a.length - 1, q * a.length | 0)];
const WOODEN = /^(Žaliakalnis|Šančiai|Vilijampolė|Panemunė|Aleksotas)$/, OLDTOWN = (d, x) => d === 'Centras' && x < 800;
const ROOFS = {
  tile: [0xb4644a, 0xa65c46, 0x9c5140, 0xbd7557, 0x925444, 0x75605a, 0x6c6f74, 0x85705f],
  seam: [0x8a423a, 0x6b4a40, 0x5a6066, 0x7d858a, 0x9aa2a7, 0x58705f, 0x8a6450, 0xa9574a],
  slate: [0xa3a4a0, 0x949692, 0xb0aea6, 0x8c8a84, 0x9c9084],
};
const WALLS = {
  timber: [0xd9bd80, 0xa3b396, 0xb0917a, 0xa9bac3, 0xc9c2b1, 0xb98275, 0xe8dfc8, 0x978573, 0xd3ab84, 0xb9c4b4, 0xdcd6c6, 0x9a9a92],
  silicate: [0xf4f1ea, 0xece3cf, 0xe8dab4, 0xe2e1dd, 0xefe6da],
  plaster: [0xf2ece0, 0xf0e2c4, 0xe6d0b0, 0xe0e0dc, 0xd8d3c8, 0xc9ccca, 0xe6d9ae, 0xd8e0d0, 0xe6c6bd, 0xb9b4aa, 0xe8c49a, 0xf6f4ee, 0xcbb79a, 0xa9b0b2],
};
function houseStyle(base, type, x, z, h, pitched) {
  if (!VAR_ON || type !== 1 || base !== 'plaster' || zmHouse(x, z)) return base;
  const d = districtAt(x, z), q = vary(x, z, 1);
  if (OLDTOWN(d, x)) return q < .1 ? 'brick' : base; if (d === 'Centras') return q < .14 ? 'brick' : base;
  if (h > 9.5 || !pitched) return q < .2 ? 'silicate' : q < .28 ? 'brick' : base;
  return WOODEN.test(d) ? q < .42 ? 'timber' : q < .56 ? 'silicate' : q < .64 ? 'brick' : base : q < .1 ? 'timber' : q < .34 ? 'silicate' : q < .47 ? 'brick' : base;
}
// the painted windows stand on storeys of 3.1 m: a wall that would end in the middle of a row ends under or over it
function houseTop(top, g, gm, style, mh) {
  const s = bayLayout[style]; if (!VAR_ON || mh || !s || style === 'glass' || style === 'concrete' || top - g > 40) return top; const k = 3.1 / 128, lo = (128 - s[1] - s[3] - 12) * k, hi = (128 - s[1] + 9) * k, n = Math.floor((top - g) / 3.1), r = top - g - n * 3.1; if (r <= lo || r >= hi) return top;
  const a = g + n * 3.1 + lo, b = g + n * 3.1 + Math.min(hi, 3.1); return n > 0 && r - lo < hi - r && a > gm + 2.4 ? a : b;
}
const housePal = (style, pal, x, z) => !VAR_ON ? pal : style === 'plaster' && !(districtAt(x, z) === 'Centras') ? WALLS.plaster : WALLS[style] || pal;
// blocks of flats: the end walls of the renovated ones carry a colour
function wallTone(style, x, z, L, C, t) { if (!VAR_ON || style !== 'panel' || L > 19 || L < 8 || vary(x, z, 2) > .42) return C; return t.setHex(varPick([0xd98a52, 0x7fa6b8, 0xb5c07a, 0xc9665a, 0xe0c069, 0x8d9a9f], vary(x, z, 3))); }
// ---- plans: a house with right angles is cut into rectangles, each gets its own roof, the lower one runs under the ridge of the higher one ----
function roofRects(o) {
  const P = [], n = o.length / 2; for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, ux = o[2 * i] - o[2 * a], uz = o[2 * i + 1] - o[2 * a + 1], vx = o[2 * b] - o[2 * i], vz = o[2 * b + 1] - o[2 * i + 1], c = ux * vz - uz * vx; if (Math.abs(c) > .07 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) P.push([o[2 * i], o[2 * i + 1]]); }
  const m = P.length, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); if (m < 4 || m > 14) return null;
  if (m === 4) {
    const s = P.map((p, i) => { const q = P[(i + 1) % 4], r = P[(i + 2) % 4]; return Math.sign((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])); }); if (Math.abs(s[0] + s[1] + s[2] + s[3]) < 4) return null;
    if (D(P[0], P[1]) + D(P[2], P[3]) < D(P[1], P[2]) + D(P[3], P[0])) P.push(P.shift()); const L = (D(P[0], P[1]) + D(P[2], P[3])) / 2, W = (D(P[1], P[2]) + D(P[3], P[0])) / 2; return W < 1.4 ? null : [{ c: P, L, W, e: [1, 1] }];
  }
  if (m % 2) return null; let b = 0, ax = 1, az = 0; P.forEach((p, i) => { const q = P[(i + 1) % m], l = D(p, q); if (l > b) { b = l; ax = (q[0] - p[0]) / l; az = (q[1] - p[1]) / l; } });
  const Q = P.map(([x, z]) => [x * ax + z * az, -x * az + z * ax]), US = [], VS = []; for (let i = 0; i < m; i++) { const p = Q[i], q = Q[(i + 1) % m], du = Math.abs(q[0] - p[0]), dv = Math.abs(q[1] - p[1]); if (Math.min(du, dv) > .7 || Math.min(du, dv) > .25 * Math.max(du, dv)) return null; du > dv ? VS.push((p[1] + q[1]) / 2) : US.push((p[0] + q[0]) / 2); }
  const line = a => { a.sort((x, y) => x - y); const r = []; for (const v of a) if (!r.length || v - r.at(-1) > .6) r.push(v); return r; }, us = line(US), vs = line(VS), nu = us.length - 1, nv = vs.length - 1, ring = [Q.flat()], on = []; if (nu < 1 || nv < 1) return null;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) on.push(inRings(ring, (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2));
  const all = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (let I = i; I < nu; I++) for (let J = j; J < nv; J++) { let ok = true; for (let a = i; ok && a <= I; a++) for (let b = j; b <= J; b++) if (!on[b * nu + a]) { ok = false; break; } if (ok) all.push([i, j, I + 1, J + 1, (us[I + 1] - us[i]) * (vs[J + 1] - vs[j])]); }
  const left = on.slice(), R = []; for (;;) { let best = null, bs = 0; for (const r of all) { let c = 0; for (let a = r[0]; a < r[2]; a++) for (let b = r[1]; b < r[3]; b++) if (left[b * nu + a]) c += (us[a + 1] - us[a]) * (vs[b + 1] - vs[b]); if (c > 0 && c * 1e3 + r[4] > bs) { bs = c * 1e3 + r[4]; best = r; } } if (!best) break; if (R.length > 5) return null; for (let a = best[0]; a < best[2]; a++) for (let b = best[1]; b < best[3]; b++) left[b * nu + a] = false; R.push({ u0: us[best[0]], u1: us[best[2]], v0: vs[best[1]], v1: vs[best[3]] }); }
  for (const r of R) { r.along = r.u1 - r.u0 >= r.v1 - r.v0; r.W = Math.min(r.u1 - r.u0, r.v1 - r.v0); } R.sort((a, b) => b.W - a.W);
  const out = []; R.forEach((r, k) => { let [s, t] = r.along ? [r.u0, r.u1] : [r.v0, r.v1]; const s0 = s, t0 = t, e = [1, 1], w = r.along ? [r.v0, r.v1] : [r.u0, r.u1];
    for (const q of R.slice(0, k)) { const [a, b] = r.along ? [q.u0, q.u1] : [q.v0, q.v1], [c, d] = r.along ? [q.v0, q.v1] : [q.u0, q.u1], m = (a + b) / 2; if (w[0] < c - .1 || w[1] > d + .1) continue; if (s0 > a - .1 && s0 < b && m > s) { s = m; e[0] = 0; } if (t0 > a && t0 < b + .1 && m < t) { t = m; e[1] = 0; } }
    if (t - s < .3) return; const X = (u, v) => [u * ax - v * az, u * az + v * ax], c = r.along ? [X(s, w[0]), X(t, w[0]), X(t, w[1]), X(s, w[1])] : [X(w[0], s), X(w[0], t), X(w[1], t), X(w[1], s)]; out.push({ c, L: t - s, W: r.W, e }); });
  return out;
}
const _vn = [0, 0, 0];
function roofFace(acc, P, out, col, sc) { // a flat face of three or more points; out: a direction on its outer side; the tiles run up the slope
  const [A, B, C] = P, ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = C[0] - A[0], by = C[1] - A[1], bz = C[2] - A[2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z); if (l < 1e-6) return; x /= l; y /= l; z /= l;
  if (x * out[0] + y * out[1] + z * out[2] < 0) { x = -x; y = -y; z = -z; P = P.slice().reverse(); }
  let tx = z, tz = -x; const h = Math.hypot(tx, tz); if (h > 1e-3) { tx /= h; tz /= h; } else { tx = 1; tz = 0; } const wx = y * tz, wy = z * tx - x * tz, wz = -y * tx, up = wy < 0 ? -1 : 1, uv = p => [(p[0] * tx + p[2] * tz) / sc, up * (p[0] * wx + p[1] * wy + p[2] * wz) / sc], U = P.map(uv);
  for (let i = 1; i < P.length - 1; i++) for (const k of [0, i, i + 1]) acc.v(P[k][0], P[k][1], P[k][2], x, y, z, U[k][0], U[k][1], col);
}
function roofLook(x, z, type, ar) {
  const d = districtAt(x, z), old = OLDTOWN(d, x), q = i => vary(x, z, i), a = q(4), k = q(5); let mat, shape;
  if (old) { mat = a < .74 ? 'tile' : 'seam'; shape = k < .62 ? 'gable' : k < .7 ? 'half' : k < .84 ? 'hip' : 'mansard'; }
  else if (d === 'Centras') { mat = a < .42 ? 'tile' : 'seam'; shape = k < .34 ? 'gable' : k < .84 ? 'hip' : 'mansard'; }
  else if (WOODEN.test(d)) { mat = a < .5 ? 'tile' : a < .74 ? 'slate' : 'seam'; shape = k < .66 ? 'gable' : k < .82 ? 'half' : 'hip'; }
  else { mat = a < .68 ? 'tile' : a < .84 ? 'slate' : 'seam'; shape = k < .56 ? 'gable' : k < .68 ? 'half' : 'hip'; }
  const reds = old && mat === 'tile', pal = reds ? ROOFS.tile.slice(0, 5) : ROOFS[mat]; if (ar > 700 && shape !== 'hip') shape = k < .5 ? 'gable' : 'hip';
  return { mat, shape, col: varPick(pal, q(6)), slope: (shape === 'hip' ? .52 : .66) + .3 * q(7), old, d, wood: WOODEN.test(d), q };
}
const VC = { r: new THREE.Color(), t: new THREE.Color(), g: new THREE.Color(), w: new THREE.Color(), p: new THREE.Color(0x1a2229), s: new THREE.Color(0x101a33), e: new THREE.Color() };
// the whole roof of one house; false: the plan is too crooked, the simple roof is used
function houseRoof(T0, o, top, type, ar, style, wallCol, x, z, given) {
  if (!VAR_ON) return false; const R = roofRects(o); if (!R || !R.length) return false; const K = roofLook(x, z, type, ar), q = K.q, full = !LITE, acc = K.mat === 'tile' ? T0.tiles : T0.seam, sc = K.mat === 'tile' ? 4 : K.mat === 'seam' ? 4 : 1.5;
  const Wm = Math.max(...R.map(r => r.W)), sl = Math.min(K.slope, 7 / (Wm / 2)), ov = Wm < 4 ? .22 : .45, col = VC.r.setHex(given || K.col), edge = VC.e.setHex(varPick([0xe8e4da, 0x4f4036, 0xd8d2c4, 0x3c3f42, 0x8a6a4c], q(8))); if (K.shape === 'mansard' && (R.length > 1 || Wm < 7 || Wm > 18)) K.shape = 'hip';
  const boards = style !== 'timber' && q(9) < (K.old ? .08 : .4), gw = style === 'brick' ? VC.g.setHex(0x8f5745) : boards ? VC.g.setHex(varPick([0x7a5138, 0x5b4334, 0xa87b4c, 0x8d8b84, 0xd8cba8], q(10))) : VC.g.copy(wallCol), gacc = boards || style === 'timber' ? T0.seam : T0.trim;
  R.forEach((r, ri) => {
    const [a, b, c, d] = r.c, { L, W, e } = r, P = (u, v, y) => { const s = u / L, t = v / W, x0 = a[0] + (b[0] - a[0]) * s, z0 = a[1] + (b[1] - a[1]) * s, x1 = d[0] + (c[0] - d[0]) * s, z1 = d[1] + (c[1] - d[1]) * s; return [x0 + (x1 - x0) * t, top + y, z0 + (z1 - z0) * t]; };
    const ux = (b[0] - a[0] + c[0] - d[0]) / 2 / L, uz = (b[1] - a[1] + c[1] - d[1]) / 2 / L, vx = (d[0] - a[0] + c[0] - b[0]) / 2 / W, vz = (d[1] - a[1] + c[1] - b[1]) / 2 / W, h = W / 2 * sl, UP = [0, 1, 0], DN = [0, -1, 0], face = (pts, out = UP, k = acc, cl = col, s = sc) => roofFace(k, pts.map(p => P(...p)), out, cl, s);
    let shape = K.shape; if (shape !== 'gable' && shape !== 'mansard' && L < W * 1.04 && e[0] + e[1] === 2) shape = 'hip'; const fv = (v, side) => side ? W - v : v, side = [[-vx, 0, -vz], [vx, 0, vz]], end = [[-ux, 0, -uz], [ux, 0, uz]];
    const E = .16, eaves = (u0, u1, vE, yE) => { for (const s of [0, 1]) { face([[u0, fv(vE, s), yE], [u1, fv(vE, s), yE], [u1, fv(vE, s), yE - E], [u0, fv(vE, s), yE - E]], side[s], T0.trim, edge); face([[u0, fv(vE, s), yE - E], [u1, fv(vE, s), yE - E], [u1, fv(0, s), yE - E], [u0, fv(0, s), yE - E]], DN, T0.trim, edge); } };
    const ends = (uE, yE) => { for (const s of [0, 1]) if (e[s]) { const u = s ? L + uE : -uE, w = s ? L : 0; face([[u, -ov, yE], [u, W + ov, yE], [u, W + ov, yE - E], [u, -ov, yE - E]], end[s], T0.trim, edge); face([[u, -ov, yE - E], [u, W + ov, yE - E], [w, W + ov, yE - E], [w, -ov, yE - E]], DN, T0.trim, edge); } };
    if (shape === 'mansard') {
      const m = 1.05, y = 2.1, k = Math.min((W / 2 - m), (L / 2 - m)), g = y + k * .42, o1 = .3; for (const s of [0, 1]) { face([[-o1, fv(-o1, s), -.1], [L + o1, fv(-o1, s), -.1], [L - m, fv(m, s), y], [m, fv(m, s), y]], side[s]); face([[m, fv(m, s), y], [L - m, fv(m, s), y], [L - m - k, W / 2, g], [m + k, W / 2, g]]); const u = s ? L : 0, j = s ? -1 : 1; face([[u - j * o1, -o1, -.1], [u - j * o1, W + o1, -.1], [u + j * m, W - m, y], [u + j * m, m, y]], end[s]); face([[u + j * m, m, y], [u + j * m, W - m, y], [u + j * (m + k), W / 2, g]]); }
      if (full) { eaves(-o1, L + o1, -o1, -.1); mansardWindows(T0, P, L, W, m, y, side, [ux, uz], q, edge); chimney(P, L, W, g, sl, [ux, uz], q); } return;
    }
    const y0 = -ov * sl, hip = shape === 'hip', hh = shape === 'half' ? h * .56 : h, vh = hh / sl, kh = hip ? Math.min(W / 2, L / (e[0] + e[1] || 1)) : shape === 'half' ? (h - hh) / (sl * 1.25) : 0, oe = hip ? ov * kh / (W / 2) : ov;
    const U0 = e[0] ? -oe : 0, U1 = e[1] ? L + oe : L, r0 = e[0] ? hip ? kh : shape === 'half' ? kh - ov : -ov : 0, r1 = e[1] ? hip ? L - kh : shape === 'half' ? L - kh + ov : L + ov : L;
    for (const s of [0, 1]) { const p = [[U0, fv(-ov, s), y0], [U1, fv(-ov, s), y0]]; if (shape === 'half' && e[1]) p.push([U1, fv(vh, s), hh]); p.push([r1, W / 2, h]); if (r1 - r0 > .01) p.push([r0, W / 2, h]); if (shape === 'half' && e[0]) p.push([U0, fv(vh, s), hh]); face(p); }
    for (const s of [0, 1]) if (e[s]) { const w = s ? L : 0, u = s ? U1 : U0, rr = s ? r1 : r0; if (hip) { face([[u, -ov, y0], [u, W + ov, y0], [rr, W / 2, h]]); continue; }
      if (shape === 'half') face([[u, vh, hh], [u, W - vh, hh], [rr, W / 2, h]]);
      const y2 = hh + ov * (h - hh) / (kh || 1), v2 = y2 / sl; face(shape === 'half' ? [[w, 0, 0], [w, W, 0], [w, W - v2, y2], [w, v2, y2]] : [[w, 0, 0], [w, W, 0], [w, W / 2, h]], end[s], gacc, gw, .9);
      if (full) { if (shape === 'half') { face([[u, vh, hh], [u, W - vh, hh], [u, W - vh, hh - .2], [u, vh, hh - .2]], end[s], T0.trim, edge); face([[u, vh, hh - .2], [u, W - vh, hh - .2], [w, W - vh, hh - .2], [w, vh, hh - .2]], DN, T0.trim, edge); } for (const t of [0, 1]) { face([[u, fv(-ov, t), y0], [u, fv(vh, t), hh], [u, fv(vh, t), hh - .2], [u, fv(-ov, t), y0 - .2]], end[s], T0.trim, edge); face([[u, fv(-ov, t), y0 - .2], [u, fv(vh, t), hh - .2], [w, fv(vh, t), hh - .2], [w, fv(-ov, t), y0 - .2]], DN, T0.trim, edge); }
        } if (CK.level < 3 && h > 2 && W > 4.6) { const two = W > 9.5 && hh > 2.6, ww = two ? .9 : 1, wh = Math.min(1.25, hh * .42); for (const t of two ? [-.95, .95] : [0]) houseWindow(T0, P(w, W / 2 + t, Math.max(.35, hh * .2)), [end[s][0], end[s][2]], ww, wh, edge, q(11) + t * .1); } }
    if (!full) return; eaves(U0, U1, -ov, y0); if (hip) ends(oe, y0);
    if (ri === 0) { chimney(P, L, W, h, sl, [ux, uz], q); roofExtras(T0, P, L, W, h, sl, side, [ux, uz], r0, r1, K, acc, col, edge, sc, wallCol); }
  });
  return true;
}
// a window outside the grid of the wall: a dark pane that is seen from afar, the room and the frame come near by
function houseWindow(T0, p, n, w, h, col, seed) {
  const t = [n[1], -n[0]], X = (u, y, v) => [p[0] + t[0] * u + n[0] * v, p[1] + y, p[2] + t[1] * u + n[1] * v], N = [n[0], 0, n[1]], q = (u0, u1, y0, y1, v, acc, c) => roofFace(acc, [X(u0, y0, v), X(u1, y0, v), X(u1, y1, v), X(u0, y1, v)], N, c, 1);
  q(-w / 2 - .09, w / 2 + .09, -.09, h + .09, .03, T0.trim, VC.w.setHex(0xe9e5dc)); q(-w / 2, w / 2, 0, h, .05, T0.pane, VC.p);
  if (LITE || !(quality.rooms || quality.frames)) return; const cells = CK.archCells ||= new Map(), a = Math.floor(p[0] / 48), b = Math.floor(p[2] / 48), key = a + ',' + b; if (!cells.has(key)) cells.set(key, { x: a * 48 + 24, z: b * 48 + 24, r: 34, walls: [] }); cells.get(key).walls.push({ win: true, x: p[0], g: p[1], z: p[2], tx: t[0], tz: t[1], nx: n[0], nz: n[1], w, h, r: (seed % 1 + 1) % 1 });
}
function winBay(w, batch, rooms) { // called from detailBay
  const { pos } = detailFrame(w.x, w.g, w.z, w.tx, w.tz, w.nx, w.nz), A = Math.atan2(-w.tz, w.tx), B = (u, y, v, a, b, d) => batch.box(...pos(u, y, v), a, b, d, A, 0xeeeae1); if (quality.rooms) rooms.add(pos, 0, 0, w.w, w.h, w.nx, w.nz, -1, w.r > .5 ? 1 : 0, w.r, .07);
  B(0, w.h / 2, .09, .05, w.h, .06); B(0, w.h * .62, .088, w.w, .045, .055); for (const s of [-1, 1]) B(s * (w.w / 2 + .03), w.h / 2, .07, .08, w.h + .14, .13); B(0, w.h + .04, .07, w.w + .14, .08, .13); B(0, -.06, .1, w.w + .24, .07, .22);
}
function chimney(P, L, W, h, sl, t, q) {
  const A = Math.atan2(-t[1], t[0]), B = (p, y, a, b, d, c) => CK.detail.box(p[0], p[1] + y, p[2], a, b, d, A, c), n = L > 15 ? 2 : q(12) < .9 ? 1 : 0;
  for (let i = 0; i < n; i++) { const u = L * (n > 1 ? .28 + .44 * i : .28 + .44 * q(13)), off = .55 * (q(14) - .5) * W * .5, p = P(u, W / 2 + off, h - Math.abs(off) * sl), k = q(15), w = k < .5 ? .5 : .66, top = Math.abs(off) * sl + .75; B(p, top / 2 - .25, w + .12, top + .5, .5, k < .55 ? 0x86503f : k < .8 ? 0xcfc8ba : 0x4b4e50); B(p, top + .02, w + .26, .1, .64, k < .8 ? 0x77706a : 0x3a3d3f); if (k > .3) B(p, top + .32, w + .2, .05, .58, 0x45484a); for (const s of [-1, 1]) if (k > .3) B([p[0] + t[0] * s * w * .4, p[1], p[2] + t[1] * s * w * .4], top + .18, .06, .25, .4, 0x55585a); }
  if (q(16) > .8) { const p = P(L * .5, W / 2, h); B(p, .9, .045, 1.8, .045, 0x6a6e70); for (let i = 0; i < 4; i++) B(p, 1.1 + i * .18, .03, .03, .9 - i * .14, 0x6a6e70); }
}
function roofExtras(T0, P, L, W, h, sl, side, t, r0, r1, K, acc, col, edge, sc, wallCol) {
  const q = K.q, k = q(17), yAt = v => v * sl, u0 = Math.max(r0, 1), u1 = Math.min(r1, L - 1), span = u1 - u0, N = [0, 1, 0]; if (h < 2.3 || span < 2.4) return;
  const quad = (A, out, c, pts, s = 1) => roofFace(A, pts, out, c, s), fv = (v, s) => s ? W - v : v;
  const flat = (A, c, s, u, v, a, b, lift) => { const l = Math.hypot(1, sl), X = (i, j) => P(u + i * a / 2, fv(v + j * b / 2 / l - lift * sl / l, s), yAt(v + j * b / 2 / l) + lift / l); quad(A, N, c, [X(-1, -1), X(1, -1), X(1, 1), X(-1, 1)]); }; // a plate lying on the slope
  if (k < .26) { // dormers
    const both = q(18) < .45, n = Math.max(1, Math.min(3, Math.floor(span / 3.6))), v0 = W * .13, y0 = yAt(v0), H1 = 1.3, gab = q(19) < .6, H2 = gab ? .55 : .3; if (y0 + H1 + H2 > h - .12) return;
    for (const s of both ? [0, 1] : [q(20) < .5 ? 0 : 1]) for (let i = 0; i < n; i++) { const u = u0 + span * (i + .5) / n, w = .78, X = (a, v, y) => P(u + a, fv(v, s), y), F = side[s], back = y => y / sl, e = .16;
      quad(T0.trim, F, wallCol, [X(-w, v0, y0), X(w, v0, y0), X(w, v0, y0 + H1), ...(gab ? [X(0, v0, y0 + H1 + H2)] : []), X(-w, v0, y0 + H1)]); for (const j of [-1, 1]) quad(T0.trim, [t[0] * j, 0, t[1] * j], wallCol, [X(j * w, v0, y0), X(j * w, v0, y0 + H1), X(j * w, back(y0 + H1), y0 + H1)]);
      if (gab) for (const j of [-1, 1]) { const f = H2 / w, ya = y0 + H1 - e * f, yr = y0 + H1 + H2; quad(acc, N, col, [X(j * (w + e), v0 - .2, ya + .03), X(0, v0 - .2, yr + .03), X(0, back(yr), yr + .03), X(j * (w + e), back(ya), ya + .03)], sc); quad(T0.trim, F, edge, [X(j * (w + e), v0 - .2, ya + .03), X(0, v0 - .2, yr + .03), X(0, v0 - .2, yr - .1), X(j * (w + e), v0 - .2, ya - .1)]); }
      else { const ya = y0 + H1 + .04, yb = ya + H2; quad(acc, N, col, [X(-w - e, v0 - .25, ya), X(w + e, v0 - .25, ya), X(w + e, back(yb), yb), X(-w - e, back(yb), yb)], sc); quad(T0.trim, F, edge, [X(-w - e, v0 - .25, ya), X(w + e, v0 - .25, ya), X(w + e, v0 - .25, ya - .13), X(-w - e, v0 - .25, ya - .13)]); }
      houseWindow(T0, X(0, v0, y0 + .22), [F[0], F[2]], .95, .92, edge, q(21 + i)); }
  } else if (k < .5) { const n = Math.min(4, 1 + Math.floor(span / 3.2)), s = q(18) < .5 ? 0 : 1, v = Math.min(W * .27, W / 2 - .9); for (let i = 0; i < n; i++) { const u = u0 + span * (i + .5) / n; flat(T0.trim, VC.w.setHex(0x3b3e40), s, u, v, .98, 1.38, .05); flat(T0.pane, VC.p, s, u, v, .78, 1.16, .075); } } // windows in the slope
  else if (k < .6 && !K.old) { const s = side[0][2] > .25 ? 0 : side[1][2] > .25 ? 1 : -1, l = Math.hypot(1, sl), rows = Math.min(2, Math.floor((W / 2 * l - .8) / 1.78)), n = Math.min(9, Math.floor((span - .4) / 1.1)); if (s >= 0 && rows > 0) for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) flat(T0.pane, VC.s, s, (u0 + u1) / 2 + (i - (n - 1) / 2) * 1.1, W / 4 + (j - (rows - 1) / 2) * 1.78 / l, 1.06, 1.72, .12); } // solar panels on the sunny side
}
function mansardWindows(T0, P, L, W, m, y, side, t, q, edge) { // upright windows in the steep part, on the 3.2 m step of the wall
  const n = Math.max(1, Math.floor((L - 2) / 3.2)); for (const s of [0, 1]) for (let i = 0; i < n; i++) { const u = L / 2 + (i - (n - 1) / 2) * 3.2, F = side[s], v = s ? W - .25 : .25, X = (a, d, h) => P(u + a, s ? W - d : d, h), w = .68; for (const j of [-1, 1]) roofFace(T0.trim, [X(j * w, .25, .5), X(j * w, .25, 1.85), X(j * w, m * .95, 1.85)], [t[0] * j, 0, t[1] * j], edge, 1); roofFace(T0.trim, [X(-w, .25, .4), X(w, .25, .4), X(w, .25, 1.85), X(-w, .25, 1.85)], F, edge, 1); roofFace(T0.seam, [X(-w - .1, .1, 1.85), X(w + .1, .1, 1.85), X(w + .1, m, 2), X(-w - .1, m, 2)], [0, 1, 0], edge, 4); houseWindow(T0, P(u, v, .55), [F[0], F[2]], .95, 1.15, edge, vary(u * 9, L * 9, s)); }
}
// what stands on a flat roof
function flatRoof(rings, o, top, ar, type, x, z) {
  if (!VAR_ON || ar < 90 || ar > 9000) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, b = 0, A = 0; for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); z0 = Math.min(z0, o[i + 1]); z1 = Math.max(z1, o[i + 1]); const j = (i + 2) % o.length, l = Math.hypot(o[j] - o[i], o[j + 1] - o[i + 1]); if (l > b) { b = l; A = Math.atan2(-(o[j + 1] - o[i + 1]), o[j] - o[i]); } }
  const n = Math.min(9, 2 + Math.floor(ar / 130)), c = Math.cos(A), s = -Math.sin(A), B = (px, y, pz, w, h, d, k) => CK.detail.box(px, top + y + h / 2, pz, w, h, d, A, k);
  for (let i = 0; i < n; i++) { const px = x0 + (x1 - x0) * (.08 + .84 * vary(x, z, 40 + i)), pz = z0 + (z1 - z0) * (.08 + .84 * vary(x, z, 60 + i)); let ok = true; for (const [a, d] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) if (!inRings(rings, px + a * c - d * s, pz + a * s + d * c)) ok = false; if (!ok) continue; const k = vary(x, z, 80 + i);
    if (i === 0 && type === 2) { B(px, 0, pz, 3.1, 2.3, 2.6, 0xa9a69c); B(px, 2.3, pz, 3.5, .14, 3, 0x55585a); } else if (k < .45) { B(px, 0, pz, .7, .9, .7, 0xa39f95); B(px, .9, pz, .95, .1, .95, 0x5e6264); } else if (k < .7) { B(px, .15, pz, 1.5, .85, .8, 0xc9cac6); B(px, .35, pz, 1.1, .5, .84, 0x3f4446); } else B(px, 0, pz, 1.1, .35, 1.1, 0x7e8284); }
}
// ---- front doors: between two windows of the wall nearest to a street ----
function houseDoor(o, rings, g, top, uOff, type, style, pitched, x, z) {
  if (!VAR_ON || type !== 1 && type !== 7 || !pitched && top - g > 9) return; const sg = signedArea(o) > 0 ? 1 : -1, n = o.length, W = []; let run = uOff * 12.8;
  for (let i = 0; i < n; i += 2) { const ax = o[i], az = o[i + 1], dx = o[(i + 2) % n] - ax, dz = o[(i + 3) % n] - az, L = Math.hypot(dx, dz), nx = sg * dz / L, nz = -sg * dx / L; if (L > 3.6) { const mx = ax + dx / 2, mz = az + dz / 2; if (!inRings(rings, mx + nx * 2, mz + nz * 2)) W.push([L + (nearRoad(mx + nx * 7, mz + nz * 7, 9) ? 40 : 0), ax, az, dx / L, dz / L, nx, nz, L, run]); } run += L; } W.sort((a, b) => b[0] - a[0]);
  for (const [, ax, az, tx, tz, nx, nz, L, r] of W.slice(0, 3)) { // the piers between the windows lie on whole steps of 3.2 m
    let u = null; for (let k = Math.ceil((r + .8) / 3.2); k * 3.2 - r < L - .8; k++) { const v = k * 3.2 - r; if (u === null || Math.abs(v - L / 2) < Math.abs(u - L / 2)) u = v; } if (u === null) continue;
    const { pos, box } = detailFrame(ax, g, az, tx, tz, nx, nz), [px, , pz] = pos(u, 0, 1), h = H(px, pz) - g; if (h > 1.7 || h < -1.2 || roadY(px, pz) != null || blocked(px, pz, .3)) continue;
    const q = i => vary(x, z, 100 + i), y = h + .32, col = varPick([0x5d3a26, 0x7b5132, 0x3f4a44, 0x2f3c4c, 0x6d2f2a, 0xd9d4c8, 0x44484b, 0x8a6a45], q(0)), fr = q(1) < .6 ? 0xe9e5dc : 0x4a4038, k = q(2);
    box(u, y + 1.07, .03, 1.22, 2.24, .12, fr); box(u, y + 1.02, .07, 1, 2.06, .1, col); if (k < .6) box(u, y + 1.5, .1, .56, .72, .07, 0x2b363d); else for (const j of [.55, 1.45]) box(u, y + j, .1, .66, .68, .06, col); box(u + .4, y + 1, .15, .05, .2, .07, 0xc6b98e);
    box(u, h + .1, .62, 1.7, .36, 1.24, 0xa5a199); box(u, h + .02, 1.38, 1.7, .2, .34, 0x99958c);
    if (k < .34) { box(u, y + 2.36, .5, 1.75, .1, 1, 0x5a5d5f); } else if (k < .7) { box(u, y + 2.5, .55, 1.9, .12, 1.1, varPick([0x7c4436, 0x54565a, 0x8e8f8b], q(3))); for (const j of [-1, 1]) box(u + j * .82, y + 1.2, 1, .1, 2.46, .1, fr); } else box(u + .85, y + 1.9, .14, .14, .24, .16, 0xe8dfc0);
    if (q(4) < .22 && top - g > 5) { const v = u + 1.2 < L - .4 ? u + 1.2 : u - 1.2; box(v, Math.min(top - g - .7, y + 3), .2, .06, .06, .34, 0x777b7d); CK.detail.box(...pos(v, Math.min(top - g - .6, y + 3.1), .42), .62, .62, .07, Math.atan2(-tz, tx), 0xd5d6d2, 'wheel'); } return; }
}
// ---- painted walls ----
function wallPaint(style, ag, hg, S, r) {
  if (style === 'silicate') { ag.fillStyle = 'rgba(90,82,70,.34)'; hg.fillStyle = 'rgba(128,128,128,.8)'; hg.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 4) { ag.fillRect(0, y, S, .7); for (let x = (y / 4) % 2 ? 5 : 0; x < S; x += 10.24) ag.fillRect(x, y, .6, 4); } for (let i = 0; i < 1500; i++) { ag.fillStyle = r() < .5 ? 'rgba(120,104,80,.13)' : 'rgba(255,255,255,.2)'; ag.fillRect((r() * 50 | 0) * 10.24 + ((i % 2) * 5), (r() * 128 | 0) * 4 + .7, 9.5, 3.3); } }
  if (style === 'timber') for (let y = 0; y < S; y += 6.4) { const l = r(); ag.fillStyle = `rgba(${l < .5 ? '40,30,20' : '255,250,235'},${.03 + .07 * r()})`; ag.fillRect(0, y, S, 6); ag.fillStyle = 'rgba(35,25,16,.42)'; ag.fillRect(0, y + 5.5, S, .9); hg.fillStyle = '#969696'; hg.fillRect(0, y, S, 3); hg.fillStyle = '#565656'; hg.fillRect(0, y + 5, S, 1.4); for (let i = 0; i < 5; i++) { ag.fillStyle = 'rgba(60,42,26,.12)'; ag.fillRect(r() * S, y + r() * 5, 20 + r() * 60, .5); } for (let x = r() * 160; x < S; x += 130 + r() * 90) { ag.fillStyle = 'rgba(35,25,16,.35)'; ag.fillRect(x, y, .7, 6); } }
}
const extraWindow = { timber: [44, 34, 40, 62], silicate: [30, 30, 68, 64] };
function curtainPaint(g, X, Y, w, h, b, f, seed) { // what hangs in the painted window; near by the real rooms take its place (rooms.js)
  const q = ih(b, f, seed + 211), c = ih(f, b, seed + 223), col = ['#e9e4d8', '#d9c7a4', '#b9c6cc', '#c79a82', '#a9b594', '#efe9dd'][c * 6 | 0]; g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip();
  if (q < .34) { const a = w * (.1 + .2 * c); g.globalAlpha = .62; g.fillStyle = col; g.fillRect(X, Y, a, h); g.fillRect(X + w - a, Y, a, h); g.globalAlpha = .16; g.fillStyle = '#000'; for (let x = 2; x < a; x += 3) { g.fillRect(X + x, Y, 1, h); g.fillRect(X + w - x, Y, 1, h); } }
  else if (q < .6) { g.globalAlpha = .3; g.fillStyle = '#f4f1ea'; g.fillRect(X, q < .5 ? Y : Y + h * .45, w, h); } else if (q < .8) { g.globalAlpha = .58; g.fillStyle = col; g.fillRect(X, Y, w, h * (.2 + .6 * c)); }
  g.restore();
}
// ---- metal and slate roofs, boards ----
function seamTexture() { const S = 256, c = cv(S), g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) { const x = i * 32, l = g.createLinearGradient(x, 0, x + 7, 0); l.addColorStop(0, '#808080'); l.addColorStop(.35, '#f4f4f4'); l.addColorStop(.65, '#f4f4f4'); l.addColorStop(1, '#808080'); g.fillStyle = l; g.fillRect(x, 0, 7, S); } return tex(normalFrom(c, 3), false); }
// signs and boards under the windows: sixteen shops in four looks
function shopLook(g, x, i) {
  const light = [8, 9, 15].includes(i), k = i % 4; g.fillStyle = 'rgba(0,0,0,.16)';
  if (k === 1) for (let j = 0; j < 9; j++) g.fillRect(x + 14 + j * 26, 0, 2, 66); if (k === 2) { g.fillRect(x + 10, 10, 236, 3); g.fillRect(x + 10, 57, 236, 3); } if (k === 3) { g.fillStyle = light ? '#8a3b32' : '#e6dcc4'; g.fillRect(x + 12, 10, 232, 50); }
  if (i > 7) { g.fillStyle = ['rgba(255,255,255,.5)', 'rgba(140,40,34,.6)', 'rgba(230,205,120,.55)'][i % 3]; if (i % 2) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + 48 + j * 16, 192 - j * 9, 7, 0, 7); g.fill(); } else g.fillRect(x + 22, 188, 98, 5); }
  g.fillStyle = k === 3 ? light ? '#f6efe0' : '#3a2b26' : light ? '#2b2f31' : '#e9e2d0'; g.font = ['600 30px Barlow, sans-serif', '700 32px Georgia, serif', '500 28px Barlow, sans-serif', 'italic 700 30px Georgia, serif'][k];
}
