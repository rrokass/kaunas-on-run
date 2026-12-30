// ---- many small shapes, one draw command ----
// The main thread was the brake: 1000 to 1700 draw commands in a picture, most of them for shapes of a few hundred triangles. The shapes of still objects are copied into shared
// buffers ("pages"). What has the same material goes to the card as one command with a list of ranges (WEBGL_multi_draw; in WebGPU several draws after one set-up). The shadow pass and
// the pass for the soft shade ask for no material, so there everything of one page is a single command.
// The objects themselves stay where they are, only their layers are emptied. Once a picture each one is looked at: a new material, shape or place, and it is drawn by itself again;
// hidden objects and groups are left out, so doors, near and far models and hidden blocks work as before. On in WebGPU, where it saves about 1 ms of 11 to 16 ("?pool=0" switches it off); WebGL gains too little ("?pool=1" switches it on).
const POOL = { on: (q => q === '1' || WEBGPU && q !== '0')(new URLSearchParams(location.search).get('pool')), V: 1 << 20, I: 1700000, VMAX: 12000, pages: new Map(), runs: new Map(), any: [], P: new Map(), L: [], q: [], n: 0, back: 0, full: 0, now: null, fr: new THREE.Frustum(), M: new THREE.Matrix4(), s: new THREE.Sphere(), sort: 0, ms: 0 };
if (window.__W) window.__pol = () => POOL;
const poolOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function poolPage(names, v, n) { // room for v points and n indices
  const key = names.join(); let L = POOL.pages.get(key); if (!L) POOL.pages.set(key, L = []);
  for (const p of L) { const a = poolTake(p.fv, v); if (a < 0) continue; const b = poolTake(p.fi, n); if (b < 0) { poolGive(p.fv, a, v); continue; } return [p, a, b]; }
  if (L.length > 7) { POOL.full++; return null; }
  const g = new THREE.BufferGeometry(), p = { g, names, key, id: ++POOL.n, fv: [[0, POOL.V]], fi: [[0, POOL.I]] }; for (const k of names) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(POOL.V * (k === 'uv' ? 2 : 3)), k === 'uv' ? 2 : 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(POOL.I), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e6, -1e6, -1e6), new THREE.Vector3(1e6, 1e6, 1e6)); g.userData.keep = true; g.drawRange.count = 3; L.push(p); return [p, poolTake(p.fv, v), poolTake(p.fi, n)];
}
function poolTake(F, n) { for (let i = 0; i < F.length; i++) if (F[i][1] >= n) { const a = F[i][0]; if (F[i][1] === n) F.splice(i, 1); else { F[i][0] += n; F[i][1] -= n; } return a; } return -1; }
function poolGive(F, a, n) { let i = 0; while (i < F.length && F[i][0] < a) i++; F.splice(i, 0, [a, n]); if (F[i + 1] && a + n === F[i + 1][0]) { F[i][1] += F[i + 1][1]; F.splice(i + 1, 1); } if (i && F[i - 1][0] + F[i - 1][1] === a) { F[i - 1][1] += F[i][1]; F.splice(i, 1); } }
const poolList = () => ({ s: new Int32Array(16), c: new Int32Array(16), n: 0 });
function poolPut(l, a, n) { // ranges side by side become one
  if (l.n && l.s[l.n - 1] + l.c[l.n - 1] * 4 === a * 4) { l.c[l.n - 1] += n; return; }
  if (l.n === l.s.length) for (const k of ['s', 'c']) { const b = new Int32Array(l.n * 2); b.set(l[k]); l[k] = b; } l.s[l.n] = a * 4; l.c[l.n++] = n;
}
function poolMesh(p, m, order) {
  const o = new THREE.Mesh(p.g, m), r = { o, p, main: poolList(), sh: poolList(), n: 0 }; o.name = 'pool'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.layers.mask = -1; o.castShadow = false; o.renderOrder = order; o.visible = false; o.userData.run = r; o.userData.noNoise = true;
  o.onBeforeRender = () => { POOL.now = r.main; }; o.onBeforeShadow = () => { POOL.now = r.sh; }; o.onAfterRender = o.onAfterShadow = () => { POOL.now = null; }; scene.add(o); return r;
}
function poolRun(p, o) { const m = o.material, k = [p.id, m.uuid, o.receiveShadow, o.renderOrder].join(); let r = POOL.runs.get(k); if (!r) { r = poolMesh(p, m, o.renderOrder); r.k = k; r.o.receiveShadow = o.receiveShadow; POOL.runs.set(k, r); } r.n++; return r; }
function poolAny(p, m) { const side = m.shadowSide ?? m.side, k = p.id + '/' + (m.shadowSide ?? '-') + '/' + side; let r = POOL.any[k]; if (!r) { const q = new THREE.MeshStandardMaterial({ side: m.side }); q.shadowSide = m.shadowSide; q.userData.noNoise = true; r = POOL.any[k] = poolMesh(p, q, 0); r.any = true; POOL.any.push(r); } return r; }
function poolFit(o) {
  const m = o.material, g = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || Array.isArray(m) || !o.layers.mask || !o.frustumCulled || o.userData.noPool || o.userData.run) return false;
  if (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial) || m.transparent || m.userData.own || m.wireframe || o.customDepthMaterial || o.customDistanceMaterial || poolOwn(o, 'onBeforeRender') || poolOwn(o, 'onAfterRender')) return false;
  const A = g.attributes, n = A.position?.count; if (!n || n > POOL.VMAX || g.isInstancedBufferGeometry || g.morphAttributes.position || g.groups.length > 1 || g.drawRange.count !== Infinity || g.drawRange.start || (g.index ? g.index.count : n) > 48000) return false;
  for (const k in A) { const a = A[k]; if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color' || !(a.array instanceof Float32Array) || a.normalized || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.itemSize !== (k === 'uv' ? 2 : 3) || a.count !== n) return false; }
  const e = o.matrixWorld.elements, own = e[0] !== 1 || e[5] !== 1 || e[10] !== 1 || e[12] || e[13] || e[14] || e[1] || e[2] || e[4] || e[6] || e[8] || e[9]; if (own && (poolOwn(m, 'onBeforeCompile') || o.matrixWorld.determinant() <= 0)) return false; // such a shader may ask where the object stands
  return own ? 2 : 1;
}
const _po = { v: new THREE.Vector3(), N: new THREE.Matrix3() };
function poolAdd(o) {
  const kind = poolFit(o); if (!kind) return 0; const g = o.geometry, A = g.attributes, names = Object.keys(A).sort(), v = A.position.count, n = g.index ? g.index.count : v, q = poolPage(names, v, n); if (!q) return 0; const [p, a, b] = q, M = o.matrixWorld, X = p.g.index.array;
  for (const k of names) { const d = p.g.attributes[k], z = d.itemSize; if (kind === 1 || k === 'uv' || k === 'color') d.array.set(A[k].array.length === v * z ? A[k].array : A[k].array.subarray(0, v * z), a * z);
    else { const S = A[k].array, D = d.array, t = _po.v, N = _po.N.getNormalMatrix(M); for (let i = 0; i < v; i++) { t.set(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]); k === 'normal' ? t.applyMatrix3(N).normalize() : t.applyMatrix4(M); D[(a + i) * 3] = t.x; D[(a + i) * 3 + 1] = t.y; D[(a + i) * 3 + 2] = t.z; } }
    d.addUpdateRange(a * z, v * z); d.needsUpdate = true; }
  if (g.index) { const S = g.index.array; for (let i = 0; i < n; i++) X[b + i] = S[i] + a; } else for (let i = 0; i < n; i++) X[b + i] = a + i; p.g.index.addUpdateRange(b, n); p.g.index.needsUpdate = true;
  if (!g.boundingSphere) g.computeBoundingSphere(); const s = POOL.s.copy(g.boundingSphere).applyMatrix4(M), m = o.material, e = { o, g, m, p, r: poolRun(p, o), any: poolAny(p, m), cut: !!(m.alphaTest || m.alphaMap || m.alphaToCoverage), a, v, b, n, x: s.center.x, y: s.center.y, z: s.center.z, d: s.radius, mask: o.layers.mask, ver: A.position.version, uv: A.uv?.version, rs: o.receiveShadow, ro: o.renderOrder, w: M.elements.slice() };
  o.layers.mask = 0; e.off = () => poolDrop(e, true); g.addEventListener('dispose', e.off); let C = POOL.P.get(o.parent); if (!C) { POOL.P.set(o.parent, C = { p: o.parent, L: [], x: e.x, y: e.y, z: e.z, d: e.d, far: 0 }); POOL.L.push(C); } C.L.push(e); e.C = C; poolBall(C, e); return v;
}
function poolBall(C, e) { const l = Math.hypot(e.x - C.x, e.y - C.y, e.z - C.z); if (l + e.d <= C.d) return; if (l + C.d <= e.d) { C.x = e.x; C.y = e.y; C.z = e.z; C.d = e.d; return; } const R = (l + C.d + e.d) / 2, k = (R - C.d) / l; C.x += (e.x - C.x) * k; C.y += (e.y - C.y) * k; C.z += (e.z - C.z) * k; C.d = R; }
function poolDrop(e, gone) { // back to a draw command of its own
  if (e.dead) return; e.dead = true; e.g.removeEventListener('dispose', e.off); poolGive(e.p.fv, e.a, e.v); poolGive(e.p.fi, e.b, e.n); const C = e.C; C.L.splice(C.L.indexOf(e), 1); if (!C.L.length) { POOL.P.delete(C.p); POOL.L.splice(POOL.L.indexOf(C), 1); }
  if (!--e.r.n) { scene.remove(e.r.o); e.r.o.dispatchEvent({ type: 'dispose' }); POOL.runs.delete(e.r.k); } e.o.layers.mask |= e.mask; if (!gone) { e.o.userData.noPool = true; POOL.back++; }
}
function* poolTree(root) { const L = []; root.updateMatrixWorld(); root.traverse(o => { if (o.isMesh) L.push(o); }); let k = 0; for (const o of L) { let t = o; while (t.parent && t !== scene) t = t.parent; if (t === scene && o.parent !== scene) k += 300 + poolAdd(o); if (k > 9000) { k = 0; yield; } } }
function poolLater(root) { if (POOL.on) POOL.q.push(poolTree(root)); }
function poolStart() { // after the town is built, before its shaders are made
  if (!POOL.on) return; if (!POOL.live) { POOL.live = true; scene.onBeforeRender = (r, s, cam) => poolPass(cam); if (WEBGPU) poolGPU(); else poolGL(); }
  for (const o of [...scene.children]) if (o.isGroup && o !== WATER.group && o !== VEG.group && o !== VEG.ground && !o.userData.moves && ![...chunks.values()].some(C => C.group === o)) poolLater(o);
}
function poolGL() {
  const gl = renderer.getContext(), x = gl.getExtension('WEBGL_multi_draw'), draw = gl.drawElements;
  gl.drawElements = function (mode, n, type, at) { const l = POOL.now; if (!l) return draw.call(gl, mode, n, type, at); if (l.n === 1) return draw.call(gl, mode, l.c[0], type, l.s[0]); if (x) return x.multiDrawElementsWEBGL(mode, l.c, 0, type, l.s, 0, l.n); for (let i = 0; i < l.n; i++) draw.call(gl, mode, l.c[i], type, l.s[i]); };
  const real = renderer.shadowMap.render; renderer.shadowMap.render = function (lights, sc, cam) { if (sc !== scene || !sun.castShadow || !lights.length || !sun.shadow.needsUpdate && !sun.shadow.autoUpdate) return real.apply(this, arguments); sun.shadow.updateMatrices(sun); poolPass(sun.shadow.camera, cam.layers.mask); return real.apply(this, arguments); };
}
function poolGPU() {
  const B = renderer.backend, draw = B.draw;
  B.draw = function (ro, info) { const r = ro.object.userData.run; if (!r) return draw.call(this, ro, info); const P = this.get(ro.pipeline); if (P.pipeline === undefined || P.error === true) return draw.call(this, ro, info);
    const l = ro.camera === sun.shadow.camera ? r.sh : r.main; if (!l.n) return; const R = ro.geometry.drawRange; R.start = l.s[0] / 4; R.count = l.c[0]; draw.call(this, ro, info); const pass = this.get(ro.context).currentPass; for (let i = 1; i < l.n; i++) pass.drawIndexed(l.c[i], 1, l.s[i] / 4, 0, 0); };
}
function poolCheck() { // once a picture, when all places are known
  if (!POOL.live) return; const t0 = performance.now(); if (POOL.q.length) { do { if (POOL.q[0].next().done) POOL.q.shift(); } while (POOL.q.length && performance.now() - t0 < 1.5); }
  let bad = null; for (const C of POOL.L) for (const e of C.L) { const o = e.o, w = o.matrixWorld.elements, W = e.w; if (o.layers.mask) { e.mask |= o.layers.mask; o.layers.mask = 0; }
    if (o.material !== e.m || o.geometry !== e.g || o.parent !== C.p || o.receiveShadow !== e.rs || o.renderOrder !== e.ro || e.m.transparent || e.g.attributes.position.version !== e.ver || e.g.attributes.uv?.version !== e.uv || w[12] !== W[12] || w[13] !== W[13] || w[14] !== W[14] || w[0] !== W[0] || w[1] !== W[1] || w[2] !== W[2] || w[5] !== W[5] || w[6] !== W[6] || w[8] !== W[8] || w[10] !== W[10]) (bad ||= []).push(e); }
  if (bad) for (const e of bad) poolDrop(e);
  if (POOL.sort++ % 10 === 0) { const p = camera.position; for (const C of POOL.L) C.far = Math.hypot(C.x - p.x, C.y - p.y, C.z - p.z) - C.d; POOL.L.sort((a, b) => a.far - b.far); } // near things first, they hide the rest
  POOL.ms += (performance.now() - t0 - POOL.ms) * .05;
}
function poolPass(cam, mask = cam.layers.mask) { // which shapes this view needs
  if (!POOL.live) return; const shade = cam === sun.shadow.camera, flat = !shade && !!scene.overrideMaterial, k = shade ? 'sh' : 'main', F = POOL.fr, s = POOL.s;
  F.setFromProjectionMatrix(POOL.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); for (const r of POOL.runs.values()) r[k].n = 0; for (const r of POOL.any) r[k].n = 0;
  for (const C of POOL.L) { let t = C.p; while (t && t !== scene && t.visible) t = t.parent; if (t !== scene) continue; s.center.set(C.x, C.y, C.z); s.radius = C.d; if (!F.intersectsSphere(s)) continue;
    for (const e of C.L) { const o = e.o; if (!o.visible || !(e.mask & mask) || !e.m.visible || (shade || POOL.cast) && !(o.castShadow || POOL.cast && o.userData.cityCaster)) continue; s.center.set(e.x, e.y, e.z); s.radius = e.d; if (!F.intersectsSphere(s)) continue; poolPut((flat || shade && !e.cut ? e.any : e.r)[k], e.b, e.n); } }
  for (const r of POOL.runs.values()) { r.o.visible = r[k].n > 0; r.o.castShadow = shade; } for (const r of POOL.any) { r.o.visible = r[k].n > 0; r.o.castShadow = shade; }
}
async function poolBoot(step) { // behind the loading screen, after the shaders are made: the first views are drawn once from the shared buffers
  poolStart(); if (!POOL.live || benchMode) return; for (const C of chunks.values()) poolLater(C.group); let k = 0;
  while (POOL.q.length) { if (POOL.q[0].next().done) POOL.q.shift(); if (++k % 12 === 0) await step('Packing small shapes…', 99); }
  const yaw = player.yaw; for (let i = 1; i <= 4; i++) { player.yaw = yaw + i * Math.PI / 2; updatePlayer(0, 0); WATER.last = -99; WATER.warm = true; mirrorSet(0); updateWater(); updateMirror(); composer.render(0); WATER.warm = false; if (WEBGPU) await renderer.backend.device.queue.onSubmittedWorkDone(); await new Promise(r => requestAnimationFrame(r)); } player.yaw = yaw; updatePlayer(0, 0);
}
