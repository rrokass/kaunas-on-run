// --- photographed sky: eight HDR panoramas (Poly Haven, CC0), blended by the height of the sun; the same picture lights the city ---
// Each file holds the upper half of the sky, 8 bit, sRGB coded. u, el: where its sun stands (share of the width, degrees); mean, hor, zen: mean light away from the sun, at the horizon, overhead.
const HSKY = {
  sunrise: { u: .6002, el: 2.1, mean: [.1585, .2029, .2789], hor: [.2295, .1851, .1798], zen: [.0877, .1272, .2004] },
  mist: { u: .4699, el: 28.5, mean: [.1862, .1959, .2217], hor: [.2527, .2499, .2526], zen: [.1307, .1427, .1716] },
  late: { u: .6004, el: 19.1, mean: [.1124, .1531, .2151], hor: [.3314, .3181, .2887], zen: [.0711, .1022, .1554] },
  noon: { u: .5952, el: 47.9, mean: [.1236, .1472, .2217], hor: [.1641, .1766, .2136], zen: [.1624, .181, .2449], sat: .88 },
  sunset: { u: .6001, el: 6.1, mean: [.122, .1697, .2506], hor: [.4005, .3275, .2459], zen: [.0629, .099, .1664] },
  dusk: { u: .6037, el: 0, mean: [.255, .2357, .3541], hor: [.2161, .1496, .1854], zen: [.1573, .1721, .2928] },
  night: { u: .6, el: 0, mean: [.0918, .0902, .0906], hor: [.1744, .2171, .2153], zen: [.0711, .066, .0678], sat: .45 },
  overcast: { u: .5819, el: 23.1, mean: [.332, .364, .4347], hor: [.1917, .2017, .2232], zen: [.3042, .3441, .4261] }
};
// height of the sun: which photo stands there. Between two rows the photos dissolve into each other.
const HSKY_PM = [[-3.9, 'night'], [-1.2, 'dusk'], [-.2, 'dusk'], [2.5, 'sunset'], [7, 'sunset'], [18, 'late'], [29, 'noon']], HSKY_AM = [[.5, 'sunrise'], [6, 'sunrise'], [18, 'late'], [29, 'noon']], HSKY_MIST = [[2, 'sunrise'], [10, 'mist'], [28, 'mist'], [40, 'noon']];
// mean brightness of the computed sky at the same height of the sun, so that both skies light the city alike
const HSKY_LUM = [[-4, .0905], [-.3, .171], [.7, .219], [2.5, .3], [5.3, .405], [9.8, .53], [11.6, .574], [16, .68], [18.6, .696], [22.7, .745], [30, .857], [39.4, .978], [48, 1.066]];
const HDRI = { mode: (envQuery.get('sky') || envSaved.sky) === 'Computed' ? 'Computed' : 'HDRI', on: false, tex: new Map(), busy: new Map(), bad: false, use: 0, now: '' };
const hsRow = (R, x) => { if (x <= R[0][0]) return [0, 0, 0]; for (let i = 1; i < R.length; i++) if (x < R[i][0]) return [i - 1, i, (x - R[i - 1][0]) / (R[i][0] - R[i - 1][0])]; return [R.length - 1, R.length - 1, 0]; }, hsLum = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
function hdriKeys(h, el) { // the one or two photos for this hour, with their shares
  if (ENV.a.cloud > .7) return [['overcast', 1]]; const R = h > 13.25 ? HSKY_PM : ENV.a.mist >= .5 ? HSKY_MIST : HSKY_AM, [i, j, t] = hsRow(R, el), k = t * t * (3 - 2 * t); return R[i][1] === R[j][1] || k < .01 ? [[R[i][1], 1]] : k > .99 ? [[R[j][1], 1]] : [[R[i][1], 1 - k], [R[j][1], k]];
}
const hdriElev = h => 52 * Math.sin(Math.PI * clamp((h - 4.5) / 17.5, 0, 1)) - 4; // as in setHour
function hdriLoad(k) {
  if (HDRI.busy.has(k)) return HDRI.busy.get(k);
  const p = (async () => {
    const r = await cityAsset('sky/' + k + '.webp'), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (quality.scatter < 1) Object.assign(o, { resizeWidth: 2048, resizeHeight: 512, resizeQuality: 'high' });
    const t = new THREE.Texture(await createImageBitmap(await r.blob(), o)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
    t.userData.hs = k; HDRI.tex.set(k, t); return t;
  })().catch(e => { if (!HDRI.bad) console.warn('Photographed sky not available, using the computed one:', e.message); HDRI.bad = true; }).finally(() => HDRI.busy.delete(k));
  HDRI.busy.set(k, p); return p;
}
const hdriBoot = h => HDRI.mode !== 'HDRI' ? 0 : Promise.race([Promise.all(hdriKeys(h, hdriElev(h)).map(k => hdriLoad(k[0]))), new Promise(r => setTimeout(r, 8000))]);
const HU = { a: envU(new THREE.Vector4(.6, 0, 1, 1)), b: envU(new THREE.Vector4(.6, 0, 0, 1)), sun: envU(new THREE.Vector2(0, 10)), dir: envU(sunDir), disc: envU(new THREE.Vector3()), hz: envU(new THREE.Vector4()), glow: envU(new THREE.Vector3()) }; // photo: place of its sun, lift in degrees near the sun, gain, saturation
let hdriMats = null; const skyOld = sky.material;
function hdriMat(env) { // env: the plain photo for the light, without disc and haze. Depth is always the far plane: the camera of the light sees only 100 m
  const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.colorSpace = THREE.SRGBColorSpace; none.needsUpdate = true;
  if (WEBGPU) {
    const T = TX, d = T.normalize(T.positionLocal).toVar(), az = T.atan(d.x, d.z.negate()), e = T.degrees(T.asin(T.clamp(d.y, -1, 1))).toVar(), tA = T.texture(none), tB = T.texture(none), D = az.sub(HU.sun.x).div(6.2831853).toVar(), da = D.sub(T.floor(D.add(.5))).toVar();
    const lift = T.float(1).sub(T.smoothstep(.03, .22, T.abs(da))).mul(T.select(e.lessThan(HU.sun.y), T.smoothstep(0, HU.sun.y, e), T.float(1).sub(T.smoothstep(HU.sun.y, 90, e)))).toVar();
    const smp = (t, P) => { const c = t.sample(T.vec2(P.x.add(da), T.clamp(T.float(90).sub(e).sub(P.y.mul(lift)).div(90), .0005, .9995))).level(0).rgb; return T.mix(T.vec3(.84, 1, 1.32).mul(T.luminance(c)), c, P.w).mul(P.z); };
    let c = smp(tA, HU.a).add(smp(tB, HU.b)); if (!env) { const s = T.dot(d, HU.dir), v = T.luminance(c), x = T.max(v.sub(1.1), 0); c = c.mul(T.min(v, 1.1).add(x.div(x.div(.75).add(1))).div(T.max(v, 1e-4))); c = T.mix(c, HU.hz.xyz.add(HU.glow.mul(T.pow(T.max(s, 0), 7))), T.exp(T.max(e, 0).div(-2.2)).mul(HU.hz.w)).add(HU.disc.mul(T.smoothstep(.999955, .99998, s))); }
    const m = new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false }); m.colorNode = c; m.vertexNode = T.cameraProjectionMatrix.mul(T.modelViewMatrix).mul(T.vec4(T.positionLocal, 1)).xyww; m.hs = [tA, tB]; return m;
  }
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { tA: { value: none }, tB: { value: none }, uA: HU.a, uB: HU.b, uS: HU.sun, uDir: HU.dir, uDisc: HU.disc, uHz: HU.hz, uGlow: HU.glow },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
    fragmentShader: `uniform sampler2D tA,tB;uniform vec4 uA,uB,uHz;uniform vec2 uS;uniform vec3 uDir,uDisc,uGlow;varying vec3 vD;float da,e,lift;
    vec3 smp(sampler2D t,vec4 P){vec3 c=texture2D(t,vec2(P.x+da,clamp((90.-e-P.y*lift)/90.,.0005,.9995))).rgb;return mix(vec3(.84,1.,1.32)*dot(c,vec3(.2126,.7152,.0722)),c,P.w)*P.z;}
    void main(){vec3 d=normalize(vD);e=degrees(asin(clamp(d.y,-1.,1.)));da=(atan(d.x,-d.z)-uS.x)/6.2831853;da-=floor(da+.5);
    lift=(1.-smoothstep(.03,.22,abs(da)))*(e<uS.y?smoothstep(0.,uS.y,e):1.-smoothstep(uS.y,90.,e));vec3 c=smp(tA,uA)+smp(tB,uB);
    ${env ? '' : 'float s=dot(d,uDir),v=dot(c,vec3(.2126,.7152,.0722)),x=max(v-1.1,0.);c*=(min(v,1.1)+x/(1.+x/.75))/max(v,1e-4);c=mix(c,uHz.rgb+uGlow*pow(max(s,0.),7.),exp(-max(e,0.)/2.2)*uHz.a)+uDisc*smoothstep(.999955,.99998,s);'}
    gl_FragColor=vec4(c,1.);}` }); m.hs = [m.uniforms.tA, m.uniforms.tB]; return m;
}
const hdriEnvMesh = () => HDRI.env ||= (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1000, 1000, 1000), hdriMats[1]); m.frustumCulled = false; return m; })();
// called by setHour after the fog and the light are set; returns whether the photo is shown
function hdriHour(h, el, day) {
  HDRI.on = false; if (HDRI.mode === 'HDRI' && !HDRI.bad) {
    let K = hdriKeys(h, el), miss = K.filter(k => !HDRI.tex.has(k[0]));
    if (miss.length) { const id = ++HDRI.use; Promise.all(miss.map(k => hdriLoad(k[0]))).then(() => { if (id === HDRI.use) setHour(+$('hour').value); }); K = K.filter(k => HDRI.tex.has(k[0])); if (!K.length) K = (HDRI.last || []).filter(k => HDRI.tex.has(k[0])); const s = K.reduce((a, k) => a + k[1], 0); K = K.map(k => [k[0], k[1] / s]); }
    if (K.length) { HDRI.on = true; HDRI.last = K; hdriShow(K, el, day); }
  }
  sky.material = HDRI.on ? hdriMats[0] : skyOld; clouds.visible = !HDRI.on; HDRI.now = HDRI.on ? HDRI.last.map(k => k[0] + ' ' + Math.round(k[1] * 100) + '%').join(' + ') : 'computed'; return HDRI.on;
}
function hdriShow(K, el, day) {
  hdriMats ||= [hdriMat(false), hdriMat(true)]; const gs = Math.max(el, .6), [i, j, t] = hsRow(HSKY_LUM, el), oc = clamp((ENV.a.cloud - .7) / .3, 0, 1), want = (HSKY_LUM[i][1] * (1 - t) + HSKY_LUM[j][1] * t) * (1 - oc) + (.05 + .78 * day) * oc, hor = [0, 0, 0], zen = [0, 0, 0];
  HU.sun.value.set(Math.atan2(sunDir.x, -sunDir.z), gs);
  [HU.a, HU.b].forEach((u, n) => { const [k, w] = K[n] || [K[0][0], 0], P = HSKY[k], g = want / hsLum(P.mean) * w, sat = P.sat ?? 1, q = Math.max(P.el ? P.el - gs : 0, -.6 * gs); u.value.set(P.u, q, g, sat); for (const m of hdriMats) m.hs[n].value = HDRI.tex.get(k); for (const [o, c] of [[hor, P.hor], [zen, P.zen]]) { const l = hsLum(c); for (let v = 0; v < 3; v++) o[v] += (l + (c[v] - l) * sat) * g; } });
  // (the glow round the sun is held below 1.85, or at low sun it would turn half of the sky white)
  // far houses fade into the colour of the photographed horizon; its brightness meets the tuned fog half way by day and not at all by night
  const f = scene.fog.color, l0 = f.r * .2126 + f.g * .7152 + f.b * .0722, l1 = hsLum(hor), k = l0 * Math.pow(l1 / l0, .5 * (1 - night)) / l1; f.setRGB(hor[0] * k, hor[1] * k, hor[2] * k);
  HU.hz.value.set(f.r, f.g, f.b, .8); const s = clamp((el + 1) / 3, 0, 1) * ENV.a.sun * (1 - oc); HU.disc.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(26 * s);
  WU.sky0.value.set(hor[0], hor[1], hor[2]); WU.sky1.value.set(zen[0], zen[1], zen[2]);
  if (HDRI.tex.size > 4) for (const [q, x] of HDRI.tex) if (HDRI.tex.size > 4 && !K.some(v => v[0] === q)) { x.dispose(); x.image.close?.(); HDRI.tex.delete(q); }
}
function hdriMenu(live) { live('Sky', ['HDRI', 'Computed'], HDRI.mode, v => { HDRI.mode = v; HDRI.bad = false; setHour(+$('hour').value); saveEnv(); }); }
