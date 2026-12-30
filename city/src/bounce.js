// ---------- better light: bounced light and shade between houses, and sun shadows far beyond the walker ----------
// 1. Bounce. A picture of the town from straight above gives the height of everything on a 2 m raster. Around the walker stands a lattice of 96 x 96 x 8 points, 4 m apart; from each one the graphics
//    card follows 40 rays over that raster: does the ray see the sky, or a wall or a street, and does the sun shine there? The answers (how open the place is and from which side, how much light comes
//    back and from where) go into one small picture, which every lit surface reads. So a narrow street gets less sky, and a shaded wall is lit by the sunny one across the street. The light of the walls and
//    streets has two average colours; the colour of a single house is not known to the rays. Under a roof nothing changes.
// 2. Far shadows. The sharp map of the sun covers 60 m to each side of the walker, a second one 450 m; it is drawn anew only after a walk of 45 m or when the sun has moved, one sixteenth in a picture. Trees
//    are simple crowns there. Where the first map ends the second takes over.
// The light that comes back is counted twice, for what goes to and fro between the walls more than once; the sky gives 1.28 times the light it gave before, because now the houses take their share of it.
// Both are worked out a little in every picture and shown when complete. "?gi=0" and "?farsh=0" switch them off for comparison.
const BNC = (q => ({ gi: q.get('gi') !== '0' && quality.scatter > 0, far: q.get('farsh') !== '0' && !!quality.shadow && SOFT.q > 0, N: 96, C: 4, K: 8, DY: 3.5, HN: 256, HC: 2, W: 384, H: 832, TOP: 130, DEEP: 260, RAYS: 40, NEAR: 60, E: 450, more: 2, sky: 1.28, FN: Math.min(2048, quality.shadow || 1), T: 4, D: 1800,
  job: null, sunF: new THREE.Vector3(), sunG: new THREE.Vector3(), cF: new THREE.Vector3(1e6, 0, 0), cG: new THREE.Vector3(1e6, 0, 0), seenF: -1, seenG: -1, atF: 0, atG: 0, ms: 0, n: 0, wait: 0,
  o: { x: 0, y: 0, z: 0, w: 0 }, m: { elements: new Float32Array(16) }, tG: { 0: null, length: 1 }, tF: { 0: null, length: 1 } }))(new URLSearchParams(location.search)); // o: corner of the lattice x, z, lowest height, strength
