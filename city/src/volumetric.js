// --- volumetric light: the beams of street lamps and headlights and the shafts of the sun between houses and trees. ---
// Marched at half resolution against the depth of the picture and added before the bloom. The sun is looked up in its own shadow map.
const VOL = { q: quality.volLight, N: [0, 8, 12, 16][quality.volLight], S: [0, 6, 7, 9][quality.volLight], sunN: quality.shadow ? [0, 0, 14, 24][quality.volLight] : 0, at: 0, near: [], ph: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) };
VOL.A = Array.from({ length: Math.max(1, VOL.N) }, () => new THREE.Vector4()); VOL.B = VOL.A.map(() => new THREE.Vector4(0, -1, 0, .4)); VOL.C = VOL.A.map(() => new THREE.Vector4()); // place and reach | direction and cosine of the edge | colour and softness of the edge
VOL.u = { cam: envU(new THREE.Vector3()), fwd: envU(new THREE.Vector3()), rgt: envU(new THREE.Vector3()), up: envU(new THREE.Vector3()), nf: envU(new THREE.Vector2(1, 1000)), sunM: envU(new THREE.Matrix4()), sunD: envU(sunDir), sunC: envU(new THREE.Vector3()), cnt: envU(0) };
const VSUN = 85; // metres of air in which the sun is followed
function volumetricGL() { // a composer pass that adds to the picture in place
  if (!VOL.q) return; const stub = { enabled: true, needsSwap: false, clear: false, renderToScreen: false, setSize() {}, dispose() {} };
  const rt = VOL.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }), U = VOL.u, vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vs, uniforms: { tZ: { value: null }, tS: { value: null }, cam: U.cam, fwd: U.fwd, rgt: U.rgt, up: U.up, nf: U.nf, sunM: U.sunM, sunD: U.sunD, sunC: U.sunC, cnt: U.cnt, A: { value: VOL.A }, B: { value: VOL.B }, C: { value: VOL.C } },
    fragmentShader: `precision highp sampler2DShadow; uniform highp sampler2D tZ; ${VOL.sunN ? 'uniform sampler2DShadow tS;' : ''} uniform vec3 cam,fwd,rgt,up,sunD,sunC; uniform vec2 nf; uniform mat4 sunM; uniform float cnt; uniform vec4 A[${VOL.N}],B[${VOL.N}],C[${VOL.N}]; varying vec2 vUv;
    void main(){ float z=nf.x*nf.y/(nf.y-(nf.y-nf.x)*texture2D(tZ,vUv).x); vec3 r=fwd+rgt*(vUv.x*2.-1.)+up*(vUv.y*2.-1.); float l=length(r),T=z*l; r/=l;
     float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 o=vec3(0.);
     for(int i=0;i<${VOL.N};i++){ if(float(i)>=cnt)break; vec4 a=A[i],b=B[i],c=C[i]; vec3 L=a.xyz-cam; float t0=dot(L,r),p2=dot(L,L)-t0*t0,R2=a.w*a.w; if(p2>=R2)continue; float h=sqrt(R2-p2),s0=max(t0-h,0.),s1=min(t0+h,T); if(s1<=s0)continue; float d=(s1-s0)/${VOL.S}.,s=0.;
      for(int k=0;k<${VOL.S};k++){vec3 q=r*(s0+(float(k)+j)*d)-L; float q2=dot(q,q),e=1.-q2/R2; s+=smoothstep(b.w,b.w+c.w,dot(q,b.xyz)/sqrt(q2+1e-4))*e*e/(q2+.5);} o+=c.rgb*s*d; }
     ${VOL.sunN ? `if(sunC.x>1e-5){ float D=min(T,${VSUN}.),d=D/${VOL.sunN}.,s=0.; vec4 p0=sunM*vec4(cam,1.),dp=sunM*vec4(r*d,0.); for(int k=0;k<${VOL.sunN};k++){vec3 q=(p0+dp*(float(k)+j)).xyz; s+=any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.)))?1.:texture(tS,vec3(q.xy,q.z-.0006));}
      float mu=dot(r,sunD),g=.72; o+=sunC*s*d*(.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)); }` : ''}
     if(!(dot(o,o)>=0.))o=vec3(0.); gl_FragColor=vec4(min(o,vec3(12.)),1.); }` });
  const add = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, ...ADDLIGHT, vertexShader: vs, uniforms: { t: { value: rt.texture }, px: { value: new THREE.Vector2() } }, fragmentShader: 'uniform sampler2D t;uniform vec2 px;varying vec2 vUv;void main(){gl_FragColor=vec4((texture2D(t,vUv+px*vec2(.8,.3)).rgb+texture2D(t,vUv+px*vec2(-.3,.8)).rgb+texture2D(t,vUv-px*vec2(.8,.3)).rgb+texture2D(t,vUv-px*vec2(-.3,.8)).rgb)*.25,1.);}' });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; s.add(quad);
  VOL.pass = { ...stub, setSize(w, h) { rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); add.uniforms.px.value.set(1 / rt.width, 1 / rt.height); },
    render(r, w, b) { const a = r.autoClear; r.autoClear = false; quad.material = add; r.setRenderTarget(b); r.render(s, c); r.autoClear = a; } };
  const march = { ...stub, render(r, w, b) { if (!VOL.pass.enabled) return; m.uniforms.tZ.value = b.depthTexture; if (VOL.sunN) { m.uniforms.tS.value = sun.shadow.map?.depthTexture || null; U.sunM.value.copy(sun.shadow.matrix); } quad.material = m; r.setRenderTarget(rt); r.render(s, c); } }; // straight after the scene: later passes throw its depth away
  composer.insertPass(march, 1); composer.insertPass(VOL.pass, composer.passes.indexOf(bloom)); VOL.pass.setSize(innerWidth * PR, innerHeight * PR);
}
function wgVolumetric(dep) { // the same as a TSL node, drawn into a half-size texture
  const T = TX, U = VOL.u; if (!VOL.q) return null; const ph = VOL.ph; ph.compareFunction = THREE.LessEqualCompare; ph.minFilter = ph.magFilter = THREE.LinearFilter;
  const A = T.uniformArray(VOL.A), B = T.uniformArray(VOL.B), C = T.uniformArray(VOL.C), node = T.Fn(() => {
    const q0 = T.uv(), z = U.nf.x.mul(U.nf.y).div(U.nf.y.sub(U.nf.y.sub(U.nf.x).mul(dep.sample(q0).r))), r0 = U.fwd.add(U.rgt.mul(q0.x.mul(2).sub(1))).add(U.up.mul(T.float(1).sub(q0.y.mul(2)))).toVar(), l = r0.length(), far = z.mul(l).toVar(), r = r0.div(l).toVar();
    const j = T.fract(T.float(52.9829189).mul(T.fract(T.dot(T.screenCoordinate.xy, T.vec2(.06711056, .00583715))))).toVar(), o = T.vec3(0).toVar();
    T.Loop({ start: 0, end: VOL.N, type: 'int' }, ({ i }) => { T.If(T.float(i).greaterThanEqual(U.cnt), () => { T.Break(); }); const a = A.element(i), b = B.element(i), c = C.element(i), L = a.xyz.sub(U.cam).toVar(), t0 = T.dot(L, r).toVar(), p2 = T.dot(L, L).sub(t0.mul(t0)).toVar(), R2 = a.w.mul(a.w).toVar();
      T.If(p2.lessThan(R2), () => { const h = T.sqrt(R2.sub(p2)), s0 = T.max(t0.sub(h), 0).toVar(), s1 = T.min(t0.add(h), far).toVar(); T.If(s1.greaterThan(s0), () => { const d = s1.sub(s0).div(VOL.S).toVar(), s = T.float(0).toVar();
        for (let k = 0; k < VOL.S; k++) { const q = r.mul(s0.add(j.add(k).mul(d))).sub(L).toVar(), q2 = T.dot(q, q).toVar(), e = T.float(1).sub(q2.div(R2)); s.addAssign(T.smoothstep(b.w, b.w.add(c.w), T.dot(q, b.xyz).div(T.sqrt(q2.add(1e-4)))).mul(e).mul(e).div(q2.add(.5))); } o.addAssign(c.rgb.mul(s).mul(d)); }); }); });
    if (VOL.sunN) { VOL.shT = T.texture(ph); T.If(U.sunC.x.greaterThan(1e-5), () => { const d = T.min(far, VSUN).div(VOL.sunN).toVar(), s = T.float(0).toVar(), p0 = U.sunM.mul(T.vec4(U.cam, 1)).xyz.toVar(), dp = U.sunM.mul(T.vec4(r.mul(d), 0)).xyz.toVar();
      T.Loop({ start: 0, end: VOL.sunN, type: 'int', name: 'k' }, ({ k }) => { const q = p0.add(dp.mul(T.float(k).add(j))).toVar(), inside = T.all(q.greaterThan(T.vec3(0))).and(T.all(q.lessThan(T.vec3(1)))); s.addAssign(T.select(inside, VOL.shT.sample(T.vec2(q.x, T.float(1).sub(q.y))).compare(q.z.sub(.0006)).level(0), T.float(1))); });
      const mu = T.dot(r, U.sunD), g = .72; o.addAssign(U.sunC.mul(s).mul(d).mul(T.float(.0796 * (1 - g * g)).div(T.pow(T.float(1 + g * g).sub(mu.mul(2 * g)), 1.5)))); }); }
    return T.vec4(T.min(T.select(T.dot(o, o).greaterThanEqual(0), o, T.vec3(0)), 12), 1); })();
  const t = VOL.tex = T.rtt(node, null, null, { resolutionScale: .5 }), px = T.vec2(1).div(T.screenSize.mul(.5)), at = (x, y) => t.sample(T.uv().add(px.mul(T.vec2(x, y)))).rgb;
  return at(.8, .3).add(at(-.3, .8)).add(at(-.8, -.3)).add(at(.3, -.8)).mul(.25);
}
const _vo = new THREE.Vector3();
function updateVolumetric() {
  if (!VOL.q) return; const U = VOL.u, e = camera.matrixWorld.elements, p = camera.position, ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect, now = performance.now();
  U.cam.value.setFromMatrixPosition(camera.matrixWorld); U.fwd.value.set(-e[8], -e[9], -e[10]); U.rgt.value.set(e[0], e[1], e[2]).multiplyScalar(tx); U.up.value.set(e[4], e[5], e[6]).multiplyScalar(ty); U.nf.value.set(camera.near, camera.far); if (!VOL.q) return;
  const air = ENV.a.haze * .5 + ENV.a.mist * .9 + ENV.a.ground * .7, day = clamp((sunDir.y * 57.3 + 1) / 8, 0, 1), low = clamp(1 - sunDir.y * 1.7, 0, 1); let n = 0;
  if (VOL.sunN) { const k = day * (.0010 + .0125 * low) * (.35 + air) * sun.intensity; U.sunC.value.set(sun.color.r * k, sun.color.g * k, sun.color.b * k); if (WEBGPU) { const d = sun.shadow.map?.depthTexture; if (d && VOL.shT.value !== d) VOL.shT.value = d; U.sunM.value.copy(sun.shadow.matrix); } }
  if (night > .05) {
    const c = typeof DRV !== 'undefined' && DRV.c; if (c) { const m = c.M.elements; for (const s of [-.62, .62]) { VOL.A[n].set(m[12] + m[0] * 2.1 + m[8] * s, m[13] + .68 + m[1] * 2.1, m[14] + m[2] * 2.1 + m[10] * s, 24); _vo.set(m[0], m[1] - .07, m[2]).normalize(); VOL.B[n].set(_vo.x, _vo.y, _vo.z, .90); VOL.C[n].set(1, .93, .82, .09).multiplyScalar(1); const k = night * (.05 + .10 * air); VOL.C[n].x *= k; VOL.C[n].y *= k; VOL.C[n].z *= k; n++; } }
    if (now - VOL.at > 200) { VOL.at = now; const L = VOL.near; L.length = 0; for (const C of chunks.values()) { const a = C.lamps; for (let i = 0; i < a.length; i += 4) { const x = a[i] - p.x, z = a[i + 2] - p.z, d = Math.hypot(x, z); if (d > 110) continue; if (d > 12 && -(x * e[8] + z * e[10]) < -.2 * d) continue; L.push([d, a[i], a[i + 1] + 5.62, a[i + 2]]); } } L.sort((a, b) => a[0] - b[0]); }
    const L = VOL.near, room = VOL.N - n, end = L.length > room ? L[room][0] : 110, k0 = night * (.16 + .34 * air); // the farthest ones fade in, so none of them pops up
    for (let i = 0; i < Math.min(room, L.length); i++) { const [, x, y, z] = L[i], d = Math.hypot(x - p.x, z - p.z), k = k0 * clamp((end - d) / (end * .3), 0, 1); VOL.A[n].set(x, y, z, 7.5); VOL.B[n].set(0, -1, 0, .30); VOL.C[n].set(1 * k, .70 * k, .40 * k, .55); n++; }
  }
  U.cnt.value = n; if (VOL.pass) VOL.pass.enabled = n > 0 || U.sunC.value.x > 1e-5;
}
