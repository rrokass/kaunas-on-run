// ---------- rear lights of the car that is driven: stop lamps, the high third one, tail lamps at night, reversing lamp ----------
// The light is laid over the lamp surfaces that the model itself has: its triangles are found by material, colour and place, and moved out by a millimetre or two along their normals.
// Everything is additive, so a lamp that is off adds nothing and the model looks as it did. Only the colour of four shared materials changes: no new light sources, no shader is built again.
// S: the simulation (S.in.brake, S.in.gear). Call it every frame while driving, and carLights(0) on leaving the car.
const CLT = { sets: new Map(), on: null, v: [0, 0], mats: null };
// the reversing lamp of the detailed models: material and colour of its part, how far it must come out to lie on the outer lens
const CLT_REV = { bmw: ['chrome', 0xc9cdd0], audi: ['chrome', 0xd7dadc], allroad: ['chrome', 0xd7dadc], rav4: ['gloss', 0xb9bec2, .027], q7: ['gloss', 0xb9bec2, .01], golf: ['gloss', 0xc4c8cb], yaris: ['gloss', 0xd9dcdd, .014], corolla: ['gloss', 0x595d61, .02], tiguan: ['gloss', 0xc3c8cb, .015], crv: ['gloss', 0xc9ced1, .016], cclass: ['gloss', 0xc3c8cb, .015], eclass: ['gloss', 0x5d6266, .016] };
const cltMats = () => CLT.mats ||= [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, ...ADDLIGHT, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
// triangles of a geometry behind the rear axle that pass the test (centre x, y, |z|, colour), moved out by d
function cltTake(o, g, d, test) {
  if (!g) return; const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, C = [0, 0, 0];
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; if (x > -1) continue; const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = Math.abs(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; C[0] = c.getX(i); C[1] = c.getY(i); C[2] = c.getZ(i); if (!test(x, y, z, C)) continue;
    for (let j = i; j < i + 3; j++) { const a = n.getX(j), b = n.getY(j), e = n.getZ(j); o.p.push(p.getX(j) + a * d, p.getY(j) + b * d, p.getZ(j) + e * d); o.n.push(a, b, e); }
  }
}
// a strip from (y0, z0) to (y1, z1) laid on whatever the car shows from behind; y may follow a curve over z
function cltStrip(o, geos, y0, y1, z0, z1, d = .002, nz = 16) {
  const T = []; for (const g of geos) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const Y = [p.getY(i), p.getY(i + 1), p.getY(i + 2)], Z = [p.getZ(i), p.getZ(i + 1), p.getZ(i + 2)]; if (Math.min(...Y) > y1 || Math.max(...Y) < y0 || Math.min(...Z) > z1 || Math.max(...Z) < z0) continue; T.push([p.getX(i), Y[0], Z[0], p.getX(i + 1), Y[1], Z[1], p.getX(i + 2), Y[2], Z[2]]); } }
  const at = (y, z) => { let h = null, m = 9; for (const t of T) { const a = t[1] - y, b = t[2] - z, c = t[4] - y, e = t[5] - z, f = t[7] - y, g = t[8] - z, u = c * g - e * f, v = f * b - g * a, w = a * e - b * c, s = u + v + w; if (Math.abs(s) < 1e-10 || u * s < 0 || v * s < 0 || w * s < 0) continue; const x = (u * t[0] + v * t[3] + w * t[6]) / s; if (x < m) { m = x; h = t; } } if (!h) return null; const A = [h[3] - h[0], h[4] - h[1], h[5] - h[2]], B = [h[6] - h[0], h[7] - h[1], h[8] - h[2]], N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...N) * (N[0] > 0 ? -1 : 1) || 1; return { p: [m + N[0] / l * d, y + N[1] / l * d, z + N[2] / l * d], n: N.map(e => e / l) }; };
  const G = [y0, (y0 + y1) / 2, y1].map(y => [...Array(nz + 1)].map((_, i) => at(y, z0 + (z1 - z0) * i / nz)));
  for (let r = 0; r < 2; r++) for (let i = 0; i < nz; i++) { const a = G[r][i], b = G[r][i + 1], c = G[r + 1][i + 1], e = G[r + 1][i]; if (!a || !b || !c || !e || Math.max(a.p[0], b.p[0], c.p[0], e.p[0]) - Math.min(a.p[0], b.p[0], c.p[0], e.p[0]) > .12) continue; for (const q of [a, b, c, a, c, e]) { o.p.push(...q.p); o.n.push(...q.n); } }
}
// parts of one model: core (red parts of the lamps), flood (the whole red lens of a detailed lamp), third, rev. geos: name -> geometry in the frame of c.M (nose +x)
function cltParts(geos, key, def) {
  const R = { core: { p: [], n: [] }, flood: { p: [], n: [] }, third: { p: [], n: [] }, rev: { p: [], n: [] } }, C = new THREE.Color(), is = h => { C.setHex(h); const [r, g, b] = [C.r, C.g, C.b]; return c => Math.abs(c[0] - r) < .004 && Math.abs(c[1] - g) < .004 && Math.abs(c[2] - b) < .004; }, red = c => c[0] > .1 && c[0] > 4 * c[1] && c[0] > 4 * c[2], top = def[4] < 1310 ? .8 : 1.2, high = (y, z) => y > top && z < .25, two = f => { for (const s of [-1, 1]) f(s); };
  if (key) { // the red reflectors in the bumper lie under .7 m and stay dark
    cltTake(R.core, geos.red, .0015, (x, y, z, c) => y > .7 && !high(y, z) && red(c)); cltTake(R.flood, geos.lensR, .0015, (x, y) => y > .7); cltTake(R.third, geos.red, .002, (x, y, z) => high(y, z));
    const q = CLT_REV[key] || DCM.find(X => X.key === key).D.rev; if (q) { const f = is(q[1]); cltTake(R.rev, geos[q[0]], q[2] || .002, (x, y, z, c) => y > .6 && y < 1.25 && z > .28 && f(c)); } else if (key === 'passat') two(s => cltStrip(R.rev, [geos.lensR], .884, .902, s > 0 ? .5 : -.62, s > 0 ? .62 : -.5, .002, 6));
    if (key === 'bmw') cltStrip(R.third, [geos.glassR], 1.385, 1.394, -.15, .15); if (key === 'eclass') cltStrip(R.third, [geos.glassR], 1.368, 1.377, -.15, .15);
  } else { // plain model: the lamp has a red face and lighter stripes on it, reflectors at the bottom of the bumper
    cltTake(R.core, geos.gloss, .002, (x, y, z, c) => y > .47 && !high(y, z) && red(c)); const w = is(0xe8e4e0); cltTake(R.third, geos.gloss, .002, (x, y, z, c) => high(y, z) && red(c)); cltTake(R.rev, geos.gloss, .002, (x, y, z, c) => y > .45 && y < 1.2 && w(c));
    let a = 9, b = 0; for (let i = 1; i < R.core.p.length; i += 3) { a = Math.min(a, R.core.p[i]); b = Math.max(b, R.core.p[i]); }
    if (!R.rev.p.length) two(s => cltStrip(R.rev, [geos.gloss], a + .022, a + .036, s > 0 ? .5 : -.62, s > 0 ? .62 : -.5, .002, 6));
    if (!R.third.p.length) { const g = geos.glass; let t = 0; if (def[1] === 's') { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < -.7 && Math.abs(p.getZ(i)) < .3) t = Math.max(t, p.getY(i)); cltStrip(R.third, [g], t - .034, t - .025, -.15, .15); } else cltStrip(R.third, [geos.paint, geos.trim, geos.gloss], b + .03, b + .042, -.16, .16); } // saloon: behind the top of the rear window; coupé and roadster: on the edge of the lid
  }
  return R;
}
function cltSet(m, X) {
  const id = X ? X.key : m; let S = CLT.sets.get(id); if (S) return S; const geos = {}; if (X) for (const k in X.hi.body) { const g = X.hi.body[k].geometry; geos[k] = g.index ? g.toNonIndexed() : g; } else { const L = carModel(m).near, K = carMats(); for (const I of L) for (const k in K) if (K[k] === I.material) geos[k] = I.geometry; }
  const R = cltParts(geos, X && X.key, CARS[m]), M = cltMats(); S = [];
  ['core', 'flood', 'third', 'rev'].forEach((k, i) => { const o = R[k]; if (!o.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.userData.keep = true; const q = new THREE.Mesh(g, M[i]); q.frustumCulled = false; q.matrixAutoUpdate = false; q.castShadow = q.receiveShadow = false; q.renderOrder = i ? 3 : -1; q.visible = false; scene.add(q); S.push(q); }); // the core shines through the red lens, the rest lies on top of it
  CLT.sets.set(id, S); return S;
}
function cltDrop(key) { const S = CLT.sets.get(key); if (!S) return; if (CLT.on === S) CLT.on = null; for (const q of S) { scene.remove(q); q.geometry.dispose(); } CLT.sets.delete(key); }
function carLights(c, S, dt = 0) {
  if (!c || !S) { if (CLT.on) for (const q of CLT.on) q.visible = false; CLT.on = null; CLT.v[0] = CLT.v[1] = 0; return; }
  const X = DCX.get(c.m), L = cltSet(c.m, X?.hi && B5T.near.includes(c) ? X : null), v = CLT.v, M = cltMats(); if (L !== CLT.on) { if (CLT.on) for (const q of CLT.on) q.visible = false; CLT.on = L; }
  const f = 1 - Math.exp(-Math.max(0, dt) / .025), stop = S.in.brake > .05 || DRV.stop ? 1 : 0, rev = S.in.gear < 0 ? 1 : 0; v[0] += (stop - v[0]) * f; v[1] += (rev - v[1]) * f; for (let i = 0; i < 2; i++) if (v[i] < .004) v[i] = 0;
  const e = (1 - .8 * Math.min(1, night)) / Math.max(.05, EXP.base * EXP.k), tail = night > .05 ? Math.min(1, night * 2) : 0, a = Math.max(v[0], tail * .3) * e, b = Math.max(v[0], tail * .25) * e; // brightness as seen: divided by the exposure of the picture
  M[0].color.setRGB(3.2 * a, .06 * a, .03 * a); M[1].color.setRGB(.55 * b, .018 * b, .01 * b); M[2].color.setRGB(2.4 * v[0] * e, .08 * v[0] * e, .04 * v[0] * e); M[3].color.setRGB(1.5 * v[1] * e, 1.5 * v[1] * e, 1.42 * v[1] * e);
  for (const q of L) { q.visible = true; q.matrix.copy(c.M); q.matrixWorldNeedsUpdate = true; }
}
