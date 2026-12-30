// --- the junction at the town end of the Vytautas the Great bridge: bridge, Karaliaus Mindaugo prospektas and the cobbled street down past the church ---
// One surface, drawn, walked and driven on alike: level with the avenue, and from there an even slope of the street to the west.
// VJ.kw, kn, ke: kerb lines (west side, north side, inner corner); polys: [outline, material, height above the carriageway]
const VJ = { x0: 58, x1: 110, z0: 206, z1: 253, O: [89.2, 229.3], w: [-.922, -.387], arm: 26, set: 13, half: 2.5, walk: 2.9, sE: 17.5 };
const vjT = (x, z) => (x - VJ.O[0]) * VJ.w[0] + (z - VJ.O[1]) * VJ.w[1]; // metres along the street to the west
const vjIn = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
function vjBez(A, a, B, b, h, n = 10, k = h) { const L = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, p = u * u * u, q = 3 * u * u * t, r = 3 * u * t * t, s = t * t * t; L.push([0, 1].map(j => A[j] * p + (A[j] + a[j] * h) * q + (B[j] - b[j] * k) * r + B[j] * s)); } return L; }
function vjOff(L, d) { return L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [p[0] - z / l * d, p[1] + x / l * d]; }); }
function vjSet() {
  if (VJ.hull) return VJ; const [ax, az] = VBR.a, [bx, bz] = VBR.b, l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, W = (u, v) => [ax + dx * u - dz * v, az + dz * u + dx * v], up = [-dx, -dz], { w, O, half: h, walk: k, arm, set, sE } = VJ, E = (t, f) => [O[0] + w[0] * t - w[1] * h * f, O[1] + w[1] * t + w[0] * h * f];
  const t0 = MS_.xz(0, 0), t1 = MS_.xz(1, 0), av = [t1[0] - t0[0], t1[1] - t0[1]], R = VBR.road, steps = (a, b, f) => { const L = []; for (let i = 0, n = Math.ceil(Math.abs(b - a) / 2); i <= n; i++) L.push(f(a + (b - a) * i / n)); return L; };
  // E(t, 1): north edge of the street, E(t, -1): its south edge
  const kw = [...steps(0, 16.4, u => W(-u, R)), ...vjBez(W(-16.4, R), up, E(10.6, -1), w, 2.42).slice(1), E(set, -1)], kw2 = steps(set, arm, t => E(t, -1)), N0 = MS_.xz(0, mpKN(0)), kn = vjBez(N0, [-av[0], -av[1]], E(set, 1), w, 5, 12), kn2 = steps(set, arm, t => E(t, 1));
  const ks = s => MS_.xz(s, mpKS(s)), e1 = ks(16), e2 = ks(16.5), el = Math.hypot(e2[0] - e1[0], e2[1] - e1[1]), ke = [W(0, -R), ...vjBez(W(-3, -R), up, e1, [(e2[0] - e1[0]) / el, (e2[1] - e1[1]) / el], 3.8), ks(sE)];
  const avK = [0, 4, 8, 12, 16].map(ks), kwA = [...kw, ...kw2.slice(1)], knA = [...kn, ...kn2.slice(1)], ow = vjOff(kwA, -k), on = vjOff(knA, k); ow[0] = W(0, VBR.walk); on[0] = MS_.xz(0, mpKN(0) - MP_W);
  const us = s => MS_.xz(s, mpAt('us', s) + 1.6), oe = [ks(sE), us(sE), us(16), W(0, -VBR.walk)];
  Object.assign(VJ, { kw: kwA, kn: knA, ke, W, y0: mpY(0) + MPH.road, polys: [[[...kw, ...[...kn].reverse(), ...avK, ...[...ke].reverse()], 0], [[...kw2, ...[...kn2].reverse()], 1], [[...kwA, ...ow.slice().reverse()], 2], [[...knA, ...on.slice().reverse()], 2], [[...ke, ...oe.slice(1)], 2]] });
  VJ.hull = [...ow, ...on.slice().reverse(), ...[4, 8, 12, 16, sE].map(s => MS_.xz(s, mpKN(s) - MP_W)), us(sE), us(16), W(0, -VBR.walk)]; return VJ;
}
const vjNat = (x, z) => basGrade(x, z, stGrade(x, z, avGrade(x, z, laGrade(x, z, dsGrade(x, z)))));
function vjY(t) { // height of the carriageway t metres down the street: 1.3 m of fall spread over 24 m
  vjSet(); if (t <= 2) return VJ.y0; const P = VJ.nat ||= Array.from({ length: 22 }, (_, i) => vjNat(VJ.O[0] + VJ.w[0] * i * 2, VJ.O[1] + VJ.w[1] * i * 2) + .13), i = Math.min(20, Math.floor(t / 2)), f = clamp(t / 2 - i, 0, 1); return VJ.y0 + (P[i] + (P[i + 1] - P[i]) * f - VJ.y0) * mpStep(2, VJ.arm, t);
}
function vjJ(x, z) { const t = vjT(x, z), e = mpStep(VJ.arm - 10, VJ.arm, t), y = vjY(t); return e ? y + Math.max(0, vjNat(x, z) + .09 - y) * e : y; } // at its end the street takes on the cross slope of the square
// top of the pavements: flush with those of the bridge and the avenue, at the lower end flush with the ground of the square
function vjWalk(x, z) { const t = vjT(x, z), e = mpStep(VJ.arm - 12, VJ.arm - .5, t), j = vjY(t), y = j + .14 + .04 * mpStep(246, 249.4, z); if (!e) return y; const g = vjNat(x, z) + .1, c = Math.abs((x - VJ.O[0]) * VJ.w[1] - (z - VJ.O[1]) * VJ.w[0]); return y + (g + Math.max(0, j + .02 - g) * (1 - clamp((c - VJ.half) / VJ.walk, 0, 1)) - y) * e; }
const vjDeck = (x, z) => x > 78.6 && x < 98.4 && z > 249 && z < 264; // the first metres of the bridge, which lie on the bank
const vjHull = (x, z) => vjDeck(x, z) && z < 254 || x > VJ.x0 && x < VJ.x1 && z > VJ.z0 && z < VJ.z1 && vjIn(vjSet().hull, x, z);
function vjGrade(x, z, h0) { // the ground under it, and an even bank around it
  const h = mpGrade(x, z, h0); if (vjDeck(x, z)) return Math.min(h, vjSet().y0 - .3); if (x < VJ.x0 || x > VJ.x1 || z < VJ.z0 || z > VJ.z1 + 4) return h; const P = vjSet().hull, on = vjIn(P, x, z); let d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[j], X = P[i][0] - a, Z = P[i][1] - b, t = clamp(((x - a) * X + (z - b) * Z) / (X * X + Z * Z || 1), 0, 1); d = Math.min(d, Math.hypot(x - a - X * t, z - b - Z * t)); }
  const east = MS_.q(x, z) && !MS_.west; if (east && !on) return h; const sd = on ? -d : d, t = vjT(x, z), g = vjY(t) - .28 + .3 * mpStep(-2.4, .2, sd); if (east) return Math.min(h, g);
  return h + (g - h) * (1 - mpStep(.3, 8, sd)) * (1 - mpStep(VJ.arm - 10, VJ.arm, t));
}
function vjFloor(x, z) { if (x < VJ.x0 || x > VJ.x1 || z < VJ.z0 || z > VJ.z1) return -1e9; for (const [P, m] of vjSet().polys) if (vjIn(P, x, z)) return (m === 2 ? vjWalk(x, z) : vjJ(x, z) + .005); return -1e9; }
if (window.__W) window.__vj = { set: vjSet, walk: (x, z) => vjWalk(x, z), y: t => vjY(t), nat: (x, z) => vjNat(x, z), h0: (x, z) => H0(x, z), krS: (x, z) => krRS(x, z), kr: (x, z) => krSurf(x, z), g: (x, z) => H(x, z) };
// ---- from the western pavement to the wall of the church garden: slabs along the wall, cobbles between them and the pavement. One height for both: that of the pavement at its edge, that of the wall at the wall ----
// S: points along the wall { w: on the wall, n: away from it, e: width of the slabs, t: distance to the edge of the pavement (0: none there), q: metres from the first one with cobbles }
function vjSideSet() {
  if (VJ.side) return VJ.side; const V = vjSet(), O = V.polys[2][0].slice(V.kw.length), P = [...KR_RW.slice(1, 8), [78.7, 250]], N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return i === P.length - 1 ? [1, 0] : [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), S = []; VJ.sideO = O; let q = 0;
  for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = 2 * Math.ceil(l / 1.3); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const f = j / n, m = (u, v) => u + (v - u) * f, w = [m(P[i - 1][0], P[i][0]), m(P[i - 1][1], P[i][1])], x = m(N[i - 1][0], N[i][0]), z = m(N[i - 1][1], N[i][1]), h = Math.hypot(x, z), d = [x / h, z / h]; let t = 0; for (let c = 1; c < O.length; c++) { const [ax, az] = O[c - 1], ux = O[c][0] - ax, uz = O[c][1] - az, D = d[0] * uz - d[1] * ux; if (Math.abs(D) < 1e-9) continue; const X = ax - w[0], Z = az - w[1], r = (X * uz - Z * ux) / D, g = (X * d[1] - Z * d[0]) / D; if (r > .1 && r < 12 && g >= -1e-6 && g <= 1 + 1e-6 && (!t || r < t)) t = r; }
      if (!t && w[1] > 246) t = .7; S.push({ w, n: d, t, e: t ? (t < 3.5 ? t : 3.2) : 3.2, q: t ? q : 0 }); if (t) q += l / n; } }
  return VJ.side = S;
}
const vjSideAt = (p, d) => [p.w[0] + p.n[0] * d, p.w[1] + p.n[1] * d];
function vjSideY(x, z) { const h = krRS(x, z), k = krS(60, 64.5, x); if (!k) return h; vjSideSet(); const D = L => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, ozSegD(x, z, L[i - 1], L[i])); return d; }, o = D(VJ.sideO), w = D(KR_RW), v = vjWalk(x, z); return h + (v + (h - v) * o / (o + w + 1e-6) - h) * k; }
function vjSidePieces(add) { // for walking and for the ground under it
  const S = vjSideSet(); for (let i = 2; i < S.length; i += 2) { const a = S[i - 2], b = S[i]; add('none', [a.w, b.w, vjSideAt(b, b.e), vjSideAt(a, a.e)], vjSideY, { sd: 1 }); if (a.t && b.t && a.q > 1.2 && (a.t > a.e || b.t > b.e)) { const P = [vjSideAt(a, a.e), vjSideAt(b, b.e), ...(b.t > b.e ? [vjSideAt(b, b.t)] : []), ...(a.t > a.e ? [vjSideAt(a, a.t)] : [])]; add('none', P, vjSideY, { sd: 1 }); } }
}
function vjSideDraw(cob, slab) {
  const S = vjSideSet(), put = (o, A, B, C, D) => { const t = (a, b, c) => { const n = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (Math.abs(n) > 1e-7) o.push(...a, ...(n > 0 ? [...b, ...c] : [...c, ...b])); }; t(A, B, C); t(A, C, D); }, V = (p, d, y = 0) => { const [x, z] = vjSideAt(p, d); return [x, vjSideY(x, z) + y, z]; };
  for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i], n = 5; for (let j = 0; j < n; j++) put(slab, V(a, a.e * j / n), V(b, b.e * j / n), V(b, b.e * (j + 1) / n), V(a, a.e * (j + 1) / n));
    if (!a.t || !b.t) continue; const at = p => p.t - p.e, sink = p => -.35 * (1 - krS(0, 1.8, p.q)), m = Math.max(1, Math.ceil(Math.max(at(a), at(b)) / .8)); if (at(a) + at(b) > .01) for (let j = 0; j < m; j++) { const v = (p, k) => V(p, p.e + at(p) * k / m, sink(p)); put(cob, v(a, j), v(b, j), v(b, j + 1), v(a, j + 1)); }
    const u = p => { const e = V(p, p.t, sink(p)), [x, z] = vjSideAt(p, p.t + .3); return [x, e[1] - .2, z]; }; put(at(a) + at(b) > .01 ? cob : slab, V(a, a.t, sink(a)), V(b, b.t, sink(b)), u(b), u(a)); }
}
function buildVytJunction(add, corM, markM) {
  vjSet(); const geo = (p, s) => { const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < p.length; i += 3) uv.push(p[i] / s, p[i + 2] / s); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
  const half = (P, k, c, s) => { const o = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], a = (A[k] - c) * s, b = (B[k] - c) * s; if (a >= 0) o.push(A); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } return o; };
  const tri = (out, A, B, C, y) => { const n = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]); if (Math.abs(n) < 1e-7) return; for (const p of n > 0 ? [A, B, C] : [A, C, B]) out.push(p[0], y(...p), p[1]); };
  // every outline cut into 1.5 m cells, so that the slope is as even as the height function
  const G = 1.5, fill = (P, y) => { const out = [], T3 = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), []); for (const t of T3) { const Q = t.map(i => P[i]), X = Q.map(p => p[0]); for (let i = Math.floor(Math.min(...X) / G); i * G < Math.max(...X); i++) { const C = half(half(Q, 0, i * G, 1), 0, (i + 1) * G, -1); if (C.length < 3) continue; const Z = C.map(p => p[1]); for (let j = Math.floor(Math.min(...Z) / G); j * G < Math.max(...Z); j++) { const D = half(half(C, 1, j * G, 1), 1, (j + 1) * G, -1); for (let k = 2; k < D.length; k++) tri(out, D[0], D[k - 1], D[k], y); } } } return out; };
  const mat = [T.asphalt, T.cobble, T.tiles], M = mat.map(t => new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rough, normalMap: t.normal, roughness: 1, metalness: 0 })), all = [[], [], []];
  for (const [P, m] of VJ.polys) { const o = fill(P, (x, z) => (m === 2 ? vjWalk(x, z) : vjJ(x, z) + .005)); for (let i = 0; i < o.length; i += 9000) all[m].push(...o.slice(i, i + 9000)); }
  vjSideDraw(all[1], all[2]);
  all.forEach((p, m) => add(geo(p, mat[m].scale), M[m], false));
  const K = [], q = (a, b, c, d) => K.push(...a, ...b, ...c, ...c, ...b, ...d); for (const [L, f] of [[VJ.kw, -1], [VJ.kn, 1], [VJ.ke, 1]]) { const I = vjOff(L, .15 * f); for (let i = 1; i < L.length; i++) { const P = [L[i - 1], L[i], I[i - 1], I[i]], v = (p, e) => [p[0], (e ? vjWalk(...p) + .004 : vjJ(...p) - .05), p[1]]; q(v(P[0], 0), v(P[1], 0), v(P[0], 1), v(P[1], 1)); q(v(P[0], 1), v(P[1], 1), v(P[2], 1), v(P[3], 1)); } }
  add(geo(K, 2), corM, false);
  // dotted lines that lead from the double line of the bridge (two lanes on one side, one on the other) to the middle of the avenue
  const m = [], C = vjBez(VJ.W(-1, (VBR.road - .45) / 3), [-(VBR.b[0] - VBR.a[0]) / 257.55, -(VBR.b[1] - VBR.a[1]) / 257.55], MS_.xz(18, 0), [.94, .34], 8.7, 34); for (const o of [-.12, .12]) { const A = vjOff(C, o - .064), B = vjOff(C, o + .064); for (let i = 1; i < C.length; i += 2) { const v = p => [p[0], vjJ(...p) + .018, p[1]]; m.push(...v(A[i - 1]), ...v(B[i - 1]), ...v(A[i]), ...v(A[i]), ...v(B[i - 1]), ...v(B[i])); } }
  const g = geo(m, 4); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); const mm = markM.clone(); mm.side = THREE.DoubleSide; add(g, mm, false);
}
