// --- WebGPU path: three.js WebGPURenderer with TSL nodes. The WebGL path keeps its EffectComposer chain; these objects mirror
// the shapes the rest of the code uses (bloom.strength, lens.uniforms.uTime.value, rays.uniforms…, grade.uniforms…, composer.render)
// so the world builders and the frame loop stay the same for both backends.
const WG = WEBGPU ? (() => {
  const T = TX, U = v => T.uniform(v);
  const W = {
    bn: null, ao: null, post: null, aoBase: 16,
    lens: { uniforms: { uTime: U(0), uVig: U(0.32), uCA: U(0.00018), uGrain: U(0.018) } },
    rays: { uniforms: { uSun: U(new T.Vector2(0.5, 0.5)), uStr: U(0), uCol: U(new T.Color(1, 0.9, 0.75)), uAsp: U(1) } },
    grade: { uniforms: { uWarm: U(0.5) } },
    fogSun: U(new T.Vector3(0, 1, 0)), fogSunCol: U(new T.Vector3()),
    lum: { rt: null, q: null, busy: false, last: 0 },
  };
  const b = { strength: 0.25, threshold: 0.92 };
  W.bloom = { get strength() { return b.strength; }, set strength(v) { b.strength = v; if (W.bn) W.bn.strength.value = v; },
    get threshold() { return b.threshold; }, set threshold(v) { b.threshold = v; if (W.bn) W.bn.threshold.value = v; } };
  W.composer = { render() { if (W.post) { W.post.render(); wgLumMeasure(); } }, setSize() {}, setPixelRatio() {}, passes: [], addPass() {}, insertPass() {} };
  return W;
})() : null;

// Height fog with aerial perspective and sun glow (the WebGL path patches the same maths into three's fog shader chunks).
function wgFog() {
  const T = TX, fv = T.positionWorld.sub(T.cameraPosition), fd = fv.length();
  const h0 = T.max(T.cameraPosition.y.sub(24), -20), h1 = T.max(T.positionWorld.y.sub(24), -20), dh = h1.sub(h0);
  const e0 = T.exp(h0.mul(-0.011)), e1 = T.exp(h1.mul(-0.011)), hf = T.select(T.abs(dh).greaterThan(0.05), e0.sub(e1).div(dh.mul(0.011)), e0);
  const dens = T.reference('density', 'float', scene.fog), col = T.reference('color', 'color', scene.fog);
  const f = T.float(1).sub(T.exp(dens.mul(-1.45).mul(fd).mul(hf)));
  const sunAmt = T.pow(T.max(T.dot(fv.div(T.max(fd, 0.001)), WG.fogSun), 0), 7);
  return T.fog(col.add(WG.fogSunCol.mul(sunAmt)), f);
}

// value noise and fbm, shared by the clouds
const wgNoise = WEBGPU ? (() => { const T = TX;
  const h = T.Fn(([p]) => T.fract(T.sin(T.dot(p, T.vec2(127.1, 311.7))).mul(43758.5453)));
  const n = T.Fn(([p]) => { const i = T.floor(p).toVar(), f0 = T.fract(p).toVar(), f = f0.mul(f0).mul(T.float(3).sub(f0.mul(2))).toVar();
    return T.mix(T.mix(h(i), h(i.add(T.vec2(1, 0))), f.x), T.mix(h(i.add(T.vec2(0, 1))), h(i.add(T.vec2(1, 1))), f.x), f.y); });
  const fbm = T.Fn(([p0]) => { const p = T.vec2(p0).toVar(), s = T.float(0).toVar(); let a = 0.5;
    for (let i = 0; i < 6; i++) { s.addAssign(n(p).mul(a)); p.assign(p.mul(2.03).add(T.vec2(1.7, 9.2))); a *= 0.5; } return s; });
  return { h, n, fbm }; })() : null;

