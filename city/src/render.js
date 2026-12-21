// --- extra realism: height fog with sun glow, ambient occlusion, god rays, clouds, eye adaptation, colour grading, water detail ---
// Height fog with aerial perspective: thicker in the river valley, thinner up the hills, glowing toward the sun.
const FOGSUN = { x: 0, y: 1, z: 0 }, FOGSC = { x: 0, y: 0, z: 0 }; // plain objects: shared by reference by every material
if (!WEBGPU) {
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogDensity) { u.fogSunDir = { value: FOGSUN }; u.fogSunCol = { value: FOGSC }; } }
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld; uniform vec3 fogSunDir; uniform vec3 fogSunCol;
 #ifdef FOG_EXP2
  uniform float fogDensity;
 #else
  uniform float fogNear; uniform float fogFar;
 #endif
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 vec3 fv = vFogWorld - cameraPosition; float fd = length(fv);
 #ifdef FOG_EXP2
  const float fk = 0.011; float h0 = max(cameraPosition.y - 24.0, -20.0), h1 = max(vFogWorld.y - 24.0, -20.0), dh = h1 - h0;
  float hf = abs(dh) > 0.05 ? (exp(-fk * h0) - exp(-fk * h1)) / (fk * dh) : exp(-fk * h0);
  float fogFactor = 1.0 - exp(-fogDensity * 1.45 * fd * hf);
 #else
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
 #endif
 float sunAmt = pow(max(dot(fv / max(fd, 1e-3), fogSunDir), 0.0), 7.0);
 gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + fogSunCol * sunAmt, fogFactor);
#endif`;
} else scene.fogNode = wgFog();

// Ground-truth ambient occlusion (GTAO): soft contact darkening in corners, under eaves and at wall feet.
let gtao = null;
if (!WEBGPU) {
gtao = new GTAOPass(scene, camera, innerWidth * PR, innerHeight * PR);
// A wider radius than contact AO alone, so street canyons, arcades, eaves, window reveals and wall feet all darken.
gtao.updateGtaoMaterial({ radius: 2.8, distanceExponent: 1.8, thickness: 3.5, scale: 1.45, samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 2, samples: 16 });
gtao.enabled=!!quality.ao; gtao.blendIntensity = 1.0; composer.insertPass(gtao, 1);
}
// always on: when the frame rate stays low it only drops to fewer samples
const AO = { cheap: false };
function aoAdapt() { AO.cheap = true; if (WEBGPU) { if (WG.ao) WG.ao.samples.value = 8; return; } gtao.updateGtaoMaterial({ samples: 8 }); gtao.updatePdMaterial({ samples: 8, radius: 6 }); }
// safety net: a single invalid (NaN/inf) pixel would otherwise be smeared into a black block by the bloom blur
if (!WEBGPU) {
const sanitize = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 x=max(c.rgb,vec3(0.));x=min(x,vec3(6e4));gl_FragColor=vec4(x,1.);}' });
composer.insertPass(sanitize, 2);
}

