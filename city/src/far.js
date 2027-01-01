// ---------- simpler models far from the eye (?far=0 turns them off, ?fard=20 sets the distance of the plain cars, to compare) ----------
// Cars from FARC metres: about a hundred triangles in three shapes for the whole town, three draw commands instead of one for every kind of car. Under that distance nothing changes.
const FAR_ON = new URLSearchParams(location.search).get('far') !== '0', FARC = +new URLSearchParams(location.search).get('fard') || 190, FARL = { cars: null, hide: null, on: null };
function farShape(kind) { // 0 estate, hatchback and SUV, 1 saloon, 2 low and open: the matrix brings the size of each car
  const pos = [], col = [], W = [1, 1, 1], G = [.012, .016, .02], K = [.008, .008, .009], R = [.3, .012, .014], L = [.62, .64, .66], open = kind === 2, sal = kind === 1; let C = [0, .35, 0];
  const quad = (c, ...P) => { for (const t of P.length > 3 ? [[P[0], P[1], P[2]], [P[0], P[2], P[3]]] : [P]) { const [p, q, r] = t, u = q.map((v, i) => v - p[i]), v = r.map((e, i) => e - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], o = n.reduce((m, e, i) => m + e * ((p[i] + q[i] + r[i]) / 3 - C[i]), 0); for (const e of o < 0 ? [p, r, q] : t) { pos.push(...e); col.push(...c); } } }; // the outside is the side away from the middle
  // the body: places along the car from nose to tail, [x, height, half width], the sill below them
  const y0 = .15, B = [[.5, .4, .4], [.45, .49, .46], [.25, open ? .68 : .6, .485], [-.44, open ? .7 : .655, .485], [-.5, .58, .43]], cap = (p, c, l, x) => { const [, h, w] = p; quad(c, [p[0], y0, w], [p[0], y0, -w], [p[0], h, -w], [p[0], h, w]); for (const s of [1, -1]) quad(l, [x, h - .13, s * w], [x, h - .13, s * w * .62], [x, h - .02, s * w * .62], [x, h - .02, s * w]); };
  for (let i = 1; i < B.length; i++) { const [a, h, w] = B[i - 1], [b, g, v] = B[i]; quad(W, [a, h, w], [a, h, -w], [b, g, -v], [b, g, v]); for (const s of [1, -1]) quad(W, [a, y0, s * w], [b, y0, s * v], [b, g, s * v], [a, h, s * w]); } cap(B[0], W, L, .502); cap(B[4], W, R, -.502);
  for (const s of [1, -1]) for (const x of [.31, -.29]) { const o = [x, .215, s * .492], q = i => [x + .075 * Math.cos(i * Math.PI / 4), .215 + .215 * Math.sin(i * Math.PI / 4), s * .492]; for (let i = 0; i < 8; i++) quad(K, o, q(i), q(i + 1)); }
  // the cabin: glass all round, the roof in the colour of the car
  C = [-.1, .7, 0]; const T = open ? [[.2, .68, .42], [.08, .97, .35], [-.12, .97, .35], [-.27, .7, .42]] : sal ? [[.26, .59, .45], [.07, .95, .37], [-.17, .95, .37], [-.35, .65, .44]] : [[.26, .59, .45], [.07, .95, .38], [-.38, .94, .37], [-.47, .65, .44]];
  for (let i = 1; i < 4; i++) { const [a, h, w] = T[i - 1], [b, g, v] = T[i]; if (i === 2) { const m = .985; quad(W, [a, 1, w * .8], [a, 1, -w * .8], [b, m, -v * .8], [b, m, v * .8]); for (const s of [1, -1]) quad(W, [a, h, s * w], [b, g, s * v], [b, m, s * v * .8], [a, 1, s * w * .8]); quad(W, [a, h, w], [a, h, -w], [a, 1, -w * .8], [a, 1, w * .8]); quad(W, [b, g, v], [b, g, -v], [b, m, -v * .8], [b, m, v * .8]); } else quad(G, [a, h, w], [a, h, -w], [b, g, -v], [b, g, v]); }
  for (const s of [1, -1]) quad(G, ...T.map(([x, y, w]) => [x, y, s * w]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.userData.keep = true; return g;
}
// takes the cars beyond FARC out of the lists of updateCars and draws them itself
function farCars(use) {
  if (!FAR_ON) return; const D2 = FARC * FARC, L = [[], [], []]; for (const [m, u] of use) { const f = []; for (const c of u.f) ((c.x - player.x) ** 2 + (c.z - player.z) ** 2 < D2 ? f : L[/[crf]/.test(CARS[m][1]) ? 2 : CARS[m][1] === 's' ? 1 : 0]).push(c); u.f = f; }
  FARL.cars ||= [0, 1, 2].map(k => { const I = new THREE.InstancedMesh(farShape(k), carMats().far, 900); I.count = 0; I.frustumCulled = false; I.receiveShadow = true; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.setColorAt(0, new THREE.Color(1, 1, 1)); I.name = 'far cars'; scene.add(I); return I; });
  const M = FARL.m ||= new THREE.Matrix4(), v = FARL.v ||= new THREE.Vector3(), q = FARL.c ||= new THREE.Color(); L.forEach((A, k) => { const I = FARL.cars[k], n = Math.min(A.length, 900); for (let i = 0; i < n; i++) { const c = A[i], d = CARS[c.m]; I.setMatrixAt(i, M.copy(c.M).scale(v.set(d[2] / 1000, d[4] / 1000, d[3] / 1000))); I.setColorAt(i, q.setHex(c.c)); trfSlot(c, I, i, 1); } I.count = n; I.visible = n > 0; I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true; });
}
// The basilica on the hill is seen from half the town: from 450 m only its walls, windows and lights are drawn, the bells, furniture and rooms inside are not
function farTick() {
  if (!FAR_ON) return; if (!FARL.hide) { const b = scene.getObjectByName('Kauno Kristaus Prisikėlimo bazilika'); if (!b) return; FARL.at = b.position; FARL.hide = b.children.filter(o => o.isMesh && !o.userData.out); }
  const d = Math.hypot(camera.position.x - FARL.at.x, camera.position.y - FARL.at.y, camera.position.z - FARL.at.z), on = d < (FARL.on ? 450 : 425); if (on !== FARL.on) { FARL.on = on; for (const o of FARL.hide) o.visible = on; }
}
