// ---------- Procedural surface noise: no two square metres of a wall or a pavement look alike ----------
// Tiled textures repeat. Here the shader itself computes noise from the position in the town: broad patches of tone (tens of metres), stains of a metre or two bent by the
// broad ones, faint vertical runs on walls, and close to the eye a fine grain that keeps a stretched texture crisp. It is laid over the lit colour of matt surfaces only;
// glass, polished metal, plants, cars, flags and the Soboras are left alone. Nothing is stored or downloaded; the same sums in GLSL (WebGL 2) and TSL (WebGPU).
const SCAN0 = quality.noise > 1 && envQuery.get('scan') !== '0'; // the grain comes from photographs: src/scan.js
const NOISEQ = { q: quality.noise, k: [0, .7, 1, 1.15][quality.noise], set: new WeakSet() };
function surfaceNoise(m) { // the material takes part; called before it is drawn for the first time
  if (!NOISEQ.q || !m || NOISEQ.set.has(m)) return m; NOISEQ.set.add(m); if (!m.isMeshStandardMaterial || m.isNodeMaterial || m.transparent || m.alphaTest || m.alphaToCoverage || m.userData.noNoise) return m;
  m.userData.surfNoise = true; if (!WEBGPU) { (m.defines ||= {}).SURF_NOISE = ''; m.needsUpdate = true; } else { const k = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => k() + '|noise'; } return m;
}
function noiseTree(root) { if (NOISEQ.q) (function go(o) { if (o.userData.noNoise) return; if (o.isMesh) for (const m of [].concat(o.material)) surfaceNoise(m); for (const c of o.children) go(c); })(root); }
const noisePars = !NOISEQ.q ? '' : `
#if defined(SURF_NOISE) && defined(STANDARD)
 float snH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float snV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snH(i),snH(i+vec2(1,0)),f.x),mix(snH(i+vec2(0,1)),snH(i+1.),f.x),f.y)-.5;}
#endif`;
const noiseFrag = !NOISEQ.q ? '' : `
#if defined(SURF_NOISE) && defined(STANDARD)
 { vec3 sG = inverseTransformDirection(nonPerturbedNormal, viewMatrix); float sD = length(vFogWorld - cameraPosition), sF = step(.6, abs(sG.y)); vec2 sT = normalize(vec2(-sG.z, sG.x) + 1e-5);
  vec2 sP = mix(vec2(dot(vFogWorld.xz, sT), vFogWorld.y), vFogWorld.xz, sF) + 512.; float sA = snV(sP * mix(vec2(.11, .17), vec2(.05), sF));
  float sB = snV(sP * mix(vec2(.8, .6), vec2(.42), sF) + sA * 2.6), sN = .26 * sA + .17 * sB${NOISEQ.q > 1 ? `; if (sD < 90.) sN += (.10 * snV(sP * 1.9 + sB * 1.7) + (1. - sF) * .10 * snV(sP * vec2(2.7, .13))) * (1. - smoothstep(45., 90., sD));
  ${SCAN0 ? '' : `if (sD < 14.) sN += (.13 * snV(sP * 23.) + .13 * snV(sP * 59.)${NOISEQ.q > 2 ? ' + .10 * snV(sP * 137.)' : ''}) * (1. - smoothstep(4., 14., sD))`}` : ''};
  sN *= ${NOISEQ.k.toFixed(2)} * smoothstep(.3, .6, roughnessFactor); gl_FragColor.rgb *= max(vec3(0.), 1. + sN * vec3(.94, 1., 1.08)); }
#endif`;
const wgValue = () => { const T = TX, h = p0 => { const p = T.fract(p0.mul(T.vec2(.1031, .1030))).toVar(); p.addAssign(T.dot(p, p.yx.add(33.33))); return T.fract(p.x.add(p.y).mul(p.x)); };
  return T.Fn(([p]) => { const i = T.floor(p).toVar(), f0 = T.fract(p).toVar(), f = f0.mul(f0).mul(T.float(3).sub(f0.mul(2))).toVar(); return T.mix(T.mix(h(i), h(i.add(T.vec2(1, 0))), f.x), T.mix(h(i.add(T.vec2(0, 1))), h(i.add(T.vec2(1, 1))), f.x), f.y).sub(.5); }); };
function wgSurface(c) {
  const T = TX, P = T.positionWorld, G = T.normalWorldGeometry.toVar(), D = P.sub(T.cameraPosition).length().toVar(), F = T.step(.6, T.abs(G.y)).toVar(), t = T.normalize(T.vec2(G.z.negate(), G.x).add(1e-5));
  const V = NOISEQ.V ||= wgValue();
  const Q = T.mix(T.vec2(T.dot(P.xz, t), P.y), P.xz, F).add(512).toVar(), A = V(Q.mul(T.mix(T.vec2(.11, .17), T.vec2(.05), F))).toVar(), B = V(Q.mul(T.mix(T.vec2(.8, .6), T.vec2(.42), F)).add(A.mul(2.6))).toVar(), N = A.mul(.26).add(B.mul(.17)).toVar();
  if (NOISEQ.q > 1) {
    T.If(D.lessThan(90), () => { N.addAssign(V(Q.mul(1.9).add(B.mul(1.7))).mul(.10).add(V(Q.mul(T.vec2(2.7, .13))).mul(T.float(1).sub(F)).mul(.10)).mul(T.float(1).sub(T.smoothstep(45, 90, D)))); });
    if (!SCAN0) T.If(D.lessThan(14), () => { let f = V(Q.mul(23)).mul(.13).add(V(Q.mul(59)).mul(.13)); if (NOISEQ.q > 2) f = f.add(V(Q.mul(137)).mul(.10)); N.addAssign(f.mul(T.float(1).sub(T.smoothstep(4, 14, D)))); });
  }
  c.mulAssign(T.max(T.vec3(0), T.vec3(.94, 1, 1.08).mul(N.mul(NOISEQ.k).mul(T.smoothstep(.3, .6, T.roughness))).add(1)));
}