// God rays: radial blur of the bright sky around the sun, occluded by whatever stands in front of it.
const rays = WEBGPU ? WG.rays : new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uStr: { value: 0 }, uCol: { value: new THREE.Color(1, 0.9, 0.75) }, uAsp: { value: 1 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 uSun;uniform float uStr,uAsp;uniform vec3 uCol;varying vec2 vUv;
  float br(vec2 p){vec3 c=texture2D(tDiffuse,p).rgb;float l=dot(c,vec3(.2126,.7152,.0722));return smoothstep(1.4,4.0,l);}
  void main(){vec4 base=texture2D(tDiffuse,vUv);if(uStr<=0.001){gl_FragColor=base;return;}
  vec2 d=(vUv-uSun)/40.*.9;vec2 p=vUv;float acc=0.,w=1.;float j=fract(sin(dot(vUv,vec2(12.9898,78.233)))*43758.5453);p-=d*j;
  for(int i=0;i<40;i++){p-=d;acc+=br(clamp(p,0.,1.))*w;w*=.955;}
  vec2 q=(vUv-uSun);q.x*=uAsp;float fall=1./(1.+dot(q,q)*6.);
  gl_FragColor=vec4(base.rgb+uCol*acc/40.*uStr*fall,base.a);}`
});
if (!WEBGPU) composer.insertPass(rays, composer.passes.indexOf(lens));

// Eye adaptation: measure the frame's average brightness on a tiny target and ease the exposure toward it.
const EXP = { base: 0.5, k: 1, last: 0 };
// Both renderers supply a small, logarithmically encoded luminance buffer.
// Ignore isolated glints, but give a broad sunlit surface priority over dark streets.
function adaptExposure(samples,width){
  let sum=0,weight=0,bright=0;
  for(let i=0;i<samples.length;i+=4){
    const row=Math.floor(i/(4*width)), w=row>=2&&row<=6?2:1;
    const ev=(samples[i]/255-.75)*16;
    sum+=w*ev;weight+=w;
    bright+=w*clamp((ev-.8)/1.8,0,1);
  }
  const day=1-night;
  const mean=Math.pow(2,sum/weight);
  const limit=1.55-day*(.30+.36*clamp(bright/weight*4,0,1));
  const target=clamp(Math.pow((.55-.09*day)/Math.max(mean,.001),.45),.72,limit);
  EXP.k+=(target-EXP.k)*(target<EXP.k ? .32 : .14);
}
// Stabilise the shadow projection on the light's pixel grid. Keep the focus
// close to the ground during flight to avoid wasting the map above the city.
const shadowRight=new THREE.Vector3(),shadowUp=new THREE.Vector3();
function updateSunShadow(){
  const p=camera.position, focus=sun.target.position.copy(p), sh=sun.shadow;
  if(quality.shadow){
    const altitude=flying?Math.max(0,p.y-H(p.x,p.z)):0;
    focus.y-=Math.max(0,altitude-15);
    const span=sh.camera.right;
    const desired=clamp(100+altitude*1.35,100,420);
    if(sh.camera.far!==1200 || Math.abs(span-desired)>20 || (!flying && span!==100)){
      const e=Math.round(desired/20)*20;
      Object.assign(sh.camera,{left:-e,right:e,bottom:-e,top:e,near:5,far:1200});
      sh.camera.updateProjectionMatrix();
    }
    const step=2*sh.camera.right/sh.mapSize.x;
    sh.normalBias=clamp(step*.85,.045,.36);
    sh.bias=-Math.max(.000025,step*.0004);
    shadowRight.set(sunDir.z,0,-sunDir.x).normalize();
    shadowUp.crossVectors(sunDir,shadowRight);
    const x=focus.dot(shadowRight),y=focus.dot(shadowUp);
    focus.addScaledVector(shadowRight,Math.round(x/step)*step-x);
    focus.addScaledVector(shadowUp,Math.round(y/step)*step-y);
  }
  sun.position.copy(focus).addScaledVector(sunDir,600);
}
if (!WEBGPU) {
const lumRT = new THREE.WebGLRenderTarget(16, 9, { type: THREE.UnsignedByteType }), lumBuf = new Uint8Array(16 * 9 * 4);
const lumMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)s+=texture2D(tDiffuse,vUv+(vec2(i,j)-1.5)/vec2(64.,36.)).rgb;s/=16.;float l=dot(s,vec3(.2126,.7152,.0722));gl_FragColor=vec4(clamp(log2(l+1e-4)/16.+.75,0.,1.),0.,0.,1.);}' });
const lumQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lumMat), lumScene = new THREE.Scene(), lumCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); lumScene.add(lumQuad);
class LumPass { constructor() { this.enabled = true; this.needsSwap = false; this.clear = false; this.renderToScreen = false; }
  setSize() {} dispose() {}
  render(r, w, readBuffer) { const now = performance.now(); if (now - EXP.last < 250) return; EXP.last = now;
    lumMat.uniforms.tDiffuse.value = readBuffer.texture; const prev = r.getRenderTarget(); r.setRenderTarget(lumRT); r.render(lumScene, lumCam); r.readRenderTargetPixels(lumRT, 0, 0, 16, 9, lumBuf); r.setRenderTarget(prev);
    adaptExposure(lumBuf,16); } }
composer.insertPass(new LumPass(), composer.passes.length - 1);
}

// Colour grading after tone mapping: gentle S-curve, a touch more saturation, warm highlights and cool shadows.
const grade = WEBGPU ? WG.grade : new ShaderPass({ uniforms: { tDiffuse: { value: null }, uWarm: { value: 0.5 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uWarm;varying vec2 vUv;
  void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 x=c.rgb;float l=dot(x,vec3(.2126,.7152,.0722));
  x=mix(vec3(l),x,1.035);x=mix(x,x*x*(3.-2.*x),.13);
  x+=mix(vec3(-.008,0.,.014),vec3(.018,.008,-.012),smoothstep(.15,.85,l))*uWarm;
  gl_FragColor=vec4(clamp(x,0.,1.),c.a);}` });
if (!WEBGPU) composer.addPass(grade);

