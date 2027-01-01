// --- planar reflections on streets and floors, and the emissive marker the bloom reads. Both live in the last step of every standard
// material (three's fog step: a GLSL chunk on WebGL, scene.fogNode on WebGPU), so every street, square and hall floor has them without code of its own. ---
// One tilted mirror plane follows the ground in front of the walker. The scene is drawn once more from below that plane (MIR.rt), copied with mip levels
// (MIR.out: a material may not read the target it is being drawn into) and laid over whatever lies in the plane: puddles, a damp film, polished stone.
// MIR.roof is a small depth picture from straight above: under a roof, a bridge or a parked car the ground stays dry.
const STREET = { Dry: 0, Damp: .34, Wet: .62, 'After rain': .92, Rain: .8 };
const FXS = { street: STREET[envQuery.get('street') || envSaved.street] !== undefined ? (envQuery.get('street') || envSaved.street) : 'Damp' };
const MIR = { q: quality.mirror, on: false, n: 0, last: -99, frame: 0, ms: 0, plane: new THREE.Vector4(0, 1, 0, -30), R: 64, TOP: 70, DEEP: 78,
  g: { m: { elements: new Float32Array(16) }, n: { x: 0, y: 1, z: 0, w: 0 }, p: { x: 0, y: 0, z: 0, w: 0 }, o: { x: 1e6, y: 1e6, z: 64, w: 0 }, t: { 0: null, length: 1 }, r: { 0: null, length: 1 } } }; // plain objects: three clones real vectors and textures per material, these stay shared
