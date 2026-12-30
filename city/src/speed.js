// ---------- Speed: less work for the same picture ----------
// 1. One builder in a picture. Blocks, landmarks and detailed cars are built beside the game in slices of about 5 ms. Several at once used to take a slice each, 17 ms and more together: the stutter on the way through the town.
const TURN = { n: 0, used: false, wait: false };
function turnStart() { TURN.n++; TURN.used = false; }
function myTurn(urgent) { if (urgent) return true; if (TURN.used) { TURN.wait = true; return false; } return TURN.used = true; }
function streamTurn(near) { if (!near && TURN.wait && TURN.n & 1) { TURN.wait = false; return false; } return TURN.used = true; } // blocks and the others in turn

// 2. What stands wholly behind the nearest houses is not drawn. The graphics card counts whether a single point of the box around a block or a landmark passes the depth test (occlusion query);
// after three pictures without one the whole group is left out of the main view, but not out of the shadows and the mirror images. The boxes are larger than what they hold, so a group is back before it comes into view.
// "?occ=0" switches it off, for comparison.
const OCC = { on: new URLSearchParams(location.search).get('occ') !== '0', L: new Map(), hid: [], gone: [], n: 0, rot: 0, p: new THREE.Vector3(1e9, 0, 0), d: new THREE.Vector3(), fr: new THREE.Frustum(), M: new THREE.Matrix4(), box: null, wait: [], pool: [], main: false, tiles: 0, water: 0, busy: null, age: 0, beat: null, fresh: 0, v: 0, t: 1e12, PAD: 3, LAG: WEBGPU ? 6 : 2 };
if (window.__W) window.__occ = () => OCC;
function occFrustum() { camera.updateMatrixWorld(); OCC.M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); OCC.fr.setFromProjectionMatrix(OCC.M, camera.coordinateSystem); }
function* occBox(E) { // the box around everything in the group, a few shapes in a picture
  const b = new THREE.Box3(), t = new THREE.Box3(), L = []; E.g.updateMatrixWorld(); let bad = false; E.g.traverse(o => { if (o.isLight) bad = true; if (o.isMesh || o.isLine || o.isPoints || o.isSprite) L.push(o); }); E.count = E.g.children.length;
  if (bad) { E.never = true; return; } // a light that comes and goes would mean new shaders for everything
  for (const o of L) { const g = o.geometry; if (!g) continue; if (o.isSprite || g.isInstancedBufferGeometry) { E.never = true; return; }
    if (o.isInstancedMesh || o.isBatchedMesh) { if (!o.boundingBox) o.computeBoundingBox(); t.copy(o.boundingBox); } else { if (!g.boundingBox) g.computeBoundingBox(); t.copy(g.boundingBox); }
    if (o.frustumCulled === false && !t.isEmpty()) t.expandByScalar(4); // drops of a fountain, cabins, glows: they move or are drawn larger than their points
    if (!t.isEmpty()) b.union(t.applyMatrix4(o.matrixWorld)); yield; }
  if (b.isEmpty() || !isFinite(b.min.x + b.max.x)) { E.never = true; return; } E.b = b.expandByScalar(OCC.PAD);
}
function occAdd(g) { if (!OCC.L.has(g)) OCC.L.set(g, { g, b: null, miss: 0, job: null, m: null, never: false, count: 0, inside: false }); }
// A pane of plain tinted glass is one sheet: drawing first its back and then its front shows the same, but three.js looked the shader up three times for it in every picture.
const PANE = new WeakSet();
function singlePane(root) { root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (!PANE.has(m)) { PANE.add(m); if (m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass && !m.map && !m.depthWrite && m.opacity < .7 && !m.isShaderMaterial) m.forceSinglePass = true; } }); }
function occCount(g) { const c = g.userData.occ; if (c && c[0] === g.children.length) return c; let n = 0, i = 0; g.traverse(q => { if (q.isMesh) n++; if (q.isInstancedMesh) i++; }); singlePane(g); return g.userData.occ = [g.children.length, n, i]; } // counted again only when something was added
function occScan() {
  const live = new Set(), deep = (g, k) => { for (const o of g.children) if (o.isGroup && o.children.length) { const n = occCount(o)[1]; if (n >= k) { occAdd(o); live.add(o); } } };
  for (const C of chunks.values()) if (C.group.parent) { occAdd(C.group); live.add(C.group); deep(C.group, 8); }
  const not = new Set([OCC.box, WATER.group, VEG.group, VEG.ground, beam]); for (const o of scene.children) if (o.isGroup && !not.has(o) && !live.has(o) && !o.userData.moves) { const [, n, i] = occCount(o); if (n >= 8 && !i) { occAdd(o); live.add(o); } }
  for (const [g, E] of OCC.L) if (!live.has(g)) { if (E.m) E.m.removeFromParent(); OCC.L.delete(g); } else if (!E.never && E.count !== g.children.length && !E.job) E.job = occBox(E);
}
function occQuery(o, tell) { // the card answers two or three pictures later; nobody waits for it
  if (WEBGPU) { o.occlusionTest = true; o.onBeforeRender = (r, s, cam) => { if (OCC.main && cam === camera) OCC.now.push([null, tell, !r.isOccluded(o)]); }; return; }
  const gl = renderer.getContext();
  o.onBeforeRender = (r, s, cam) => { if (!OCC.main || cam !== camera || OCC.busy) return; const q = OCC.pool.pop() || gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q); OCC.busy = [q, tell]; };
  o.onAfterRender = () => { if (!OCC.busy || OCC.busy[1] !== tell) return; gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); OCC.now.push(OCC.busy); OCC.busy = null; };
}
function occStart() {
  const mat = new (WEBGPU ? TX.MeshBasicNodeMaterial : THREE.MeshBasicMaterial)({ colorWrite: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, fog: false, forceSinglePass: true }), geo = new THREE.BoxGeometry(1, 1, 1);
  OCC.make = tell => { const m = new THREE.Mesh(geo, mat); m.renderOrder = 1e6; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; occQuery(m, tell); OCC.box.add(m); return m; };
  OCC.box = new THREE.Group(); OCC.box.name = 'occlusion boxes'; OCC.box.visible = false; scene.add(OCC.box); OCC.pulse = OCC.make('pulse'); OCC.sure = OCC.make('sure'); // a small box in front of the eye: if even that is not seen, the answers of this picture count for nothing
  if (WEBGPU) { const real = renderer.render; renderer.render = function (sc, cam) { if (cam !== sun.shadow.camera || !OCC.gone.length) return real.apply(this, arguments); for (const g of OCC.gone) g.visible = true; try { return real.apply(this, arguments); } finally { for (const g of OCC.gone) g.visible = false; } }; return; }
  const real = renderer.shadowMap.render; renderer.shadowMap.render = function (...a) { for (const g of OCC.gone) g.visible = true; try { return real.apply(this, a); } finally { for (const g of OCC.gone) g.visible = false; } }; // they still cast their shadows
}
function occRead() {
  if (WEBGPU) { const R = OCC.wait; OCC.wait = []; for (const F of R) if (F.age === OCC.age) occTake(F.map(([, k, hit]) => [k, hit])); return; }
  const gl = renderer.getContext();
  while (OCC.wait.length) { const F = OCC.wait[0]; if (F.age !== OCC.age) { if (F.some(([q]) => !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))) break; OCC.wait.shift(); for (const [q] of F) OCC.pool.push(q); continue; } if (F.some(([q]) => !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))) break; OCC.wait.shift();
    occTake(F.map(([q, k]) => { OCC.pool.push(q); return [k, !!gl.getQueryParameter(q, gl.QUERY_RESULT)]; }));
  }
}
function occTake(R) {
  { const p = R.find(r => r[0] === 'pulse'); if (p && p[1] !== OCC.beat) { OCC.beat = p[1]; OCC.fresh = OCC.n; } R = R.filter(r => r[0] !== 'pulse'); }
  if (!R.some(r => r[0] === 'sure' && r[1])) { for (const E of OCC.L.values()) E.miss = 0; OCC.water = 0; return; }
  let w = 0, wet = false; for (const [k, hit] of R) if (k === 'water') { w++; wet ||= hit; } else if (k !== 'sure') { if (hit && k.miss > OCC.LAG) k.hold = performance.now() + 1500; k.miss = hit ? 0 : k.miss + 1; } if (w) OCC.water = wet ? 0 : OCC.water + 1;
}
const _oc = { v: new THREE.Vector3(), d: new THREE.Vector3(), s: new THREE.Vector3() };
function occBefore() { // before the mirror of the street, which leaves out the same groups: seen from under the ground they are hidden still better
  if (!OCC.on || WATER.warm || !chunks.size) return; if (!OCC.box) occStart(); OCC.n++; occFrustum(); OCC.now = []; occRead(); if (OCC.n % 30 === 1) occScan();
  const t0 = performance.now(); for (const E of OCC.L.values()) if (E.job) { while (E.job && performance.now() - t0 < .5) if (E.job.next().done) E.job = null; if (E.job) break; }
  const p = camera.position, d = camera.getWorldDirection(_oc.d); const step = p.distanceTo(OCC.p); if (step > 4) { OCC.age++; for (const E of OCC.L.values()) E.miss = 0; } // after a jump the old answers count for nothing
  OCC.v += (step / Math.max(.004, (t0 - OCC.t) / 1000) - OCC.v) * (step > 4 ? 0 : .1); OCC.t = t0; const need = OCC.v > 2.5 ? 24 : OCC.LAG; // on the move a block has to be out of sight for longer, and one that came into view stays for a while
  OCC.rot = d.dot(OCC.d) < .99999 ? 0 : OCC.rot + 1; OCC.p.copy(p); OCC.d.copy(d);
  // A second small box is in view for four pictures and out of it for four. When the answers no longer follow it, the card is busy and they are old: then everything is drawn.
  if (OCC.n - OCC.fresh > 14 || OCC.wait.length > 8) for (const E of OCC.L.values()) E.miss = 0;
  { const q = OCC.pulse; q.matrix.makeScale(.02, .02, .02).setPosition(_oc.v.copy(p).addScaledVector(d, (OCC.n & 4 ? 1 : -1) * (camera.near + .3))); q.matrixWorld.copy(q.matrix); q.visible = true; }
  const m = OCC.sure; m.matrix.makeScale(.02, .02, .02).setPosition(_oc.v.copy(p).addScaledVector(d, camera.near + .3)); m.visible = true; let k = 0;
  for (const E of OCC.L.values()) { if (E.m) E.m.visible = false; if (!E.b || E.job || E.never || !E.g.visible) { E.miss = 0; continue; } k++;
    if (E.b.containsPoint(p) || E.b.distanceToPoint(p) < 3 || !OCC.fr.intersectsBox(E.b)) { E.miss = 0; continue; }
    let whole = true; const b = E.b; for (let i = 0; i < 8 && whole; i++) { _oc.v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); for (let q = 0; q < 4; q++) if (OCC.fr.planes[q].distanceToPoint(_oc.v) < 0) { whole = false; break; } }
    if (!whole && OCC.rot < 8) { E.miss = 0; continue; } // while the head turns, only what is completely in the picture may be left out
    if (WEBGPU || E.miss || (OCC.n + k) % 6 === 0) { E.m ||= OCC.make(E); b.getSize(_oc.s); E.m.matrix.makeScale(_oc.s.x, _oc.s.y, _oc.s.z).setPosition(b.getCenter(_oc.v)); E.m.visible = true; }
    if (E.miss > need && t0 > (E.hold || 0)) { E.g.visible = false; OCC.gone.push(E.g); } }
  OCC.box.visible = true; OCC.box.updateMatrixWorld(true); for (const E of OCC.L.values()) if (E.m?.visible) E.m.matrixWorld.copy(E.m.matrix); m.matrixWorld.copy(m.matrix); OCC.box.visible = false;
}
function occMain() { if (!OCC.gone || !OCC.box || WATER.warm || !OCC.on) return; OCC.main = OCC.box.visible = true; }
function occAfter() { if (!OCC.main) return; OCC.main = false; OCC.box.visible = false; for (const g of OCC.gone) g.visible = true; OCC.last = OCC.gone.length; OCC.gone.length = 0; if (OCC.now.length) { OCC.now.age = OCC.age; OCC.wait.push(OCC.now); } }
// 3. The mirror image of the town on the river is not drawn while houses hide all of the water.
const waterHidden = () => OCC.on && !WATER.warm && WATER.n > 0 && OCC.water > OCC.LAG + 1;
// 4. The shadows are drawn once in a picture. The pass for the soft shade in the corners used to draw all of them again.
function shadowOnce() { sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; }
// 5. A flag that nobody sees keeps still.
const flagSeen = (e, far, w) => { if (far < 40) return true; const b = OCC.ball ||= new THREE.Sphere(); b.center.set(e[12], e[13], e[14]); b.radius = w * 2 + 2; return OCC.fr.intersectsSphere(b); };
