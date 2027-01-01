// --- calm edges: every picture is mixed with the earlier ones, so that leaves, railings, wires and far windows no longer flicker ---
// The view is shifted by a different fraction of a pixel in every picture; the earlier result is fetched from where the surface was before the camera moved
// (from the depth of the picture; the car being driven has its own movement) and is held within the colours now found around the pixel, so nothing leaves a trail.
// It runs before the bloom, so the glow becomes calm too. The same steps in GLSL (WebGL 2) and TSL (WebGPU).
const CALMS = { Off: [0, 0, 0, 0, 0], On: [.10, .24, 1.9, 1, .55], Strong: [.055, .15, 2.4, 1.25, .55] }; // share of the new picture at rest and in movement | width of the allowed colours at rest and in movement | sharpening, as mixing softens the finest grain a little
FXS.calm = [envQuery.get('calm'), envSaved.calm].find(k => Object.hasOwn(CALMS, k || '')) || (presetName === 'Low' ? 'Off' : 'On');
const CALM = { n: 0, w: 0, h: 0, fresh: true, jx: 0, jy: 0, vp: new THREE.Matrix4(), inv: new THREE.Matrix4(), P: new THREE.Matrix4(), I: new THREE.Matrix4(), at: new THREE.Vector3(), q: new THREE.Quaternion(), car: null, carM: new THREE.Matrix4(),
  J: Array.from({ length: 8 }, (_, i) => [2, 3].map(b => { let f = 1, r = 0; for (let k = i + 1; k > 0; k = Math.floor(k / b)) { f /= b; r += f * (k % b); } return r - .5; })),
  u: { D: envU(new THREE.Matrix4()), A: envU(new THREE.Matrix4()), B: envU(new THREE.Matrix4()), box: envU(new THREE.Vector4()), jit: envU(new THREE.Vector4()), k: envU(new THREE.Vector4()), fresh: envU(1), edge: envU(0) } };
const CALM_N = 6; for (let i = 1; i <= CALM_N; i++) Object.assign(CALM.u, { ['A' + i]: envU(new THREE.Matrix4()), ['B' + i]: envU(new THREE.Matrix4()), ['box' + i]: envU(new THREE.Vector4()) }); // the nearest cars of the traffic: each has its own movement too
function calmBefore() {
  const C = CALM, U = C.u, k = CALMS[FXS.calm], cv = renderer.domElement; C.moved = false; C.jx = C.jy = 0;
  if (!k[0]) { U.fresh.value = 1; U.edge.value = 0; EU.spin.value = 0; C.fresh = true; return; }
  if (cv.width !== C.w || cv.height !== C.h) { C.w = cv.width; C.h = cv.height; C.fresh = true; }
  camera.updateMatrixWorld(); C.P.copy(camera.projectionMatrix); C.I.copy(camera.projectionMatrixInverse); C.inv.multiplyMatrices(camera.matrixWorld, C.I);
  const e = camera.matrixWorld.elements; _sp.set(e[12], e[13], e[14]); if (_sp.distanceTo(C.at) > 25) C.fresh = true; C.at.copy(_sp); // a jump to another place starts anew
  U.D.value.multiplyMatrices(C.vp, C.inv);
  const c = DRV.c, b = U.box.value; if (c && c === C.car) { const [l, w, h] = drvSize(c); U.A.value.copy(c.M).invert().multiply(C.inv); U.B.value.multiplyMatrices(C.vp, C.carM); b.set(l + .12, h + .25, w + .22, 1); } else b.w = 0;
  C.car = c; if (c) C.carM.copy(c.M); calmCars(C, U);
  C.vp.multiplyMatrices(C.P, camera.matrixWorldInverse);
  const j = C.J[C.n = (C.n + 1) % 8]; C.jx = j[0] * 2 / C.w; C.jy = j[1] * 2 / C.h; U.jit.value.set(C.jx, C.jy, 1 / C.w, 1 / C.h); calmShift(camera); C.moved = true;
  const wet = RAIN.k > .02 ; U.k.value.set(wet ? Math.max(k[0], .42) : k[0], wet ? Math.max(k[1], .45) : k[1], k[2], k[3]); // drops are in a new place in every picture and would fade away
  U.edge.value = k[4]; EU.spin.value = C.n * 5.588238; U.fresh.value = C.fresh ? 1 : 0; C.fresh = false;
}
function calmCars(C, U) { // the box of a moving car, where it is now (A) and where it was in the last picture (B)
  const L = C.near ||= [], f = C.f = (C.f || 0) + 1; L.length = 0; for (const S of [TRF.cars, DRV.cars]) for (const c of S) { if (c === DRV.c || !c.tr && !c.hs) { if (!c.tr && c.pm) c.pm = null; continue; } const d = (c.x - C.at.x) ** 2 + (c.z - C.at.z) ** 2; if (d > 6400) { c.pm = null; continue; } if (c.pm && c.pf === f - 1 && (c.hs || c.tr.v > .05)) { c.pd = d; L.push(c); } else if (c.pm) c.pm.copy(c.M); else c.pm = c.M.clone(); c.pf = f; }
  if (L.length > CALM_N) { const e = camera.matrixWorld.elements; for (const c of L) if ((c.x - C.at.x) * e[8] + (c.z - C.at.z) * e[10] > 3) c.pd += 1e5; L.sort((a, b) => a.pd - b.pd); }
  for (let i = 0; i < CALM_N; i++) { const c = L[i], b = U['box' + (i + 1)].value; if (!c) { b.w = 0; continue; } const [l, w, h] = drvSize(c); U['A' + (i + 1)].value.copy(c.M).invert().multiply(C.inv); U['B' + (i + 1)].value.multiplyMatrices(C.vp, c.pm); b.set(l + .1, h + .15, w + .2, 1); } for (const c of L) c.pm.copy(c.M); }