if (window.__W) window.__lb = BNC;
const lbRT = (w, h, o) => new (WEBGPU ? THREE.RenderTarget : THREE.WebGLRenderTarget)(w, h, o);
const BNU = { o: envU(new THREE.Vector4()), sunC: envU(new THREE.Vector3()), amb: envU(new THREE.Vector3()), dir: envU(sunDir), slot: envU(new THREE.Vector4()) }; // for the two passes that fill the lattice
if (BNC.gi) {
  const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; BNC.front = lbRT(BNC.W, BNC.H, o); BNC.back = lbRT(BNC.W, BNC.H, o); BNC.tG[0] = BNC.front.texture;
  const t = BNC.top = lbRT(512, 512, { depthBuffer: true, type: THREE.UnsignedByteType }); t.depthTexture = new THREE.DepthTexture(512, 512, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter;
}
if (BNC.far) for (const k of ['fBack', 'fFront']) { const t = BNC[k] = lbRT(BNC.FN, BNC.FN, { depthBuffer: true, type: THREE.UnsignedByteType }), d = t.depthTexture = new THREE.DepthTexture(BNC.FN, BNC.FN, THREE.UnsignedIntType); d.minFilter = d.magFilter = k === 'fBack' ? THREE.NearestFilter : THREE.LinearFilter; if (k === 'fFront') { d.compareFunction = THREE.LessEqualCompare; BNC.tF[0] = d; } }
if (WEBGPU) { const u = v => TX.uniform(v).setGroup(TX.renderGroup); BNC.uo = u(new THREE.Vector4()); BNC.um = u(new THREE.Matrix4()); }
const lbRay = i => { const y = 1 - (2 * i + 1) / BNC.RAYS, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; }, LB_T = [1.5, 3, 5, 7.5, 10.5, 14, 18, 23, 29, 36, 45, 56], LB_S = [2, 4.5, 8, 13, 20, 29, 41, 56];

// ---- what a lit surface reads ----
const LB_TX = 2 * BNC.E / BNC.FN; // metres in one point of the far map
if (!WEBGPU) {
  const f = x => x.toFixed(5), C = THREE.ShaderChunk, sm = 'getShadow( directionalShadowMap[ i ]', b = C.lights_fragment_begin, i = b.indexOf(sm), j = b.indexOf('vDirectionalShadowCoord[ i ] )', i);
  if (BNC.far && (i < 0 || j < 0)) { BNC.far = false; console.warn('far shadows: the shader of three.js has changed'); }
  if (BNC.far) C.lights_fragment_begin = '#ifndef LB_SHADOW\n#define LB_SHADOW(a,b) (a)\n#endif\n' + b.slice(0, i) + 'LB_SHADOW( ' + b.slice(i, j) + 'vDirectionalShadowCoord[ i ] ), vDirectionalShadowCoord[ i ] )' + b.slice(j + 'vDirectionalShadowCoord[ i ] )'.length);
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogDensity) Object.assign(u, BNC.gi ? { lbO: { value: BNC.o }, lbT: { value: BNC.tG } } : {}, BNC.far ? { lbM: { value: BNC.m }, lbF: { value: BNC.tF } } : {}); }
  C.fog_pars_fragment = C.fog_pars_fragment.replace(/#endif\s*$/, `
#if defined(STANDARD) || defined(LAMBERT) || defined(PHONG) || defined(TOON)
${BNC.far ? `uniform mat4 lbM; uniform highp sampler2DShadow lbF[1];
float lbFar(){ vec3 n=normalize(cross(dFdx(vFogWorld),dFdy(vFogWorld))); vec3 p=(lbM*vec4(vFogWorld+n*${f(LB_TX * .9)},1.)).xyz; if(any(lessThan(p,vec3(.003)))||any(greaterThan(p,vec3(.997))))return 1.;
 float a=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.; p.z-=${f(LB_TX * .55 / BNC.D)}; for(int k=0;k<5;k++){float t=a+float(k)*2.3999632; s+=textureGrad(lbF[0],vec3(p.xy+vec2(cos(t),sin(t))*sqrt((float(k)+.5)/5.)*${f(1.25 / BNC.FN)},p.z),vec2(0.),vec2(0.));} return s*.2; }
float lbMix(float s,vec4 c){ vec2 e=abs(c.xy/c.w*2.-1.); float k=smoothstep(.84,.98,max(e.x,e.y)); return k>.001?mix(s,lbFar(),k):s; }
#define LB_SHADOW(a,b) lbMix(a,b)` : ''}
${BNC.gi ? `uniform vec4 lbO; uniform highp sampler2D lbT[1]; vec3 lbE=vec3(0.),lbR=vec3(0.); float lbV=1.,lbVr=1.;
vec4 lbAt(vec2 g,float l,float k){float i=k*8.+l;return textureLod(lbT[0],(vec2(mod(i,4.),floor(i/4.))*96.+g)/vec2(384.,832.),0.);}
float lbOpen(vec2 h,float y){ h=clamp(h,vec2(0.),vec2(254.9)); ivec2 i=ivec2(h)+ivec2(0,576); vec2 f=fract(h); vec4 a=smoothstep(vec4(-1.2),vec4(-.3),y-vec4(texelFetch(lbT[0],i,0).r,texelFetch(lbT[0],i+ivec2(1,0),0).r,texelFetch(lbT[0],i+ivec2(0,1),0).r,texelFetch(lbT[0],i+1,0).r)); return smoothstep(.08,.55,mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y)); }
void lbRead(vec3 n,vec3 r,float rough){ if(lbO.w<.001)return; vec3 d=vFogWorld-cameraPosition; vec2 q=vFogWorld.xz-lbO.xy,m=abs(q-192.)/192.; float w=lbO.w*(1.-smoothstep(.78,.97,max(m.x,m.y))); if(w<.002)return;
 vec3 s=normalize(cross(dFdx(vFogWorld),dFdy(vFogWorld))); if(dot(s,d)>0.)s=-s; float y=vFogWorld.y-lbO.z; w*=smoothstep(-6.,-1.,y)*lbOpen((q+s.xz*1.3+64.)*.5-.5,y+s.y*.5); if(w<.002)return;
 vec2 g=clamp((q+s.xz*1.7)*.25,vec2(.5),vec2(95.5)); float l=clamp((y+s.y-1.)/3.5,0.,7.),a=min(floor(l),6.); l-=a;
 vec4 V=mix(lbAt(g,a,0.),lbAt(g,a+1.,0.),l),B=mix(lbAt(g,a,1.),lbAt(g,a+1.,1.),l),D=mix(lbAt(g,a,2.),lbAt(g,a+1.,2.),l); w*=smoothstep(.03,.22,B.w); float o=1./max(B.w,.001); V*=o;B*=o;D*=o;
 lbV=mix(1.,clamp(V.x+.6667*dot(V.yzw,n),.06,1.)*${f(BNC.sky)},w); lbVr=mix(1.,clamp(V.x+dot(V.yzw,r),0.,1.),w*mix(.45,.85,smoothstep(.05,.5,rough))); lbE=B.rgb*max(1.+2.*dot(D.xyz,n),.12)*(3.14159*w); lbR=B.rgb*max(1.+3.*dot(D.xyz,r),.05)*w; }` : ''}
#endif
#endif`);
  if (BNC.gi) C.lights_fragment_end = `#if defined(USE_FOG) && defined(RE_IndirectDiffuse) && (defined(STANDARD) || defined(LAMBERT) || defined(PHONG) || defined(TOON))
 { vec3 lbN=inverseTransformDirection(normal,viewMatrix); float lbQ=1.;
 #ifdef STANDARD
  lbQ=material.roughness;
 #endif
 lbRead(lbN,reflect(normalize(vFogWorld-cameraPosition),lbN),lbQ); irradiance=irradiance*lbV+lbE; iblIrradiance*=lbV;
 #ifdef RE_IndirectSpecular
  radiance=radiance*lbVr+lbR; 
  #ifdef USE_CLEARCOAT
   clearcoatRadiance*=lbVr;
  #endif
 #endif
 }
#endif
` + C.lights_fragment_end;
} else {
  const T = TX, geoN = T.Fn(() => { const d = T.positionWorld.sub(T.cameraPosition), s = T.normalize(T.cross(T.dFdx(T.positionWorld), T.dFdy(T.positionWorld))).toVar(); return T.select(T.dot(s, d).greaterThan(0), s.negate(), s); });
  if (BNC.far) {
    const far = T.Fn(() => {
      const n = geoN().toVar(), p = BNC.um.mul(T.vec4(T.positionWorld.add(n.mul(LB_TX * .9)), 1)).xyz.toVar(), s = T.float(0).toVar(), a = T.interleavedGradientNoise(T.screenCoordinate.xy).mul(6.2831853).toVar(), z = p.z.sub(LB_TX * .55 / BNC.D);
      for (let k = 0; k < 5; k++) { const t = a.add(k * 2.3999632); s.addAssign(T.texture(BNC.fFront.depthTexture, p.xy.add(T.vec2(T.cos(t), T.sin(t)).mul(Math.sqrt((k + .5) / 5) * 1.25 / BNC.FN))).compare(z).level(0)); }
      return T.select(T.any(T.lessThan(p, T.vec3(.003))).or(T.any(T.greaterThan(p, T.vec3(.997)))), T.float(1), s.mul(.2));
    });
    const P = THREE.ShadowNode.prototype, real = P.setupShadowFilter; P.setupShadowFilter = function (b, o) {
      const near = real.call(this, b, o); if (o.shadow !== sun.shadow) return near; const e = T.abs(o.shadowCoord.xy.mul(2).sub(1)), k = T.smoothstep(.84, .98, T.max(e.x, e.y));
      return T.Fn(() => { const s = T.float(near).toVar(), w = k.toVar(); T.If(w.greaterThan(.001), () => { s.assign(T.mix(s, far(), w)); }); return s; })();
    };
  }
  if (BNC.gi) {
    const tex = T.texture(BNC.front.texture), at = (g, l, k) => { const i = l.add(k * 8); return tex.sample(T.vec2(wgModP(i, T.float(4)), T.floor(i.div(4))).mul(96).add(g).div(T.vec2(BNC.W, BNC.H))).level(0); }, O = BNC.uo;
    const make = () => { // light back (rgb) and share of the sky (a); the same for what a smooth surface mirrors
      const E = T.vec4(0, 0, 0, 1).toVar('lbE'), R = T.vec4(0, 0, 0, 1).toVar('lbR'), P = T.positionWorld, q = P.xz.sub(O.xy).toVar(), m = T.abs(q.sub(192)).div(192), w = O.w.mul(T.float(1).sub(T.smoothstep(.78, .97, T.max(m.x, m.y)))).toVar(), s = geoN().toVar(), N = T.normalWorld, r = T.reflect(T.normalize(P.sub(T.cameraPosition)), N), y = P.y.sub(O.z).toVar();
      T.If(w.greaterThan(.002), () => {
        const h = T.clamp(q.add(s.xz.mul(1.3)).add(64).mul(.5).sub(.5), T.vec2(0), T.vec2(254.9)).toVar(), hf = T.fract(h).toVar(), hy = y.add(s.y.mul(.5)).toVar(), hi = (i, j) => T.smoothstep(-1.2, -.3, hy.sub(T.textureLoad(BNC.front.texture, T.ivec2(h).add(T.ivec2(i, 576 + j)), T.int(0)).r)); w.mulAssign(T.smoothstep(-6, -1, y).mul(T.smoothstep(.08, .55, T.mix(T.mix(hi(0, 0), hi(1, 0), hf.x), T.mix(hi(0, 1), hi(1, 1), hf.x), hf.y))));
        const g = T.clamp(q.add(s.xz.mul(1.7)).mul(.25), T.vec2(.5), T.vec2(95.5)).toVar(), l = T.clamp(y.add(s.y).sub(1).div(3.5), 0, 7), a = T.min(T.floor(l), 6).toVar(), f = l.sub(a).toVar(), two = k => T.mix(at(g, a, k), at(g, a.add(1), k), f).toVar(), V = two(0), B = two(1), D = two(2);
        w.mulAssign(T.smoothstep(.03, .22, B.w)); const o = T.float(1).div(T.max(B.w, .001)).toVar(); V.mulAssign(o); B.mulAssign(o); D.mulAssign(o);
        E.assign(T.vec4(B.rgb.mul(T.max(T.dot(D.xyz, N).mul(2).add(1), .12)).mul(w.mul(Math.PI)), T.mix(1, T.clamp(V.x.add(T.dot(V.yzw, N).mul(.6667)), .06, 1).mul(BNC.sky), w)));
        R.assign(T.vec4(B.rgb.mul(T.max(T.dot(D.xyz, r).mul(3).add(1), .05)).mul(w), T.mix(1, T.clamp(V.x.add(T.dot(V.yzw, r)), 0, 1), w.mul(T.mix(.45, .85, T.smoothstep(.05, .5, T.materialRoughness))))));
      }); return { E, R };
    };
    const once = b => { const M = BNC.made ||= new WeakMap(); let g = M.get(b); if (!g) M.set(b, g = make()); return g; };
    { const P = THREE.HemisphereLightNode.prototype, real = P.setup; P.setup = function (b) { const r = real.call(this, b); if (this.light === hemi && b.context.irradiance) { const g = once(b); b.context.irradiance.assign(b.context.irradiance.mul(g.E.w).add(g.E.rgb)); } return r; }; }
    { const P = THREE.EnvironmentNode.prototype, real = P.setup; P.setup = function (b) { const r = real.call(this, b), c = b.context; if (c.iblIrradiance) { const g = once(b); c.iblIrradiance.mulAssign(g.E.w); if (b.material.isMeshStandardMaterial || b.material.isMeshStandardNodeMaterial) c.radiance.assign(c.radiance.mul(g.R.w).add(g.R.rgb)); const cc = c.lightingModel.clearcoatRadiance; if (cc) cc.mulAssign(g.R.w); } return r; }; }
  }
}

