// --- Phase 4F: airborne particles and drifting debris, animated entirely on the GPU inside a box that follows the camera ---
const MOTES = { mesh: null, n: 0 };
function buildParticles() {
  buildPlume(); buildRain();
  const N = MOTES.n = [0, 260, 700, 1600][quality.particles]; if (!N) return; const r = rng(71), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.setIndex(q.index);
  const a = new Float32Array(N * 4), b = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const s = i / N, kind = s < .46 ? 0 : s < .60 ? 1 : s < .80 ? 2 : 3; a.set([r() * 40, r() * 13, r() * 40, r()], i * 4); b.set([kind, r(), r(), r()], i * 4); } // pollen and dust, insects, falling leaves, floating debris
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = N;
  const lvl = MOTES.level = envU(21), show = MOTES.show = envU(new THREE.Vector4(1, 1, 1, 1)), feet = MOTES.feet = envU(0), run = MOTES.run = envU(new THREE.Vector2()); let m;
  if (WEBGPU) {
    const T = TX, P = T.attribute('aP', 'vec4'), Q = T.attribute('aQ', 'vec4'), p = T.attribute('position', 'vec3'), t = EU.time, W = EU.wind, E = EU.eye, k = Q.x, is = v => T.step(v - .5, k).mul(T.step(k, v + .5)), dust = is(0), bug = is(1), leaf = is(2), deb = is(3), rise = t.mul(leaf.mul(-.85).sub(deb.mul(0)).add(dust.mul(.05))).mul(Q.y.mul(.5).add(.7));
    const drift = W.xy.mul(t).mul(W.z).mul(dust.mul(1.1).add(leaf.mul(2.6)).add(deb.mul(.05)).add(bug.mul(.1))).add(run.mul(deb)), x0 = P.x.add(drift.x).add(T.sin(t.mul(1.1).add(P.w.mul(40))).mul(dust.mul(.5).add(leaf.mul(.9)))), z0 = P.z.add(drift.y).add(T.cos(t.mul(.9).add(P.w.mul(31))).mul(dust.mul(.5).add(leaf.mul(.9))));
    const x = E.x.add(wgModP(x0.sub(E.x).add(20), T.float(40))).sub(20), z = E.z.add(wgModP(z0.sub(E.z).add(20), T.float(40))).sub(20), h = wgModP(P.y.add(rise), T.float(13)), buzz = T.vec3(T.sin(t.mul(7).add(P.w.mul(90))), T.sin(t.mul(9).add(P.w.mul(50))).mul(.6), T.cos(t.mul(6.1).add(P.w.mul(70)))).mul(.22).mul(bug);
    const wm = T.texture(waterMaskTexture(), T.vec2(x.sub(BX0), z.sub(BZ0)).div(T.vec2(WM.w * WM.s, WM.h * WM.s))).level(0).r, y = T.mix(feet.add(h.mul(dust.mul(.35).add(leaf.mul(.8)).add(bug.mul(.16)))).add(.15), lvl.add(.035), deb), alive = dust.mul(show.x).add(bug.mul(show.y)).add(leaf.mul(show.z)).add(deb.mul(show.w).mul(T.step(.6, wm))), on = T.step(Q.z, alive);
    const c = T.vec3(x, y, z).add(buzz), sz = dust.mul(.012).add(bug.mul(.016)).add(leaf.mul(.075)).add(deb.mul(Q.w.mul(.22).add(.06))).mul(on), V = T.normalize(E.sub(c)), R = T.normalize(T.vec3(V.z, 1e-4, V.x.negate())), U = T.cross(V, R), a1 = t.mul(leaf.mul(2.3)).add(P.w.mul(50)), cs = T.cos(a1), sn = T.sin(a1), qx = p.x.mul(cs).sub(p.y.mul(sn)), qy = p.x.mul(sn).add(p.y.mul(cs));
    m = new T.MeshStandardNodeMaterial({ roughness: .9, side: T.DoubleSide, transparent: true, depthWrite: false }); m.positionNode = c.add(T.mix(R.mul(qx).add(U.mul(qy.mul(T.mix(1, T.abs(T.sin(a1.mul(.7))).mul(.8).add(.2), leaf)))), T.vec3(qx, 0, qy.mul(.35)), deb).mul(sz));
    const vk = T.varying(T.vec4(dust, bug, leaf, Q.w)), d = T.uv().sub(.5).length().mul(2), near = T.varying(T.smoothstep(.5, 1.6, E.distance(c))); m.normalNode = T.cameraViewMatrix.mul(T.vec4(0, 1, 0, 0)).xyz;
    m.colorNode = T.vec4(vk.x.mul(T.vec3(.95, .9, .7)).add(vk.y.mul(T.vec3(.04))).add(vk.z.mul(T.mix(T.vec3(.42, .36, .10), T.vec3(.55, .26, .07), vk.w))).add(T.float(1).sub(vk.x).sub(vk.y).sub(vk.z).mul(T.mix(T.vec3(.20, .15, .08), T.vec3(.25, .30, .11), vk.w))), T.mix(T.float(1).sub(T.smoothstep(.78, .95, d)), T.float(1).sub(d).clamp(0, 1).mul(.55), vk.x).mul(near));
  } else {
    m = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    m.onBeforeCompile = sh => { windUniforms(sh); Object.assign(sh.uniforms, { uEye: EU.eye, uShow: show, uRun: run, uLvl: lvl, uFeet: feet, uWM: { value: waterMaskTexture() } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP,aQ;uniform vec2 uRun;uniform vec4 uWind,uShow;uniform float uTime,uLvl,uFeet;uniform vec3 uEye;uniform sampler2D uWM;varying vec4 vK;varying vec3 vQ;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', `float k=aQ.x,t=uTime,dust=step(k,.5),bug=step(.5,k)*step(k,1.5),leaf=step(1.5,k)*step(k,2.5),deb=step(2.5,k),rise=t*(dust*.05-leaf*.85)*(.7+.5*aQ.y);
          vec2 xz=aP.xz+uWind.xy*t*uWind.z*(dust*1.1+leaf*2.6+deb*.05+bug*.1)+uRun*deb+vec2(sin(t*1.1+aP.w*40.),cos(t*.9+aP.w*31.))*(dust*.5+leaf*.9);xz=uEye.xz+mod(xz-uEye.xz+20.,40.)-20.;float h=mod(aP.y+rise,13.);
          float wm=texture2D(uWM,(xz-vec2(${BX0.toFixed(1)},${BZ0.toFixed(1)}))/vec2(${(WM.w * WM.s).toFixed(1)},${(WM.h * WM.s).toFixed(1)})).r,y=mix(uFeet+.15+h*(dust*.35+leaf*.8+bug*.16),uLvl+.035,deb),on=step(aQ.z,dust*uShow.x+bug*uShow.y+leaf*uShow.z+deb*uShow.w*step(.6,wm));
          vec3 cc=vec3(xz.x,y,xz.y)+vec3(sin(t*7.+aP.w*90.),sin(t*9.+aP.w*50.)*.6,cos(t*6.1+aP.w*70.))*.22*bug;float sz=(dust*.012+bug*.016+leaf*.075+deb*(.06+.22*aQ.w))*on;
          vec3 V=normalize(uEye-cc),R=normalize(vec3(V.z,1e-4,-V.x)),U=cross(V,R);float a1=t*leaf*2.3+aP.w*50.,cs=cos(a1),sn=sin(a1);vec2 q=vec2(position.x*cs-position.y*sn,position.x*sn+position.y*cs);
          vec3 transformed=cc+mix(R*q.x+U*q.y*mix(1.,.2+.8*abs(sin(a1*.7)),leaf),vec3(q.x,0.,-q.y*.35),deb)*sz;vK=vec4(dust,bug,leaf,aQ.w);vQ=vec3(uv,smoothstep(.5,1.6,distance(uEye,cc)));`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vK;varying vec3 vQ;').replace('#include <map_fragment>', `float d=length(vQ.xy-.5)*2.;diffuseColor=vec4(vK.x*vec3(.95,.9,.7)+vK.y*vec3(.04)+vK.z*mix(vec3(.42,.36,.10),vec3(.55,.26,.07),vK.w)+(1.-vK.x-vK.y-vK.z)*mix(vec3(.20,.15,.08),vec3(.25,.30,.11),vK.w),mix(1.-smoothstep(.78,.95,d),clamp(1.-d,0.,1.)*.55,vK.x)*vQ.z);`); };
    m.customProgramCacheKey = () => 'motes';
  }
  const o = MOTES.mesh = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; scene.add(o);
}
function updateParticles() {
  const o = MOTES.mesh; if (!o) return; const p = camera.position, g = Math.max(H(p.x, p.z), (ENV.level ?? 0)), alt = p.y - g; if (!(o.visible = alt < 45)) return;
  const green = groundCover(p.x, p.z)[0], warm = sunDir.y > .05 ? 1 : .15, wetNear = water(p.x + 15, p.z) + water(p.x - 15, p.z) + water(p.x, p.z + 15) + water(p.x, p.z - 15) > .6 ? 1 : 0; let leaves = 0;
  const C = VEG.lists.get(Math.floor(p.x / CH) + '_' + Math.floor(p.z / CH)); if (C) leaves = Math.min(1, C[1] / 160);
  MOTES.feet.value = H(p.x, p.z); MOTES.level.value = ENV.level ?? 21; const a = ENV.s.autumn, S = MOTES.show.value; S.x += ((.25 + .6 * green) * warm - S.x) * .02; S.y += (((green > .2 || wetNear) && a < .5 ? .75 : 0) - S.y) * .02; S.z += (leaves * (.05 + .8 * a) - S.z) * .02; S.w = .55;
  const f = flowAt(p.x, p.z), n = f[2] * (1 - f[3]), v = 2.7 * (f[3] * WATERS.lagoon.speed + (1 - f[3]) * (n * WATERS.neris.speed + (1 - n) * WATERS.nemunas.speed)), t = EU.time.value, dt = clamp(t - (MOTES.t ?? t), 0, .1); MOTES.t = t; MOTES.run.value.x += f[0] * v * dt; MOTES.run.value.y += f[1] * v * dt; // debris rides the same current as the surface pattern
}
