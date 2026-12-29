// ---------- Soft shadows: the edge of a shadow widens with the distance to what casts it, as in real sunlight ----------
// The sun is a disc, so a bench leaves a crisp shadow and a tower a blurred one. For every lit point the shadow map is probed in a widening cone at stratified heights;
// the share of blocked probes gives the mean distance of the obstacle, and that distance sets the width of the filter. The surface's own slope is taken into the
// comparison, so a wide filter does not shade flat ground by itself. The same steps in GLSL (WebGL 2) and TSL (WebGPU). "Soft shadows: Off" keeps the old even edge.
const SOFT = { q: quality.shadow ? quality.softShadow : 0, tan: .0105, D: [0, .6, 4, 14, 40], S: [0, 2, 3, 4][quality.softShadow], F: [0, 7, 11, 16][quality.softShadow], span: 1195, slope: 8, min: 1.35 };
function softRadius(sh) { return SOFT.q ? SOFT.tan * sh.mapSize.x / (2 * sh.camera.right) : 1.65; } // texels of penumbra for a metre of distance
if (SOFT.q && !WEBGPU) {
  const C = THREE.ShaderChunk, A = '#if defined( SHADOWMAP_TYPE_PCF )\n\t\tfloat getShadow(', i = C.shadowmap_pars_fragment.indexOf(A), n = SOFT.S, f = x => x.toFixed(4);
  if (i < 0) { SOFT.q = 0; console.warn('soft shadows: the shader of three.js has changed'); } else C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, i) + `#if defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHTS > 0
  float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    vec3 sN = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), sL = directionalLights[ 0 ].direction, sR = normalize( cross( viewMatrix[ 1 ].xyz, sL ) ), sU = cross( sL, sR );
    vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias; if ( any( lessThan( c.xy, vec2( 0. ) ) ) || any( greaterThan( c.xyz, vec3( 1. ) ) ) ) return 1.;
    float nl = dot( sN, sL ); nl = ( nl < 0. ? -1. : 1. ) * max( abs( nl ), ${f(1 / SOFT.slope)} ); vec2 g = vec2( dot( sN, sR ), dot( sN, sU ) ) / nl * ( ${f(SOFT.tan)} / shadowRadius / ${f(SOFT.span)} ), px = 1. / shadowMapSize;
    float rnd = interleavedGradientNoise( gl_FragCoord.xy ), phi = rnd * PI2, dist = 0., most = 0., lo = 0.;
    vec4 D = vec4( ${SOFT.D.slice(1).map(f).join()} );
    for ( int l = 0; l < 4; l ++ ) { float hi = D[ l ], hit = 0.;
      for ( int k = 0; k < ${n}; k ++ ) { float h = mix( lo, hi, ( float( k ) + fract( rnd * 7.31 + float( l ) * .37 ) ) / ${n}. ) + .04; vec2 o = vogelDiskSample( l * ${n} + k, ${n * 4}, phi ); o = normalize( o ) * sqrt( fract( float( k ) * .618 + rnd * 3.7 + .3 ) ) * ( shadowRadius * h + 1. );
        hit += 1. - textureGrad( shadowMap, vec3( c.xy + o * px, c.z + dot( g, o ) - h / ${f(SOFT.span)} ), vec2( 0. ), vec2( 0. ) ); }
      dist += ( hi - lo ) * hit; most = max( most, hit ); lo = hi; }
    float r = most > 0. ? max( ${f(SOFT.min)}, shadowRadius * dist / most ) : ${f(SOFT.min)}, s = 0.; int n = most > 0. ? ${SOFT.F} : 4;
    for ( int k = 0; k < n; k ++ ) { vec2 o = vogelDiskSample( k, n, phi ) * r; s += textureGrad( shadowMap, vec3( c.xy + o * px, c.z + dot( g, o ) - ( r - ${f(SOFT.min)} ) * ${(.012 / SOFT.span).toExponential(4)} ), vec2( 0. ), vec2( 0. ) ); }
    return mix( 1., s / float( n ), shadowIntensity );
  }
  #elif defined( SHADOWMAP_TYPE_PCF )
    float getShadow(` + C.shadowmap_pars_fragment.slice(i + A.length);
}
if (SOFT.q && WEBGPU) {
  const T = TX, n = SOFT.S, SP = SOFT.span;
  sun.shadow.filterNode = T.Fn(({ depthTexture, shadowCoord, shadow }) => {
    const R = T.reference('radius', 'float', shadow).toVar(), px = T.float(1).div(T.reference('mapSize', 'vec2', shadow)).toVar(), c = shadowCoord.toVar(), at = (o, z) => T.texture(depthTexture, c.xy.add(o.mul(px))).compare(z).level(0);
    const sN = T.normalize(T.cross(T.dFdx(T.positionView), T.dFdy(T.positionView))).toVar(), sL = T.normalize(T.cameraViewMatrix.mul(T.vec4(SOFT.dir ||= T.uniform(sunDir), 0)).xyz).toVar(), sR = T.normalize(T.cross(T.cameraViewMatrix.mul(T.vec4(0, 1, 0, 0)).xyz, sL)).toVar(), sU = T.cross(sL, sR);
    const nd = T.dot(sN, sL), nl = T.select(nd.lessThan(0), T.float(-1), T.float(1)).mul(T.max(T.abs(nd), 1 / SOFT.slope)), g = T.vec2(T.dot(sN, sR), T.dot(sN, sU).negate()).div(nl).mul(T.float(SOFT.tan / SP).div(R)).toVar(); // the map is upside down here
    const rnd = T.interleavedGradientNoise(T.screenCoordinate.xy).toVar(), phi = rnd.mul(Math.PI * 2).toVar(), dist = T.float(0).toVar(), most = T.float(0).toVar();
    for (let l = 0; l < 4; l++) { const lo = SOFT.D[l], hi = SOFT.D[l + 1], hit = T.float(0).toVar();
      for (let k = 0; k < n; k++) { const h = T.mix(lo, hi, T.fract(rnd.mul(7.31).add(l * .37)).add(k).div(n)).add(.04), o = T.normalize(T.vogelDiskSample(l * n + k, n * 4, phi)).mul(T.sqrt(T.fract(rnd.mul(3.7).add(k * .618 + .3)))).mul(R.mul(h).add(1)).toVar(); hit.addAssign(T.float(1).sub(at(o, c.z.add(T.dot(g, o)).sub(h.div(SP))))); }
      dist.addAssign(hit.mul(hi - lo)); most.assign(T.max(most, hit)); }
    const r = T.select(most.greaterThan(0), T.max(SOFT.min, R.mul(dist).div(T.max(most, .001))), T.float(SOFT.min)).toVar(), s = T.float(0).toVar(), N = T.select(most.greaterThan(0), T.int(SOFT.F), T.int(4)).toVar();
    T.Loop({ start: T.int(0), end: N, type: 'int', name: 'sk' }, ({ sk }) => { const a = T.float(sk).mul(2.399963229728653).add(phi), o = T.vec2(T.cos(a), T.sin(a)).mul(T.sqrt(T.float(sk).add(.5).div(T.float(N)))).mul(r).toVar(); s.addAssign(at(o, c.z.add(T.dot(g, o)).sub(r.sub(SOFT.min).mul(.012 / SP)))); });
    return s.div(T.float(N));
  });
}