// ---- the passes that fill the lattice ----
function lbPasses() {
  if (BNC.pass) return BNC.pass; const A = BNC.HN - 1, rays = Array.from({ length: BNC.RAYS }, (_, i) => lbRay(i)), P = {}; const WALL = [.50, .44, .365], FLOOR = [.27, .255, .23]; // average colour of plaster and of streets with lawns (estimated)
  if (WEBGPU) {
    const T = TX, U = BNU, back = BNC.back.texture, quad = (node, d) => { const m = new T.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false }); if (d) { m.depthTest = m.depthWrite = true; m.depthFunc = THREE.AlwaysDepth; m.depthNode = node; m.colorNode = T.vec4(0); } else m.fragmentNode = node; const q = new T.QuadMesh(m); return () => q.render(renderer); };
    if (BNC.gi) {
      const D = T.uniformArray(rays.map(r => new THREE.Vector3(...r))), TT = T.uniformArray(LB_T.map(t => t)), TS = T.uniformArray(LB_S.map(t => t));
      BNC.hgt = lbRT(BNC.HN, BNC.HN, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const H2 = xz => T.textureLoad(BNC.hgt.texture, T.ivec2(T.clamp(xz.sub(U.o.xy).add(64).mul(.5), T.vec2(0), T.vec2(A))), T.int(0)).r;
      P.keep = quad(T.Fn(() => T.textureLoad(BNC.hgt.texture, T.ivec2(T.screenCoordinate.xy).sub(T.ivec2(0, 576)), T.int(0)))());
      P.reduce = quad(T.Fn(() => { const p = T.ivec2(T.screenCoordinate.xy).mul(2), v = (i, j) => T.textureLoad(BNC.top.depthTexture, p.add(T.ivec2(i, j))).x, a = v(0, 0).toVar(), b = v(1, 0).toVar(), c = v(0, 1).toVar(), d = v(1, 1).toVar(); return T.vec4(U.o.w.sub(T.max(T.min(T.max(a, b), T.max(c, d)), T.max(T.min(a, b), T.min(c, d))).mul(BNC.DEEP)).sub(U.o.z), 0, 0, 1); })());
      P.probe = quad(T.Fn(() => {
        const px = T.floor(T.screenCoordinate.xy.sub(U.slot.xy)), xz = U.o.xy.add(px.add(.5).mul(BNC.C)).toVar(), y = U.slot.z.mul(BNC.DY).add(1).toVar(), kind = U.slot.w, h0 = H2(xz).toVar(), res = T.vec4(0).toVar();
        T.If(y.greaterThan(h0.sub(.4)), () => {
          const V = T.vec4(0).toVar(), B = T.vec3(0).toVar(), L = T.vec3(0).toVar(), S = U.dir;
          T.Loop({ start: T.int(0), end: T.int(BNC.RAYS), type: 'int', name: 'ri' }, ({ ri }) => {
            const d = D.element(ri).toVar(), hp = h0.toVar(), hit = T.float(0).toVar(), p = T.vec3(0).toVar(), n = T.vec3(0, 1, 0).toVar(), prev = xz.toVar();
            T.Loop({ start: T.int(0), end: T.int(LB_T.length), type: 'int', name: 'rk' }, ({ rk }) => {
              const t = TT.element(rk).toVar(), q = xz.add(d.xz.mul(t)).toVar(), yy = y.add(d.y.mul(t)).toVar(), h = H2(q).toVar();
              T.If(yy.lessThan(h), () => {
                T.If(h.sub(hp).greaterThan(1.5), () => { hit.assign(2); p.assign(T.vec3(prev.x, T.max(yy, hp.add(.5)), prev.y)); const g = T.vec2(H2(q.sub(T.vec2(2, 0))).sub(H2(q.add(T.vec2(2, 0)))), H2(q.sub(T.vec2(0, 2))).sub(H2(q.add(T.vec2(0, 2))))).toVar(), l = g.length(); n.assign(T.select(l.greaterThan(.5).and(T.dot(g, d.xz).lessThan(0)), T.vec3(g.x.div(T.max(l, .01)), 0, g.y.div(T.max(l, .01))), T.normalize(T.vec3(d.x.negate(), .0001, d.z.negate())))); })
                  .Else(() => { hit.assign(1); p.assign(T.vec3(q.x, h.add(.3), q.y)); });
                T.Break();
              });
              hp.assign(h); prev.assign(q);
            });
            T.If(hit.greaterThan(.5), () => {
              const wall = hit.greaterThan(1.5), nl = T.max(T.dot(n, S), 0).toVar(), lit = T.float(1).toVar();
              T.If(nl.greaterThan(.01), () => { T.Loop({ start: T.int(0), end: T.int(LB_S.length), type: 'int', name: 'rs' }, ({ rs }) => { const s = TS.element(rs); T.If(H2(p.xz.add(S.xz.mul(s))).greaterThan(p.y.add(S.y.mul(s)).add(.3)), () => { lit.assign(0); T.Break(); }); }); });
              const up = d.y.greaterThan(0), alb = T.select(wall, T.vec3(...WALL), T.vec3(...FLOOR)), R = alb.mul(U.sunC.mul(nl.mul(lit)).add(U.amb.mul(T.select(up, T.float(1), T.float(0))))).div(Math.PI).toVar(); B.addAssign(R); L.addAssign(d.mul(T.luminance(R))); T.If(up.not(), () => { V.addAssign(T.vec4(1, d)); });
            }).Else(() => { V.addAssign(T.vec4(1, d)); });
          });
          const k = 1 / BNC.RAYS, m = T.max(T.luminance(B), 1e-5); res.assign(T.select(kind.lessThan(.5), T.vec4(V.x.mul(k), V.yzw.mul(3 * k)), T.select(kind.lessThan(1.5), T.vec4(B.mul(k), 1), T.vec4(L.div(m), 1))));
        });
        return res;
      })());
      P.copy = quad(T.textureLoad(back, T.ivec2(T.screenCoordinate.xy), T.int(0)));
    }
    if (BNC.far) P.depth = quad(T.textureLoad(BNC.fBack.depthTexture, T.ivec2(T.screenCoordinate.xy)).x, true);
    return BNC.pass = P;
  }
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); o.frustumCulled = false; s.add(o); const f = x => x.toFixed(6), list = L => L.map(f).join(), v3 = a => `vec3(${list(a)})`;
  const quad = (frag, U = {}, x = {}) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { ...BNUG(), ...U }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;precision highp int;precision highp sampler2D;out vec4 c;uniform vec4 o,slot;uniform vec3 sunC,amb,S;' + frag, ...x }); return () => { o.material = m; renderer.render(s, cam); }; };
  function BNUG() { return { o: BNU.o, slot: BNU.slot, sunC: BNU.sunC, amb: BNU.amb, S: BNU.dir }; }
  if (BNC.gi) {
    BNC.hgt = lbRT(BNC.HN, BNC.HN, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    P.reduce = quad(`uniform sampler2D t;float v(ivec2 p){p.y=511-p.y;return texelFetch(t,p,0).r;}void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2;float a=v(p),b=v(p+ivec2(1,0)),d=v(p+ivec2(0,1)),e=v(p+1);c=vec4(o.w-max(min(max(a,b),max(d,e)),max(min(a,b),min(d,e)))*${f(BNC.DEEP)}-o.z,0.,0.,1.);}`, { t: { value: BNC.top.depthTexture } });
    P.keep = quad('uniform sampler2D t;void main(){c=texelFetch(t,ivec2(gl_FragCoord.xy)-ivec2(0,576),0);}', { t: { value: BNC.hgt.texture } }); P.copy = quad('uniform sampler2D t;void main(){c=texelFetch(t,ivec2(gl_FragCoord.xy),0);}', { t: { value: BNC.back.texture } });
    P.probe = quad(`uniform sampler2D t;const vec3 D[${BNC.RAYS}]=vec3[${BNC.RAYS}](${rays.map(v3).join()});const float TT[${LB_T.length}]=float[${LB_T.length}](${list(LB_T)});const float TS[${LB_S.length}]=float[${LB_S.length}](${list(LB_S)});
      float H(vec2 p){return texelFetch(t,ivec2(clamp((p-o.xy+64.)*.5,vec2(0.),vec2(${f(A)}))),0).r;}
      void main(){ vec2 xz=o.xy+(floor(gl_FragCoord.xy-slot.xy)+.5)*${f(BNC.C)}; float y=slot.z*${f(BNC.DY)}+1.,h0=H(xz); c=vec4(0.); if(y<=h0-.4)return; vec4 V=vec4(0.); vec3 B=vec3(0.),L=vec3(0.); const vec3 Y=vec3(.2126,.7152,.0722);
       for(int i=0;i<${BNC.RAYS};i++){ vec3 d=D[i],p=vec3(0.),n=vec3(0.,1.,0.); float hp=h0; int hit=0; vec2 prev=xz;
        for(int k=0;k<${LB_T.length};k++){ float t=TT[k],yy=y+d.y*t; vec2 q=xz+d.xz*t; float h=H(q);
         if(yy<h){ if(h-hp>1.5){ hit=2; p=vec3(prev.x,max(yy,hp+.5),prev.y); vec2 g=vec2(H(q-vec2(2.,0.))-H(q+vec2(2.,0.)),H(q-vec2(0.,2.))-H(q+vec2(0.,2.))); float l=length(g); n=l>.5&&dot(g,d.xz)<0.?vec3(g.x/l,0.,g.y/l):normalize(vec3(-d.x,.0001,-d.z)); } else { hit=1; p=vec3(q.x,h+.3,q.y); } break; }
         hp=h; prev=q; }
        bool up=d.y>0.; if(hit>0){ float nl=max(dot(n,S),0.),lit=1.; if(nl>.01)for(int k=0;k<${LB_S.length};k++)if(H(p.xz+S.xz*TS[k])>p.y+S.y*TS[k]+.3){lit=0.;break;}
         vec3 R=(hit>1?${v3(WALL)}:${v3(FLOOR)})*(sunC*nl*lit+amb*(up?1.:0.))/3.14159265; B+=R; L+=d*dot(R,Y); if(!up)V+=vec4(1.,d); } else V+=vec4(1.,d); }
       const float k=1./${f(BNC.RAYS)}; c=slot.w<.5?vec4(V.x*k,V.yzw*3.*k):slot.w<1.5?vec4(B*k,1.):vec4(L/max(dot(B,Y),1e-5),1.); }`, { t: { value: BNC.hgt.texture } });
  }
  if (BNC.far) P.depth = quad('uniform sampler2D t;void main(){gl_FragDepth=texelFetch(t,ivec2(gl_FragCoord.xy),0).r;c=vec4(0.);}', { t: { value: BNC.fBack.depthTexture } }, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });
  return BNC.pass = P;
}
const lbPart = (rt, x, y, w, h) => { rt.viewport.set(x, y, w, h); rt.scissor.set(x, y, w, h); rt.scissorTest = true; };
function lbSkip(cast) { // what gives no shade and no bounce: glass, light, people's lamps, sky, clouds, water, plants (they have crowns of their own)
  const L = [], big = new Set([VEG.group, VEG.ground, WATER.group, beam, sky, OCC.box]); const walk = o => { if (!o.visible || big.has(o)) return; if (o.layers.mask && !o.userData.run && (o.isMesh || o.isSprite || o.isPoints || o.isLine)) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!o.isMesh || !m || m.transparent || m.isShaderMaterial || m.fog === false || cast && !(o.castShadow || o.userData.cityCaster)) L.push(o, o.layers.mask); } for (const c of o.children) walk(c); };
  walk(scene); return { L, big: [...big].filter(Boolean) };
}
function lbDraw(cam, rt, skip, cast) { // the town in one flat material
  const was = scene.overrideMaterial, seen = skip.big.map(o => o.visible), L = skip.L; for (const o of skip.big) o.visible = false; for (let i = 0; i < L.length; i += 2) L[i].layers.mask = 0; for (const o of OCC.gone || []) o.visible = true;
  scene.overrideMaterial = MIR.flat ||= mirrorFlat(); POOL.cast = cast; if (BNC.crown) BNC.crown.visible = cast; renderer.setRenderTarget(rt); STX.free = true; try { renderer.render(scene, cam); } finally { STX.free = false;
    if (BNC.crown) BNC.crown.visible = false; POOL.cast = false; scene.overrideMaterial = was; for (const o of OCC.gone || []) o.visible = false; for (let i = 0; i < L.length; i += 2) L[i].layers.mask = L[i + 1]; skip.big.forEach((o, i) => { o.visible = seen[i]; }); }
}
function lbCrowns(c) { // trees as plain crowns
  const n0 = 9000, M = BNC.crown ||= (() => { const g = new THREE.IcosahedronGeometry(1, 0); g.userData.keep = true; const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), n0); m.name = 'far crowns'; m.frustumCulled = false; m.visible = false; m.userData.noPool = true; scene.add(m); return m; })(), A = M.instanceMatrix.array, R = BNC.E * 1.1; let n = 0;
  for (const [L, k, bx, bz] of VEG.lists.values()) { if (Math.abs(bx - c.x) > R + CH || Math.abs(bz - c.z) > R + CH) continue; for (let i = 0, o = 0; i < k && n < n0; i++, o += 8) { const K = L[o + 7] | 0; if (SMALLK.has(K) || Math.abs(L[o] - c.x) > R || Math.abs(L[o + 2] - c.z) > R) continue; const h = L[o + 3], r = h * .27 * L[o + 4], e = n++ * 16; A.fill(0, e, e + 16); A[e] = A[e + 10] = r; A[e + 5] = h * .37; A[e + 12] = L[o]; A[e + 13] = L[o + 1] + h * .60; A[e + 14] = L[o + 2]; A[e + 15] = 1; } }
  M.count = n; M.instanceMatrix.needsUpdate = true;
}
function* lbFarJob() {
  const c = new THREE.OrthographicCamera(-BNC.E, BNC.E, BNC.E, -BNC.E, 5, BNC.D), P = lbPasses(), n = BNC.T, w = BNC.FN / n, at = new THREE.Vector3().copy(camera.position); at.y = Math.min(at.y, H(at.x, at.z) + 15); BNC.cF.copy(at); BNC.sunF.copy(sunDir); BNC.seenF = chunks.size; BNC.atF = performance.now();
  c.coordinateSystem = camera.coordinateSystem; c.position.copy(at).addScaledVector(sunDir, BNC.D / 2); c.lookAt(at); c.updateMatrixWorld(); c.updateProjectionMatrix(); const M = new THREE.Matrix4().set(.5, 0, 0, .5, 0, WEBGPU ? -.5 : .5, 0, .5, 0, 0, WEBGPU ? 1 : .5, WEBGPU ? 0 : .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const skip = lbSkip(true); lbCrowns(at); yield;
  for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0; c.setViewOffset(BNC.FN, BNC.FN, x * w, y * w, w, w); lbPart(BNC.fBack, x * w, WEBGPU ? y * w : BNC.FN - (y + 1) * w, w, w); if (!i) { BNC.fBack.scissorTest = false; renderer.setRenderTarget(BNC.fBack); renderer.clear(); BNC.fBack.scissorTest = true; } lbDraw(c, BNC.fBack, skip, true); yield; }
  renderer.setRenderTarget(BNC.fFront); P.depth(); BNC.m.elements.set(M.elements); if (BNC.um) BNC.um.value.copy(M);
}
function* lbGiJob() {
  const P = lbPasses(), g = 16, sp = BNC.N * BNC.C, x0 = Math.round(camera.position.x / g) * g - sp / 2, z0 = Math.round(camera.position.z / g) * g - sp / 2, gy = H(camera.position.x, camera.position.z), y0 = Math.floor(gy / 2) * 2 - 6, top = gy + BNC.TOP, day = clamp((sunDir.y * 57.3 + 3) / 18, 0, 1);
  BNC.cG.copy(camera.position); BNC.sunG.copy(sunDir); BNC.seenG = chunks.size; BNC.atG = performance.now(); BNC.yG = gy;
  const put = () => { BNU.o.value.set(x0, z0, y0, top); BNU.sunC.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * BNC.more); const e = hsRow(HSKY_LUM, sunDir.y * 57.3), lum = HDRI.on ? HSKY_LUM[e[0]][1] + (HSKY_LUM[e[1]][1] - HSKY_LUM[e[0]][1]) * e[2] : .09 + .7 * day; const k = (hemi.intensity * .8 + lum * Math.PI * scene.environmentIntensity) * .62; BNU.amb.value.set(.86 * k, .97 * k, 1.13 * k); }; // the light of the sky in a street, about half of an open field
  const c = new THREE.OrthographicCamera(-256, 256, 256, -256, 0, BNC.DEEP), cx = x0 + sp / 2, cz = z0 + sp / 2; c.coordinateSystem = camera.coordinateSystem; c.position.set(cx, top, cz); c.up.set(0, 0, -1); c.lookAt(cx, top - 1, cz); c.updateProjectionMatrix(); c.updateMatrixWorld();
  const skip = lbSkip(false); yield; const X = BNC.top; X.scissorTest = false; renderer.setRenderTarget(X); renderer.clear(); for (let i = 0; i < 4; i++) { const x = i % 2 * 256, y = (i >> 1) * 256; c.setViewOffset(512, 512, x, y, 256, 256); lbPart(X, x, WEBGPU ? y : 256 - y, 256, 256); lbDraw(c, X, skip, false); yield; } put(); renderer.setRenderTarget(BNC.hgt); P.reduce(); yield;
  lbPart(BNC.back, 0, 576, 256, 256); renderer.setRenderTarget(BNC.back); P.keep();
  for (let k = 0; k < 3; k++) for (let l = 0; l < BNC.K; l++) { const i = k * 8 + l, x = i % 4 * 96, y = (i / 4 | 0) * 96; put(); BNU.slot.value.set(x, y, l, k); lbPart(BNC.back, x, y, 96, 96); renderer.setRenderTarget(BNC.back); P.probe(); yield; }
  renderer.setRenderTarget(BNC.front); P.copy(); const s = 1 - .6 * night; /* at night the glow of the town comes from everywhere */ Object.assign(BNC.o, { x: x0, y: z0, z: y0, w: s }); if (BNC.uo) BNC.uo.value.set(x0, z0, y0, s);
}
function lightAround(all, t = 0) { // once a picture: a small part of whatever is due
  if (!(BNC.gi || BNC.far) || !scene.environment) return; const p = camera.position, now = performance.now();
  if (!BNC.job) { const late = (seen, at) => seen !== chunks.size && now - at > 2500;
    if (BNC.gi && (Math.max(Math.abs(p.x - BNC.cG.x), Math.abs(p.z - BNC.cG.z)) > 24 || Math.abs(H(p.x, p.z) - BNC.yG) > 5 || BNC.sunG.distanceToSquared(sunDir) > 1e-5 || late(BNC.seenG, BNC.atG))) BNC.job = lbGiJob();
    else if (BNC.far && (Math.max(Math.abs(p.x - BNC.cF.x), Math.abs(p.z - BNC.cF.z)) > 45 || BNC.sunF.distanceToSquared(sunDir) > 1e-5 || late(BNC.seenF, BNC.atF)) && sun.intensity > .01) BNC.job = lbFarJob(); }
  if (!BNC.job) { if (all) return false; BNC.ms *= .95; return; }
  if (t && performance.now() - t > 9 && ++BNC.wait < 12) return; BNC.wait = 0; // this picture is long already: the next one will do
  const old = renderer.getRenderTarget(), S = sun.shadow, auto = S.autoUpdate, need = S.needsUpdate, om = WEBGPU ? renderer.getMRT() : null, ac = renderer.autoClear, sh = renderer.shadowMap.enabled; S.autoUpdate = S.needsUpdate = false; renderer.autoClear = false; if (WEBGPU) renderer.setMRT(null);
  const t0 = performance.now(); try { if (BNC.job.next().done) { BNC.job = null; BNC.n++; } } catch (e) { console.warn('light', e); BNC.gi = BNC.far = false; BNC.o.w = 0; BNC.job = null; }
  renderer.setRenderTarget(old); if (WEBGPU) renderer.setMRT(om); renderer.autoClear = ac; S.autoUpdate = auto; S.needsUpdate = need; BNC.ms += (performance.now() - t0 - BNC.ms) * .1; return true;
}
function lightAll() { for (let i = 0; i < 90 && lightAround(true); i++); } // behind the loading screen everything at once
