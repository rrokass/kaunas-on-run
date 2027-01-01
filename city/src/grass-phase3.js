// --- realistic grass: a detailed lawn texture in every green area, and 3D blades that sway around the walker ---
const GRASS = { R: 28, A: 72, N: 128, tex: null, mesh: null, hm: null, cx: 1e9, cz: 1e9 };
// Red is drought, green is growth. Both the lawn and blades sample the
// same three scales in world metres, even across streamed chunk borders.
function plantNoise(){
  if(GRASS.weather)return GRASS.weather;
  const data=new Uint8Array(256*256*2);
  for(let i=0;i<65536;i++){
    data[i*2]=255*ih(i%256,i>>8,441);
    data[i*2+1]=255*ih(i%256,i>>8,113);
  }
  const t=new THREE.DataTexture(data,256,256,THREE.RGFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.minFilter=t.magFilter=THREE.LinearFilter;
  t.needsUpdate=true;
  return GRASS.weather=t;
}
const plantShader=`
uniform sampler2D uPlant;
vec2 plantField(vec2 p){
  vec2 a=texture2D(uPlant,(p/32.0+0.5)/256.0).rg;
  vec2 b=texture2D(uPlant,(vec2(p.x+p.y,p.y-p.x)/11.0+0.5)/256.0).rg;
  vec2 c=texture2D(uPlant,(p/2.63+0.5)/256.0).rg;
  vec2 f=a*.54+b*.31+c*.15;
  return vec2(smoothstep(.43,.79,f.x),smoothstep(.21,.79,f.y));
}
vec3 plantColor(vec2 f){
  vec3 fresh=mix(vec3(.135,.192,.042),vec3(.044,.144,.029),f.y);
  vec3 straw=mix(vec3(.364,.249,.087),vec3(.209,.112,.043),smoothstep(.64,1.,f.x));
  return mix(fresh,straw,f.x);
}`;
function grassTile() { // seamless 3 m square of lawn seen from above
  if (GRASS.tex) return GRASS.tex;
  const S = 512, c = cv(S), g = c.getContext('2d'), r = rng(23);
  g.fillStyle = '#2c3a16'; g.fillRect(0, 0, S, S);
  const soil = ['#3a3420', '#33301c', '#2a2c15'];
  for (let i = 0; i < 260; i++) { g.fillStyle = soil[(r() * 3) | 0]; const x = r() * S, y = r() * S, s = 3 + r() * 9; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) g.fillRect(x + ox, y + oy, s, s * 0.7); }
  const greens = ['#3f5a1c', '#4a6a22', '#557628', '#5f8030', '#3a5219', '#6a8a33', '#4d6e1f', '#6f8f3a', '#7b9440', '#435f20'], dry = ['#8f8a4a', '#a29a5a', '#7d7a3e'];
  g.lineCap = 'round';
  for (let i = 0; i < 16000; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI * 2, len = 4 + r() * 14, col = r() < 0.06 ? dry[(r() * 3) | 0] : greens[(r() * greens.length) | 0];
    g.strokeStyle = col; g.lineWidth = 0.8 + r() * 1.6; g.globalAlpha = 0.55 + r() * 0.45;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (Math.max(x, ex) + ox < 0 || Math.min(x, ex) + ox > S || Math.max(y, ey) + oy < 0 || Math.min(y, ey) + oy > S) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(ex + ox, ey + oy); g.stroke(); }
  }
  g.globalAlpha = 1;
  // a few clover / weed patches
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? '#4f7a2a' : '#5c8434'; for (let k = 0; k < 6; k++) { const px = x + (r() - 0.5) * 14, py = y + (r() - 0.5) * 14; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.arc(px + ox, py + oy, 1.6 + r() * 1.6, 0, 7); g.fill(); } } }
  return (GRASS.tex = tex(scanGrass(c), true, true));
}
function grassMask(lite) { // 1 m mask of lawn: green areas (and open land outside the centre) minus roads and water
  const W = Math.round(G.w), c = cv(W, Math.round(G.d)), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#bbb'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  g.setTransform(1, 0, 0, 1, -G.x0, -G.z0);
  for (const b of PAVED) g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  const GREEN = new Set([1, 2, 3, 4, 5, 11, 12]), PART = { 6: '#aaa', 7: '#ccc', 18: '#888' };
  const areas = D.a.concat(bigNear()).slice().sort((p, q) => ORDER.indexOf(p[1]) - ORDER.indexOf(q[1]));
  for (const [pg, k] of areas) { if (!(k in AREA_COL)) continue; if (k === 18 && PAVED.some(b => inBox(b, pg))) continue;
    g.fillStyle = GREEN.has(k) ? '#fff' : PART[k] || '#000'; g.beginPath(); for (const rr of ringsM(pg)) { g.moveTo(rr[0], rr[1]); for (let i = 2; i < rr.length; i += 2) g.lineTo(rr[i], rr[i + 1]); g.closePath(); } g.fill('evenodd'); }
  g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round';
  for (const [l10, w10, k] of D.r) { const l = linesM(l10), w = w10 / 10; g.lineWidth = k <= 1 ? w + 6 : w + 0.8; g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); }
  rdLawnCut(g); g.fillStyle = '#000'; for (const [pg] of D.b) { const rr = ringsM(pg)[0]; if (!rr) continue; g.beginPath(); g.moveTo(rr[0], rr[1]); for (let i = 2; i < rr.length; i += 2) g.lineTo(rr[i], rr[i + 1]); g.closePath(); g.fill(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, m = new Uint8Array(c.width * c.height);
  for (let j = 0, p = 0; j < c.height; j++) for (let i = 0; i < c.width; i++, p++) { let v = d[p * 4]; if (v && water(G.x0 + i + 0.5, G.z0 + j + 0.5) > 0.25) v = 0; m[p] = v; d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v; }
  g.putImageData(im, 0, 0);
  CK.grass = { m, w: c.width, h: c.height, x0: G.x0, z0: G.z0 };
  const t = tex(c, false, false); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function lawnAt(x, z) { if(Math.hypot(x-AVP.x,z-AVP.z)<11)return 0; // 0..1 lawn density from the loaded chunk under (x, z)
  if (Math.abs(x-VYT.x)<14 && Math.hypot(x-VYT.x,z-VYT.z)<13.1)return 0;
  if (basSite(x,z)) return 0;
  const C = chunks.get(Math.floor(x / CH) + '_' + Math.floor(z / CH)); if (!C || !C.grass) return 0;
  const q = C.grass, i = Math.floor(x - q.x0), j = Math.floor(z - q.z0); if (i < 0 || j < 0 || i >= q.w || j >= q.h) return 0; return q.m[j * q.w + i] / 255;
}
function grassGround(mat, mask) { // blend the lawn texture into a chunk's painted ground where the mask says lawn
  const tile = grassTile();
  mat.onBeforeCompile = sh => {
    sh.uniforms.gTile = { value: tile }; sh.uniforms.gMask = { value: mask };
    sh.uniforms.uPlant={value:plantNoise()};
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gTile, gMask;\n'+plantShader)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { float gm = smoothstep(0.15, 0.85, texture2D(gMask, vMapUv).r);
        vec2 wuv = vNormalMapUv;                                   // world metres / 6
        vec3 a = texture2D(gTile, wuv * 2.0).rgb, b = texture2D(gTile, wuv * 0.37 + 0.31).rgb;
        vec2 fieldValue=plantField(wuv*6.0);
        float detail=clamp(dot(mix(a,b,.35),vec3(2.,4.7,1.)),.24,2.1);
        diffuseColor.rgb=mix(diffuseColor.rgb,plantColor(fieldValue)*detail,gm); }`);
  };
  mat.customProgramCacheKey = () => 'lawn';
  if (mask) mat.addEventListener('dispose', () => mask.dispose());
}
function buildGrassBlades() { // camera-following field of swaying blade clumps
  const R = GRASS.R, sp = 0.26, n = Math.round(2 * R / sp), N = n * n, r = rng(5);
  const pos = [], idx = [];
  for (let b = 0; b < 5; b++) { // five blades per clump, bent, tapering, 3 segments
    const a = b * 2.39 + 0.3, ox = Math.cos(a * 1.7) * 0.09, oz = Math.sin(a * 1.3) * 0.09, ca = Math.cos(a), sa = Math.sin(a), bend = 0.08 + (b % 3) * 0.07, base = pos.length / 3;
    for (let s = 0; s <= 3; s++) { const t = s / 3, hb = 0.75 + (b % 2) * 0.35, w = 0.016 * (1 - t * 0.9), lean = bend * t * t;
      for (const side of [-1, 1]) pos.push(ox + ca * w * side + sa * lean, t * hb, oz - sa * w * side + ca * lean); }
    for (let s = 0; s < 3; s++) { const q = base + s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const ap = new Float32Array(N * 4); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) ap.set([(i + r()) * sp, (j + r()) * sp, r(), r()], k * 4);
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(ap, 4)); geo.instanceCount = N;
  const NN = GRASS.N; GRASS.hm = new THREE.DataTexture(new Uint16Array(NN * NN * 4), NN, NN, THREE.RGBAFormat, THREE.HalfFloatType);
  GRASS.hm.magFilter = GRASS.hm.minFilter = THREE.LinearFilter; GRASS.hm.wrapS = GRASS.hm.wrapT = THREE.ClampToEdgeWrapping;
  const U = { uCam: { value: new THREE.Vector2() }, uTexC: { value: new THREE.Vector2() }, uBase: { value: 0 }, uTime: { value: 0 }, uHM: { value: GRASS.hm }, uR: { value: R }, uA: { value: GRASS.A }, uSpan: { value: 2 * R } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.uniforms.uPlant={value:plantNoise()};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      ${plantShader}
      attribute vec4 aP; uniform vec2 uCam, uTexC; uniform float uBase, uTime, uR, uA, uSpan; uniform sampler2D uHM; varying vec3 vGC;`)
      .replace('#include <beginnormal_vertex>', `vec2 wp = uCam + mod(aP.xy - uCam + uR, uSpan) - uR;
        vec2 tuv = (wp - uTexC) / uA + 0.5; vec4 hm = texture2D(uHM, tuv);
        float inT = step(0.0, tuv.x) * step(tuv.x, 1.0) * step(0.0, tuv.y) * step(tuv.y, 1.0);
        float dist = length(wp - uCam), fade = 1.0 - smoothstep(uR * 0.55, uR * 0.97, dist);
        vec2 growth=plantField(wp);
        float tall = mix(.065,.52,growth.y)*(.74+.52*aP.z)*(1.-.32*growth.x)*fade*smoothstep(.3,.75,hm.g)*inT;
        float ang = aP.w * 6.2832, c = cos(ang), s = sin(ang); float t = position.y;
        float gust = sin(uTime * 1.6 + wp.x * 0.31 + wp.y * 0.17) * 0.6 + sin(uTime * 2.7 + wp.x * 0.9 - wp.y * 0.6) * 0.3 + sin(uTime * 5.1 + aP.z * 20.0) * 0.1;
        vec3 objectNormal = normalize(vec3(-s * 0.35, 1.0, c * 0.35));`)
      .replace('#include <begin_vertex>', `vec3 lp = vec3(position.x * c - position.z * s, 0.0, position.x * s + position.z * c) * (0.6 + tall * 1.4);
        vec3 transformed = vec3(wp.x + lp.x + gust * 0.09 * t * t * tall * 3.0, uBase + hm.r + t * tall, wp.y + lp.z + gust * 0.04 * t * t * tall * 3.0);
        growth.x=clamp(growth.x+.13*(aP.w-.5)+.12*t,0.,1.);
        vGC=plantColor(growth)*mix(.26,.86,t)*(.76+.48*aP.z);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGC;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vGC * 1.6;');
  };
  mat.customProgramCacheKey = () => 'blades';
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false;
  GRASS.mesh = mesh; GRASS.U = U; scene.add(mesh);
}
function refreshGrassField(px, pz) { // heights and lawn density around the walker, into a small half-float texture
  const NN = GRASS.N, A = GRASS.A, d = GRASS.hm.image.data, b = H(px, pz), h16 = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
    const x = px + ((i + 0.5) / NN - 0.5) * A, z = pz + ((j + 0.5) / NN - 0.5) * A, o = (j * NN + i) * 4;
    d[o] = h16(H(x, z) - b); d[o + 1] = h16(lawnAt(x, z)); d[o + 2] = 0; d[o + 3] = h16(1);
  }
  GRASS.hm.needsUpdate = true; GRASS.cx = px; GRASS.cz = pz; GRASS.U.uTexC.value.set(px, pz); GRASS.U.uBase.value = b; GRASS.dirty = false;
}
function updateGrass(t) {
  if (!GRASS.mesh) return; const p = camera.position, alt = p.y - H(p.x, p.z);
  GRASS.mesh.visible = alt < 70; if (!GRASS.mesh.visible) return;
  if (GRASS.dirty || Math.hypot(p.x - GRASS.cx, p.z - GRASS.cz) > 6) refreshGrassField(Math.round(p.x), Math.round(p.z));
  GRASS.U.uCam.value.set(p.x, p.z); GRASS.U.uTime.value = t % 1000;
}
