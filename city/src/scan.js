// ---------- Photographed grain: what asphalt, granite, concrete and plaster look like from a step away ----------
// The pavings, markings and fronts of the city keep their painted patterns; over them lies the grain of real surfaces (Poly Haven, CC0: see ASSETS-PHASE3.md). Five layers of one
// texture array hold the change of tone and the slope of the surface; the shader picks a layer for every pixel from its colour and from whether it lies or stands.
// It is laid on before the light falls, so the sun, the lamps and the sky shade the relief, and a puddle covers it. The same sums in GLSL (WebGL 2) and TSL (WebGPU).
// ?scan=0 brings back the computed grain of noise.js. If the files do not arrive, computed grain fills the layers instead.
const SCAN = { on: NOISEQ.q > 1 && envQuery.get('scan') !== '0', S: Math.min(1024, quality.terrainTex), ok: false, pic: {}, tex: null,
  L: ['asphalt', 'granite', 'concrete', 'plaster', 'stucco'], size: [2.1, 2.4, 2.1, 2, 1], tone: [1.5, .8, .85, .55, .6], rise: [.5, .46, .42, .42, .42] }; // size of the photo in metres, strength of tone and relief
if (SCAN.on) {
  const S = SCAN.S, t = SCAN.tex = new THREE.DataArrayTexture(new Uint8Array(S * S * 4 * 5).fill(128), S, S, 5); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
}
async function scanPixels(name, w, h) { const r = await cityAsset('scan/' + name + '.webp'); if (!r.ok) throw new Error(name + ' ' + r.status); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }), c = cv(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close(); return g.getImageData(0, 0, w, h).data; }
async function scanLoad() { // during the start, before the first material is made
  if (!SCAN.on) return; const S = SCAN.S, n = S * S, out = SCAN.tex.image.data, t0 = performance.now(); let bad = null;
  const all = SCAN.L.map((name, l) => scanPixels(name, S, S * 3).then(d => { for (let i = 0, o = l * n * 4; i < n; i++, o += 4) { out[o] = d[i * 4]; out[o + 1] = d[(n + i) * 4]; out[o + 2] = d[(2 * n + i) * 4]; } }));
  for (const [k, w] of [['grass', 1024], ['litter', 1024], ['bark', 512]]) all.push(scanPixels(k, w * 2, w).then(d => { SCAN.pic[k] = { w, d }; }));
  await Promise.race([Promise.all(all), new Promise((_, no) => setTimeout(() => no(new Error('too slow')), 15000))]).catch(e => { bad = e; });
  if (bad) { console.warn('Photographed surfaces not available, using computed grain:', bad.message); SCAN.pic = {}; const q = 256, f = new Float32Array(q * q); for (let i = 0; i < q * q; i++) f[i] = vnoise((i % q) / 4, (i / q | 0) / 4, q / 4, 411) * .5 + vnoise((i % q) / 2, (i / q | 0) / 2, q / 2, 413) * .5; const at = (x, y) => f[(y & q - 1) * q + (x & q - 1)];
    for (let l = 0, o = 0; l < 5; l++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) { out[o] = 128 + 110 * (at(x, y) - .5); out[o + 1] = 128 - 90 * (at(x + 1, y) - at(x - 1, y)); out[o + 2] = 128 - 90 * (at(x, y + 1) - at(x, y - 1)); } }
  SCAN.ok = !bad; SCAN.tex.needsUpdate = true; SCAN.ms = performance.now() - t0;
}
const scanF = a => a.map(v => v.toFixed(4)).join();
if (SCAN.on && !WEBGPU) {
  const C = THREE.ShaderChunk, u = { 0: SCAN.tex, length: 1 }; for (const k in THREE.ShaderLib) { const U = THREE.ShaderLib[k].uniforms; if (U && U.fogDensity) U.scanT = { value: u }; }
  SCAN.pars = `
#if defined(SURF_NOISE) && defined(STANDARD)
 uniform mediump sampler2DArray scanT[1]; const float scSize[5]=float[5](${scanF(SCAN.size.map(v => 1 / v))}), scTone[5]=float[5](${scanF(SCAN.tone)}), scRise[5]=float[5](${scanF(SCAN.rise)});
#endif`;
  C.normal_fragment_maps += `
#if defined(SURF_NOISE) && defined(STANDARD) && defined(USE_FOG)
 { vec3 cG = inverseTransformDirection(nonPerturbedNormal, viewMatrix), cC = diffuseColor.rgb; float cD = length(vFogWorld - cameraPosition), cF = step(.6, abs(cG.y)), cM = max(cC.r, max(cC.g, cC.b)); vec3 cT = normalize(vec3(-cG.z, 0., cG.x) + vec3(1e-5, 0., 0.)), cA = mix(cT, vec3(1., 0., 0.), cF), cB = mix(vec3(0., 1., 0.), vec3(0., 0., 1.), cF);
  vec2 cP = vec2(dot(vFogWorld, cA), dot(vFogWorld, cB)); float cL = dot(cC, vec3(.2126, .7152, .0722)); // dark ground is asphalt, light ground granite; dark walls are granite too, brick takes concrete, the others plaster, here and there old
  int cK = cF > .5 ? (cL < .15 ? 0 : 1) : cC.r > cC.b * 2.1 ? 2 : cL < .07 ? 1 : snV(cP * vec2(.21, .33) + 40.) > .17 ? 4 : 3;
  float cW = smoothstep(.3, .6, roughnessFactor) * (1. - metalnessFactor) * (1. - smoothstep(18., 46., cD)) * (1. - smoothstep(1.35, 1.7, cC.g / max(cC.b, 1e-3)) * smoothstep(.8, .95, cC.g / max(cC.r, 1e-3)));
  vec3 cX = texture(scanT[0], vec3(cP * scSize[cK], float(cK))).rgb * 2. - 1.;${NOISEQ.q > 2 ? ' if (cD < 7.) cX += (texture(scanT[0], vec3(cP.yx * scSize[cK] * 3.7, float(cK))).rgb * 2. - 1.) * .55 * (1. - smoothstep(2., 7., cD));' : ''}
  diffuseColor.rgb *= max(0., 1. + cX.r * scTone[cK] * cW); roughnessFactor = clamp(roughnessFactor - cX.r * .22 * cW, .04, 1.);
  normal = normalize(normal + (viewMatrix * vec4((cA * cX.g + cB * cX.b) * (scRise[cK] * cW), 0.)).xyz); }
#endif`;
}
if (SCAN.on && WEBGPU) {
  const T = TX, one = v => T.float(1).sub(v), arr = a => l => { let n = T.float(a[4]); for (let i = 3; i >= 0; i--) n = T.select(l.lessThan(i + .5), T.float(a[i]), n); return n; }, size = arr(SCAN.size.map(v => 1 / v)), tone = arr(SCAN.tone), rise = arr(SCAN.rise);
  const V = NOISEQ.V ||= wgValue(), P = T.positionWorld, G = T.normalWorldGeometry;
  const grain = T.Fn(() => { // rgb: the change of the normal in the picture's space, a: the change of tone, without the share of the material
    const c = T.diffuseColor, D = P.sub(T.cameraPosition).length().toVar(), F = T.step(.6, T.abs(G.y)).toVar(), t = T.normalize(T.vec3(G.z.negate(), 0, G.x).add(T.vec3(1e-5, 0, 0))), A = T.mix(t, T.vec3(1, 0, 0), F).toVar(), B = T.mix(T.vec3(0, 1, 0), T.vec3(0, 0, 1), F).toVar(), p = T.vec2(T.dot(P, A), T.dot(P, B)).toVar(), lum = T.dot(c.rgb, T.vec3(.2126, .7152, .0722)).toVar();
    const wall = T.select(c.r.greaterThan(c.b.mul(2.1)), 2, T.select(lum.lessThan(.07), 1, T.select(V(p.mul(T.vec2(.21, .33)).add(40)).greaterThan(.17), 4, 3))), K = T.float(T.select(F.greaterThan(.5), T.select(lum.lessThan(.15), 0, 1), wall)).toVar(), q = p.mul(size(K)).toVar();
    const W = one(T.smoothstep(18, 46, D)).mul(one(T.smoothstep(1.35, 1.7, c.g.div(T.max(c.b, 1e-3))).mul(T.smoothstep(.8, .95, c.g.div(T.max(c.r, 1e-3)))))).toVar(), at = uv => T.texture(SCAN.tex, uv).depth(T.int(K.add(.5))).rgb.mul(2).sub(1), X = at(q).toVar();
    if (NOISEQ.q > 2) X.addAssign(at(q.yx.mul(3.7)).mul(one(T.smoothstep(2, 7, D))).mul(.55));
    return T.vec4(T.cameraViewMatrix.mul(T.vec4(A.mul(X.g).add(B.mul(X.b)).mul(rise(K)).mul(W), 0)).xyz, X.r.mul(W).mul(tone(K)));
  })().toVar();
  const takes = M => M.userData?.surfNoise && (M.isMeshStandardMaterial || M.isMeshStandardNodeMaterial) && !M.mrtNode, share = M => T.smoothstep(.3, .6, M.roughnessNode ? T.float(M.roughnessNode) : T.materialRoughness).mul(one(M.metalnessNode ? T.float(M.metalnessNode) : T.materialMetalness));
  const S = T.MeshStandardNodeMaterial.prototype, v = S.setupVariants, n = S.setupNormal;
  S.setupVariants = function (b) { if (!takes(this)) return v.call(this, b); const w = share(this).toVar(); T.diffuseColor.rgb.mulAssign(T.max(0, grain.a.mul(w).add(1))); v.call(this, b); T.roughness.assign(T.clamp(T.roughness.sub(grain.a.mul(w).mul(.3)), .0525, 1)); };
  S.setupNormal = function (b) { const o = n.call(this, b); return takes(this) ? T.normalize(o.add(grain.xyz.mul(share(this)))) : o; };
}
// --- the photographs of turf, forest floor and bark, handed to the painters of those textures ---
function scanGrass(c) { // c: the painted tile. The photo gives the blades, the painting the mean colour
  const P = SCAN.pic.grass; if (!P) return c; const g = c.getContext('2d'), a = g.getImageData(0, 0, c.width, c.height).data, S = P.w, o = cv(S), h = o.getContext('2d'), I = h.createImageData(S, S), lin = scanLin(), m = [0, 0, 0], q = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) m[j] += lin[a[i + j]] / (a.length / 4);
  for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) for (let j = 0; j < 3; j++) q[j] += lin[P.d[(y * 2 * S + x) * 4 + j]] / (S * S / 4); const Q = q[0] * .2126 + q[1] * .7152 + q[2] * .0722;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * 2 * S + x) * 4, e = (y * S + x) * 4, r = lin[P.d[k]], n = lin[P.d[k + 1]], b = lin[P.d[k + 2]], l = Math.pow((r * .2126 + n * .7152 + b * .0722) / Q, 1.25); for (let j = 0; j < 3; j++) { const t = [r, n, b][j] / q[j]; I.data[e + j] = 255 * Math.pow(Math.min(1, m[j] * (l * .75 + t * .25)), 1 / 2.2); } I.data[e + 3] = 255; }
  h.putImageData(I, 0, 0); return o;
}
const scanLin = () => SCAN.lin ||= Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2));
function scanLayer(key, S, d, o, mean, mix) { // a photo with its height into layer o of a texture array; mean: the linear colour it should have, mix: how much of its own colour stays
  const P = SCAN.pic[key]; if (!P) return false; const a = cv(P.w * 2, P.w), ag = a.getContext('2d'); ag.putImageData(new ImageData(P.d, P.w * 2, P.w), 0, 0); const c = cv(S * 2, S), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, P.w, P.w, 0, 0, S, S); g.drawImage(a, P.w, 0, P.w, P.w, S, 0, S, S);
  const p = g.getImageData(0, 0, S * 2, S).data, lin = scanLin(), q = [0, 0, 0]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let j = 0; j < 3; j++) q[j] += lin[p[(y * 2 * S + x) * 4 + j]] / S / S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * 2 * S + x) * 4, e = o + (y * S + x) * 4; for (let j = 0; j < 3; j++) d[e + j] = 255 * Math.pow(Math.min(1, lin[p[k + j]] * (mix + (1 - mix) * mean[j] / q[j])), 1 / 2.2); d[e + 3] = p[k + S * 4]; }
  return true;
}