// The moving cloud layer high above the city.
function wgCloudMat() {
  const T = TX, u = { uT: T.uniform(0), uSun: T.uniform(sunDir), uDay: T.uniform(1), uSunCol: T.uniform(new T.Color()), uCam: T.uniform(new T.Vector3()) };
  const vW = T.positionWorld, p = vW.xz.div(1400).add(T.vec2(u.uT.mul(0.004), u.uT.mul(0.0016)));
  const d = wgNoise.fbm(p), cov = T.smoothstep(0.5, 0.78, d), thick = T.smoothstep(0.5, 0.95, wgNoise.fbm(p.add(u.uSun.xz.mul(0.06))));
  const lit = T.mix(T.vec3(1), T.vec3(u.uSunCol), 0.55).mul(T.float(1.15).sub(thick.mul(0.55)));
  const shade = T.mix(T.vec3(0.55, 0.6, 0.68), T.vec3(0.35, 0.38, 0.44), thick);
  const col = T.mix(shade, lit, T.clamp(T.max(u.uSun.y, 0).mul(1.3).add(0.35), 0, 1)).mul(u.uDay.mul(0.94).add(0.06));
  const fade = T.float(1).sub(T.smoothstep(1800, 3900, vW.xz.sub(u.uCam.xz).length()));
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false });
  m.colorNode = col.mul(2.2); m.opacityNode = cov.mul(0.85).mul(fade); m.uniforms = u; return m;
}

// Water: the normal map sampled at three scales and speeds, as in the WebGL shader patch.
function wgWater(m) {
  const T = TX, nm = m.normalMap; if (!nm) return;
  const rep = T.uniform(nm.repeat), off = T.uniform(nm.offset), t = WATERU, base = T.uv().mul(rep).add(off);
  const s = q => T.texture(nm, q).xyz.mul(2).sub(1);
  const n1 = s(base), n2 = s(base.mul(0.31).add(T.vec2(t.mul(0.006), t.mul(-0.009)))), n3 = s(base.mul(2.7).add(T.vec2(t.mul(-0.03), t.mul(0.017))));
  const N = T.normalize(T.vec3(n1.xy.add(n2.xy.mul(1.3)).add(n3.xy.mul(0.45)), n1.z.mul(n2.z)));
  m.normalNode = T.normalMap(N.mul(0.5).add(0.5), T.uniform(m.normalScale)); m.needsUpdate = true;
}

// Eye adaptation: a 64 x 9 log-luminance image of the frame (64 px rows meet WebGPU's 256-byte copy alignment), read back a few times a second.
function wgLumInit(colNode) {
  const T = TX, L = WG.lum; L.rt = new T.RenderTarget(64, 9, { type: T.UnsignedByteType, depthBuffer: false });
  const m = new T.MeshBasicNodeMaterial(), q = T.uv();
  let s = T.vec3(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) s = s.add(colNode.sample(q.add(T.vec2((i - 1.5) / 256, (j - 1.5) / 36))).rgb);
  const l = T.luminance(s.div(16));
  m.colorNode = T.vec3(T.clamp(T.log2(T.max(l, 0.0001)).div(16).add(0.75), 0, 1)); L.q = new T.QuadMesh(m);
}
function wgLumMeasure() {
  const L = WG.lum, now = performance.now(); if (!L.q || L.busy || now - L.last < 250) return; L.last = now; L.busy = true;
  const prev = renderer.getRenderTarget(); renderer.setRenderTarget(L.rt); L.q.render(renderer); renderer.setRenderTarget(prev);
  renderer.readRenderTargetPixelsAsync(L.rt, 0, 0, 64, 9).then(buf => {
    adaptExposure(buf,64);
  }).catch(() => {}).finally(() => { L.busy = false; });
}

