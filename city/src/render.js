// --- extra realism: height fog with sun glow, ambient occlusion, god rays, clouds, eye adaptation, colour grading, water detail ---
// Height fog with aerial perspective: thicker in the river valley, thinner up the hills, glowing toward the sun.
const FOGSUN = { x: 0, y: 1, z: 0 }, FOGSC = { x: 0, y: 0, z: 0 }; // plain objects: shared by reference by every material
if (!WEBGPU) {
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogDensity) { u.fogSunDir = { value: FOGSUN }; u.fogSunCol = { value: FOGSC }; u.fogMist = { value: MIST }; u.mirT = { value: MIR.g.t }; u.mirR = { value: MIR.g.r }; u.ripT = { value: RIP.g.t }; u.ripP = { value: RIP.g.p }; u.mirM = { value: MIR.g.m }; u.mirN = { value: MIR.g.n }; u.mirP = { value: MIR.g.p }; u.mirO = { value: MIR.g.o }; } }
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld; uniform vec3 fogSunDir; uniform vec3 fogSunCol; uniform vec4 fogMist;
 #ifdef FOG_EXP2
  uniform float fogDensity;
 #else
  uniform float fogNear; uniform float fogFar;
 #endif
 ${noisePars}${SCAN.pars || ''}${mirrorPars}
#endif`;
THREE.ShaderChunk.fog_fragment = `float emitK = 1.;
#ifdef USE_FOG
 ${noiseFrag}${mirrorFrag}
 vec3 fv = vFogWorld - cameraPosition; float fd = length(fv);
 #ifdef FOG_EXP2
  const float fk = 0.011; float h0 = max(cameraPosition.y - 24.0, -20.0), h1 = max(vFogWorld.y - 24.0, -20.0), dh = h1 - h0;
  float hf = abs(dh) > 0.05 ? (exp(-fk * h0) - exp(-fk * h1)) / (fk * dh) : exp(-fk * h0);
  float ma = max(cameraPosition.y - fogMist.y, -1.0), mb = max(vFogWorld.y - fogMist.y, -1.0), md = mb - ma, me = abs(md) > 0.05 ? (exp(-.20 * ma) - exp(-.20 * mb)) / (.20 * md) : exp(-.20 * ma);
  float mistS = fogMist.x * me;
  ${quality.volFog ? `float mv=0.;for(int i=1;i<=${quality.volFog > 1 ? 5 : 2};i++){vec3 q=cameraPosition+fv*(float(i)-.5)/${quality.volFog > 1 ? '5.' : '2.'};mv+=.5+.5*sin(q.x*.017+fogMist.w*3.+1.7*sin(q.z*.011))*sin(q.z*.021-fogMist.w*2.+1.3*sin(q.x*.013+q.y*.1));}mistS*=.35+1.3*mv/${quality.volFog > 1 ? '5.' : '2.'};` : ''}
  float fogFactor = 1.0 - exp(-(fogDensity * 1.45 * hf + mistS + fogMist.z * hf) * fd);
 #else
  float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
 #endif
 float sunAmt = pow(max(dot(fv / max(fd, 1e-3), fogSunDir), 0.0), 7.0);
 gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + fogSunCol * sunAmt, fogFactor); emitK = 1. - fogFactor;
#endif
${emitFrag}`;
} else scene.fogNode = wgFog();

