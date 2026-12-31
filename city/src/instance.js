// ---------- Geometry instancing: a repeated thing is kept once in graphics memory and drawn many times ----------
// Street furniture (benches, bins, flower beds, tree grates, chairs, tables, bicycles, lamp posts, bollards) used to be copied vertex by vertex into every block.
// Now a shape is built once; each place in the street holds only a matrix. All shapes of one material sit in one THREE.BatchedMesh: a single multi-draw per material
// for the whole loaded town, with every object culled on its own, in WebGL 2 and WebGPU alike. "?inst=0" draws everything the old way, for comparison.
const INS = { on: new URLSearchParams(location.search).get('inst') !== '0', B: new Map(), all: [], placed: 0, merged: 0 };
function insMat(m) { // a twin of the material, so that WebGL does not switch the program of the original back and forth
  const u = m.userData; m.userData = {}; const c = m.clone(); m.userData = u; c.userData = { ...u, own: false }; c.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; c.name = m.name; return c;
}
function insMesh(m, n, v, i, cast, receive = true) { const b = new THREE.BatchedMesh(n, v, i, m); b.sortObjects = false; b.frustumCulled = false; b.castShadow = cast; b.receiveShadow = receive; b.name = 'instances'; INS.all.push(b); return b; }
function insPool(m, cast) { // the pool of one material; objects that cast no shadow (distant blocks) have their own
  let P = INS.B.get(m); if (!P) INS.B.set(m, P = []); let p = P[+cast]; if (p) return p; p = P[+cast] = { b: insMesh(surfaceNoise(insMat(m)), cast ? 4096 : 1024, cast ? 24000 : 8000, cast ? 60000 : 20000, cast), g: new Map(), n: 0, v: 0, i: 0, max: cast ? [4096, 24000, 60000] : [1024, 8000, 20000] }; scene.add(p.b); return p;
}
function insShape(p, g) { let k = p.g.get(g); if (k !== undefined) return k; const v = g.attributes.position.count, i = g.index.count; if (p.v + v > p.max[1] || p.i + i > p.max[2]) return -1; p.v += v; p.i += i; p.g.set(g, k = p.b.addGeometry(g)); return k; }
function insPlace(list, M, to = TGT) { // list: [shape, matrix]; shape.parts: [{ k: material name, g, cast }]
  const by = new Map(), tag = new THREE.Object3D(), H = tag.userData.ins = []; for (const [S, X] of list) (by.get(S) || by.set(S, []).get(S)).push(X);
  for (const [S, L] of by) for (const q of S.parts) { const p = insPool(M[q.k], q.cast && !!CK && CK.level < 2), k = insShape(p, q.g);
    for (const X of L) { if (k < 0 || p.n >= p.max[0]) { const o = new THREE.Mesh(q.g.clone().applyMatrix4(X), M[q.k]); o.castShadow = q.cast; o.receiveShadow = true; to.add(o); continue; } const id = p.b.addInstance(k); p.b.setMatrixAt(id, X); p.n++; H.push(p, id); INS.placed++; } p.b.visible = p.n > 0; }
  tag.name = 'instance-tag'; to.add(tag);
}
function insFree(tag) { const H = tag.userData.ins; for (let i = 0; i < H.length; i += 2) { H[i].b.deleteInstance(H[i + 1]); H[i].b.visible = --H[i].n > 0; INS.placed--; } H.length = 0; }
// ---- shaders of a new block are handed to the driver soon after the block arrives, not when its first wall comes into view: that stopped the picture for up to a second ----
// One new shader every fourth picture (WebGL 2; the driver compiles beside the game). All at once had crashed the browser's graphics process.
const WARM = { q: [], known: new Set(), n: 0, lanes: 4 };
// The painted ground never waits: each tile has a material of its own but all share two shaders, and the far landscape is already cut away under it. In a fast flight up to 120 tiles stood in this queue, and white sky showed through the holes.
function warmBlock(C) { C.group.traverse(o => { if (!o.isMesh || !o.visible || Array.isArray(o.material) || o.material.userData.own) return; const k = [o.material.uuid, !!o.isInstancedMesh, !!o.isBatchedMesh, o.receiveShadow, Object.keys(o.geometry.attributes).join()].join(); if (!WARM.known.has(k)) { WARM.known.add(k); if (WEBGPU && !WARM.open) return; WARM.q.push(o); if (WEBGPU) { o.visible = false; } } }); }
// Behind the loading screen the shaders of the whole town are made a few at a time, and the next few only when the graphics card has drawn with the last ones.
// Hundreds at once kept every thread of the shader compilers busy together, and one load in three ended with a crash inside them (dxcompiler.dll, nvgpucomp64.dll) and a white canvas.
async function warmSlowly(step, size = 10) {
  const L = []; scene.traverseVisible(o => { if (o.isMesh && o.layers.mask) L.push([o, o.layers.mask]); }); const gl = WEBGPU ? null : renderer.getContext(); for (const q of L) q[0].layers.mask = 0; WATER.warm = true; if (WEBGPU) lineUp();
  if (!WEBGPU) { // every shader alone, with the graphics card idle, before anything is drawn with it (see LAZY)
    const wait = t => new Promise(r => setTimeout(r, t)), idle = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (!gl.isContextLost() && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await wait(1); gl.deleteSync(f); };
    const P = renderer.info.programs; let n = 0; await idle();
    for (const [o] of L) { if (!o.material) continue; const ch = o.children, k = P.length; o.children = []; renderer.setRenderTarget(composer.renderTarget1); try { renderer.compile(o, camera, scene); } finally { o.children = ch; renderer.setRenderTarget(null); }
      if (P.length > k) { for (const p of P.slice(k)) while (!gl.isContextLost() && !p.isReady()) await wait(1); if (!(n++ % 8)) await step('Preparing GPU shaders: ' + n, 95); } }
  }
  for (let i = 0; i < L.length; i += size) {
    const B = L.slice(i, i + size); for (const [o, m] of B) o.layers.mask = m; WATER.last = -99; mirrorSet(0); updateWater(); updateMirror(); composer.render(0); for (const [o] of B) o.layers.mask = 0;
    if (WEBGPU) { // what is new is made one by one while nothing is drawn, then drawn with
      for (let made = -1, k = 0; made !== WARM.made && k < 6; k++) { made = WARM.made; while (WARM.line && !graphicsLost.on) await new Promise(r => setTimeout(r, 2)); if (k || WARM.made) { for (const [o, m] of B) o.layers.mask = m; WATER.last = -99; mirrorSet(0); updateWater(); updateMirror(); composer.render(0); for (const [o] of B) o.layers.mask = 0; } }
      await renderer.backend.device.queue.onSubmittedWorkDone(); } else { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let k = 0; k < 400 && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED; k++) await new Promise(r => setTimeout(r, 4)); gl.deleteSync(f); }
    if (!(i / size % 6)) await step('Preparing GPU shaders: ' + Math.round(i / L.length * 100) + ' %', 95);
  }
  for (const [o, m] of L) o.layers.mask = m; WARM.slow = L.length;
}
// WebGPU: every pipeline of the city is made in the background, four side by side (one takes 0.2 to 0.5 s). Made on the spot, one after another without a pause, they lost the device with a false "out of memory".
const copyPlan = v => { if (!v || typeof v !== 'object' || v instanceof GPUShaderModule || v instanceof GPUPipelineLayout) return v; if (Array.isArray(v)) return v.map(copyPlan); const o = {}; for (const k in v) if (v[k] !== undefined && v[k] !== null) o[k] = copyPlan(v[k]); return o; }; // three.js uses the same description object again
function lineUp() {
  if (WARM.line !== undefined) return; turnShaders(); const B = renderer.backend, device = B.device, pipe = B.createRenderPipeline, draw = B.draw;
  B.createRenderPipeline = function (ro, p) { if (ro.scene === scene && ro.material.userData.own) for (const q of [ro.pipeline, ro.pipeline.vertexProgram, ro.pipeline.fragmentProgram]) q.usedTimes++; /* the shaders of the ground are kept for good, also while no such tile is near */ return pipe.call(this, ro, p === null && ro.scene === scene ? [] : p); };
  B.draw = function (ro, info) { const P = this.get(ro.pipeline); if (P.pipeline === undefined && ro.scene === scene) return WARM.late = (WARM.late || 0) + 1; return draw.call(this, ro, info); };
  const make = device.createRenderPipelineAsync.bind(device), Q = []; let busy = 0; WARM.line = 0;
  // now and then a compiler reports a false "out of memory" for one pipeline: without a second try that object stayed invisible for good
  const again = (d, n) => make(d).catch(async e => { if (!n || graphicsLost.on) throw e; WARM.again = (WARM.again | 0) + 1; await new Promise(r => setTimeout(r, 250)); return again(d, n - 1); });
  const next = () => { while (busy < WARM.lanes && Q.length) { const [d, ok, no] = Q.shift(); busy++; again(d, 3).then(ok, no).finally(() => { busy--; WARM.line--; next(); }); } };
  device.createRenderPipelineAsync = plan => { WARM.line++; WARM.made = (WARM.made | 0) + 1; return new Promise((ok, no) => { Q.push([copyPlan(plan), ok, no]); next(); }); };
}
// WebGPU: before a pipeline can be made, three.js writes the text of its shader, 5 to 40 ms for every new kind of object, on the spot. A street with ten new kinds stopped the picture for 0.1 to 0.25 s.
// Now a picture spends only so much on it; what did not get its turn is left out for that picture, like an object whose pipeline is still being made. What the walker sees goes before mirrors.
const STX = { on: !/[?&]turn=0/.test(location.search), free: false, ms: 7, spent: 0, n: 0, all: 0, late: 0, main: 0, owed: 0, log: [], wait: Symbol('shader text not written yet') };
function turnShaders() {
  const N = renderer._nodes, make = N.getForRender, draw = renderer._renderObjectDirect;
  N.getForRender = function (ro, y = null) {
    if (y !== null || this.get(ro).nodeBuilderState !== undefined || this.nodeBuilderCache.has(this.getForRenderCacheKey(ro))) return make.call(this, ro, y);
    const main = ro.camera === camera, free = STX.top !== ro.object || !WARM.open || WATER.warm || STX.free || ro.scene !== scene || ro.material.userData.own;
    if (!free && STX.on && (STX.spent > (performance.now() < WARM.all ? 9 : STX.ms) || !main && STX.owed)) { STX.late++; if (main) STX.main++; throw STX.wait; }
    const t = performance.now(), r = make.call(this, ro, y), d = performance.now() - t; STX.spent += d; STX.n++; STX.all += d; if (WARM.open && STX.log.length < 600) STX.log.push([Math.round(t), +d.toFixed(1), main ? 'main' : ro.camera.type, ro.material.type, ro.material.name || ro.object.name || ro.object.parent?.name || '', ro.object.isInstancedMesh ? 'I' : ro.object.isBatchedMesh ? 'B' : '']); return r;
  };
  // An object that was put off and then left the town had never counted itself in for the uniforms it shares with others, yet three.js counted it out: the shared buffer was destroyed under
  // the rest, drawing failed with "parameter 1 is not of type 'GPUBuffer'" and the picture could stay black.
  const Bn = renderer._bindings, drop = Bn.deleteForRender; Bn.deleteForRender = function (ro) { if (this.get(ro).initialized === true) return drop.call(this, ro); STX.gone = (STX.gone || 0) + 1; this.delete(ro); };
  // only an object whose drawing is caught right here may be put off: thrown from anywhere else, the note went through the whole picture and the game stood still for good
  const f = function (...a) { const was = STX.top; STX.top = a[0]; try { return draw.apply(this, a); } catch (e) { if (e !== STX.wait) throw e; } finally { STX.top = was; } };
  if (renderer._handleObjectFunction === draw) renderer._handleObjectFunction = f; renderer._renderObjectDirect = f;
}
function warmGPU() { // WebGPU: new materials come in one per picture, and the pipeline of anything in the city is made in the background: until it is ready that object is left out.
  // Before this the picture stood still for up to three seconds when a street with many new materials arrived. Only the post chain still waits for its pipelines.
  if (!WARM.open) { WARM.open = true; lineUp(); } STX.spent = 0; STX.owed = STX.main; STX.main = 0;
  if (WATER.warm) return; const far = Math.hypot(player.x - (WARM.x ?? 1e9), player.z - WARM.z) > 40, t = performance.now(); WARM.x = player.x; WARM.z = player.z; if (far) WARM.all = t + 6000; // after a jump nothing is held back
  const all = t < WARM.all; for (let n = 0; WARM.q.length && (all || (n ? n < WARM.q.length / 10 : ++WARM.n % 3 === 0)); n++) { const o = WARM.q.shift(); if (o.parent) o.visible = true; else n--; }
}
// WebGL: an object is drawn only when its shader is ready. The driver compiles it beside the game; before this, a street with new kinds of material held the whole picture for
// three seconds and more. The rule for large shaders is strict, for NVIDIA's compiler (nvgpucomp64.dll) crashed, and with it the browser's graphics process, when it had to make one
// while the card drew with others for the first time: one shader is made, it is drawn with, the card finishes that picture, and only then the next one is begun.
const LAZY = { live: false, on: false, open: true, cur: new Set(), fence: null, sig: new Set(), seen: new WeakSet(), late: 0, made: 0, wait: Symbol('shader not ready'), shut: Symbol('not its turn') };
function lazyShaders() {
  renderer.debug.checkShaderErrors = /[?&]shaderlog=1/.test(location.search); // reading the logs waits for the driver, up to 0.1 s for every new shader
  const P = renderer.info.programs, push = P.push, draw = renderer.renderBufferDirect, gl = renderer.getContext(), create = gl.createProgram;
  gl.createProgram = function () { if (LAZY.on && !LAZY.open) throw LAZY.shut; return create.call(gl); };
  P.push = function (p) { const u = p.getUniforms, a = p.getAttributes, guard = f => function () { if (p.isReady()) { p.getUniforms = u; p.getAttributes = a; } else if (LAZY.on) throw LAZY.wait; return f.call(p); }; p.getUniforms = guard(u); p.getAttributes = guard(a); if (LAZY.live) { LAZY.cur.add(p); LAZY.open = false; LAZY.made++; } return push.call(P, p); };
  renderer.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) {
    if (!LAZY.live || sc !== scene) return draw.call(renderer, cam, sc, geo, mat, obj, grp);
    if (!LAZY.seen.has(mat)) { const k = [mat.type, mat.customProgramCacheKey(), !!mat.map, !!mat.normalMap, !!mat.roughnessMap, !!mat.metalnessMap, !!mat.emissiveMap, !!mat.alphaMap, !!mat.aoMap, mat.vertexColors, mat.transparent, mat.alphaTest > 0, mat.side, mat.flatShading, !!mat.envMap, !!obj.isInstancedMesh, !!obj.isBatchedMesh, obj.receiveShadow, JSON.stringify(mat.defines)].join(); if (!LAZY.sig.has(k)) { if (!LAZY.open) { LAZY.late++; return; } LAZY.sig.add(k); } LAZY.seen.add(mat); }
    LAZY.on = true; try { draw.call(renderer, cam, sc, geo, mat, obj, grp); } catch (e) { if (e === LAZY.shut) mat.needsUpdate = true; else if (e !== LAZY.wait) throw e; LAZY.late++; } finally { LAZY.on = false; }
  };
}
function lazyTurn() { // once per picture, before it is drawn
  if (LAZY.open) return; const gl = renderer.getContext();
  if (LAZY.cur.size) { for (const p of LAZY.cur) if (!p.program || p.isReady()) LAZY.cur.delete(p); if (!LAZY.cur.size) LAZY.fence = 1; } // this picture is the first drawn with it
  else if (LAZY.fence === 1) { LAZY.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
  else if (gl.clientWaitSync(LAZY.fence, 0, 0) !== gl.TIMEOUT_EXPIRED) { gl.deleteSync(LAZY.fence); LAZY.fence = null; LAZY.open = true; }
}
function warmStep() {
  if (WEBGPU) return warmGPU();
  if (!LAZY.live) { lazyShaders(); LAZY.live = true; }
  lazyTurn(); if (!LAZY.open) return;
  if (!WARM.q.length || WATER.warm || ++WARM.n % 4) return; let o; do o = WARM.q.shift(); while (o && !o.parent); if (!o) return;
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer); renderer.compile(o, camera, scene); renderer.setRenderTarget(was);
}
// ---- many separate meshes of one material that never move: one draw, and equal shapes are stored once ----
function insSame(a, b, o) { // the same shape at another place?
  for (const k in a.attributes) { const A = a.attributes[k].array, B = b.attributes[k]?.array; if (!B || A.length !== B.length) return false; const p = k === 'position'; for (let i = 0; i < A.length; i++) if (Math.abs(A[i] - B[i] + (p ? o[i % 3] : 0)) > .0015) return false; }
  const I = a.index?.array, J = b.index?.array; if (!I !== !J || I && I.length !== J.length) return false; if (I) for (let i = 0; i < I.length; i++) if (I[i] !== J[i]) return false; return true;
}
function insStatic(root, least = 4) {
  if (!INS.on) return 0; const by = new Map(); let saved = 0;
  for (const o of root.children) { if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.children.length || !o.visible || Array.isArray(o.material) || o.material.transparent || o.material.isShaderMaterial || o.customDepthMaterial || o.geometry.morphAttributes.position || o.layers.mask !== 1 || o.renderOrder || o.geometry.drawRange.count !== Infinity || Object.values(o.geometry.attributes).some(a => a.isInterleavedBufferAttribute)) continue;
    const g = o.geometry, k = [o.material.uuid, o.castShadow, o.receiveShadow, !!g.index, Object.keys(g.attributes).sort().map(n => n + g.attributes[n].itemSize + g.attributes[n].array.constructor.name)].join(); (by.get(k) || by.set(k, []).get(k)).push(o); }
  for (const L of by.values()) { if (L.length < least) continue; const U = [], at = []; let v = 0, n = 0; for (const o of L) { const g = o.geometry, p = g.attributes.position.array; o.updateMatrix(); let hit = null; for (const u of U) { const q = u.g.attributes.position.array; if (q.length !== p.length) continue; const d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; if (insSame(u.g, g, d)) { hit = [u, d]; break; } }
      if (!hit) { U.push(hit = { g }); hit = [hit, null]; v += g.attributes.position.count; n += g.index ? g.index.count : 0; } at.push([hit[0], hit[1] ? o.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(...hit[1])) : o.matrix.clone()]); }
    const f = L[0], b = insMesh(f.material, L.length, v, n, f.castShadow, f.receiveShadow); Object.assign(b.userData, f.userData, { big: L.some(o => { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius > 22; }) });
    for (const [u, X] of at) { u.id ??= b.addGeometry(u.g); b.setMatrixAt(b.addInstance(u.id), X); } b.geometry.userData.keep = L.some(o => o.geometry.userData.keep); root.add(b); for (const o of L) { root.remove(o); o.geometry.dispose(); } saved += L.length - 1; }
  INS.merged += saved; return saved;
}
if (window.__W) window.__turn = STX;