function calmShift(c) { const p = c.projectionMatrix.elements; p[8] += CALM.jx; p[9] += CALM.jy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
function calmAfter() { if (!CALM.moved) return; camera.projectionMatrix.copy(CALM.P); camera.projectionMatrixInverse.copy(CALM.I); CALM.moved = false; }
{ const r0 = composer.render; composer.render = function (...a) { calmBefore(); r0.apply(this, a); calmAfter(); }; }

function calmGL() { // two passes: one works out straight after the scene how far every pixel has moved (later passes throw the depth away), the other mixes before the bloom
  const U = CALM.u, stub = { enabled: true, needsSwap: false, clear: false, renderToScreen: false, dispose() {} }, H = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false })), W = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); let i = 0;
  const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', tone = `
  vec4 T(vec4 c){vec3 x=max(c.rgb,vec3(0.));float y=dot(x,vec3(.25,.5,.25)),w=1./(1.+y);return vec4(y*w,(x.r-x.b)*.5*w,(x.g*.5-(x.r+x.b)*.25)*w,max(c.a-1.,0.)*w);}
  vec4 R(vec4 t){float w=1./max(1.-t.x,.008),g=t.x-t.z;return vec4(max(vec3(g+t.y,t.x+t.z,g-t.y),vec3(0.))*w,1.+max(t.w,0.)*w);}`, un = { tC: { value: null }, tH: { value: null }, tZ: { value: null }, tW: { value: W.texture }, ...Object.fromEntries(Object.entries(U).map(([k, v]) => ['u' + k, v])) };
  const way = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: vs, uniforms: un, fragmentShader: `uniform highp sampler2D tZ;uniform mat4 uD,uA,uB${[...Array(CALM_N)].map((_, i) => `,uA${i + 1},uB${i + 1}`).join('')};uniform vec4 ubox,ujit${[...Array(CALM_N)].map((_, i) => `,ubox${i + 1}`).join('')};varying vec2 vUv;
  void main(){ vec2 px=ujit.zw,o=vec2(0.); float z=texture2D(tZ,vUv).x; for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);float q=texture2D(tZ,vUv+d*px).x;if(q<z){z=q;o=d;}}
   vec4 q=vec4((vUv+o*px)*2.-1.+ujit.xy,z*2.-1.,1.),p=uD*q; if(ubox.w>.5){vec4 l=uA*q;l/=l.w;if(abs(l.x)<ubox.x&&abs(l.z)<ubox.z&&l.y>.06&&l.y<ubox.y)p=uB*vec4(l.xyz,1.);}${[...Array(CALM_N)].map((_, i) => i + 1).map(i => `
   if(ubox${i}.w>.5){vec4 l=uA${i}*q;l/=l.w;if(abs(l.x)<ubox${i}.x&&abs(l.z)<ubox${i}.z&&l.y>.06&&l.y<ubox${i}.y)p=uB${i}*vec4(l.xyz,1.);}`).join('')}
   gl_FragColor=p.w>0.?vec4(clamp((p.xy/p.w-q.xy)*.5/px,-9000.,9000.),0.,1.):vec4(0.); }` }); // in pixels
  const mix = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: vs, uniforms: un, fragmentShader: `uniform sampler2D tC,tH,tW;uniform vec4 ujit,uk;uniform float ufresh;varying vec2 vUv;${tone}
  vec4 S(float x,float y){return T(texture2D(tH,vec2(x,y)));}
  void main(){ vec4 c0=texture2D(tC,vUv); if(ufresh>.5){gl_FragColor=c0;return;}
   vec2 px=ujit.zw; vec4 p=texture2D(tW,vUv); vec2 v=p.xy*px,h=vUv+v;
   vec4 s=vec4(0.),m1=vec4(0.),m2=vec4(0.);float ws=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 d=vec2(x,y);vec4 t=T(texture2D(tC,vUv+d*px));m1+=t;m2+=t*t;d+=ujit.xy*.5/px;float w=exp(-4.5*dot(d,d));s+=t*w;ws+=w;}
   s/=ws; if(p.w<.5||any(lessThan(h,vec2(0.)))||any(greaterThan(h,vec2(1.)))){gl_FragColor=R(s);return;}
   float sp=clamp(length(v/px)/10.,0.,1.); m1/=9.;vec4 e=sqrt(max(m2/9.-m1*m1,vec4(0.)))*mix(uk.z,uk.w,min(1.,sp*5.))+.002;
   vec2 P=h/px,c=floor(P-.5)+.5,f=P-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wm=w1+w2,t0=(c-1.)*px,t3=(c+2.)*px,tm=(c+w2/wm)*px;
   float a=wm.x*w0.y,b=w0.x*wm.y,g=wm.x*wm.y,k=w3.x*wm.y,n=wm.x*w3.y; vec4 H=(S(tm.x,t0.y)*a+S(t0.x,tm.y)*b+S(tm.x,tm.y)*g+S(t3.x,tm.y)*k+S(tm.x,t3.y)*n)/(a+b+g+k+n);
   vec4 r=H-m1,u4=abs(r)/e;float u=max(max(u4.x,u4.y),max(u4.z,u4.w)); if(u>1.)H=m1+r/u;
   gl_FragColor=R(mix(H,s,mix(uk.x,uk.y,sp)));if(!(dot(gl_FragColor,gl_FragColor)>=0.))gl_FragColor=c0; }` });
  const put = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: vs, uniforms: { t: { value: null }, ujit: U.jit, uedge: U.edge }, fragmentShader: `uniform sampler2D t;uniform vec4 ujit;uniform float uedge;varying vec2 vUv;${tone}
  void main(){vec2 p=ujit.zw;vec4 c=T(texture2D(t,vUv)),a=T(texture2D(t,vUv+vec2(p.x,0.))),b=T(texture2D(t,vUv-vec2(p.x,0.))),d=T(texture2D(t,vUv+vec2(0.,p.y))),e=T(texture2D(t,vUv-vec2(0.,p.y)));
   vec4 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e))),m=(hi-lo)*.12,r=clamp(c+(c-(a+b+d+e)*.25)*uedge,lo-m,hi+m);r.x=clamp(r.x,0.,.9897);r.w=c.w;gl_FragColor=R(r);}` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mix), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; s.add(quad);
  composer.insertPass({ ...stub, setSize() {}, render(r, w, b) { if (!CALM.moved || !b.depthTexture) return; un.tZ.value = b.depthTexture; quad.material = way; r.setRenderTarget(W); r.render(s, c); } }, 1);
  composer.insertPass({ ...stub, setSize(w, h) { for (const t of [...H, W]) t.setSize(w, h); CALM.fresh = true; }, render(r, w, b) {
    if (!CALM.moved) return; const a = r.autoClear; r.autoClear = false; un.tC.value = b.texture; un.tH.value = H[i].texture; i ^= 1;
    quad.material = mix; r.setRenderTarget(H[i]); r.render(s, c); quad.material = put; put.uniforms.t.value = H[i].texture; r.setRenderTarget(b); r.render(s, c); r.autoClear = a; } }, composer.passes.indexOf(bloom));
}
function wgCalm(col, dep) { // col: the lit picture as a texture node; gives a texture node with the calm one
  const T = TX, U = CALM.u, mk = () => { const t = new T.RenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false }); t.texture.generateMipmaps = false; return t; }, out = mk(), old = mk(), show = mk(), ot = T.texture(out.texture), fin = new T.NodeMaterial(), hist = T.texture(old.texture), quad = new T.QuadMesh(), mat = new T.NodeMaterial(); let st;
  const tone = c => { const x = T.max(c.rgb, 0).toVar(), y = T.dot(x, T.vec3(.25, .5, .25)).toVar(), w = T.float(1).div(y.add(1)).toVar(); return T.vec4(y.mul(w), x.r.sub(x.b).mul(.5).mul(w), x.g.mul(.5).sub(x.r.add(x.b).mul(.25)).mul(w), T.max(c.a.sub(1), 0).mul(w)); };
  const back = t => { const w = T.float(1).div(T.max(T.float(1).sub(t.x), .008)).toVar(), g = t.x.sub(t.z).toVar(); return T.vec4(T.max(T.vec3(g.add(t.y), t.x.add(t.z), g.sub(t.y)), 0).mul(w), T.max(t.w, 0).mul(w).add(1)); };
  const node = T.Fn(() => {
    const uv = T.uv(), px = U.jit.zw, c0 = col.sample(uv).toVar(), res = T.vec4(c0).toVar();
    T.If(U.fresh.lessThan(.5), () => {
      const z = dep.sample(uv).r.toVar(), o = T.vec2(0).toVar();
      for (const [x, y] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const q = dep.sample(uv.add(px.mul(T.vec2(x, y)))).r.toVar(); T.If(q.lessThan(z), () => { z.assign(q); o.assign(T.vec2(x, y)); }); }
      const a = uv.add(o.mul(px)), q = T.vec4(a.x.mul(2).sub(1).add(U.jit.x), T.float(1).sub(a.y.mul(2)).add(U.jit.y), z, 1).toVar(), p = U.D.mul(q).toVar();
      for (let i = 0; i <= CALM_N; i++) { const [A, B, X] = ['A', 'B', 'box'].map(k => U[k + (i || '')]); T.If(X.w.greaterThan(.5), () => { const l = A.mul(q).toVar(); l.divAssign(l.w); T.If(T.abs(l.x).lessThan(X.x).and(T.abs(l.z).lessThan(X.z)).and(l.y.greaterThan(.06)).and(l.y.lessThan(X.y)), () => { p.assign(B.mul(T.vec4(l.xyz, 1))); }); }); }
      const v = p.xy.div(p.w).sub(q.xy).mul(T.vec2(.5, -.5)).toVar(), h = uv.add(v).toVar();
      const s = T.vec4(0).toVar(), m1 = T.vec4(0).toVar(), m2 = T.vec4(0).toVar(), ws = T.float(0).toVar(), jp = T.vec2(U.jit.x, U.jit.y.negate()).mul(.5).div(px).toVar();
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const t = tone(col.sample(uv.add(px.mul(T.vec2(x, y))))).toVar(), d = T.vec2(x, y).add(jp).toVar(), w = T.exp(T.dot(d, d).mul(-4.5)).toVar(); m1.addAssign(t); m2.addAssign(t.mul(t)); s.addAssign(t.mul(w)); ws.addAssign(w); }
      s.divAssign(ws);
      T.If(p.w.lessThanEqual(0).or(h.x.lessThan(0)).or(h.y.lessThan(0)).or(h.x.greaterThan(1)).or(h.y.greaterThan(1)), () => { res.assign(back(s)); }).Else(() => {
        const sp = T.clamp(v.div(px).length().div(10), 0, 1).toVar(); m1.divAssign(9); const e = T.sqrt(T.max(m2.div(9).sub(m1.mul(m1)), 0)).mul(T.mix(U.k.z, U.k.w, T.min(1, sp.mul(5)))).add(.002).toVar();
        const P = h.div(px).toVar(), c = T.floor(P.sub(.5)).add(.5).toVar(), f = P.sub(c).toVar(), w0 = f.mul(f.mul(T.float(1).sub(f.mul(.5))).sub(.5)).toVar(), w1 = f.mul(f).mul(f.mul(1.5).sub(2.5)).add(1).toVar(), w2 = f.mul(f.mul(T.float(2).sub(f.mul(1.5))).add(.5)).toVar(), w3 = f.mul(f).mul(f.mul(.5).sub(.5)).toVar(), wm = w1.add(w2).toVar();
        const t0 = c.sub(1).mul(px).toVar(), t3 = c.add(2).mul(px).toVar(), tm = c.add(w2.div(wm)).mul(px).toVar(), S = (x, y) => tone(hist.sample(T.vec2(x, y)));
        const A = wm.x.mul(w0.y).toVar(), B = w0.x.mul(wm.y).toVar(), G = wm.x.mul(wm.y).toVar(), K = w3.x.mul(wm.y).toVar(), N = wm.x.mul(w3.y).toVar();
        const H = S(tm.x, t0.y).mul(A).add(S(t0.x, tm.y).mul(B)).add(S(tm.x, tm.y).mul(G)).add(S(t3.x, tm.y).mul(K)).add(S(tm.x, t3.y).mul(N)).div(A.add(B).add(G).add(K).add(N)).toVar();
        const r = H.sub(m1).toVar(), u4 = T.abs(r).div(e).toVar(), u = T.max(T.max(u4.x, u4.y), T.max(u4.z, u4.w)).toVar(); T.If(u.greaterThan(1), () => { H.assign(m1.add(r.div(u))); });
        res.assign(back(T.mix(H, s, T.mix(U.k.x, U.k.y, sp))));
      });
      T.If(T.dot(res, res).greaterThanEqual(0).not(), () => { res.assign(c0); });
    });
    return res; })();
  const clear = T.Fn(() => { const q = T.uv(), px = U.jit.zw, c = tone(ot.sample(q)).toVar(), [a, b, d, e] = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => tone(ot.sample(q.add(px.mul(T.vec2(x, y))))).toVar()), lo = T.min(c, T.min(T.min(a, b), T.min(d, e))).toVar(), hi = T.max(c, T.max(T.max(a, b), T.max(d, e))).toVar(), m = hi.sub(lo).mul(.12);
    const r = T.clamp(c.add(c.sub(a.add(b).add(d).add(e).mul(.25)).mul(U.edge)), lo.sub(m), hi.add(m)).toVar(); return back(T.vec4(T.clamp(r.x, 0, .9897), r.y, r.z, c.w)); })();
  class Calm extends T.TempNode { static get type() { return 'CalmNode'; }
    constructor() { super('vec4'); this.updateBeforeType = T.NodeUpdateType.FRAME; this.tex = T.passTexture(this, show.texture); }
    setSize(w, h) { for (const t of [out, old, show]) t.setSize(w, h); }
    updateBefore({ renderer: r }) { st = T.RendererUtils.resetRendererState(r, st); const w = Math.max(1, r.domElement.width), h = Math.max(1, r.domElement.height); if (out.width !== w || out.height !== h) { this.setSize(w, h); U.fresh.value = 1; }
      r.setRenderTarget(out); quad.material = mat; quad.name = 'Calm edges'; quad.render(r); r.setRenderTarget(show); quad.material = fin; quad.render(r); r.setRenderTarget(null); if (CALM.moved) r.copyTextureToTexture(out.texture, old.texture); T.RendererUtils.restoreRendererState(r, st); }
    setup(b) { mat.contextNode = T.context(b.getSharedContext()); mat.fragmentNode = node; fin.contextNode = mat.contextNode; fin.fragmentNode = clear; mat.needsUpdate = fin.needsUpdate = true; return this.tex; }
  }
  return new Calm().tex;
}
