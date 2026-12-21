// --- parallax occlusion mapping: painted facades get real depth (recessed windows, projecting pilasters, cornices, brick joints) ---
// Tangent frame from screen-space derivatives (no mesh tangents needed); the ray is marched through the height map,
// and every map lookup (colour, normal, roughness) is shifted by the result. Fades out with distance to save time.
// opts: { depth (m), ns: [nx, ny] normal/roughness repeat relative to the colour map, hFn: GLSL body of float PH(vec2 u, vec2 tx, vec2 ty), uniforms, key }
function pom(m, opts) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    Object.assign(sh.uniforms, opts.uniforms || {}, { pDepth: { value: opts.depth }, pNS: { value: new THREE.Vector2(...(opts.ns || [1, 1])) } });
    let f = sh.fragmentShader;
    for (const c of ['map_fragment', 'normal_fragment_maps', 'roughnessmap_fragment']) f = f.replace(`#include <${c}>`, THREE.ShaderChunk[c]);
    f = f.replace(/vMapUv/g, 'pMU').replace(/vNormalMapUv/g, 'pNU').replace(/vRoughnessMapUv/g, 'pRU');
    f = f.replace('void main() {', `uniform float pDepth; uniform vec2 pNS; ${opts.decl || ''}
float PH(vec2 u, vec2 tx, vec2 ty) { ${opts.hFn} }
void main() {
  vec2 pOff = vec2(0.0);
  if (length(vViewPosition) < 75.0) {
    vec3 Pv = -vViewPosition, sx = dFdx(Pv), sy = dFdy(Pv), Nn = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
    vec2 tx = dFdx(vMapUv), ty = dFdy(vMapUv);
    vec3 R1 = cross(sy, Nn), R2 = cross(Nn, sx); float det = dot(sx, R1);
    vec3 V = normalize(vViewPosition); float vn = dot(V, Nn);
    if (abs(det) > 1e-20 && vn > 0.12) {
      vec3 gu = (R1 * tx.x + R2 * ty.x) / det, gv = (R1 * tx.y + R2 * ty.y) / det;
      vec2 dir = vec2(dot(V, gu), dot(V, gv)) / vn * pDepth;
      float layers = mix(20.0, 8.0, vn), dl = 1.0 / layers, cur = 0.0; vec2 duv = dir * dl, uv = vMapUv; float hd = 1.0 - PH(uv, tx, ty);
      for (int i = 0; i < 20; i++) { if (cur >= hd || float(i) >= layers) break; uv -= duv; cur += dl; hd = 1.0 - PH(uv, tx, ty); }
      vec2 pu = uv + duv; float aft = hd - cur, bef = (1.0 - PH(pu, tx, ty)) - (cur - dl); uv = mix(uv, pu, clamp(aft / (aft - bef + 1e-5), 0.0, 1.0));
      pOff = (uv - vMapUv) * (1.0 - smoothstep(45.0, 75.0, length(vViewPosition)));
      vec2 lim = min(abs(dir), vec2(0.5)) + 1e-6; pOff = max(min(pOff, lim), -lim); // min/max also flush NaN
    }
  }
  #ifdef USE_MAP
  vec2 pMU = vMapUv + pOff;
  #endif
  #ifdef USE_NORMALMAP
  vec2 pNU = vNormalMapUv + pOff * pNS;
  #endif
  #ifdef USE_ROUGHNESSMAP
  vec2 pRU = vRoughnessMapUv + pOff * pNS;
  #endif`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => prevKey + '|pom-' + (opts.key || 'h'); m.needsUpdate = true; return m;
}
// plain painted set with its own height map
function pomH(m, hTex, depth, key = 'h') { return pom(m, { depth, uniforms: { pHMap: { value: hTex } }, decl: 'uniform sampler2D pHMap;', hFn: 'return textureGrad(pHMap, u, tx, ty).r;', key }); }