// The post chain: scene (colour + view normals + depth) -> ambient occlusion (denoised) -> bloom -> god rays, chromatic
// aberration, vignette, grain -> tone mapping -> colour grading. Built once everything it reads exists.
function wgBuildPost(nodes) {
  const T = TX, { aoNode, denoiseNode, bloomNode } = nodes;
  const sp = T.pass(scene, camera, { samples: quality.aa });
  const col = sp.getTextureNode('output'), nrm = null, dep = sp.getTextureNode('depth');
  const ao = aoNode(dep, nrm, camera);  ao.radius.value = 2.8; ao.distanceExponent.value = 1.8; ao.thickness.value = 3.5; ao.scale.value = 1.45; ao.distanceFallOff.value = 1; ao.samples.value = quality.ao || 8; WG.ao = ao;
  // GTAO is sampled with per-pixel noise; the edge-aware denoiser smooths it as the WebGL GTAOPass does (normals rebuilt from depth)
  const dn = quality.ao ? denoiseNode(ao.getTextureNode(), dep, nrm, camera) : T.vec4(1);
  // AO, then the safety net against invalid pixels; stored once so bloom and the lens pass read a texture instead of re-running AO
  const lit = T.convertToTexture(T.vec4(T.min(T.max(col.rgb.mul(dn.r), 0), 6e4), 1));
  const bn = bloomNode(lit, WG.bloom.strength, 0.55, WG.bloom.threshold); WG.bn = bn;
  const tx = T.convertToTexture(lit.add(bn)); wgLumInit(tx);
  const L = WG.lens.uniforms, R = WG.rays.uniforms, G = WG.grade.uniforms;
  const lensRays = T.Fn(() => {
    const vUv = T.uv(), cc = vUv.sub(0.5), r2 = T.dot(cc, cc), o = cc.mul(L.uCA).mul(r2.mul(4).add(1));
    const res = T.vec3(tx.sample(vUv.add(o)).r, tx.sample(vUv).g, tx.sample(vUv.sub(o)).b).toVar();
    T.If(R.uStr.greaterThan(0.001), () => {
      const sun = T.vec2(R.uSun.x, T.float(1).sub(R.uSun.y)); // render targets are sampled top-down here
      const d = vUv.sub(sun).div(40).mul(0.9), j = T.fract(T.sin(T.dot(vUv, T.vec2(12.9898, 78.233))).mul(43758.5453));
      const p = vUv.sub(d.mul(j)).toVar(), acc = T.float(0).toVar(), w = T.float(1).toVar();
      T.Loop(40, () => { p.subAssign(d); acc.addAssign(T.smoothstep(1.4, 4.0, T.luminance(tx.sample(T.clamp(p, 0, 1)).rgb)).mul(w)); w.mulAssign(0.955); });
      const q = vUv.sub(sun).mul(T.vec2(R.uAsp, 1)), fall = T.float(1).div(T.dot(q, q).mul(6).add(1));
      res.addAssign(R.uCol.mul(acc.div(40)).mul(R.uStr).mul(fall));
    });
    res.mulAssign(T.float(1).sub(L.uVig.mul(T.smoothstep(0.06, 0.55, r2.mul(1.6)))));
    const g = T.fract(T.sin(T.dot(vUv.mul(1000).add(L.uTime.mul(61.7)), T.vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
    res.mulAssign(g.mul(L.uGrain).add(1));
    return T.vec4(res, 1);
  })();
  const out = T.renderOutput(lensRays);
  const graded = T.Fn(() => {
    const x = out.rgb.toVar(), l = T.luminance(x);
    x.assign(T.mix(T.vec3(l), x, 1.035)); x.assign(T.mix(x, x.mul(x).mul(T.float(3).sub(x.mul(2))), 0.13));
    x.addAssign(T.mix(T.vec3(-0.008, 0, 0.014), T.vec3(0.018, 0.008, -0.012), T.smoothstep(0.15, 0.85, l)).mul(G.uWarm));
    return T.vec4(T.clamp(x, 0, 1), 1);
  })();
  const post = new T.RenderPipeline(renderer); post.outputColorTransform = false; post.outputNode = graded; WG.post = post;
}

// --- material effects that the WebGL path patches into three's GLSL (onBeforeCompile), rebuilt as TSL nodes ---
// a map's own repeat/offset, kept current: three's WebGPU path does not refresh texture matrices it does not sample itself
const wgUV = t => TX.uniform(new TX.Matrix3()).onRenderUpdate(() => { t.updateMatrix(); return t.matrix; }).mul(TX.vec3(TX.uv(t.channel || 0), 1)).xy;
const wgModP = (x, m) => x.sub(TX.floor(x.div(m)).mul(m)); // GLSL mod(); WGSL % keeps the dividend's sign
function wgPlant() { // plantField / plantColor from the plant shader, on the shared weather noise
  const T = TX, nz = plantNoise(), s = q => T.texture(nz, q.add(0.5).div(256)).rg;
  const field = p => { const f = s(p.div(32)).mul(0.54).add(s(T.vec2(p.x.add(p.y), p.y.sub(p.x)).div(11)).mul(0.31)).add(s(p.div(2.63)).mul(0.15));
    return T.vec2(T.smoothstep(0.43, 0.79, f.x), T.smoothstep(0.21, 0.79, f.y)); };
  const color = f => T.mix(T.mix(T.vec3(0.135, 0.192, 0.042), T.vec3(0.044, 0.144, 0.029), f.y), T.mix(T.vec3(0.364, 0.249, 0.087), T.vec3(0.209, 0.112, 0.043), T.smoothstep(0.64, 1, f.x)), f.x);
  return { field, color };
}
function wgLawn(mat, mask, tile) { // lawn blended into a chunk's painted ground where the mask says lawn
  const T = TX, P = wgPlant(), gm = T.smoothstep(0.15, 0.85, T.texture(mask, wgUV(mat.map)).r), wuv = wgUV(mat.normalMap);
  const a = T.texture(tile, wuv.mul(2)).rgb, b = T.texture(tile, wuv.mul(0.37).add(0.31)).rgb;
  const detail = T.clamp(T.dot(T.mix(a, b, 0.35), T.vec3(2, 4.7, 1)), 0.24, 2.1);
  mat.colorNode = T.vec4(T.mix(T.materialColor.rgb, P.color(P.field(wuv.mul(6))).mul(detail), gm), T.materialColor.a); mat.needsUpdate = true;
}
function wgBlades(mat, U, geo) {
  if (!geo.attributes.normal) geo.setAttribute('normal', new TX.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); // camera-following blade clumps: placed, bent and swayed in the vertex stage
  const T = TX, P = wgPlant(), aP = T.attribute('aP', 'vec4'), R = U.uR.value, span = U.uSpan.value, A = U.uA.value;
  const uCam = T.uniform(U.uCam.value), uTexC = T.uniform(U.uTexC.value), uBase = T.reference('value', 'float', U.uBase), uTime = T.reference('value', 'float', U.uTime);
  const wp = uCam.add(wgModP(aP.xy.sub(uCam).add(R), span)).sub(R), tuv = wp.sub(uTexC).div(A).add(0.5), hm = T.texture(U.uHM.value, tuv);
  const inT = T.step(0, tuv.x).mul(T.step(tuv.x, 1)).mul(T.step(0, tuv.y)).mul(T.step(tuv.y, 1));
  const fade = T.float(1).sub(T.smoothstep(R * 0.55, R * 0.97, wp.sub(uCam).length())), growth = P.field(wp);
  const tall = T.mix(0.065, 0.52, growth.y).mul(aP.z.mul(0.52).add(0.74)).mul(T.float(1).sub(growth.x.mul(0.32))).mul(fade).mul(T.smoothstep(0.3, 0.75, hm.g)).mul(inT);
  const ang = aP.w.mul(6.2832), c = T.cos(ang), s = T.sin(ang), p = T.attribute('position', 'vec3'), t = p.y; // raw attribute: positionLocal becomes the moved position once positionNode is set
  const gust = T.sin(uTime.mul(1.6).add(wp.x.mul(0.31)).add(wp.y.mul(0.17))).mul(0.6).add(T.sin(uTime.mul(2.7).add(wp.x.mul(0.9)).sub(wp.y.mul(0.6))).mul(0.3)).add(T.sin(uTime.mul(5.1).add(aP.z.mul(20))).mul(0.1));
  const lp = T.vec3(p.x.mul(c).sub(p.z.mul(s)), 0, p.x.mul(s).add(p.z.mul(c))).mul(tall.mul(1.4).add(0.6)), sw = gust.mul(t).mul(t).mul(tall).mul(3);
  mat.positionNode = T.vec3(wp.x.add(lp.x).add(sw.mul(0.09)), uBase.add(hm.r).add(t.mul(tall)), wp.y.add(lp.z).add(sw.mul(0.04)));
  const g2 = T.vec2(T.clamp(growth.x.add(aP.w.sub(0.5).mul(0.13)).add(t.mul(0.12)), 0, 1), growth.y);
  mat.colorNode = T.varying(P.color(g2).mul(T.mix(0.26, 0.86, t)).mul(aP.z.mul(0.48).add(0.76))).mul(1.6);
  mat.normalNode = T.normalize(T.cameraViewMatrix.mul(T.vec4(T.normalize(T.vec3(s.mul(-0.35), 1, c.mul(0.35))), 0)).xyz); // blades sit in world space mat.needsUpdate = true;
}
function wgFarMask(fm) { // the coarse landscape is cut away wherever a detailed chunk is loaded
  const T = TX, on = T.texture(FARMASK.tex, T.floor(T.positionWorld.xz.div(CH)).add(80.5).div(160)).r;
  fm.colorNode = T.Fn(() => { T.If(on.greaterThan(0.5), () => { T.Discard(); }); return T.materialColor; })(); fm.needsUpdate = true;
}
function wgBrick(m, bMap, rep) { // painted decor over tiled brick, as the brick-decor shader patch
  const T = TX, u = wgUV(m.map), dec = T.texture(m.map, u), brk = T.texture(bMap, u.mul(T.uniform(rep))).rgb.mul(T.vec3(0.92, 0.86, 0.84));
  m.colorNode = T.vec4(T.uniform(m.color).mul(T.mix(brk, dec.rgb, dec.a)), 1); m.needsUpdate = true;
}
function wgGlow(gp) { // lamp halos: camera-facing additive sprites (WebGPU points are one pixel wide)
  const T = TX, n = gp.length / 3, pos = T.instancedBufferAttribute(new TX.InstancedBufferAttribute(new Float32Array(gp), 3));
  const m = new T.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  m.positionNode = pos; m.scaleNode = T.float(4.4 * Math.tan(camera.fov * Math.PI / 360));
  const a = T.pow(T.max(T.float(1).sub(T.uv().sub(0.5).length().mul(2)), 0), 2.6), vF = T.clamp(T.float(1).sub(T.cameraPosition.distance(pos).sub(150).div(400)), 0, 1);
  m.colorNode = T.vec4(T.vec3(1, 0.78, 0.5).mul(a.mul(1.6)).mul(T.reference('value', 'float', glowMat.uniforms.uOn)).mul(vF), 1);
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), m); mesh.count = n; mesh.frustumCulled = false; return mesh;
}

// See-through landmark glass: the interior-mapped room behind each pane (glassInterior's GLSL), as emissive light plus a
// darker pane. Paint mode opens only the dark glossy texels of a painted facade.
function wgGlass(m, U, paint) {
  const T = TX, gNight = T.reference('value', 'float', GLASS_U.gNight), room = T.uniform(U.gRoom.value), hall = T.reference('value', 'float', U.gHall).greaterThan(0.5);
  const base = T.materialColor, hash = p => T.fract(T.sin(T.dot(p, T.vec2(127.1, 311.7))).mul(43758.5453));
  const res = T.Fn(() => {
    const out = T.vec4(0).toVar();
    const gM = paint ? T.float(1).sub(T.smoothstep(.17,.22,T.materialRoughness)) : T.float(1);
    const wp = T.positionWorld, gN = T.vec3(T.normalWorld.x, 0, T.normalWorld.z).toVar(), gL = gN.length();
    T.If(gM.greaterThan(0.002).and(gL.greaterThan(0.35)), () => {
      const V = T.normalize(wp.sub(T.cameraPosition)); gN.divAssign(gL); T.If(T.dot(V, gN).greaterThan(0), () => { gN.assign(gN.negate()); }); // the side we look at is the outside
      const Tv = T.vec3(gN.z.negate(), 0, gN.x), rd = T.vec3(T.dot(V, Tv), V.y, T.dot(V, gN).negate());
      const a = T.dot(wp, Tv), y = wp.y, W = room.x, D = room.y, cx = T.floor(a.div(W));
      const tz = D.div(T.max(rd.z, 1e-3));
      const tx = T.select(hall.or(T.abs(rd.x).lessThan(1e-4)), T.float(1e5), T.select(rd.x.greaterThan(0), cx.add(1), cx).mul(W).sub(a).div(rd.x));
      const t = T.min(tz, tx), h = T.vec3(a, y, 0).add(rd.mul(t));
      const id = hash(T.vec2(cx.add(T.floor(T.dot(wp, gN).mul(0.5)).mul(17)), T.floor(y.div(3.7))));
      const c = T.vec3(0).toVar();
      T.If(hall, () => { // church interior: warm plaster, piers, light across the nave, darker below the eye-line
        const u = T.abs(T.fract(h.x.div(6)).sub(0.5));
        c.assign(T.vec3(0.62, 0.55, 0.46).mul(T.smoothstep(0, 0.25, u).mul(0.25).add(0.75)).add(T.vec3(0.9, 0.85, 0.75).mul(T.float(1).sub(T.smoothstep(0.06,0.16,u))).mul(0.7)));
        const pier=T.abs(T.fract(a.add(rd.x.mul(tz).mul(.42)).div(5.2)).sub(.5));
        const pillar=T.vec3(.16,.135,.11).mul(T.smoothstep(0,.046,pier).mul(.45).add(.55));
        c.assign(T.mix(pillar,c,T.smoothstep(.046,.054,pier)));
        c.mulAssign(T.mix(0.32, 1, T.smoothstep(-8, 6, h.y.sub(y))));
      }).Else(() => {
        const wall = T.mix(T.mix(T.vec3(0.66, 0.61, 0.53), T.vec3(0.56, 0.61, 0.64), T.fract(id.mul(7.31))), T.vec3(0.75, 0.66, 0.52), T.fract(id.mul(13.7)).mul(0.5));
        T.If(tz.lessThanEqual(tx), () => { // back wall: a dark band of furniture, a picture or a doorway
          const fy = T.fract(h.y.add(id.mul(3)).div(3.7)), px = T.fract(h.x.div(W)), q = T.fract(id.mul(29));
          c.assign(wall.mul(T.select(fy.lessThan(0.22), T.float(0.45), T.float(1))));
          T.If(q.greaterThan(0.5).and(T.abs(px.sub(q)).lessThan(0.12)).and(fy.greaterThan(0.42)).and(fy.lessThan(0.62)), () => { c.assign(T.vec3(0.35, 0.28, 0.22).add(T.fract(id.mul(51)).mul(0.25))); });
        }).Else(() => { c.assign(wall.mul(0.72)); });
        c.mulAssign(T.mix(1, 0.5, T.clamp(h.z.div(D), 0, 1)));
      });
      const bay=T.abs(T.fract(h.x.div(6)).sub(.5)),v=T.fract(h.y.div(3.7));
      const bars=T.step(.045,T.abs(T.fract(h.y.mul(1.4)).sub(.5))).mul(T.step(.008,bay));
      const piers=T.smoothstep(.02,.07,T.abs(bay.sub(.39))).mul(.52).add(.48);
      c.mulAssign(T.select(hall,piers.mul(T.select(bay.lessThan(.13),bars.mul(.62).add(.38),T.float(1))),T.smoothstep(.01,.08,T.min(v,T.float(1).sub(v))).mul(.47).add(.53)));
      const lit = T.select(hall, T.float(0.8), T.step(0.38, T.fract(id.mul(3.7))));
      const L = c.mul(T.select(hall, T.float(0.36), T.float(0.53))).mul(T.float(1).sub(gNight)).add(c.mul(T.vec3(1, 0.78, 0.5)).mul(lit).mul(gNight).mul(1.3));
      out.assign(T.vec4(L.mul(T.float(1).sub(T.pow(T.float(1).sub(T.clamp(rd.z,0,1)),5).mul(.88))).mul(gM), gM));
    });
    return out;
  })();
  m.colorNode = T.vec4(base.rgb.mul(T.float(1).sub(res.w.mul(0.6))), base.a);
  m.emissiveNode = T.materialEmissive.add(res.xyz); m.needsUpdate = true;
}


// three r171+ dropped the Preetham sky's final gamma lift (pow 1/2.4: night went black, day harsher) and added a built-in cloud
// layer. The lighting, fog and clouds here were tuned on the old dome, so both backends restore it.
function skyClassic(s) {
  const m = s.material;
  if (WEBGPU) { if (s.cloudCoverage) s.cloudCoverage.value = 0; const c = m.colorNode; if (c) m.colorNode = TX.vec4(TX.pow(TX.max(c.rgb, 0), TX.vec3(1 / 2.4)), 1); }
  else { if (m.uniforms.cloudCoverage) m.uniforms.cloudCoverage.value = 0; m.fragmentShader = m.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );', 'gl_FragColor = vec4( pow( max( texColor, 0.0 ), vec3( 1.0 / 2.4 ) ), 1.0 );'); }
  m.needsUpdate = true; return s;
}
