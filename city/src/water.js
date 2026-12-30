// --- Phase 4B: rivers, lagoon and ponds ---
// The river bed is carved 3.4 m under the water mask and the surface lies 1.1 m under the bank, so the depth at any pixel is known
// from the mask alone. The current is a potential flow solved once on a 40 m grid between the upstream and downstream edges of the map:
// it follows the channels, splits around Nemunas island and joins the Neris into the Nemunas at Santaka.
let waterMat; const WATER = { group: new THREE.Group(), tiles: [], piers: [], ms: 0, n: 0 };
WATER.pierU = Array.from({ length: 8 }, () => new THREE.Vector4(1e6, 1e6, 1, 0));
const WU = { sky0: envU(new THREE.Vector3(.5, .6, .7)), sky1: envU(new THREE.Vector3(.1, .2, .4)), sun: envU(new THREE.Vector3()), dir: envU(new THREE.Vector3(0, 1, 0)), mat: envU(new THREE.Matrix4()), mix: envU(0), piers: WEBGPU ? TX.uniformArray(WATER.pierU) : { value: WATER.pierU } };
function solveFlow() {
  const S = 40, nx = Math.ceil((BX1 - BX0) / S), nz = Math.ceil((BZ1 - BZ0) / S), N = nx * nz, wet = new Uint8Array(N), phi = new Float32Array(N), fix = new Uint8Array(N), comp = new Int32Array(N).fill(-1), X = i => BX0 + (i % nx + .5) * S, Z = i => BZ0 + ((i / nx | 0) + .5) * S;
  for (let i = 0; i < N; i++) { const x = X(i), z = Z(i); wet[i] = water(x, z) > .4 || water(x + 14, z + 14) > .6 && water(x - 14, z - 14) > .6 ? 1 : 0; }
  const cells = [], groups = [], near = i => { const o = [], a = i % nx, b = i / nx | 0; if (a && wet[i - 1]) o.push(i - 1); if (a < nx - 1 && wet[i + 1]) o.push(i + 1); if (b && wet[i - nx]) o.push(i - nx); if (b < nz - 1 && wet[i + nx]) o.push(i + nx); return o; };
  for (let i = 0; i < N; i++) if (wet[i] && comp[i] < 0) { const g = [i]; comp[i] = groups.length; for (let q = 0; q < g.length; q++) for (const n of near(g[q])) if (comp[n] < 0) { comp[n] = groups.length; g.push(n); } groups.push(g); }
  for (const g of groups) { if (g.length < 60) continue; let west = false, east = -1e9; for (const i of g) { if (i % nx < 2) west = true; east = Math.max(east, X(i)); } if (!west) continue; // no outlet: standing water
    for (const i of g) { const a = i % nx, b = i / nx | 0; phi[i] = .5; if (a < 2) { fix[i] = 1; phi[i] = 0; } else if (X(i) > east - 90 || b < 2 && X(i) > -5000) { fix[i] = 1; phi[i] = 1; } else if (b < 2) { fix[i] = 1; phi[i] = .3; } } cells.push(...g); }
  const nb = cells.map(near); for (let k = 0; k < 900; k++) for (let c = 0; c < cells.length; c++) { const i = cells[c], q = nb[c]; if (fix[i] || !q.length) continue; let s = 0; for (const n of q) s += phi[n]; phi[i] += 1.92 * (s / q.length - phi[i]); }
  const c = cv(nx, nz), g = c.getContext('2d', { willReadFrequently: true }); g.filter = 'blur(4px)'; g.setTransform(1 / S, 0, 0, 1 / S, -BX0 / S, -BZ0 / S); // which river: red Neris, green lagoon
  for (const b of BIG) if (b.e[1] === 0) { const lake = b.bb[2] > 13000 && b.bb[0] > 5000, neris = b.bb[1] < -9000 && b.bb[0] > -2000; if (!lake && !neris) continue; g.fillStyle = lake ? '#0f0' : '#f00'; g.beginPath(); for (const r of ringsM(b.e[0])) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); } g.lineWidth = 60; g.strokeStyle = g.fillStyle; g.fill('evenodd'); g.stroke(); }
  const cls = g.getImageData(0, 0, nx, nz).data, vx = new Float32Array(N), vz = new Float32Array(N), mags = [];
  cells.forEach((i, c) => { const at = (n, back) => wet[n] ? phi[n] : phi[back]; vx[i] = -(at(i + 1, i) - at(i - 1, i)); vz[i] = -(at(Math.min(N - 1, i + nx), i) - at(Math.max(0, i - nx), i)); mags.push(Math.hypot(vx[i], vz[i])); });
  mags.sort((a, b) => a - b); const mid = mags[mags.length * .6 | 0] || 1, d = new Uint8Array(N * 4); const spread = [];
  for (const i of cells) { const m = Math.hypot(vx[i], vz[i]) || 1e-9, k = Math.min(1, .5 * Math.pow(m / mid, .7)) / m; vx[i] *= k; vz[i] *= k; }
  for (let i = 0; i < N; i++) { let x = vx[i], z = vz[i]; if (!wet[i] || !x && !z) { let n = 0; x = z = 0; for (const j of [i - 1, i + 1, i - nx, i + nx, i - nx - 1, i - nx + 1, i + nx - 1, i + nx + 1]) if (vx[j] || vz[j]) { x += vx[j]; z += vz[j]; n++; } if (n) { x /= n; z /= n; } } d[i * 4] = 128 + 127 * x; d[i * 4 + 1] = 128 + 127 * z; d[i * 4 + 2] = cls[i * 4]; d[i * 4 + 3] = cls[i * 4 + 1]; }
  const t = new THREE.DataTexture(d, nx, nz, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; WATER.flow = t; WATER.fd = { d, nx, nz, S };
}
// The 20 m height grid lets the river surface climb the banks. One smooth level per reach is taken from open water instead; lowAt() says how far
// the raw surface stands above it, and the bed under the bank is lowered by the same amount so that ground and water always meet.
let LEVELS = null;
function levelGrid() {
  const S = 40, nx = Math.ceil((BX1 - BX0) / S), nz = Math.ceil((BZ1 - BZ0) / S), N = nx * nz; let a = new Float32Array(N).fill(NaN); const cells = [];
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) { const x = BX0 + (k + .5) * S, z = BZ0 + (j + .5) * S; if (water(x, z) < .95) continue; let m = Hraw(x, z); for (const [p, q] of [[14, 0], [-14, 0], [0, 14], [0, -14]]) if (water(x + p, z + q) > .95) m = Math.min(m, Hraw(x + p, z + q)); a[i] = m - 1.1; cells.push(i); }
  const near = i => [i - 1, i + 1, i - nx, i + nx, i - nx - 1, i - nx + 1, i + nx - 1, i + nx + 1].filter(q => q >= 0 && q < N), nb = cells.map(near);
  const pass = f => { const b = a.slice(); for (let c = 0; c < cells.length; c++) b[cells[c]] = f(a[cells[c]], nb[c]); a = b; };
  for (let k = 0; k < 2; k++) pass((v, q) => { let m = v; for (const n of q) if (a[n] < m && v - a[n] < 5) m = a[n]; return m; }); // the open channel is lower than its edges; a dam stays a step
  for (let k = 0; k < 14; k++) pass((v, q) => { let s = v, n = 1; for (const o of q) if (Math.abs(a[o] - v) < 1.6) { s += a[o]; n++; } return s / n; });
  for (let k = 0; k < 2; k++) { const b = a.slice(); for (let i = 0; i < N; i++) if (a[i] !== a[i]) { let s = 0, n = 0; for (const o of near(i)) if (a[o] === a[o]) { s += a[o]; n++; } if (n) b[i] = s / n; } a = b; }
  for (let i = 0; i < N; i++) if (a[i] === a[i]) { const r = mpRiver(BX0 + (i % nx + .5) * S, BZ0 + ((i / nx | 0) + .5) * S); if (r) a[i] += (r[0] - a[i]) * r[1]; } // along the avenue the river is one even plane
  LEVELS = { a, nx, nz, S };
}
function lowAt(x, z, free = false) { // metres between the raw surface and the smooth level; 0 where no open water is near. free: not limited on the banks, for the drawn surface, which must never climb them
  if (!LEVELS) levelGrid(); const L = LEVELS, fx = clamp((x - BX0) / L.S - .5, 0, L.nx - 1.001), fz = clamp((z - BZ0) / L.S - .5, 0, L.nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * L.nx + i; let s = 0, w = 0, lo = 1e9, hi = -1e9;
  for (const [q, k] of [[o, (1 - u) * (1 - v)], [o + 1, u * (1 - v)], [o + L.nx, (1 - u) * v], [o + L.nx + 1, u * v]]) { const y = L.a[q]; if (y === y) { s += y * k; w += k; lo = Math.min(lo, y); hi = Math.max(hi, y); } } const R = mpRiver(x, z); if (w <= .001 && !R) return 0; let Lv = w > .001 ? s / w : R[0]; if (R) { Lv += (R[0] - Lv) * R[1]; if (R[1] > .5) hi = lo; } const d = Hraw(x, z) - 1.1 - Lv; return free && hi - lo < 1.6 ? d : clamp(d, -.5, 6);
}
const waterLevel = (x, z) => Hraw(x, z) - 1.1 - lowAt(x, z), bedDrop = (x, z, w) => { if (w < .1) return 0; const t = Math.min(1, (w - .1) / .5); return Math.max(0, lowAt(x, z)) * t * t * (3 - 2 * t); };
function flowAt(x, z) { const f = WATER.fd, i = clamp((x - BX0) / f.S | 0, 0, f.nx - 1), j = clamp((z - BZ0) / f.S | 0, 0, f.nz - 1), o = (j * f.nx + i) * 4; return [(f.d[o] - 128) / 127, (f.d[o + 1] - 128) / 127, f.d[o + 2] / 255, f.d[o + 3] / 255]; }
function waterMaskTexture() { if (WM.tex) return WM.tex; const t = new THREE.DataTexture(WM.d, WM.w, WM.h, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return WM.tex = t; }
// Profiles, mixed by the class weights of the flow map: body colour, absorption per metre, ripple height, current speed (m/s), swell
const WATERS = {
  nemunas: { body: [.060, .070, .038], absorb: [1.7, 1.15, 1.75], ripple: .85, speed: 1.05, swell: .07 },
  neris:   { body: [.052, .078, .055], absorb: [1.05, .62, .95], ripple: 1.15, speed: 1.6, swell: .05 },
  lagoon:  { body: [.030, .062, .062], absorb: [1.10, .60, .72], ripple: .75, speed: .06, swell: .85 },
  pond:    { body: [.040, .056, .030], absorb: [1.8, 1.25, 1.9], ripple: .16, speed: 0, swell: 0 }
};
const wv = (k, f) => f(WATERS[k]), v3s = a => `vec3(${a.map(v => v.toFixed(3)).join(',')})`;
const WQL = quality.waterQ, REFR = quality.refraction;
const waterGLSL = `uniform sampler2D uFlow,uMaskW,uRip,uRefl;uniform vec3 uSky0,uSky1,uSunC,uSunD;uniform mat4 uRM;uniform float uMixR,uTime;uniform vec4 uWind;uniform vec4 uPier[8];uniform vec4 uMapB;varying vec3 vW;varying float vLow;
vec3 wEm;float wFoam;vec3 wN;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
vec2 rip(vec2 u){return texture2D(uRip,u).xy*2.-1.;}
uniform sampler2D uWav;uniform vec4 uWavP;${ripGLSL('uWav', 'uWavP').replace('ripG', 'wavG')}`;
function waterBody() { // GLSL for the visible surface; the TSL twin below follows it line by line
  return `vec2 wp=vW.xz,uvM=(wp-uMapB.xy)/uMapB.zw;vec4 fl=texture2D(uFlow,uvM);float ms=texture2D(uMaskW,uvM).r,depth=max(0.,3.4*ms-1.1-vLow+max(vLow,0.)*smoothstep(.1,.6,ms));
  vec2 cur=(fl.xy*255.-128.)/127.;float sp=length(cur),lag=fl.a,ner=fl.b*(1.-lag),still=(1.-smoothstep(.015,.10,sp))*(1.-lag),nem=max(0.,1.-lag-ner-still);
  ner=clamp(ner+(nn(wp*.021)-.5)*.5*ner*(1.-ner)*4.*.6,0.,1.);nem=max(0.,1.-lag-ner-still);
  float ripA=nem*${WATERS.nemunas.ripple}+ner*${WATERS.neris.ripple}+lag*${WATERS.lagoon.ripple}+still*${WATERS.pond.ripple},spd=nem*${WATERS.nemunas.speed}+ner*${WATERS.neris.speed}+lag*${WATERS.lagoon.speed.toFixed(2)},swl=nem*${WATERS.nemunas.swell}+ner*${WATERS.neris.swell}+lag*${WATERS.lagoon.swell};
  vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec2 vel=cur*spd*2.7+uWind.xy*lag*.12;float turb=0.,foam=0.,strk=0.,run=0.;
  ${WQL > 1 ? `for(int i=0;i<8;i++){vec2 d=wp-uPier[i].xy;float L=length(d);if(L<34.){vec2 dn=normalize(cur+1e-4);float a=dot(d,dn),c=abs(dot(d,vec2(-dn.y,dn.x))),R=uPier[i].z;float wake=step(0.,a)*exp(-a*.085)*smoothstep(R*1.4+a*.16,R*.3,c),bow=smoothstep(R+1.7,R+.2,L)*step(a,R);turb+=wake*1.3+bow;foam+=wake*.55+bow*.75;}}` : ''}
  float p0=fract(uTime*.11),p1=fract(p0+.5),wgt=abs(p0*2.-1.);vec2 o0=vel*(p0-.5)*9.,o1=vel*(p1-.5)*9.;
  vec2 n=mix(rip((wp-o0)/7.3)+.8*rip((wp-o0)/2.1+.37),rip((wp-o1)/7.3+.31)+.8*rip((wp-o1)/2.1+.77),wgt);
  ${WQL > 0 ? `vec2 fdir=cur/max(sp,1e-3);run=smoothstep(.03,.22,sp)*(1.-lag)/(1.+dist*.006);float s0=0.,s1=0.;for(int j=0;j<6;j++){vec2 k=fdir*(float(j)-2.5)*1.7;s0+=texture2D(uRip,(wp-o0+k)/17.).x;s1+=texture2D(uRip,(wp-o1+k)/17.+.43).x;}strk=clamp((mix(s0,s1,wgt)/6.-.5)*5.,-1.,1.);vec2 ed=mix(rip((wp-o0)/19.),rip((wp-o1)/19.+.2),wgt);n+=(vec2(-fdir.y,fdir.x)*strk*2.6+ed*1.1)*run;` : ''}
  ${WQL > 0 ? 'n+=(1.-.8*run)*(rip(wp/23.-uWind.xy*uTime*.021)*.9+rip(wp/.93+uWind.xy*uTime*.09)*.42*(.4+uWind.z));' : ''}
  float gust=.55+.9*nn(wp*.012-uWind.xy*uTime*.05);n*=ripA*(.45+uWind.w*.9)*gust*(1.+turb*1.6+ner*(1.-smoothstep(.3,1.6,depth))*.9);
  ${WQL > 0 ? `{vec2 s=vec2(0.);for(int i=0;i<${WQL > 2 ? 6 : 3};i++){float f=float(i),a=(f-1.5)*.42,k=.22*pow(1.55,f);vec2 d=mat2(cos(a),sin(a),-sin(a),cos(a))*uWind.xy;float ph=dot(d,wp)*k-uTime*sqrt(9.8*k)*.8+f*2.1;s+=d*cos(ph)*.20*pow(.86,f)*(1.+.35*sin(ph));}n+=s*swl*(.4+uWind.z*1.4);}` : ''}
  n*=1.+run*clamp(strk*2.6,-.8,1.6); // slicks and rough lanes that travel with the current
  float far=1./(1.+dist*.0055);vec2 wg=wavG(wp)*1.9;vec3 N=normalize(vec3(n.x*.26*far-wg.x,1.,n.y*.26*far-wg.y));wN=N;float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.78,smoothstep(150.,1500.,dist));
  vec3 body=nem*${v3s(WATERS.nemunas.body)}+ner*${v3s(WATERS.neris.body)}+lag*${v3s(WATERS.lagoon.body)}+still*${v3s(WATERS.pond.body)},ab=nem*${v3s(WATERS.nemunas.absorb)}+ner*${v3s(WATERS.neris.absorb)}+lag*${v3s(WATERS.lagoon.absorb)}+still*${v3s(WATERS.pond.absorb)};
  body*=(.86+.32*mix(nn((wp-o0)*.035),nn((wp-o1)*.035+7.),wgt))*(1.+strk*1.8*run);float path=depth*(1.+.55/max(V.y,.22));vec3 tr=exp(-ab*path*1.25);
  ${REFR > 0 ? `vec2 bp=wp-V.xz/max(V.y,.25)*depth*.6${REFR > 1 ? '+N.xz*depth*1.5' : ''};float st=nn(bp*3.1)*.5+nn(bp*9.)*.3+nn(bp*.7)*.35;vec3 bed=mix(vec3(.115,.095,.060),vec3(.27,.235,.165),st);${REFR > 2 ? 'float cs=nn(bp*2.3+uTime*.5)+nn(bp*2.9-uTime*.43);bed*=1.+.8*pow(max(0.,1.-abs(cs-1.)*3.),2.)*exp(-depth*.8);' : ''}` : 'vec3 bed=vec3(.13,.115,.075);'}
  float shore=1.-smoothstep(.02,.34,depth+.12*sin(uTime*.9+nn(wp*.13)*9.)*(.3+lag));float bub=mix(nn((wp-o0)*2.7),nn((wp-o1)*2.7+5.),wgt)*.6+mix(nn((wp-o0)*7.1),nn((wp-o1)*7.1+3.),wgt)*.4;
  foam=clamp(foam*smoothstep(.42,.75,bub)+shore*smoothstep(.55,.80,bub)*(.30+lag*.4+ner*.35)+ner*smoothstep(.78,.92,mix(nn((wp-o0)*.11),nn((wp-o1)*.11+4.),wgt))*smoothstep(.62,.8,bub)*.35+run*smoothstep(.02,.30,strk)*smoothstep(.50,.74,bub)*(nem*.34+ner*.60),0.,.85);
  vec3 wcol=mix(bed*tr+body*(1.-tr),vec3(.62,.64,.60),foam);
  vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=mix(uSky0,uSky1,pow(clamp(R.y,0.,1.),.55));
  vec4 rc=uRM*vec4(vW,1.);vec2 ru=rc.xy/max(rc.w,1e-3)+N.xz*vec2(.55,.9)*min(1.,30./dist);vec4 pl=texture2D(uRefl,clamp(ru,.002,.998));
  vec3 refl=mix(sky,pl.rgb,uMixR*(1.-smoothstep(900.,1700.,dist)));
  vec3 Hv=normalize(V+uSunD);float rg=mix(.045,.20,smoothstep(0.,900.,dist)),nh=max(dot(N,Hv),0.),a2=rg*rg,dd=nh*nh*(a2-1.)+1.;vec3 glint=uSunC*min(a2/(3.14159*dd*dd),60.)*F*.30*step(.0,uSunD.y);
  wEm=(refl*F+glint)*(1.-foam);wFoam=foam;float edge=smoothstep(.0,.10,depth);`;
}
function wgWaterMat() {
  const T = TX, m = new T.MeshStandardNodeMaterial({ roughness: 1, metalness: 0, transparent: true }), B = [BX0, BZ0, WM.w * WM.s, WM.h * WM.s], t = EU.time, W = EU.wind, K = WATERS;
  const hh = p => T.fract(T.sin(T.dot(p, T.vec2(127.1, 311.7))).mul(43758.5453)), nn = T.Fn(([p]) => { const i = T.floor(p).toVar(), f0 = T.fract(p), f = f0.mul(f0).mul(T.float(3).sub(f0.mul(2))).toVar(); return T.mix(T.mix(hh(i), hh(i.add(T.vec2(1, 0))), f.x), T.mix(hh(i.add(T.vec2(0, 1))), hh(i.add(1)), f.x), f.y); });
  const wEmit = T.property('vec3', 'waterEmit'), rip = u => T.texture(T_rip(), u).xy.mul(2).sub(1), P = T.positionWorld, out = T.Fn(() => {
    const wp = P.xz.toVar(), uvM = wp.sub(T.vec2(B[0], B[1])).div(T.vec2(B[2], B[3])), fl = T.texture(WATER.flow, wp.sub(T.vec2(B[0], B[1])).div(T.vec2(WATER.fd.nx * 40, WATER.fd.nz * 40))).toVar(), ms = T.texture(waterMaskTexture(), uvM).r, low = T.varying(T.attribute('aLow', 'float')), depth = T.max(0, ms.mul(3.4).sub(1.1).sub(low).add(T.max(low, 0).mul(T.smoothstep(.1, .6, ms)))).toVar();
    const cur = fl.xy.mul(255).sub(128).div(127).toVar(), sp = cur.length(), lag = fl.a.toVar(), n0 = fl.b.mul(T.float(1).sub(lag)).toVar(), still = T.float(1).sub(T.smoothstep(.015, .10, sp)).mul(T.float(1).sub(lag)).toVar();
    const ner = T.clamp(n0.add(nn(wp.mul(.021)).sub(.5).mul(n0).mul(T.float(1).sub(n0)).mul(1.2)), 0, 1).toVar(), nem = T.max(0, T.float(1).sub(lag).sub(ner).sub(still)).toVar(), mixv = k => nem.mul(K.nemunas[k]).add(ner.mul(K.neris[k])).add(lag.mul(K.lagoon[k])).add(still.mul(K.pond[k])), mix3 = k => T.vec3(...K.nemunas[k]).mul(nem).add(T.vec3(...K.neris[k]).mul(ner)).add(T.vec3(...K.lagoon[k]).mul(lag)).add(T.vec3(...K.pond[k]).mul(still));
    const ripA = mixv('ripple'), spd = mixv('speed'), swl = mixv('swell'), V0 = T.cameraPosition.sub(P), dist = V0.length().toVar(), V = V0.div(dist).toVar(), vel = cur.mul(spd).mul(2.7).add(W.xy.mul(lag).mul(.12)).toVar(), turb = T.float(0).toVar(), foam = T.float(0).toVar();
    if (WQL > 1) T.Loop(8, ({ i }) => { const q = WU.piers.element(i), d = wp.sub(q.xy), L = d.length(); T.If(L.lessThan(34), () => { const dn = T.normalize(cur.add(1e-4)), a = T.dot(d, dn), c = T.abs(T.dot(d, T.vec2(dn.y.negate(), dn.x))), R = q.z, wake = T.step(0, a).mul(T.exp(a.mul(-.085))).mul(T.float(1).sub(T.smoothstep(R.mul(.3), R.mul(1.4).add(T.max(a, 0).mul(.16)), c))), bow = T.float(1).sub(T.smoothstep(R.add(.2), R.add(1.7), L)).mul(T.step(a, R)); turb.addAssign(wake.mul(1.3).add(bow)); foam.addAssign(wake.mul(.55).add(bow.mul(.75))); }); });
    const p0 = T.fract(t.mul(.11)), p1 = T.fract(p0.add(.5)), wgt = T.abs(p0.mul(2).sub(1)), o0 = wp.sub(vel.mul(p0.sub(.5)).mul(9)), o1 = wp.sub(vel.mul(p1.sub(.5)).mul(9));
    const n = T.mix(rip(o0.div(7.3)).add(rip(o0.div(2.1).add(.37)).mul(.8)), rip(o1.div(7.3).add(.31)).add(rip(o1.div(2.1).add(.77)).mul(.8)), wgt).toVar();
    const adv = (s, e) => T.mix(nn(o0.mul(s)), nn(o1.mul(s).add(e)), wgt), strk = T.float(0).toVar(), run = T.float(0).toVar();
    if (WQL > 0) { const fd = cur.div(T.max(sp, 1e-3)).toVar(); run.assign(T.smoothstep(.03, .22, sp).mul(T.float(1).sub(lag)).div(dist.mul(.006).add(1))); let s0 = T.float(0), s1 = T.float(0); for (let j = 0; j < 6; j++) { const k = fd.mul((j - 2.5) * 1.7); s0 = s0.add(T.texture(T_rip(), o0.add(k).div(17)).x); s1 = s1.add(T.texture(T_rip(), o1.add(k).div(17).add(.43)).x); } strk.assign(T.clamp(T.mix(s0, s1, wgt).div(6).sub(.5).mul(5), -1, 1)); n.addAssign(T.vec2(fd.y.negate(), fd.x).mul(strk).mul(2.6).add(T.mix(rip(o0.div(19)), rip(o1.div(19).add(.2)), wgt).mul(1.1)).mul(run)); }
    if (WQL > 0) n.addAssign(run.mul(-.8).add(1).mul(rip(wp.div(23).sub(W.xy.mul(t).mul(.021))).mul(.9).add(rip(wp.div(.93).add(W.xy.mul(t).mul(.09))).mul(.42).mul(W.z.add(.4)))));
    const gust = nn(wp.mul(.012).sub(W.xy.mul(t).mul(.05))).mul(.9).add(.55); n.mulAssign(ripA.mul(W.w.mul(.9).add(.45)).mul(gust).mul(turb.mul(1.6).add(1).add(ner.mul(T.float(1).sub(T.smoothstep(.3, 1.6, depth))).mul(.9))));
    if (WQL > 0) { let s = T.vec2(0); for (let i = 0; i < (WQL > 2 ? 6 : 3); i++) { const a = (i - 1.5) * .42, k = .22 * 1.55 ** i, c = Math.cos(a), q = Math.sin(a), d = T.vec2(W.x.mul(c).sub(W.y.mul(q)), W.x.mul(q).add(W.y.mul(c))), ph = T.dot(d, wp).mul(k).sub(t.mul(Math.sqrt(9.8 * k) * .8)).add(i * 2.1); s = s.add(d.mul(T.cos(ph)).mul(.20 * .86 ** i).mul(T.sin(ph).mul(.35).add(1))); } n.addAssign(s.mul(swl).mul(W.z.mul(1.4).add(.4))); }
    n.mulAssign(run.mul(T.clamp(strk.mul(2.6), -.8, 1.6)).add(1));
    const far = T.float(1).div(dist.mul(.0055).add(1)), wg = RIP.N ? wgRip(wp).mul(1.9).toVar() : T.vec2(0), N = T.normalize(T.vec3(n.x.mul(.26).mul(far).sub(wg.x), 1, n.y.mul(.26).mul(far).sub(wg.y))).toVar(), nv = T.max(T.dot(N, V), .02), F = T.pow(T.float(1).sub(nv), 5).mul(.98).add(.02).mul(T.mix(1, .78, T.smoothstep(150, 1500, dist))).toVar();
    const body = mix3('body').mul(adv(.035, 7).mul(.32).add(.86)).mul(strk.mul(run).mul(1.8).add(1)), ab = mix3('absorb'), path = depth.mul(T.float(.55).div(T.max(V.y, .22)).add(1)), tr = T.exp(ab.mul(path).mul(-1.25)), bed = T.vec3(.13, .115, .075).toVar();
    if (REFR > 0) { let bp = wp.sub(V.xz.div(T.max(V.y, .25)).mul(depth).mul(.6)); if (REFR > 1) bp = bp.add(N.xz.mul(depth).mul(1.5)); bed.assign(T.mix(T.vec3(.115, .095, .060), T.vec3(.27, .235, .165), nn(bp.mul(3.1)).mul(.5).add(nn(bp.mul(9)).mul(.3)).add(nn(bp.mul(.7)).mul(.35)))); if (REFR > 2) { const cs = nn(bp.mul(2.3).add(t.mul(.5))).add(nn(bp.mul(2.9).sub(t.mul(.43)))); bed.mulAssign(T.pow(T.max(0, T.float(1).sub(T.abs(cs.sub(1)).mul(3))), 2).mul(T.exp(depth.mul(-.8))).mul(.8).add(1)); } }
    const shore = T.float(1).sub(T.smoothstep(.02, .34, depth.add(T.sin(t.mul(.9).add(nn(wp.mul(.13)).mul(9))).mul(.12).mul(lag.add(.3))))), bub = adv(2.7, 5).mul(.6).add(adv(7.1, 3).mul(.4)).toVar();
    foam.assign(T.clamp(foam.mul(T.smoothstep(.42, .75, bub)).add(shore.mul(T.smoothstep(.55, .80, bub)).mul(lag.mul(.4).add(ner.mul(.35)).add(.30))).add(ner.mul(T.smoothstep(.78, .92, adv(.11, 4))).mul(T.smoothstep(.62, .8, bub)).mul(.35)).add(run.mul(T.smoothstep(.02, .30, strk)).mul(T.smoothstep(.50, .74, bub)).mul(nem.mul(.34).add(ner.mul(.60)))), 0, .85));
    const R = T.reflect(V.negate(), N), ry = T.clamp(T.abs(R.y), 0, 1), sky = T.mix(WU.sky0, WU.sky1, T.pow(ry, .55)), refl = sky.toVar();
    if (WATER.rt) { const rc = WU.mat.mul(T.vec4(P, 1)), ru = rc.xy.div(T.max(rc.w, 1e-3)).add(N.xz.mul(T.vec2(.55, .9)).mul(T.min(1, T.float(30).div(dist)))); refl.assign(T.mix(sky, T.texture(WATER.rt.texture, T.clamp(ru, .002, .998)).level(0).rgb, WU.mix.mul(T.float(1).sub(T.smoothstep(900, 1700, dist))))); }
    const Hv = T.normalize(V.add(WU.dir)), rg = T.mix(.045, .20, T.smoothstep(0, 900, dist)), nh = T.max(T.dot(N, Hv), 0), a2 = rg.mul(rg), dd = nh.mul(nh).mul(a2.sub(1)).add(1), glint = WU.sun.mul(T.min(a2.div(dd.mul(dd).mul(3.14159)), 60)).mul(F).mul(.30).mul(T.step(0, WU.dir.y));
    wEmit.assign(refl.mul(F).add(glint).mul(T.float(1).sub(foam))); return T.vec4(T.mix(bed.mul(tr).add(body.mul(T.float(1).sub(tr))), T.vec3(.62, .64, .60), foam), T.smoothstep(0, .10, depth));
  });
  m.colorNode = out(); m.emissiveNode = wEmit; return m; // the colour stage runs first and leaves the reflection in wEmit
}
const T_rip = () => T.waterN;
function buildWater() {
  solveFlow(); const mask = waterMaskTexture(), STEP = 10, TILE = 1000, N = TILE / STEP, reflectSize = [0, 384, 720, 1080][quality.reflections];
  if (reflectSize) WATER.rt = new (WEBGPU ? THREE.RenderTarget : THREE.WebGLRenderTarget)(Math.round(reflectSize * 1.78), reflectSize, { type: THREE.HalfFloatType, samples: 0 }); if (WATER.rt && WEBGPU) { WATER.rt.texture.name = 'output'; WATER.mrt = TX.mrt({ output: TX.output }); } // plants also write a marker in the main pass, which this target does not have
  if (WEBGPU) waterMat = wgWaterMat(); else {
    waterMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true }); const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    waterMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uFlow: { value: WATER.flow }, uMaskW: { value: mask }, uRip: { value: T.waterN }, uRefl: { value: WATER.rt ? WATER.rt.texture : blank }, uSky0: WU.sky0, uSky1: WU.sky1, uSunC: WU.sun, uSunD: WU.dir, uRM: WU.mat, uMixR: WU.mix, uTime: EU.time, uWind: EU.wind, uPier: WU.piers, uWav: { value: RIP.tex }, uWavP: { value: RIP.g.p }, uMapB: { value: new THREE.Vector4(BX0, BZ0, WM.w * WM.s, WM.h * WM.s) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLow;varying vec3 vW;varying float vLow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vLow=aLow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + waterGLSL).replace('#include <map_fragment>', waterBody().replace('texture2D(uFlow,uvM)', `texture2D(uFlow,(wp-uMapB.xy)/vec2(${WATER.fd.nx * 40}.,${WATER.fd.nz * 40}.))`) + 'diffuseColor=vec4(wcol,edge);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=wEm;'); };
    waterMat.customProgramCacheKey = () => 'river';
  }
  const wet = (x, z) => water(x, z) > .02 || water(x + 6, z) > .02 || water(x - 6, z) > .02 || water(x, z + 6) > .02 || water(x, z - 6) > .02;
  const far = new Map(); for (let tz = Math.floor(BZ0 / TILE); tz * TILE < BZ1; tz++) for (let tx = Math.floor(BX0 / TILE); tx * TILE < BX1; tx++) {
    const x0 = tx * TILE, z0 = tz * TILE, map = new Int32Array((N + 1) * (N + 1)).fill(-1), pos = [], low = [], idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + i * STEP, z = z0 + j * STEP; if (x < BX0 || x > BX1 || z < BZ0 || z > BZ1 || !wet(x, z)) continue; map[j * (N + 1) + i] = pos.length / 3; low.push(lowAt(x, z)); pos.push(x, Hraw(x, z) - 1.1 - lowAt(x, z, true), z); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = map[j * (N + 1) + i], b = map[j * (N + 1) + i + 1], c = map[(j + 1) * (N + 1) + i], d = map[(j + 1) * (N + 1) + i + 1]; if (a >= 0 && b >= 0 && c >= 0 && d >= 0) idx.push(a, c, b, b, c, d); }
    if (!idx.length) continue; if (FAR_ON && Math.hypot(x0 + TILE / 2, z0 + TILE / 2) > 4200) { const k = Math.floor(tx / 3) + '_' + Math.floor(tz / 3), F = far.get(k) || far.set(k, { pos: [], low: [], idx: [] }).get(k), b = F.pos.length / 3; for (const v of pos) F.pos.push(v); for (const v of low) F.low.push(v); for (const v of idx) F.idx.push(v + b); continue; }
    put(pos, low, idx);
  }
  for (const F of far.values()) put(F.pos, F.low, F.idx); // the river far from the centre: nine tiles in one piece
  function put(pos, low, idx) {
    const g = new THREE.BufferGeometry(), nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aLow', new THREE.Float32BufferAttribute(low, 1)); g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; m.renderOrder = -.5; WATER.group.add(m); WATER.tiles.push(m); occQuery(m, 'water');
  }
  scene.add(WATER.group);
}
// ---- selective planar reflection: only the sky, buildings near the bank, bridges and distant trees are drawn a second time ----
const RL = 2, _rc = { cam: new THREE.PerspectiveCamera(), plane: new THREE.Plane(), v: new THREE.Vector4(), q: new THREE.Vector4(), f: new THREE.Frustum(), m: new THREE.Matrix4(), n: 0 };
function reflectable(o) { if (o.isLight || o.isMesh || o.isPoints || o.isSprite) o.layers.enable(RL); }
function markStatic() { const skip = new Set([WATER.group, VEG.group, VEG.ground, beam]); for (const o of scene.children) if (!skip.has(o)) { o.traverse(reflectable); noiseTree(o); } for (const m of VEG.far.meshes) reflectable(m); singlePane(scene); }
function markChunk(C) { singlePane(C.group);
  warmBlock(C);
  C.group.traverse(o => { if (o.isMesh && !o.children.length && !o.position.lengthSq() && o.quaternion.w === 1 && o.scale.x === 1 && o.scale.y === 1 && o.scale.z === 1) o.matrixAutoUpdate = false; }); // merged geometry already in world space never moves // building masses and ground of chunks close to water; street furniture and interiors stay out
  if (!WATER.rt) return; let near = false; for (let i = -1; i <= 4 && !near; i++) for (let j = -1; j <= 4; j++) if (water(C.cx * CH + i * CH / 3, C.cz * CH + j * CH / 3) > .5) { near = true; break; } if (!near) return;
  C.group.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; if (o.isBatchedMesh) { if (o.userData.big) o.layers.enable(RL); return; } const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius > 22) o.layers.enable(RL); });
}
function updateWater() {
  scene.matrixWorldAutoUpdate = false; scene.updateMatrixWorld(); poolCheck(); // once a frame, not again for the mirror, shadow and main passes
  WATER.frame = (WATER.frame || 0) + 1; const p = camera.position, rt = WATER.rt; WATER.drew = false;
  if (WATER.frame % 30 === 1) { const near = WATER.piers.map(q => [Math.hypot(q[0] - p.x, q[1] - p.z), q]).sort((a, b) => a[0] - b[0]); WATER.pierU.forEach((u, i) => { const q = near[i]?.[1]; q ? u.set(q[0], q[1], q[2], 1) : u.set(1e6, 1e6, 1, 0); }); }
  if (!rt) { WU.mix.value = 0; return; } const Y = ENV.level ?? 21, alt = p.y - Y, want = alt > .3 && alt < 260; WATER.vis = false;
  if (want) { _rc.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _rc.f.setFromProjectionMatrix(_rc.m, camera.coordinateSystem); for (const m of WATER.tiles) { const s = m.geometry.boundingSphere; if (s.center.distanceTo(p) - s.radius < 900 && _rc.f.intersectsObject(m)) { WATER.vis = true; break; } } }
  const e0 = camera.matrixWorld.elements, L = WATER.pose ||= new Float64Array(16); let moved = 0; for (let i = 0; i < 12; i++) moved = Math.max(moved, Math.abs(e0[i] - L[i])); for (let i = 12; i < 15; i++) moved = Math.max(moved, Math.abs(e0[i] - L[i]) * .02);
  // The mirror image follows its own camera, so a still view needs it only for clouds, flags and lights.
  const every = moved < 1e-5 ? 10 : [1, 5, 3, 2][quality.reflections] + (WATER.ms > 4 ? 1 : 0), k = clamp((260 - alt) / 110, 0, 1); if (WATER.warm) WATER.vis = true; WU.mix.value = WATER.vis ? k : 0; if (!WATER.vis || waterHidden() || WATER.frame - (WATER.last || 0) < every && WATER.n) return; WATER.last = WATER.frame; L.set(e0);
  const c = _rc.cam, t0 = performance.now(); camera.updateMatrixWorld(); c.fov = camera.fov; c.aspect = camera.aspect; c.near = .5; c.far = 2600; c.coordinateSystem = camera.coordinateSystem; c.layers.set(RL);
  const e = camera.matrixWorld.elements, d = new THREE.Vector3(-e[8], e[9], -e[10]); c.up.set(e[4], -e[5], e[6]); c.position.set(p.x, 2 * Y - p.y, p.z); c.lookAt(p.x + d.x, c.position.y + d.y, p.z + d.z); c.updateMatrixWorld(); c.updateProjectionMatrix();
  WU.mat.value.set(.5, 0, 0, .5, 0, WEBGPU ? -.5 : .5, 0, .5, 0, 0, 1, 0, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  _rc.plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Y - .05, 0)).applyMatrix4(c.matrixWorldInverse); const v = _rc.v.set(_rc.plane.normal.x, _rc.plane.normal.y, _rc.plane.normal.z, _rc.plane.constant), P = c.projectionMatrix.elements, q = _rc.q; // clip everything under the surface
  q.set((Math.sign(v.x) + P[8]) / P[0], (Math.sign(v.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); v.multiplyScalar((WEBGPU ? 1 : 2) / v.dot(q)); P[2] = v.x; P[6] = v.y; P[10] = WEBGPU ? v.z : v.z + 1; P[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const far = VEG.group.visible, old = renderer.getRenderTarget(), auto = sun.shadow.autoUpdate, need = sun.shadow.needsUpdate; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = false; const wasGround = VEG.ground.visible; VEG.ground.visible = false; WATER.group.visible = false;
  const om = WEBGPU ? renderer.getMRT() : null; renderer.setRenderTarget(rt); if (WEBGPU) renderer.setMRT(WATER.mrt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(old); if (WEBGPU) renderer.setMRT(om); sun.shadow.autoUpdate = auto; sun.shadow.needsUpdate = need; VEG.ground.visible = wasGround; WATER.group.visible = true; WATER.n++; WATER.drew = true; WATER.ms = performance.now() - t0;
}
function waterSky(day, gold) { // sky colours for mirror-free reflections, following the hour
  const f = scene.fog.color; WU.sky0.value.set(f.r * 1.05, f.g * 1.05, f.b * 1.05); WU.sky1.value.set(.012 + .15 * day + .10 * gold, .017 + .29 * day, .035 + .56 * day); const o = clamp((ENV.a.cloud - .6) * 2.5, 0, 1); if (o) WU.sky1.value.lerp(WU.sky0.value, o * .85);
  WU.sun.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity); WU.dir.value.copy(sunDir);
}