// A moving cloud layer high above the city (fbm noise lit by the sun), fading into the horizon.
const cloudMat = WEBGPU ? wgCloudMat() : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uSun: { value: sunDir }, uDay: { value: 1 }, uSunCol: { value: new THREE.Color() }, uCam: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float uT,uDay;uniform vec3 uSun,uSunCol,uCam;varying vec3 vW;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
  void main(){vec2 p=vW.xz/1400.+vec2(uT*.004,uT*.0016);float d=fbm(p);float cov=smoothstep(.5,.78,d);
  float thick=smoothstep(.5,.95,fbm(p+uSun.xz*.06));
  vec3 lit=mix(vec3(1.),uSunCol,.55)*(1.15-.55*thick);vec3 shade=mix(vec3(.55,.6,.68),vec3(.35,.38,.44),thick);
  vec3 col=mix(shade,lit,clamp(.35+.65*max(uSun.y,0.)*2.,0.,1.))*(.06+.94*uDay);
  float dist=length(vW.xz-uCam.xz);float fade=1.-smoothstep(1800.,3900.,dist);
  gl_FragColor=vec4(col*2.2,cov*.85*fade);}` });
const clouds = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000, 1, 1).rotateX(Math.PI / 2), cloudMat); clouds.frustumCulled = false; clouds.renderOrder = -1; scene.add(clouds);

// Water: two scrolling normal layers at different scales hide repetition and read as moving current.
const WATERU = WEBGPU ? TX.uniform(0) : { value: 0 };
function waterDetail(m) { if (WEBGPU) return wgWater(m); m.onBeforeCompile = sh => { sh.uniforms.uWT = WATERU;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWT;').replace('#include <normal_fragment_maps>',
    THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
      'vec3 n1 = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0; vec3 n2 = texture2D( normalMap, vNormalMapUv * 0.31 + vec2( uWT * 0.006, -uWT * 0.009 ) ).xyz * 2.0 - 1.0; vec3 n3 = texture2D( normalMap, vNormalMapUv * 2.7 + vec2( -uWT * 0.03, uWT * 0.017 ) ).xyz * 2.0 - 1.0;\n vec3 mapN = normalize( vec3( n1.xy + n2.xy * 1.3 + n3.xy * 0.45, n1.z * n2.z ) );')); }; m.needsUpdate = true; }

// Per-frame: sun-dependent fog glow, ray strength and screen position, clouds, exposure.
const _sp = new THREE.Vector3();
function updateRender(t) {
  FOGSUN.x = sunDir.x; FOGSUN.y = sunDir.y; FOGSUN.z = sunDir.z;
  const day = clamp((sunDir.y * 57.3 + 3) / 18, 0, 1), low = clamp(1 - sunDir.y * 2.2, 0, 1) * day;
  FOGSC.x = (0.42 + 0.35 * low) * day; FOGSC.y = (0.34 + 0.12 * low) * day; FOGSC.z = (0.22 - 0.05 * low) * day;
  if (WEBGPU) { WG.fogSun.value.set(FOGSUN.x, FOGSUN.y, FOGSUN.z); WG.fogSunCol.value.set(FOGSC.x, FOGSC.y, FOGSC.z); }
  clouds.position.set(camera.position.x, 1500, camera.position.z); cloudMat.uniforms.uT.value = t; cloudMat.uniforms.uDay.value = day; cloudMat.uniforms.uSunCol.value.copy(sun.color); cloudMat.uniforms.uCam.value.copy(camera.position);
  _sp.copy(camera.position).addScaledVector(sunDir, 1000).project(camera); const front = _sp.z < 1 && Math.abs(_sp.x) < 1.6 && Math.abs(_sp.y) < 1.6;
  rays.uniforms.uSun.value.set(_sp.x * 0.5 + 0.5, _sp.y * 0.5 + 0.5); rays.uniforms.uAsp.value = camera.aspect;
  rays.uniforms.uStr.value = front ? 0.7 * day * (0.5 + 0.8 * low) * clamp(1.6 - Math.hypot(_sp.x, _sp.y), 0, 1) : 0; rays.uniforms.uCol.value.copy(sun.color);
  grade.uniforms.uWarm.value = 0.4 + 0.6 * low; WATERU.value = t;
  renderer.toneMappingExposure = EXP.base * EXP.k;
}
if (!WEBGPU) { const r0 = gtao.render.bind(gtao); gtao.render = (...a) => { const sv = sky.visible, cv = clouds.visible; sky.visible = false; clouds.visible = false; r0(...a); sky.visible = sv; clouds.visible = cv; }; } // keep the sky out of the occlusion pass
if (WEBGPU) wgBuildPost(WGN);
if(quality.ao===8)aoAdapt();
