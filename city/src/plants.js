// --- Phase 4A: ground cover. Camera-following rings share one placement shader: detailed blades, simple blades, tuft cards, and a
// ring of flowering and woodland plants. Everything is placed from world coordinates, so nothing slides with the camera. ---
const FIELDS = [];
class GroundField { // heights, lawn density, wildness and woodland around the walker, refreshed a few rows per frame
  constructor(A) { this.A = A; this.N = 128; const n = this.N * this.N * 4; this.back = new Uint16Array(n); this.tex = new THREE.DataTexture(new Uint16Array(n), this.N, this.N, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping; this.tex.needsUpdate = true; this.c = envU(new THREE.Vector3(0, 0, 0)); this.row = -1; this.cx = this.cz = 1e9; FIELDS.push(this); }
  update(px, pz, dirty) {
    const N = this.N, A = this.A, jump = Math.hypot(px - this.cx, pz - this.cz), cell = A / N;
    if (dirty) this.stale = true; // a block that arrives while the rows are being filled must not be forgotten
    if (this.row >= 0 && Math.hypot(px - this.tx, pz - this.tz) > A * .3) this.row = -1;
    if (this.row < 0 && (this.stale || jump > A * .075)) { // what the last field already knew is only moved over; a new block means everything anew
      this.full = this.stale || jump > A * .9; this.row = 0; this.stale = false; this.tx = Math.round(px / cell) * cell; this.tz = Math.round(pz / cell) * cell; this.b = H(this.tx, this.tz); this.di = this.full ? 0 : Math.round((this.tx - this.cx) / cell); this.dj = this.full ? 0 : Math.round((this.tz - this.cz) / cell); }
    if (this.row < 0) return; const all = jump > A * .3, h16 = THREE.DataUtils.toHalfFloat, d = this.back, K0 = this.known ||= new Float32Array(N * N * 4), K = this.next ||= new Float32Array(N * N * 4); let j = this.row, made = 0;
    for (const end = all ? N : Math.min(N, j + 32); j < end && (all || made < 700); j++) for (let i = 0; i < N; i++) {
      const o = (j * N + i) * 4, oi = i + this.di, oj = j + this.dj; if (!this.full && oi >= 0 && oj >= 0 && oi < N && oj < N) { const s = (oj * N + oi) * 4; K[o] = K0[s]; K[o + 1] = K0[s + 1]; K[o + 2] = K0[s + 2]; K[o + 3] = K0[s + 3]; }
      else { const x = this.tx + ((i + .5) / N - .5) * A, z = this.tz + ((j + .5) / N - .5) * A, q = groundCover(x, z); K[o] = mpLawnY(x, z); K[o + 1] = q[0]; K[o + 2] = q[1]; K[o + 3] = q[2]; made++; }
      d[o] = h16(K[o] - this.b); d[o + 1] = h16(K[o + 1]); d[o + 2] = h16(K[o + 2]); d[o + 3] = h16(K[o + 3]); }
    this.row = j; if (j < N) return; this.known = K; this.next = K0; { let m = 1e9; for (let b = 0, o = 1; b < N; b++) for (let a = 0; a < N; a++, o += 4) if (K[o] > .1) { const u = a - N / 2 + .5, v = b - N / 2 + .5, q = u * u + v * v; if (q < m) m = q; } this.lawn = Math.sqrt(m) * cell; } this.tex.image.data.set(d); this.tex.needsUpdate = true; this.c.value.set(this.tx, this.tz, this.b); this.cx = this.tx; this.cz = this.tz; this.row = -1; } }
const _gc = [0, 0, 0];
function groundCover(x, z) { _gc[0] = lawnAt(x, z); _gc[1] = _gc[2] = 0; if (_gc[0]) { const q = chunks.get(Math.floor(x / CH) + '_' + Math.floor(z / CH)).grass, o = Math.floor(z - q.z0) * q.w + Math.floor(x - q.x0); _gc[1] = q.wild[o] / 255; _gc[2] = q.wood[o] / 255; } return _gc; }
const fieldGLSL = `attribute vec4 aP;uniform vec2 uCam;uniform vec3 uField;uniform float uA,uSpan,uR0,uR1;uniform sampler2D uHM;uniform vec4 uFoot,uSeason;uniform vec4 uTrail[8];varying vec3 vGC;varying vec2 vUv2;
void groundAt(out vec2 wp,out vec4 hm,out float dist){wp=uCam+mod(aP.xy-uCam+uSpan*.5,uSpan)-uSpan*.5;vec2 t=(wp-uField.xy)/uA+.5;hm=texture2D(uHM,t);hm.g*=step(0.,t.x)*step(t.x,1.)*step(0.,t.y)*step(t.y,1.);dist=length(wp-uCam);}
vec3 trample(vec2 wp,float y){vec3 o=vec3(0.);${quality.interact ? `for(int i=0;i<${[0, 1, 5, 8][quality.interact]};i++){vec2 d=wp-uTrail[i].xy;float l=length(d),f=uTrail[i].w*(1.-smoothstep(.18,.62,l));o.xz+=d/max(l,.05)*f*.30;o.y=min(o.y,-f*.72);}` : ''}return o;}`;
const TRAIL = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)), TRAILU = WEBGPU ? TX.uniformArray(TRAIL) : { value: TRAIL };
function updateTrail(dt) { // the last footsteps: pressed grass that slowly stands up again
  const f = EU.foot.value, a = TRAIL[0]; for (let i = 1; i < 8; i++) TRAIL[i].w = Math.max(0, TRAIL[i].w - dt * .09);
  const on = f.w && Math.abs(f.z - H(f.x, f.y)) < .5; if (on && Math.hypot(a.z - f.x, TRAIL.pz - f.y || 0) > .55) { TRAIL.k = (TRAIL.k || 0) % 7 + 1; TRAIL[TRAIL.k].set(f.x, f.y, 0, .8); a.z = f.x; TRAIL.pz = f.y; } a.x = f.x; a.y = f.y; a.w = on ? 1 : 0; }