// Ground-truth ambient occlusion (GTAO): soft contact darkening in corners, under eaves and at wall feet.
let gtao = null;
if (!WEBGPU) {
gtao = new GTAOPass(scene, new THREE.PerspectiveCamera(camera.fov, camera.aspect, camera.near, 90), innerWidth * PR, innerHeight * PR); // the effect has faded out at 85 m, so nothing beyond 90 m is drawn for it a second time
// A wider radius than contact AO alone, so street canyons, arcades, eaves, window reveals and wall feet all darken.
gtao.updateGtaoMaterial({ radius: 2.8, distanceExponent: 1.8, thickness: 3.5, scale: 1.45, samples: quality.ao || 8, distanceFallOff: 1, screenSpaceRadius: false });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, rings: 2, samples: quality.ao || 8 });
gtao.gtaoMaterial.fragmentShader = gtao.gtaoMaterial.fragmentShader.replace('ao = pow(ao, scale);', 'ao = mix(pow(ao, scale), 1., smoothstep(35., 85., -viewPos.z));'); // plants are left out of this pass, so far occlusion must not show through them
// ... and must not show through them: where the picture has something nearer than this pass knows of (a crown before a wall), nothing is darkened
for (const rt of [composer.renderTarget1, composer.renderTarget2]) { rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.UnsignedIntType); rt.dispose(); }
Object.assign(gtao.blendMaterial.uniforms, { tNear: { value: null }, tKnown: { value: null }, uNF: { value: new THREE.Vector2() } });
gtao.blendMaterial.fragmentShader = gtao.blendMaterial.fragmentShader.replace('void main() {', 'uniform sampler2D tNear, tKnown; uniform vec2 uNF; float aoZ(sampler2D t, float f) { float d = texture2D(t, vUv).x; return uNF.x * f / (f - (f - uNF.x) * d); }\nvoid main() {').replace(/\}\s*$/, ' float zn = aoZ(tNear, uNF.y), zk = aoZ(tKnown, 90.); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.), smoothstep(.25, .8, zk - zn - zn * .01));\n}');
gtao.enabled=!!quality.ao; gtao.blendIntensity = 1.0; composer.insertPass(gtao, 1);
}
// always on: when the frame rate stays low it only drops to fewer samples
const AO = { cheap: false };
function aoAdapt() { AO.cheap = true; if (WEBGPU) { if (WG.ao) WG.ao.samples.value = 8; return; } gtao.updateGtaoMaterial({ samples: 8 }); gtao.updatePdMaterial({ samples: 8, radius: 6 }); }
// no point may be brighter than 96: the glint of a low sun in one drop of clear coat (up to 60 000) would fill the picture through the bloom
// safety net: a single invalid (NaN/inf) pixel would otherwise be smeared into a black block by the bloom blur
if (!WEBGPU) {
const sanitize = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 x=min(max(c.rgb,vec3(0.)),vec3(96.));if(!(dot(x,x)>=0.))x=vec3(0.);gl_FragColor=vec4(x,c.a>1.?min(c.a,41.):1.);}' });
composer.insertPass(sanitize, 2); bloomGL(); volumetricGL(); calmGL();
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
const EXP = { base: 0.5, k: 1, t: 1, last: 0 };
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
  EXP.t=target;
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
    const least=BNC.far?BNC.NEAR:100,desired=clamp(least+altitude*1.35,least,420);
    if(sh.camera.far!==1200 || Math.abs(span-desired)>20 || (!flying && span!==least)){
      const e=Math.round(desired/20)*20;
      Object.assign(sh.camera,{left:-e,right:e,bottom:-e,top:e,near:5,far:1200});
      sh.camera.updateProjectionMatrix();
    }
    const step=2*sh.camera.right/sh.mapSize.x;
    sh.radius=softRadius(sh);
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
  render(r, w, readBuffer) { const now = performance.now(); if (this.busy || now - EXP.last < (SLICE.job ? 700 : 250) || !LAZY.open) return; EXP.last = now; // (an answer has to queue behind every shader in the making)
    lumMat.uniforms.tDiffuse.value = readBuffer.texture; const prev = r.getRenderTarget(); r.setRenderTarget(lumRT); r.render(lumScene, lumCam); r.setRenderTarget(prev);
    // Read back without waiting for the GPU: the synchronous call stalled the frame until the whole queue had drained (up to 0.3 s).
    this.busy = true; r.readRenderTargetPixelsAsync(lumRT, 0, 0, 16, 9, lumBuf).then(() => adaptExposure(lumBuf,16)).catch(() => {}).finally(() => { this.busy = false; }); } }
composer.insertPass(new LumPass(), composer.passes.length - 1);
}