const EMK = .34; // emitted light below this only fakes the lamps of a room; above it the surface is a light source
{ const t = MIR.roof = new (WEBGPU ? THREE.RenderTarget : THREE.WebGLRenderTarget)(512, 512, { depthBuffer: true, type: THREE.UnsignedByteType }); t.depthTexture = new THREE.DepthTexture(512, 512, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; }
if (MIR.q) {
  const h = [0, 360, 540, 720][MIR.q], w = Math.round(h * 1.78), RT = WEBGPU ? THREE.RenderTarget : THREE.WebGLRenderTarget;
  MIR.rt = new RT(w, h, { type: THREE.HalfFloatType, samples: 0 });
  MIR.out = new RT(w, h, { type: THREE.HalfFloatType, samples: 0, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  MIR.g.t[0] = MIR.out.texture; MIR.g.r[0] = MIR.roof.depthTexture;
  if (WEBGPU) { MIR.rt.texture.name = 'output'; const u = v => TX.uniform(v).setGroup(TX.renderGroup); // once per pass, not once per object
    MIR.u = { m: u(new THREE.Matrix4()), n: u(new THREE.Vector4(0, 1, 0, 0)), p: u(new THREE.Vector4()), o: u(new THREE.Vector4(1e6, 1e6, 64, 0)) }; }
}
function noMirror(m) { // ground that drinks the water: lawns, soil, the far landscape
  m.userData.noMirror = true; if (!WEBGPU) (m.defines ||= {}).NO_MIRROR = ''; else { const k = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => k() + '|dry'; } return m;
}
// Where the puddles lie, worked out on the processor too: the wheels and feet have to know. The same sums as mirH, mirV and mirWet below and wgPud on WebGPU.
const pudH = (i, j) => { let x = (i - Math.floor(i / 256) * 256) * .1031, y = (j - Math.floor(j / 256) * 256) * .1030; x -= Math.floor(x); y -= Math.floor(y); const d = x * (y + 33.33) + y * (x + 33.33); x += d; y += d; const v = (x + y) * x; return v - Math.floor(v); };
const pudV = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = pudH(i, j), b = pudH(i, j + 1); return (a + (pudH(i + 1, j) - a) * u) * (1 - v) + (b + (pudH(i + 1, j + 1) - b) * u) * v; };
function puddleAt(x, z) { // 0 none .. 1 water; slope, lawn and roofs are asked by the caller
  const w = MIR.q ? STREET[FXS.street] || 0 : 0; if (w < .01) return 0; const q = pudV(x * .17, z * .17) * .58 + pudV(x * .61 + 3.7, z * .61 + 3.7) * .30 + pudV(x * 2.3, z * 2.3) * .12, t = clamp((q - .86 + .5 * w) / .05, 0, 1); return t * t * (3 - 2 * t);
}
const wgPud = WEBGPU ? (() => { const T = TX, h = p0 => { const p = T.fract(p0.sub(T.floor(p0.div(256)).mul(256)).mul(T.vec2(.1031, .1030))).toVar(); p.addAssign(T.dot(p, p.yx.add(33.33))); return T.fract(p.x.add(p.y).mul(p.x)); };
  return T.Fn(([p]) => { const i = T.floor(p).toVar(), f0 = T.fract(p).toVar(), f = f0.mul(f0).mul(T.float(3).sub(f0.mul(2))).toVar(); return T.mix(T.mix(h(i), h(i.add(T.vec2(1, 0))), f.x), T.mix(h(i.add(T.vec2(0, 1))), h(i.add(T.vec2(1, 1))), f.x), f.y); }); })() : null;
const mirrorPars = !MIR.q ? '' : `
#if defined(STANDARD) && !defined(NO_MIRROR) && !defined(USE_ALPHATEST) && !defined(ALPHA_TO_COVERAGE)
 #define USE_MIRROR
 uniform sampler2D mirT[1]; uniform highp sampler2D mirR[1]; uniform mat4 mirM; uniform vec4 mirN, mirP, mirO;
 float mirH(vec2 p){p-=floor(p/256.)*256.;p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 uniform sampler2D ripT[1]; uniform vec4 ripP; ${ripGLSL('ripT[0]', 'ripP')}
 vec4 mWet = vec4(0.); // how flat the street is here, puddle, film of water, open to the sky
 float mirV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mirH(i),mirH(i+vec2(1,0)),f.x),mix(mirH(i+vec2(0,1)),mirH(i+1.),f.x),f.y);}
 vec4 mirWet(vec3 mG) {
  float mD = length(vFogWorld - cameraPosition), mH = dot(mirN.xyz, vFogWorld) + mirN.w, mTol = .14 + .02 * mD;
  float mFlat = smoothstep(.94, .985, dot(mG, mirN.xyz)) * (1. - smoothstep(mTol * .6, mTol, abs(mH))) * (1. - smoothstep(70., 120., mD)) * mirP.w; if (mFlat < .003) return vec4(0.);
  vec2 mR = (vFogWorld.xz - mirO.xy) / (2. * mirO.z) * vec2(1., -1.) + .5; float mOpen = 1.;
  if (all(greaterThan(mR, vec2(0.))) && all(lessThan(mR, vec2(1.)))) mOpen = 1. - smoothstep(.5, 1.5, mirO.w - textureLod(mirR[0], mR, 0.).r * ${MIR.DEEP.toFixed(1)} - vFogWorld.y);
  float mW = mirP.x * mOpen, mQ = mirV(vFogWorld.xz * .17) * .58 + mirV(vFogWorld.xz * .61 + 3.7) * .30 + mirV(vFogWorld.xz * 2.3) * .12, mT = mix(.86, .36, mW);
  return vec4(mFlat, smoothstep(mT, mT + .05, mQ) * step(.01, mW) * smoothstep(.9982, .9994, mG.y), smoothstep(.05, .9, mW) * (.55 + .45 * mQ), mOpen);
 }
#endif`;
// before the light falls on it: a wet street is smoother than a dry one (0.85 dry, 0.2 wet, puddles as smooth as the light model allows) and a puddle hides the grain of the asphalt.
// Lawns soak the water up: green ground gets neither puddles nor a film.
// What the mirror picture is about to show is taken out of the light of the sky, or the street would reflect it twice.
if (MIR.q && !WEBGPU) {
  THREE.ShaderChunk.normal_fragment_maps += `
#ifdef USE_MIRROR
 if (mirP.w > .001) { mWet = mirWet(inverseTransformDirection(nonPerturbedNormal, viewMatrix)); { vec3 c = diffuseColor.rgb; mWet.yz *= 1. - smoothstep(1.35, 1.7, c.g / max(c.b, 1e-3)) * smoothstep(.8, .95, c.g / max(c.r, 1e-3)); } if (mWet.x > .003 && mirP.x > .001) {
  roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .2), mWet.x * mWet.w * smoothstep(.08, .55, mirP.x)); roughnessFactor = mix(roughnessFactor, .03, mWet.x * mWet.y); normal = normalize(mix(normal, nonPerturbedNormal, mWet.x * mWet.y * .95)); vec2 mg = ripG(vFogWorld.xz) * (2. * mWet.x * mWet.y); normal = normalize(normal - (viewMatrix * vec4(mg.x, 0., mg.y, 0.)).xyz); } }
#endif`;
  THREE.ShaderChunk.aomap_fragment += `
#ifdef USE_MIRROR
 reflectedLight.indirectSpecular *= 1. - mWet.x * max(mWet.y, mWet.z);
#endif`;
}
const mirrorFrag = !MIR.q ? '' : `
#ifdef USE_MIRROR
 if (mirP.w > .001) {
  float mD = length(vFogWorld - cameraPosition), mH = dot(mirN.xyz, vFogWorld) + mirN.w, mFlat = mWet.x;
  if (mFlat > .003) {
   vec3 mG = inverseTransformDirection(nonPerturbedNormal, viewMatrix); float mPud = mWet.y, mFilm = mWet.z, mPol = mirP.y * (1. - smoothstep(.22, .5, roughnessFactor)) * (1. - mWet.w);
   float mSm = max(mPud, mPol), mAll = max(mSm, mFilm);
   if (mAll > .01) {
    vec3 mV = (cameraPosition - vFogWorld) / mD; vec2 mB = (inverseTransformDirection(normal, viewMatrix) - mG).xz * mix(.13, .008, mSm), mJ = ripG(vFogWorld.xz) * max(mPud, .3 * mFilm) * 2.2; mB += (viewMatrix * vec4(mJ.x, 0., mJ.y, 0.)).xz * vec2(.45, .75);
    vec4 mC = mirM * vec4(vFogWorld - mirN.xyz * mH, 1.); vec2 mU = mC.xy / mC.w + mB; vec3 mL = vec3(0.); float mRo = clamp(roughnessFactor * mix(17., 8., mPol), 0., 4.4), mS = .0012 + .0047 * mRo, mO = mRo; // the rougher, the more blurred
    for (int i = -2; i <= 2; i++) mL += min(textureLod(mirT[0], clamp(mU + vec2(0., float(i) * mS), .002, .998), mO).rgb, vec3(24.));
    float mF = mix(.02, .05, mPol) + .95 * pow(1. - clamp(dot(mV, normalize(mirN.xyz - vec3(mJ.x, 0., mJ.y) * 2.2)), 0., 1.), 5.);
    gl_FragColor.rgb = mix(gl_FragColor.rgb * (1. - .42 * mFlat * max(mPud, mFilm)) * (1. + mFlat * clamp(dot(mJ, vec2(3.4, 2.6)), -.6, 1.6)), mL * .2, mF * mix(.6, 1., mSm) * mAll * mFlat);
   }
  }
 }
#endif`;
const emitFrag = `
#if defined(OPAQUE) && (defined(STANDARD) || defined(PHONG) || defined(LAMBERT))
 gl_FragColor.a += clamp(dot(totalEmissiveRadiance, vec3(.2126, .7152, .0722)) - ${EMK}, 0., 40.) * emitK;
#endif`;
// the same on WebGPU: called from the fog node with the colour so far
const wetOk = M => MIR.q && (M.isMeshStandardMaterial || M.isMeshStandardNodeMaterial) && !M.mrtNode && !M.alphaToCoverage && !M.alphaTest && !M.userData?.noMirror;
const WETN = WEBGPU && MIR.q ? (() => { const T = TX, U = MIR.u, P = T.positionWorld, N = U.n, G = T.normalWorldGeometry;
  return T.Fn(() => { const o = T.vec4(0).toVar(); T.If(U.p.w.greaterThan(.001), () => { const D = P.sub(T.cameraPosition).length().toVar(), H0 = T.dot(N.xyz, P).add(N.w).toVar(), tol = D.mul(.02).add(.14);
    const flat = T.smoothstep(.94, .985, T.dot(G, N.xyz)).mul(T.float(1).sub(T.smoothstep(tol.mul(.6), tol, H0.abs()))).mul(T.float(1).sub(T.smoothstep(70, 120, D))).mul(U.p.w).toVar();
    T.If(flat.greaterThan(.003), () => { const r = P.xz.sub(U.o.xy).div(U.o.z.mul(2)).add(.5).toVar(), open = T.float(1).toVar();
      T.If(r.x.greaterThan(0).and(r.y.greaterThan(0)).and(r.x.lessThan(1)).and(r.y.lessThan(1)), () => { open.assign(T.float(1).sub(T.smoothstep(.5, 1.5, U.o.w.sub(T.textureLoad(MIR.roof.depthTexture, T.ivec2(r.mul(512))).r.mul(MIR.DEEP)).sub(P.y)))); });
      const w = U.p.x.mul(open).toVar(), n = wgPud, q = n(P.xz.mul(.17)).mul(.58).add(n(P.xz.mul(.61).add(3.7)).mul(.30)).add(n(P.xz.mul(2.3)).mul(.12)).toVar(), t = T.mix(.86, .36, w);
      const dc = T.diffuseColor, soak = T.float(1).sub(T.smoothstep(1.35, 1.7, dc.g.div(T.max(dc.b, 1e-3))).mul(T.smoothstep(.8, .95, dc.g.div(T.max(dc.r, 1e-3))))).toVar();
      o.assign(T.vec4(flat, T.smoothstep(t, t.add(.05), q).mul(T.step(.01, w)).mul(T.smoothstep(.9982, .9994, G.y)).mul(soak), T.smoothstep(.05, .9, w).mul(q.mul(.45).add(.55)).mul(soak), open)); }); }); return o; })().toVar(); })() : null;
if (WETN) { // the material steps of three that the wet street changes: see the GLSL above
  const T = TX, S = T.MeshStandardNodeMaterial.prototype, v = S.setupVariants, n = S.setupNormal, L = T.PhysicalLightingModel.prototype, a = L.ambientOcclusion;
  S.setupVariants = function (b) { v.call(this, b); if (!wetOk(this)) return; const w = WETN, k = MIR.u.p.x, dry = T.roughness.toVar(); T.roughness.assign(T.mix(T.mix(dry, T.min(dry, .2), w.x.mul(w.w).mul(T.smoothstep(.08, .55, k))), .0525, w.x.mul(w.y))); };
  S.setupNormal = function (b) { const o = n.call(this, b); return wetOk(this) && (this.normalMap || this.normalNode || SCAN.on && this.userData?.surfNoise) ? T.mix(o, T.normalViewGeometry, WETN.x.mul(WETN.y).mul(.95)).sub(wgRipView(WETN.x.mul(WETN.y).mul(2))).normalize() : o; };
  L.ambientOcclusion = function (b) { a.call(this, b); if (wetOk(b.material)) b.context.reflectedLight.indirectSpecular.mulAssign(T.float(1).sub(WETN.x.mul(T.max(WETN.y, WETN.z)))); };
}
const wgRipView = k => { const T = TX; if (!RIP.N) return T.vec3(0); const g = wgRip(T.positionWorld.xz).mul(k); return T.cameraViewMatrix.mul(T.vec4(g.x, 0, g.y, 0)).xyz; };
function wgMirror(c) {
  const T = TX, U = MIR.u, P = T.positionWorld, N = U.n, G = T.normalWorldGeometry, flat = WETN.x, pud = WETN.y, film = WETN.z;
  T.If(flat.greaterThan(.003), () => {
    const D = P.sub(T.cameraPosition).length().toVar(), H0 = T.dot(N.xyz, P).add(N.w).toVar(), pol = U.p.y.mul(T.float(1).sub(T.smoothstep(.22, .5, T.roughness))).mul(T.float(1).sub(WETN.w)).toVar();
      const sm = T.max(pud, pol).toVar(), all = T.max(sm, film).toVar();
      T.If(all.greaterThan(.01), () => {
        const rk = T.max(pud, film.mul(.3)).mul(2.2), rg = RIP.N ? wgRip(P.xz).mul(rk).toVar() : T.vec2(0), rj = T.cameraViewMatrix.mul(T.vec4(rg.x, 0, rg.y, 0)).xyz.toVar(), V = T.cameraPosition.sub(P).div(D), cl = U.m.mul(T.vec4(P.sub(N.xyz.mul(H0)), 1)), uv = cl.xy.div(cl.w).add(T.normalWorld.sub(G).xz.mul(T.mix(.13, .008, sm))).add(rj.xz.mul(T.vec2(.45, .75))).toVar(), lod = T.clamp(T.roughness.mul(T.mix(17, 8, pol)), 0, 4.4).toVar(), s = lod.mul(.0047).add(.0012).toVar(), L = T.vec3(0).toVar();
        for (let i = -2; i <= 2; i++) L.addAssign(T.min(T.texture(MIR.out.texture, T.clamp(uv.add(T.vec2(0, s.mul(i))), .002, .998)).level(lod).rgb, 24));
        const F = T.pow(T.float(1).sub(T.clamp(T.dot(V, T.normalize(N.xyz.sub(T.vec3(rg.x, 0, rg.y).mul(2.2)))), 0, 1)), 5).mul(.95).add(T.mix(.02, .05, pol));
        c.assign(T.mix(c.mul(T.float(1).sub(flat.mul(T.max(pud, film)).mul(.42))).mul(flat.mul(T.clamp(T.dot(rg, T.vec2(3.4, 2.6)), -.6, 1.6)).add(1)), L.mul(.2), F.mul(T.mix(.6, 1, sm)).mul(all).mul(flat)));
      });
  });
}
function wgFinish(fogCol, fogAmt) { // scene.fogNode: street mirror, fog, and the light a surface emits stored as alpha above 1
  const T = TX;
  return T.Fn(([amt], builder) => {
    const M = builder.material, c = T.output.rgb.toVar(), a = T.output.a.toVar(), f = amt.toVar(), is = k => M['isMesh' + k + 'Material'] || M['isMesh' + k + 'NodeMaterial'], std = is('Standard') && !M.mrtNode && !M.alphaToCoverage;
    if (NOISEQ.q && std && M.userData?.surfNoise) wgSurface(c);
    if (MIR.q && std && !M.alphaTest && !M.userData?.noMirror) wgMirror(c);
    if (builder.isOpaque() && !M.mrtNode && (is('Standard') || is('Phong') || is('Lambert'))) a.addAssign(T.clamp(T.luminance(T.emissive).sub(EMK), 0, 40).mul(T.float(1).sub(f)));
    return T.vec4(T.mix(c, fogCol, f), a);
  })(fogAmt);
}
// ---- drawing the mirror ----
const _mi = { cam: new THREE.PerspectiveCamera(), top: null, pl: new THREE.Plane(), v: new THREE.Vector4(), q: new THREE.Vector4(), n: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), M: new THREE.Matrix4(), hid: [], pose: new Float64Array(16) };
function mirrorCopy() { // MIR.rt -> MIR.out; mip levels are made after the draw
  if (!MIR.quad) {
    if (WEBGPU) { const m = new TX.MeshBasicNodeMaterial(); m.fog = false; m.colorNode = TX.vec4(TX.min(TX.max(TX.texture(MIR.rt.texture, TX.uv()).rgb, 0), 60), 1); MIR.quad = new TX.QuadMesh(m); MIR.copy = () => MIR.quad.render(renderer); }
    else { const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: MIR.rt.texture } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 vUv;void main(){vec3 c=min(max(texture2D(t,vUv).rgb,0.),60.);if(!(dot(c,c)>=0.))c=vec3(0.);gl_FragColor=vec4(c,1.);}' });
      const s = new THREE.Scene(), o = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); MIR.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); MIR.quad.frustumCulled = false; s.add(MIR.quad); MIR.copy = () => renderer.render(s, o); }
  }
  renderer.setRenderTarget(MIR.out); MIR.copy();
}
function mirrorFlat() { // grey = height, for the look-up on the CPU
  if (!WEBGPU) return new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, depthPacking: THREE.BasicDepthPacking });
  const m = new TX.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }); m.colorNode = TX.vec4(TX.vec3(TX.float(1).add(TX.positionView.z.div(MIR.DEEP))), 1); return m;
}
function mirrorRoof(feet) { // what covers the ground, seen from straight above; drawn again only after a walk of 14 m or when a new block arrives
  const c = _mi.top ||= new THREE.OrthographicCamera(-MIR.R, MIR.R, MIR.R, -MIR.R, 0, MIR.DEEP), p = player, o = MIR.g.o, now = performance.now();
  if (Math.hypot(p.x - o.x, p.z - o.y) < 14 && Math.abs(feet + MIR.TOP - o.w) < 6 && (MIR.seen === chunks.size || now - MIR.roofAt < 1500)) return false;
  o.x = p.x; o.y = p.z; o.z = MIR.R; o.w = feet + MIR.TOP; MIR.seen = chunks.size; MIR.roofAt = now;
  c.coordinateSystem = camera.coordinateSystem; c.position.set(p.x, o.w, p.z); c.up.set(0, 0, -1); c.lookAt(p.x, o.w - 1, p.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const was = scene.overrideMaterial, veg = VEG.group.visible, b = beam.visible; scene.overrideMaterial = MIR.flat ||= mirrorFlat(); VEG.group.visible = beam.visible = false;
  renderer.setRenderTarget(MIR.roof); renderer.clear(); renderer.render(scene, c); scene.overrideMaterial = was; VEG.group.visible = veg; beam.visible = b;
  if (!WEBGPU) return true; const at = { x: o.x, y: o.w, z: o.y, d: null }; renderer.readRenderTargetPixelsAsync(MIR.roof, 192, 192, 128, 128).then(d => { at.d = d; MIR.tops = at; }).catch(() => {}); return true;
}
function mirrorPlane(feet) { // the ground under and around the walker: its slope is measured, steps and walls are ignored
  const e = camera.matrixWorld.elements, f = Math.hypot(e[8], e[10]) || 1, x0 = player.x, z0 = player.z, D = 5, k = v => Math.abs(v) < .11 ? v : 0, at = (x, z) => (groundAt(x, z) - feet) / D;
  const lo = (a, b) => { a = k(a); b = k(b); return Math.abs(a - b) < .05 ? (a + b) / 2 : Math.abs(a) < Math.abs(b) ? a : b; }, X = lo(at(x0 + D, z0), -at(x0 - D, z0)), Z = lo(at(x0, z0 + D), -at(x0, z0 - D));
  const L = Math.hypot(X, 1, Z), nx = -X / L, ny = 1 / L, nz = -Z / L, w = -(nx * x0 + ny * feet + nz * z0), P = MIR.plane, jump = Math.abs(P.x * x0 + P.y * feet + P.z * z0 + P.w) > .5, s = jump ? 1 : .12;
  P.x += (nx - P.x) * s; P.y += (ny - P.y) * s; P.z += (nz - P.z) * s; const l = Math.hypot(P.x, P.y, P.z); P.x /= l; P.y /= l; P.z /= l; P.w = -(P.x * x0 + P.y * feet + P.z * z0); return P;
}
function mirrorSet(k) { const g = MIR.g, u = MIR.u; g.p.w = k; if (!u) return; u.m.value.fromArray(g.m.elements); u.n.value.set(g.n.x, g.n.y, g.n.z, g.n.w); u.p.value.set(g.p.x, g.p.y, 0, k); u.o.value.set(g.o.x, g.o.y, g.o.z, g.o.w); }
// WebGL 2: reading that picture back stopped the game for up to 0.2 s. Now one point is drawn only if there is a roof, and the card says some pictures later whether it was; nothing waits.
function mirrorAsk() {
  const gl = renderer.getContext(); let A = MIR.ask;
  if (!A) { A = MIR.ask = { q: gl.createQuery(), on: false, n: 0, s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), rt: new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), roof: false };
    A.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: MIR.roof.depthTexture }, p: { value: new THREE.Vector4() } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec4 p;void main(){if(p.z-texture2D(t,p.xy).r*p.w<=0.)discard;gl_FragColor=vec4(1.);}' });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), A.m); o.frustumCulled = false; o.onBeforeRender = () => gl.beginQuery(gl.ANY_SAMPLES_PASSED, A.q); o.onAfterRender = () => { gl.endQuery(gl.ANY_SAMPLES_PASSED); A.on = true; }; A.s.add(o); }
  if (A.on) { if (gl.getQueryParameter(A.q, gl.QUERY_RESULT_AVAILABLE)) { A.roof = !!gl.getQueryParameter(A.q, gl.QUERY_RESULT); A.on = false; } }
  else if (++A.n % 6 === 0 && MIR.g.o.z) { const o = MIR.g.o; A.m.uniforms.p.value.set((player.x - o.x) / (2 * MIR.R) + .5, .5 - (player.z - o.y) / (2 * MIR.R), o.w - player.feet - 2.5, MIR.DEEP); const old = renderer.getRenderTarget(); renderer.setRenderTarget(A.rt); renderer.render(A.s, A.c); renderer.setRenderTarget(old); }
  return A.roof;
}
function mirrorIndoors() { // is there a roof over the walker? Looked up in the last picture from above
  if (!WEBGPU) return !flying && mirrorAsk(); const t = MIR.tops; if (!t || flying) return false; const i = Math.floor(((player.x - t.x) / (2 * MIR.R) + .5) * 512) - 192, v = (player.z - t.z) / (2 * MIR.R), j = Math.floor(((WEBGPU ? v : -v) + .5) * 512) - 192;
  return i >= 0 && j >= 0 && i < 128 && j < 128 ? t.y - (1 - t.d[(j * 128 + i) * 4] / 255) * MIR.DEEP > player.feet + 2.5 : false;
}
function mirrorAdmit(C, hide) { // a new block brings materials whose shaders do not exist yet for this target: two more per picture, so a frame never waits for all of them
  let room = WATER.warm ? 1e9 : 2, left = 0; const known = MIR.known ||= new Set();
  C.group.traverse(o => { if (!o.isMesh) return; const k = [].concat(o.material).map(m => m.uuid) + Object.keys(o.geometry.attributes) + !!o.isInstancedMesh + !!o.geometry.index + o.receiveShadow; if (known.has(k)) return; if (room > 0 && o.visible) { room--; known.add(k); } else if (o.visible) { left++; hide(o); } });
  if (!left) C.mir = C.group.children.length;
}
function mirrorAbove(feet) {
  const old = renderer.getRenderTarget(), auto = sun.shadow.autoUpdate, need = sun.shadow.needsUpdate, om = WEBGPU ? renderer.getMRT() : null, g = VEG.ground.visible, w = WATER.group.visible; sun.shadow.autoUpdate = sun.shadow.needsUpdate = false; VEG.ground.visible = WATER.group.visible = false; if (WEBGPU) renderer.setMRT(null);
  for (const o of OCC.gone) o.visible = true; mirrorRoof(feet); for (const o of OCC.gone) o.visible = false; renderer.setRenderTarget(old); if (WEBGPU) renderer.setMRT(om); sun.shadow.autoUpdate = auto; sun.shadow.needsUpdate = need; VEG.ground.visible = g; WATER.group.visible = w;
}
function updateMirror() {
  MIR.frame++; const g = MIR.g, feet = flying ? H(player.x, player.z) : player.feet, alt = camera.position.y - feet, wet = STREET[FXS.street], k = clamp((40 - alt) / 15, 0, 1); MIR.drew = false;
  g.p.x = wet; g.p.y = 1; MIR.on = MIR.q > 0 && (!!WATER.warm || alt > .2 && k > 0 && (wet > 0 || mirrorIndoors())); if (alt < 40) mirrorAbove(feet); if (!MIR.on) { mirrorSet(0); return; }
  const e0 = camera.matrixWorld.elements, L = _mi.pose; let moved = 0; for (let i = 0; i < 15; i++) moved = Math.max(moved, Math.abs(e0[i] - L[i]) * (i < 12 ? 1 : .05));
  const every = moved < 1e-5 ? 8 : [1, 3, 2, 1][MIR.q] + (MIR.ms > 5 ? 1 : 0); // the picture is looked up through the camera it was drawn with, so a skipped frame shows only as a slight delay
  if (MIR.n && !WATER.warm && (MIR.frame - MIR.last < every || WATER.drew && MIR.frame - MIR.last < every + 1)) { mirrorSet(k); return; }
  const t0 = performance.now(), P = mirrorPlane(feet), c = _mi.cam, n = _mi.n.set(P.x, P.y, P.z), p = camera.position, d = _mi.a.set(-e0[8], -e0[9], -e0[10]), u = _mi.b.set(e0[4], e0[5], e0[6]); MIR.last = MIR.frame; L.set(e0);
  const s = n.dot(p) + P.w; if (s < .05) { mirrorSet(0); return; }
  d.addScaledVector(n, -2 * d.dot(n)); u.addScaledVector(n, -2 * u.dot(n)); c.fov = camera.fov; c.aspect = camera.aspect; c.near = .1; c.far = 9000; c.coordinateSystem = camera.coordinateSystem; c.up.copy(u); c.position.copy(p).addScaledVector(n, -2 * s); c.lookAt(c.position.x + d.x, c.position.y + d.y, c.position.z + d.z); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const M = _mi.M.set(.5, 0, 0, .5, 0, WEBGPU ? -.5 : .5, 0, .5, 0, 0, 1, 0, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  _mi.pl.normal.copy(n); _mi.pl.constant = P.w + .03; _mi.pl.applyMatrix4(c.matrixWorldInverse); const v = _mi.v.set(_mi.pl.normal.x, _mi.pl.normal.y, _mi.pl.normal.z, _mi.pl.constant), E = c.projectionMatrix.elements, q = _mi.q; // everything under the plane is cut away
  q.set((Math.sign(v.x) + E[8]) / E[0], (Math.sign(v.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); v.multiplyScalar((WEBGPU ? 1 : 2) / v.dot(q)); E[2] = v.x; E[6] = v.y; E[10] = WEBGPU ? v.z : v.z + 1; E[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  mirrorSet(0); const old = renderer.getRenderTarget(), auto = sun.shadow.autoUpdate, need = sun.shadow.needsUpdate, om = WEBGPU ? renderer.getMRT() : null, hide = o => { if (o && o.visible) { _mi.hid.push(o); o.visible = false; } };
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = false; if (WEBGPU) renderer.setMRT(null);
  hide(VEG.ground); hide(WATER.group); hide(beam); const far = [0, 90, 130, 180][MIR.q]; for (const C of chunks.values()) { const x = C.cx * CH, z = C.cz * CH; if (Math.hypot(Math.max(x - p.x, 0, p.x - x - CH), Math.max(z - p.z, 0, p.z - z - CH)) > far) hide(C.group); else if (C.group.visible && C.mir !== C.group.children.length) mirrorAdmit(C, hide); }
  if (WEBGPU) renderer.setMRT(MIR.mrt ||= WATER.mrt || TX.mrt({ output: TX.output }));
  renderer.setRenderTarget(MIR.rt); renderer.clear(); renderer.render(scene, c); if (WEBGPU) renderer.setMRT(null); mirrorCopy();
  renderer.setRenderTarget(old); if (WEBGPU) renderer.setMRT(om); for (const o of _mi.hid) o.visible = true; _mi.hid.length = 0; sun.shadow.autoUpdate = auto; sun.shadow.needsUpdate = need;
  g.m.elements.set(M.elements); Object.assign(g.n, { x: P.x, y: P.y, z: P.z, w: P.w }); mirrorSet(k); MIR.n++; MIR.drew = true; MIR.ms += (performance.now() - t0 - MIR.ms) * .2;
}