const wgTrample = wp => { const T = TX; let o = T.vec3(0); for (let i = 0, n = [0, 1, 5, 8][quality.interact]; i < n; i++) { const q = TRAILU.element(i), d = wp.sub(q.xy), l = d.length(), f = q.w.mul(T.float(1).sub(T.smoothstep(.18, .62, l))), s = f.mul(.3).div(T.max(l, .05)); o = T.vec3(o.x.add(d.x.mul(s)), T.min(o.y, f.mul(-.72)), o.z.add(d.y.mul(s))); } return o; };
function wgField(U) { const T = TX, aP = T.attribute('aP', 'vec4'), cam = U.cam, S = U.span, wp = cam.add(wgModP(aP.xy.sub(cam).add(S / 2), T.float(S))).sub(S / 2), t = wp.sub(U.f.c.xy).div(U.f.A).add(.5), h = T.texture(U.f.tex, t).level(0), inT = T.step(0, t.x).mul(T.step(t.x, 1)).mul(T.step(0, t.y)).mul(T.step(t.y, 1)); return { aP, wp, hm: T.vec4(h.r, h.g.mul(inT), h.b, h.a), dist: wp.sub(cam).length(), base: U.f.c.z }; }
function ring(name, field, geo, span, sp, seed, r0, r1, card) { // blades (card 0) or tuft cards (card 1)
  const n = Math.round(span / sp), N = n * n, r = rng(seed), g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
  const ap = new Float32Array(N * 4); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) ap.set([(i + r()) * span / n, (j + r()) * span / n, r(), r()], k * 4); g.setAttribute('aP', new THREE.InstancedBufferAttribute(ap, 4)); g.instanceCount = N;
  const U = { cam: envU(new THREE.Vector2()), span, f: field }, wid = card ? 1 : name === 'near' ? 1 : 2.1, m = new THREE.MeshStandardMaterial({ roughness: .78, metalness: 0, side: THREE.DoubleSide, alphaTest: card ? .4 : 0, alphaToCoverage: !!card && !!quality.aa });
  if (WEBGPU) {
    m.mrtNode = TX.mrt({ plants: TX.vec4(1) }); const T = TX, F = wgField(U), P = wgPlant(), W = EU.wind, p = T.attribute('position', 'vec3'), t = p.y, { aP, wp, hm, dist } = F, gr = P.field(wp), edge = (r0 ? T.smoothstep(r0 * .8, r0, dist) : T.float(1)).mul(T.float(1).sub(T.smoothstep(r1 * .8, r1, dist)));
    const wild = hm.b, hmax = wild.mul(wild).mul(.85).add(.105), tall = hmax.mul(gr.y.mul(.72).add(.30)).mul(aP.z.mul(.6).add(.7)).mul(T.float(1).sub(gr.x.mul(.3))).mul(EU.season.w).mul(edge).mul(T.smoothstep(aP.w.mul(.55).add(.2).add(hm.a.mul(.32)), aP.w.mul(.55).add(.3).add(hm.a.mul(.32)), hm.g)).toVar();
    const an = aP.w.mul(40), c = T.cos(an), s = T.sin(an), k = card ? T.float(1).add(tall.mul(.8)) : tall.mul(1.3).add(.55), lx = p.x.mul(c).sub(p.z.mul(s)).mul(k).mul(wid), lz = p.x.mul(s).add(p.z.mul(c)).mul(k).mul(wid), on = T.step(.004, tall);
    const gu = wgGust(wp), sw = gu.add(T.sin(EU.time.mul(5.1).add(aP.z.mul(20)).add(wp.x)).mul(.16)).mul(W.z).mul(t).mul(t).mul(tall).mul(1.5), tr = wgTrample(wp), tv = t.mul(tall);
    m.positionNode = T.vec3(wp.x.add(lx.mul(on)).add(W.x.mul(sw)).add(tr.x.mul(t)), F.base.add(hm.r).add(tv.mul(tr.y.add(1))).sub(T.float(1).sub(on).mul(3)), wp.y.add(lz.mul(on)).add(W.y.mul(sw)).add(tr.z.mul(t)));
    const g2 = T.vec2(T.clamp(gr.x.add(aP.w.sub(.5).mul(.16)).add(t.mul(.10)).add(EU.season.z.sub(.18).mul(1.1)), 0, 1), gr.y), col = T.varying(P.color(g2).mul(T.mix(card ? .5 : .30, 1.0, t)).mul(aP.z.mul(.5).add(.75)).mul(T.mix(T.vec3(1), T.vec3(.62, .80, .62), hm.a)).mul(1.75));
    if (card) { const tx = T.texture(GRASS.tuft, T.uv()); m.colorNode = T.vec4(col.mul(tx.r.mul(1.1).add(.25)), tx.a); } else m.colorNode = col;
    m.normalNode = T.normalize(T.varying(T.cameraViewMatrix.mul(T.vec4(T.normalize(T.vec3(s.mul(-.3), 1, c.mul(.3))), 0)).xyz));
  } else {
    m.onBeforeCompile = sh => { windUniforms(sh); Object.assign(sh.uniforms, { uCam: U.cam, uField: field.c, uHM: { value: field.tex }, uA: { value: field.A }, uSpan: { value: span }, uR0: { value: r0 }, uR1: { value: r1 }, uPlant: { value: plantNoise() }, uFoot: EU.foot, uSeason: EU.season, uTrail: TRAILU, uTuft: { value: GRASS.tuft } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + plantShader + fieldGLSL + windGLSL)
        .replace('#include <beginnormal_vertex>', `vec2 wp;vec4 hm;float dist;groundAt(wp,hm,dist);vec2 growth=plantField(wp);float t=position.y,edge=${r0 ? 'smoothstep(uR0*.8,uR0,dist)*' : ''}(1.-smoothstep(uR1*.8,uR1,dist));
          float tall=(.105+.85*hm.b*hm.b)*(.30+.72*growth.y)*(.7+.6*aP.z)*(1.-.3*growth.x)*uSeason.w*edge*smoothstep(.2+.55*aP.w+.32*hm.a,.3+.55*aP.w+.32*hm.a,hm.g);
          float an=aP.w*40.,c=cos(an),s=sin(an),on=step(.004,tall);vec3 objectNormal=normalize(vec3(-s*.3,1.,c*.3));`)
        .replace('#include <begin_vertex>', `vec2 lp=vec2(position.x*c-position.z*s,position.x*s+position.z*c)*${card ? '(1.+tall*.8)' : '(.55+tall*1.3)'}*${wid.toFixed(2)}*on;
          float sw=(windGust(wp)+.16*sin(uTime*5.1+aP.z*20.+wp.x))*uWind.z*t*t*tall*1.5;vec3 tr=trample(wp,t);
          vec3 transformed=vec3(wp.x+lp.x+uWind.x*sw+tr.x*t,uField.z+hm.r+t*tall*(1.+tr.y)-(1.-on)*3.,wp.y+lp.y+uWind.y*sw+tr.z*t);
          growth.x=clamp(growth.x+.16*(aP.w-.5)+.10*t+(uSeason.z-.18)*1.1,0.,1.);vUv2=uv;
          vGC=plantColor(growth)*mix(${card ? '.5' : '.30'},1.,t)*(.75+.5*aP.z)*mix(vec3(1.),vec3(.62,.80,.62),hm.a)*1.75;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGC;varying vec2 vUv2;uniform sampler2D uTuft;')
        .replace('#include <map_fragment>', card ? 'vec4 tx=texture2D(uTuft,vUv2);diffuseColor=vec4(vGC*(.25+1.1*tx.r),tx.a);' : 'diffuseColor.rgb=vGC;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  }
  m.customProgramCacheKey = () => 'ring' + name; // the distances are constants in the shader: without a key of their own WebGPU gave all rings the shader of the first one
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; VEG.ground.add(o); return { name, o, U, N, r1, tris: geo.index.count / 3 };
}
function bladeGeo(n, segs, spread, width) { const pos = [], nor = [], uv = [], idx = [];
  for (let b = 0; b < n; b++) { const a = b * 2.39 + .3, ox = Math.cos(a * 1.7) * spread * Math.sqrt((b + .5) / n), oz = Math.sin(a * 1.3) * spread * Math.sqrt((b + .5) / n), ca = Math.cos(a), sa = Math.sin(a), bend = .05 + (b % 4) * .055, base = pos.length / 3, hb = .62 + (b * .37 % 1) * .55;
    for (let s = 0; s <= segs; s++) { const t = s / segs, w = width * (1 - t * .92) * (.8 + b % 3 * .2), lean = bend * t * t * 1.6; for (const sd of [-1, 1]) { pos.push(ox + ca * w * sd + sa * lean, t * hb, oz - sa * w * sd + ca * lean); nor.push(0, 1, 0); uv.push(sd * .5 + .5, t); } }
    for (let s = 0; s < segs; s++) { const q = base + s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
function tuftGeo(w) { const pos = [], nor = [], uv = [], idx = []; for (let k = 0; k < 2; k++) { const b = pos.length / 3; for (const [x, y] of [[-.5, 0], [.5, 0], [-.5, 1], [.5, 1]]) { pos.push(k ? 0 : x * w, y, k ? x * w : 0); nor.push(0, 1, 0); uv.push(x + .5, y); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
function straight(c, fill, srgb) { const im = c.getContext('2d').getImageData(0, 0, c.width, c.height), d = im.data, row = c.width * 4, out = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 24) { d[i] = fill[0]; d[i + 1] = fill[1]; d[i + 2] = fill[2]; }
  for (let y = 0; y < c.height; y++) out.set(d.subarray(y * row, y * row + row), (c.height - 1 - y) * row); const t = new THREE.DataTexture(out, c.width, c.height, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }
function tuftTexture() { const c = cv(256, 128), g = c.getContext('2d', { willReadFrequently: true }), r = rng(61); g.lineCap = 'round'; for (let i = 0; i < 130; i++) { const x = 14 + r() * 228, h = 40 + r() * 82, s = 110 + r() * 140 | 0, l = (r() - .5) * 44; g.fillStyle = `rgb(${s},${s},${s})`; g.beginPath(); g.moveTo(x - 2.4, 128); g.quadraticCurveTo(x - 1.5, 128 - h * .6, x + l, 128 - h); g.quadraticCurveTo(x + 2, 128 - h * .55, x + 2.4, 128); g.fill(); } return straight(c, [170, 170, 170], false); }

// ---- flowers, herbs, ferns, moss, litter, twigs, pebbles and mushrooms ----
// size in metres, 1 = lies flat on the ground, sway
const HERBS = [['dandelion', .22, 0, 1], ['seedhead', .27, 0, 1.3], ['daisy', .20, 0, .9], ['clover', .20, 0, .7], ['cornflower', .55, 0, 1.6], ['buttercup', .42, 0, 1.5], ['dock', .62, 0, .8], ['nettle', .85, 0, .9], ['fern', .62, 0, .8], ['yarrow', .60, 0, 1.2], ['moss', .75, 1, 0], ['litter', .95, 1, 0], ['twigs', .70, 1, 0], ['pebbles', .50, 1, 0], ['mushroom', .14, 0, 0], ['meadow grass', .80, 0, 2]];
function herbTexture() {
  const S = quality.treeQ > 1 ? 256 : 128, c = cv(S * 4), g = c.getContext('2d', { willReadFrequently: true }), r = rng(83), cols = ['#5d8a33', '#6c9a3c', '#4c7a2a', '#7ba545'];
  const line = (x, y, u, v, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (u - x) * .3, (y + v) / 2, u, v); g.stroke(); }, leaf = (x, y, a, L, W, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-W, -L * .5, 0, -L); g.quadraticCurveTo(W, -L * .5, 0, 0); g.fill(); g.strokeStyle = '#ffffff30'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L); g.stroke(); g.restore(); };
  const G1 = () => cols[r() * 4 | 0], disc = (x, y, R, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }, petals = (x, y, n, L, W, col) => { for (let i = 0; i < n; i++) leaf(x, y, i / n * 6.283 + r() * .1, L, W, col); }, stems = (n, f, lo = 40) => { for (let i = 0; i < n; i++) { const u = 34 + r() * 188, v = lo + r() * 95; line(128 + (u - 128) * .35, 256, u, v, 3, G1()); f(u, v); } };
  const draw = [
    () => { for (let i = 0; i < 13; i++) leaf(128, 252, -1.5 + i * .25, 80 + r() * 40, 15, G1()); stems(4, (u, v) => { petals(u, v, 22, 19, 5, '#f0c419'); petals(u, v, 14, 11, 4, '#f8dc3a'); }, 60); },
    () => { for (let i = 0; i < 9; i++) leaf(128, 252, -1.4 + i * .35, 80 + r() * 30, 14, G1()); stems(4, (u, v) => { for (let i = 0; i < 90; i++) { const a = r() * 6.28, R = 24 * Math.sqrt(r()); g.strokeStyle = '#eceee6cc'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(u, v); g.lineTo(u + Math.cos(a) * R, v + Math.sin(a) * R); g.stroke(); } disc(u, v, 4, '#8f8a68'); }, 45); },
    () => { for (let i = 0; i < 15; i++) leaf(60 + r() * 136, 256, (r() - .5) * 2, 44, 13, G1()); stems(8, (u, v) => { petals(u, v, 15, 17, 4, '#fafaf4'); disc(u, v, 6.5, '#e9b91c'); }, 90); },
    () => { stems(17, (u, v) => { for (let i = 0; i < 3; i++) { g.save(); g.translate(u, v + 30); g.rotate(i * 2.09); disc(0, -13, 12.5, G1()); g.restore(); } if (r() < .42) disc(u, v - 12, 11, '#dfbcc9'); }, 110); },
    () => { for (let i = 0; i < 12; i++) leaf(70 + r() * 116, 256, (r() - .5) * .8, 150 + r() * 50, 6, '#7f9a72'); stems(7, (u, v) => { petals(u, v, 11, 19, 6, '#3f62d6'); disc(u, v, 6, '#34317e'); }, 24); },
    () => { for (let i = 0; i < 16; i++) leaf(60 + r() * 136, 256, (r() - .5) * 1.1, 85 + r() * 50, 9, G1()); stems(10, (u, v) => { petals(u, v, 5, 13, 9, '#f5cf12'); disc(u, v, 4, '#a9a21c'); }, 30); },
    () => { for (let i = 0; i < 9; i++) leaf(128, 254, -1.05 + i * .26, 120 + r() * 60, 28, G1()); line(128, 254, 134, 20, 7, '#8a5b3c'); for (let i = 0; i < 60; i++) disc(134 + (r() - .5) * 22, 24 + r() * 100, 4, r() < .5 ? '#9a5a3a' : '#7f8a3a'); },
    () => { stems(5, (u, v) => { const x0 = 128 + (u - 128) * .35; for (let j = 0; j < 9; j++) { const t = j / 9, x = u + (x0 - u) * t, y = v + (256 - v) * t; for (const s of [-1, 1]) leaf(x, y, s * 1.25, 34 + t * 16, 12, j % 2 ? '#48732c' : '#3e6627'); } }, 14); },
    () => { for (let i = 0; i < 7; i++) { const a = -1.15 + i * .383; g.save(); g.translate(128, 254); g.rotate(a); const L = 205 - Math.abs(a) * 40; line(0, 0, 0, -L, 3, '#66793c'); for (let j = 2; j < 22; j++) { const t = j / 22; for (const s of [-1, 1]) leaf(0, -L * t, s * 1.25, 46 * Math.sin(Math.PI * Math.min(1, t * .8 + .22)) + 5, 7, i % 2 ? '#5f8f3a' : '#4f7f30'); } g.restore(); } },
    () => { for (let i = 0; i < 14; i++) leaf(60 + r() * 136, 256, (r() - .5) * .9, 80 + r() * 60, 7, '#6b8c50'); stems(6, (u, v) => { for (let i = 0; i < 46; i++) disc(u + (r() - .5) * 50, v + (r() - .5) * 13, 3.6, '#efece0'); }, 36); },
    () => { for (let i = 0; i < 900; i++) { const a = r() * 6.28, R = 118 * Math.sqrt(r()) * (.75 + .25 * Math.sin(a * 3)); disc(128 + Math.cos(a) * R, 128 + Math.sin(a) * R, 4 + r() * 4, ['#5a7a2a', '#6d8c32', '#4a6a24', '#87a043'][r() * 4 | 0]); } },
    () => { for (let i = 0; i < 95; i++) { const a = r() * 6.28, R = 112 * Math.sqrt(r()); leaf(128 + Math.cos(a) * R, 128 + Math.sin(a) * R, r() * 6.28, 26 + r() * 14, 11, ['#8a6236', '#a5763c', '#6f4c2b', '#b58d48', '#7d5a38'][r() * 5 | 0]); } },
    () => { for (let i = 0; i < 26; i++) { const a = r() * 6.28, x = 40 + r() * 176, y = 40 + r() * 176, L = 25 + r() * 55; line(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 2 + r() * 4, ['#6a4f38', '#57412e', '#7d6248'][r() * 3 | 0]); } },
    () => { for (let i = 0; i < 70; i++) { const a = r() * 6.28, R = 104 * Math.sqrt(r()), s = 100 + r() * 80 | 0; g.fillStyle = `rgb(${s},${s * .97 | 0},${s * .9 | 0})`; g.beginPath(); g.ellipse(128 + Math.cos(a) * R, 128 + Math.sin(a) * R, 6 + r() * 12, 5 + r() * 8, r() * 3, 0, 7); g.fill(); } },
    () => { for (const [x, h, w] of [[92, 130, 46], [168, 170, 62], [210, 90, 32]]) { g.fillStyle = '#e4dccb'; g.fillRect(x - w * .14, 256 - h, w * .28, h); g.fillStyle = '#93572f'; g.beginPath(); g.ellipse(x, 256 - h, w * .62, w * .42, 0, Math.PI, 0); g.fill(); g.fillStyle = '#d8c9ab'; g.beginPath(); g.ellipse(x, 256 - h, w * .62, w * .11, 0, 0, 7); g.fill(); } },
    () => { for (let i = 0; i < 30; i++) { const x = 90 + r() * 76, u = 20 + r() * 216, v = 14 + r() * 90; line(x, 256, u, v, 2, r() < .6 ? '#8d9a4c' : '#b0a262'); if (i % 2) for (let j = 0; j < 8; j++) leaf(u + (x - u) * j * .022, v + j * 5, (r() - .5) * 1.6, 11, 3, '#b8a66a'); } }];
  g.lineCap = 'round'; draw.forEach((f, i) => { g.save(); g.translate((i % 4) * S, (i >> 2) * S); g.scale(S / 256, S / 256); g.beginPath(); g.rect(2, 2, 252, 254); g.clip(); f(); g.restore(); }); return straight(c, [96, 120, 56], true);
}
function herbRing(field, span, sp) {
  const n = Math.round(span / sp), N = n * n, r = rng(29), base = tuftGeo(1), g = new THREE.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index);
  const ap = new Float32Array(N * 4), ah = new Float32Array(N * 4); for (let k = 0; k < N; k++) { ap.set([(k % n + r()) * span / n, ((k / n | 0) + r()) * span / n, r(), r()], k * 4); ah.set([r(), r(), r(), r()], k * 4); } g.setAttribute('aP', new THREE.InstancedBufferAttribute(ap, 4)); g.setAttribute('aH', new THREE.InstancedBufferAttribute(ah, 4)); g.instanceCount = N;
  const meta = new THREE.DataTexture(new Float32Array(HERBS.flatMap(h => [h[1], h[2], h[3], 0])), 16, 1, THREE.RGBAFormat, THREE.FloatType); meta.needsUpdate = true; const map = herbTexture(), U = { cam: envU(new THREE.Vector2()), span, f: field }, R = span / 2;
  const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, side: THREE.DoubleSide, alphaTest: .42, alphaToCoverage: !!quality.aa });
  // lawn: dandelion, seedhead, daisy, clover · meadow: cornflower, buttercup, dock, nettle, yarrow, grass · woodland: fern, moss, litter, twigs, mushroom
  if (WEBGPU) {
    m.mrtNode = TX.mrt({ plants: TX.vec4(1) }); const T = TX, F = wgField(U), P = wgPlant(), W = EU.wind, p = T.attribute('position', 'vec3'), aH = T.attribute('aH', 'vec4'), { aP, wp, hm, dist } = F, gr = P.field(wp.mul(1.7).add(40)), q = aH.x;
    const lawn = T.floor(q.mul(4)), mead = T.select(q.lessThan(.13), T.float(4), T.select(q.lessThan(.32), T.float(5), T.select(q.lessThan(.40), T.float(6), T.select(q.lessThan(.50), T.float(7), T.select(q.lessThan(.66), T.float(9), T.float(15)))))), wood = T.select(q.lessThan(.10), T.float(8), T.select(q.lessThan(.48), T.float(10), T.select(q.lessThan(.80), T.float(11), T.select(q.lessThan(.94), T.float(12), T.select(q.lessThan(.965), T.float(14), T.float(13))))));
    const id = T.select(hm.a.greaterThan(.5), wood, T.select(hm.b.greaterThan(.40), mead, lawn)).toVar(), mt = T.texture(meta, T.vec2(id.add(.5).div(16), .5)).level(0), chance = T.select(hm.a.greaterThan(.5), T.float(.92), T.smoothstep(.25, .8, gr.y).mul(T.select(hm.b.greaterThan(.40), T.float(.55), T.float(.42))));
    const on = T.step(aH.y, chance).mul(T.step(.45, hm.g)).mul(T.float(1).sub(T.smoothstep(R * .78, R * .97, dist))), sz = mt.x.mul(aH.z.mul(.6).add(.7)).mul(on).mul(T.select(mt.y.greaterThan(.5), T.float(1), EU.season.w)).toVar(), an = aP.w.mul(6.283), c = T.cos(an), s = T.sin(an);
    const flat = mt.y.greaterThan(.5), qx = T.select(flat, p.x.add(p.z), p.x), qz = T.select(flat, p.y.sub(.5), p.z), lx = qx.mul(c).sub(qz.mul(s)).mul(sz), lz = qx.mul(s).add(qz.mul(c)).mul(sz), ly = T.select(flat, T.float(.022).add(p.z.mul(.01)).add(aP.z.mul(.012)), p.y.mul(sz)), sw = wgGust(wp).mul(W.z).mul(mt.z).mul(p.y).mul(p.y).mul(sz).mul(.55), tr = wgTrample(wp), up = T.select(flat, T.float(0), p.y);
    m.positionNode = T.vec3(wp.x.add(lx).add(W.x.mul(sw)).add(tr.x.mul(up)), F.base.add(hm.r).add(ly.mul(tr.y.mul(up).add(1))).sub(T.float(1).sub(on).mul(3)), wp.y.add(lz).add(W.y.mul(sw)).add(tr.z.mul(up)));
    const u = T.uv(), uv = T.varying(T.vec2(id.mod(4).add(u.x.mul(.98).add(.01)).div(4), T.float(3).sub(T.floor(id.div(4))).add(u.y.mul(.98).add(.01)).div(4))), tx = T.texture(map, uv), tn = T.varying(aH.w), dry = EU.season.z;
    m.colorNode = T.vec4(T.mix(tx.rgb, T.vec3(.36, .27, .14).mul(T.luminance(tx.rgb).mul(2.2)), T.clamp(dry.sub(.2), 0, .75)).mul(tn.mul(.4).add(.8)), tx.a); m.normalNode = T.normalize(T.varying(T.cameraViewMatrix.mul(T.vec4(T.normalize(T.vec3(s.mul(-.25), 1, c.mul(.25))), 0)).xyz));
  } else {
    m.onBeforeCompile = sh => { windUniforms(sh); Object.assign(sh.uniforms, { uCam: U.cam, uField: field.c, uHM: { value: field.tex }, uA: { value: field.A }, uSpan: { value: span }, uR0: { value: 0 }, uR1: { value: R }, uPlant: { value: plantNoise() }, uFoot: EU.foot, uSeason: EU.season, uTrail: TRAILU, uMeta: { value: meta }, uHerb: { value: map } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aH;uniform sampler2D uMeta;' + plantShader + fieldGLSL + windGLSL)
        .replace('#include <beginnormal_vertex>', `vec2 wp;vec4 hm;float dist;groundAt(wp,hm,dist);float an=aP.w*6.283,c=cos(an),s=sin(an);vec3 objectNormal=normalize(vec3(-s*.25,1.,c*.25));`)
        .replace('#include <begin_vertex>', `float q=aH.x,id=hm.a>.5?(q<.10?8.:q<.48?10.:q<.80?11.:q<.94?12.:q<.965?14.:13.):hm.b>.40?(q<.13?4.:q<.32?5.:q<.40?6.:q<.50?7.:q<.66?9.:15.):floor(q*4.);
          vec4 mt=texture2D(uMeta,vec2((id+.5)/16.,.5));float chance=hm.a>.5?.92:smoothstep(.25,.8,plantField(wp*1.7+40.).y)*(hm.b>.40?.55:.42);
          float on=step(aH.y,chance)*step(.45,hm.g)*(1.-smoothstep(uR1*.78,uR1*.97,dist)),sz=mt.x*(.7+.6*aH.z)*on*(mt.y>.5?1.:uSeason.w);
          vec3 b=mt.y>.5?vec3(position.x+position.z,0.,position.y-.5):position;vec3 tr=trample(wp,b.y);float sw=windGust(wp)*uWind.z*mt.z*b.y*b.y*sz*.55,ly=mt.y>.5?.022+.01*position.z+.012*aP.z:b.y*sz;
          vec3 transformed=vec3(wp.x+(b.x*c-b.z*s)*sz+uWind.x*sw+tr.x*b.y,uField.z+hm.r+ly*(1.+tr.y*b.y)-(1.-on)*3.,wp.y+(b.x*s+b.z*c)*sz+uWind.y*sw+tr.z*b.y);
          vUv2=vec2((mod(id,4.)+uv.x*.98+.01)/4.,(3.-floor(id/4.)+uv.y*.98+.01)/4.);vGC=vec3(.8+.4*aH.w,uSeason.z,0.);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGC;varying vec2 vUv2;uniform sampler2D uHerb;')
        .replace('#include <map_fragment>', 'vec4 tx=texture2D(uHerb,vUv2);diffuseColor=vec4(mix(tx.rgb,vec3(.36,.27,.14)*dot(tx.rgb,vec3(.2126,.7152,.0722))*2.2,clamp(vGC.y-.2,0.,.75))*vGC.x,tx.a);').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  }
  m.customProgramCacheKey = () => 'herbs';
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; VEG.ground.add(o); return { name: 'herbs', o, U, N, r1: R, tris: 4 };
}
function buildGrassBlades() {
  vegInit(); VEG.ground = new THREE.Group(); scene.add(VEG.ground); GRASS.tuft = tuftTexture(); GRASS.rings = [];
  const D0 = quality.grassDist, k = 1 / Math.sqrt(quality.grass / 100), near = new GroundField(76), far = D0 > 32 ? new GroundField(D0 * 2 + 34) : near, a = Math.min(13, D0), b = Math.min(33, D0);
  GRASS.rings.push(ring('near', near, bladeGeo(6, 3, .13, .0075), a * 2, .165 * k, 5, 0, a, 0));
  if (D0 > 13) GRASS.rings.push(ring('mid', near, bladeGeo(5, 1, .24, .0085), b * 2, .30 * k, 7, a, b, 0));
  if (D0 > 33) GRASS.rings.push(ring('far', far, tuftGeo(1.15), D0 * 2, .80 * k, 11, b, D0, 1));
  GRASS.rings.push(herbRing(near, Math.min(2 * D0, 64), .78 * k)); GRASS.mesh = VEG.ground;
}
function updateGrass(t, dt = .016) {
  if (!GRASS.rings) return; const p = camera.position, alt = p.y - H(p.x, p.z), S = VEG.stats; S.grass = 0; S.grassTris = 0; updateTrail(dt);
  if (!(VEG.ground.visible = alt < 80)) return; const dirty = GRASS.dirty; GRASS.dirty = false; for (const f of FIELDS) f.update(p.x, p.z, dirty);
  for (const q of GRASS.rings) { q.U.cam.value.set(p.x, p.z); const f = q.U.f; q.o.visible = alt < q.r1 * .9 && (!FAR_ON || !(f.lawn - Math.hypot(p.x - f.cx, p.z - f.cz) > q.r1 + 2)); if (q.o.visible) { S.grass += q.N; S.grassTris += q.N * q.tris; } }
}