// Colour grading, then the ACES curve as the very last step: see src/grade.js.
const grade = WEBGPU ? WG.grade : new ShaderPass({ uniforms: { tDiffuse: { value: null }, uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() }, uTone: { value: new THREE.Vector4(.13, 1.035, 1, 0) }, uExp: { value: .5 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: gradeGLSL });
if (!WEBGPU) composer.insertPass(grade, composer.passes.length - 1);

// A moving cloud layer high above the city (fbm noise lit by the sun), fading into the horizon.
const cloudMat = WEBGPU ? wgCloudMat() : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uCov: { value: 0 }, uSun: { value: sunDir }, uDay: { value: 1 }, uSunCol: { value: new THREE.Color() }, uCam: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float uT,uDay,uCov;uniform vec3 uSun,uSunCol,uCam;varying vec3 vW;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<${[3,4,6,7][quality.scatter]};i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
  void main(){vec2 p=vW.xz/1400.+vec2(uT*.004,uT*.0016);float d=fbm(p);float cov=smoothstep(.5-uCov,.78-uCov*.6,d);${quality.scatter>1?'cov=max(cov,.34*smoothstep(.46,.80,fbm(vec2(p.x*.35+p.y*.2,p.y*1.9-p.x*.6)+uT*.0011))*(1.-uCov*2.));':''}
  float thick=smoothstep(.5,.95,fbm(p+uSun.xz*.06));
  vec3 lit=mix(vec3(1.),uSunCol,.55)*(1.15-.55*thick);vec3 shade=mix(vec3(.55,.6,.68),vec3(.35,.38,.44),thick);
  vec3 col=mix(shade,lit,clamp(.35+.65*max(uSun.y,0.)*2.,0.,1.))*(.06+.94*uDay);
  float dist=length(vW.xz-uCam.xz);float fade=1.-smoothstep(1800.,3900.,dist);
  gl_FragColor=vec4(col*2.2,cov*.85*fade);}` });
const clouds = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000, 1, 1).rotateX(Math.PI / 2), cloudMat); clouds.frustumCulled = false; clouds.renderOrder = -1; scene.add(clouds);
// A closed cloud deck for overcast weather: the drifting layer above fades out towards the horizon, so on its own it left a blue rim.
const overcast = new THREE.Mesh(new THREE.SphereGeometry(8400, 24, 12), new THREE.MeshBasicMaterial({ color: 0x9aa2aa, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); overcast.frustumCulled = false; overcast.renderOrder = -2; overcast.visible = false; scene.add(overcast);

// Per-frame: sun-dependent fog glow, ray strength and screen position, clouds, exposure.
const _sp = new THREE.Vector3();
function updateRender(t) {
  FOGSUN.x = sunDir.x; FOGSUN.y = sunDir.y; FOGSUN.z = sunDir.z;
  const day = clamp((sunDir.y * 57.3 + 3) / 18, 0, 1), low = clamp(1 - sunDir.y * 2.2, 0, 1) * day;
  FOGSC.x = (0.42 + 0.35 * low) * day; FOGSC.y = (0.34 + 0.12 * low) * day; FOGSC.z = (0.22 - 0.05 * low) * day;
  HU.glow.value.set(FOGSC.x, FOGSC.y, FOGSC.z);
  if (WEBGPU) { WG.fogSun.value.set(FOGSUN.x, FOGSUN.y, FOGSUN.z); WG.fogSunCol.value.set(FOGSC.x, FOGSC.y, FOGSC.z); }
  const oc = clamp((ENV.a.cloud - .7) / .3, 0, 1); overcast.visible = oc > 0 && !HDRI.on; if (oc) { overcast.position.copy(camera.position); overcast.material.opacity = .97 * oc; overcast.material.color.setRGB(.05 + .70 * day, .055 + .74 * day, .07 + .78 * day); }
  clouds.position.set(camera.position.x, 1500, camera.position.z); cloudMat.uniforms.uT.value = t; if (cloudMat.uniforms.uCov) cloudMat.uniforms.uCov.value = (ENV.a.cloud - .45) * .55; cloudMat.uniforms.uDay.value = day; cloudMat.uniforms.uSunCol.value.copy(sun.color); cloudMat.uniforms.uCam.value.copy(camera.position);
  _sp.copy(camera.position).addScaledVector(sunDir, 1000).project(camera); const front = _sp.z < 1 && Math.abs(_sp.x) < 1.6 && Math.abs(_sp.y) < 1.6;
  rays.uniforms.uSun.value.set(_sp.x * 0.5 + 0.5, _sp.y * 0.5 + 0.5); rays.uniforms.uAsp.value = camera.aspect;
  rays.uniforms.uStr.value = front ? (VOL.sunN ? 0.45 : 0.7) * day * (0.5 + 0.8 * low) * clamp(1.6 - Math.hypot(_sp.x, _sp.y), 0, 1) : 0; rays.uniforms.uCol.value.copy(sun.color);
  updateGrade(); updateVolumetric(); bloomRoom();
  { const n = performance.now(), d = Math.min(.2, (n - (EXP.at || n)) / 1000); EXP.at = n; EXP.k += (EXP.t - EXP.k) * (1 - Math.exp(-d / (EXP.t < EXP.k ? .12 : .3))); } // four measurements a second, followed smoothly
  renderer.toneMappingExposure = grade.uniforms.uExp.value = EXP.base * EXP.k * (quality.exposure / 100);
}
if (!WEBGPU) { const r0 = gtao.render.bind(gtao); gtao.render = (...a) => { const bu = gtao.blendMaterial.uniforms; bu.tNear.value = a[2].depthTexture; bu.tKnown.value = gtao.normalRenderTarget.depthTexture; bu.uNF.value.set(camera.near, camera.far); const ac = gtao.camera; ac.fov = camera.fov; ac.aspect = camera.aspect; ac.near = camera.near; ac.updateProjectionMatrix(); if (CALM.moved) calmShift(ac); camera.matrixWorld.decompose(ac.position, ac.quaternion, ac.scale); ac.updateMatrixWorld(true); const sv = sky.visible, cv = clouds.visible; sky.visible = false; clouds.visible = false; r0(...a); sky.visible = sv; clouds.visible = cv; }; } // keep the sky out of the occlusion pass
if (WEBGPU) wgBuildPost(WGN);
if(quality.ao===8)aoAdapt();
