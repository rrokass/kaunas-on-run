// --- ripple simulation: a real wave equation on a square of water that travels with the walker. Feet, wheels, rain, feeding fish and the current at the bridge piers push the surface;
// the rings spread, cross each other and die away. The river and every puddle read the slope of the same field, on WebGL and on WebGPU. (The two fountains have wave tanks of their own.) ---
const RIP = { q: quality.ripples, N: [0, 192, 256, 384][quality.ripples], L: [0, 24, 32, 40][quality.ripples], g: { p: { x: .025, y: 0, z: 0, w: 0 }, t: { 0: null, length: 1 } }, on: 0, calm: 1e9, debt: 0, fish: 2, made: 0, ms: 0, top: 0, wheel: new Map(), FULL: .5 };
RIP.u = WEBGPU ? TX.uniform(new THREE.Vector4(.025, 0, 0, 0)).setGroup(TX.renderGroup) : null;
{ const N = Math.max(4, RIP.N); RIP.dx = RIP.L / N || 1; RIP.h = new Float32Array(N * N); RIP.o = new Float32Array(N * N); RIP.d = new Uint8Array(N * N * 2).fill(128); const t = RIP.tex = new THREE.DataTexture(RIP.d, N, N, THREE.RGFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; RIP.g.t[0] = t; } // slopes, stored as signed square roots
// The field is stored modulo its size, so it never has to be moved: a place in the world always has the same cell.
const ripGLSL = (T0, P0) => `vec2 ripG(vec2 p){vec2 d=abs(p-${P0}.zw)*${P0}.x*2.;float e=${P0}.y*(1.-smoothstep(.78,.95,max(d.x,d.y)));if(e<.002)return vec2(0.);vec2 g=textureLod(${T0},p*${P0}.x,0.).rg*2.-1.;return g*abs(g)*(${RIP.FULL.toFixed(2)}*e);}`;
const wgRip = p => { const T = TX, U = RIP.u, d = T.abs(p.sub(U.zw)).mul(U.x).mul(2), e = U.y.mul(T.float(1).sub(T.smoothstep(.78, .95, T.max(d.x, d.y)))), g = T.texture(RIP.tex, p.mul(U.x)).level(0).rg.mul(2).sub(1).toVar(); return g.mul(T.abs(g)).mul(e.mul(RIP.FULL)); };
function ripDrop(x, z, r, a) { // a dent with a rim round it: no net push, so the level never drifts
  const N = RIP.N; if (!N) return; const dx = RIP.dx, R = Math.max(r, dx * 1.4), n = Math.ceil(R * 2.2 / dx), i0 = Math.round(x / dx), j0 = Math.round(z / dx); if (Math.abs(x - RIP.cx) > RIP.L * .46 || Math.abs(z - RIP.cz) > RIP.L * .46) return;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const u = (i0 + i) * dx - x, v = (j0 + j) * dx - z, q = (u * u + v * v) / (R * R); if (q > 5) continue; const k = a * (1 - q) * Math.exp(-q), o = ((j0 + j) % N + N) % N * N + ((i0 + i) % N + N) % N; RIP.h[o] -= k; RIP.o[o] -= k; if (RIP.act) RIP.act[(o / N) | 0] = 1; }
  RIP.calm = 0; RIP.made++;
}
function ripMove() { // the square follows the walker; cells that come in at one side start calm
  const N = RIP.N, dx = RIP.dx, f = flying ? 0 : RIP.L * .16, ci = Math.round((player.x - Math.sin(player.yaw) * f) / dx), cj = Math.round((player.z - Math.cos(player.yaw) * f) / dx), di = ci - (RIP.ci ?? 1e9), dj = cj - (RIP.cj ?? 1e9);
  if (!di && !dj) return; const { h, o } = RIP, w = v => (v % N + N) % N; if (Math.abs(di) >= N || Math.abs(dj) >= N) { h.fill(0); o.fill(0); }
  else { for (let k = 0; k < Math.abs(di); k++) { const c = w(di > 0 ? RIP.ci + N / 2 + k : RIP.ci - N / 2 - 1 - k); for (let j = 0; j < N; j++) h[j * N + c] = o[j * N + c] = 0; } for (let k = 0; k < Math.abs(dj); k++) { const c = w(dj > 0 ? RIP.cj + N / 2 + k : RIP.cj - N / 2 - 1 - k) * N; h.fill(0, c, c + N); o.fill(0, c, c + N); } }
  RIP.ci = ci; RIP.cj = cj; RIP.cx = ci * dx; RIP.cz = cj * dx;
}
function ripStep() { // 1/30 s
  const N = RIP.N, h = RIP.h, p = RIP.o, k = (1.05 / 30 / RIP.dx) ** 2, D = RAIN.k > .5 ? .918 : .987, A = RIP.act ||= new Uint8Array(RIP.N).fill(1), B = RIP.act2 ||= new Uint8Array(RIP.N), // in the rain the rings are small and short-lived
     w = v => (v % N + N) % N; let top = 0;
  for (let j = 0; j < N; j++) B[j] = A[j] | A[j ? j - 1 : N - 1] | A[j < N - 1 ? j + 1 : 0]; // rows of still water are passed over
  for (let j = 0; j < N; j++) { const a = j * N, u = (j ? j - 1 : N - 1) * N, d = (j < N - 1 ? j + 1 : 0) * N; if (!B[j]) { p.fill(0, a, a + N); h.fill(0, a, a + N); continue; } let m = 0; for (let i = 0; i < N; i++) { const o = a + i, y = h[o], l = h[i ? o - 1 : a + N - 1], r = h[i < N - 1 ? o + 1 : a], n = y + (y - p[o]) * D + (l + r + h[u + i] + h[d + i] - 4 * y) * k; p[o] = n; if (n > m) m = n; else if (-n > m) m = -n; } A[j] = m > 2e-5 ? 1 : 0; if (m > top) top = m; }
  for (let e = -8; e < 8; e++) { const s = .55 + .05 * Math.abs(e + .5), c = w(RIP.ci + N / 2 + e), q = w(RIP.cj + N / 2 + e) * N; for (let j = 0; j < N; j++) { p[j * N + c] *= s; h[j * N + c] *= s; p[q + j] *= s; h[q + j] *= s; } } // the rim swallows waves instead of sending them back
  RIP.h = p; RIP.o = h; RIP.top = top;
}
function ripSlope() {
  const N = RIP.N, h = RIP.h, d = RIP.d, G = RAIN.k > .5 ? 1.5 : 4, k = G / (2 * RIP.dx * RIP.FULL); for (let j = 0, t = 0; j < N; j++) { const a = j * N, u = (j ? j - 1 : N - 1) * N, b = (j < N - 1 ? j + 1 : 0) * N; if (RIP.act2 && !RIP.act2[j]) { d.fill(128, t, t += 2 * N); continue; } for (let i = 0; i < N; i++) { let x = (h[i < N - 1 ? a + i + 1 : a] - h[i ? a + i - 1 : a + N - 1]) * k, z = (h[b + i] - h[u + i]) * k; const e = 1 / (1 + .9 * Math.sqrt(x * x + z * z)); x *= e; z *= e; /* weak waves are lifted, strong ones held back: a ring stays visible while it spreads */ x = x < 0 ? -Math.sqrt(-x) : Math.sqrt(x); z = z < 0 ? -Math.sqrt(-z) : Math.sqrt(z); d[t++] = x < -1 ? 0 : x > 1 ? 255 : 127.5 + 127.5 * x; d[t++] = z < -1 ? 0 : z > 1 ? 255 : 127.5 + 127.5 * z; } }
  RIP.tex.needsUpdate = true;
}
const RAIN = { mesh: null, k: 0, u: envU(new THREE.Vector4()) }, raining = () => FXS.street === 'Rain'; // strength, light
function buildRain() { // streaks in a box that wraps around the eye, moved by the vertex shader alone
  const N = [0, 700, 1600, 2800][quality.particles]; if (!N) return; const r = rng(61), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), a = new Float32Array(N * 4); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.instanceCount = N; for (let i = 0; i < N * 4; i++) a[i] = r(); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); let m;
  if (WEBGPU) { const T = TX, A = T.attribute('aP', 'vec4'), p = T.attribute('position', 'vec3'), W = EU.wind, E = EU.eye, v = A.w.mul(2.5).add(6.8), d = T.vec3(W.x.mul(W.z).mul(1.6), v.negate(), W.y.mul(W.z).mul(1.6)), wrap = (s, e, L) => e.add(wgModP(s.sub(e).add(L / 2), T.float(L))).sub(L / 2), c = T.vec3(wrap(A.x.mul(24).add(d.x.mul(EU.time)), E.x, 24), wrap(A.y.mul(12).add(d.y.mul(EU.time)), E.y.add(2), 12), wrap(A.z.mul(24).add(d.z.mul(EU.time)), E.z, 24)).toVar(), V = E.sub(c), U = T.normalize(d), X = T.normalize(T.cross(U, V)), far = V.length();
    m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }); m.positionNode = c.add(X.mul(p.x).mul(far.mul(.0011).add(.0035))).add(U.mul(p.y).mul(.34)); const f = T.varying(T.smoothstep(.6, 2, far).mul(T.float(1).sub(T.smoothstep(8, 12, far)))); m.colorNode = T.vec4(T.vec3(RAIN.u.y, RAIN.u.z, RAIN.u.w), RAIN.u.x.mul(f).mul(T.float(1).sub(T.abs(T.uv().y.mul(2).sub(1))))); g.setAttribute('uv', q.attributes.uv);
  } else m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { uR: RAIN.u, uTime: EU.time, uWind: EU.wind, uEye: EU.eye }, vertexShader: `attribute vec4 aP;uniform float uTime;uniform vec4 uWind;uniform vec3 uEye;varying vec2 vF;
    float wr(float s,float e,float L){return e+mod(s-e+L*.5,L)-L*.5;}
    void main(){vec3 d=vec3(uWind.x*uWind.z*1.6,-(aP.w*2.5+6.8),uWind.y*uWind.z*1.6),c=vec3(wr(aP.x*24.+d.x*uTime,uEye.x,24.),wr(aP.y*12.+d.y*uTime,uEye.y+2.,12.),wr(aP.z*24.+d.z*uTime,uEye.z,24.)),V=uEye-c,U=normalize(d),X=normalize(cross(U,V));float far=length(V);vF=vec2(smoothstep(.6,2.,far)*(1.-smoothstep(8.,12.,far)),position.y*2.);gl_Position=projectionMatrix*viewMatrix*vec4(c+X*position.x*(.0035+.0011*far)+U*position.y*.34,1.);}`,
    fragmentShader: 'uniform vec4 uR;varying vec2 vF;void main(){gl_FragColor=vec4(uR.yzw,uR.x*vF.x*(1.-abs(vF.y)));}' });
  const o = RAIN.mesh = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; scene.add(o);
}
function rainSky(on) { // rain falls from a closed sky; the earlier weather comes back afterwards
  if (on === !!RAIN.was) return; if (on) { RAIN.was = ENV.atmo; ENV.a = ATMO.Overcast; } else { ENV.a = ATMO[ENV.atmo]; RAIN.was = null; } setHour(+$('hour').value);
}
function updateRipples() { // once a frame
  const now = performance.now(), dt = clamp((now - (RIP.t ?? now)) / 1000, 0, .1), rain = raining(), out = !mirrorIndoors(), wet = STREET[FXS.street] || 0; RIP.t = now; if (rain !== !!RAIN.was) rainSky(rain);
  if (RAIN.mesh) { RAIN.k += ((rain && out ? 1 : 0) - RAIN.k) * Math.min(1, dt * 4); const f = scene.fog.color, l = .10 * night; RAIN.mesh.visible = RAIN.k > .02 || !!WATER.warm; RAIN.u.value.set(.5 * RAIN.k, f.r * 1.15 + l, f.g * 1.15 + l * .85, f.b * 1.15 + l * .7); }
  if (!RIP.N || dt <= 0) return; const p = camera.position, low = p.y - (flying ? Math.max(H(p.x, p.z), ENV.level ?? 0) : player.feet) < 40; ripMove(); const X = RIP.cx, Z = RIP.cz, L = RIP.L * .9, any = () => (Math.random() - .5) * L;
  const river = water(X, Z) > .3 || water(X + L * .45, Z) > .3 || water(X - L * .45, Z) > .3 || water(X, Z + L * .45) > .3 || water(X, Z - L * .45) > .3;
  if (low && !benchMode) {
    if (rain && (wet || river)) for (let n = L * L * .5 * dt + Math.random(); n >= 1; n--) ripDrop(X + any(), Z + any(), .06, .007 + .010 * Math.random());
    if (river) { // feeding fish, and the current that breaks at the piers of the bridges
      if ((RIP.fish -= dt) < 0) { for (let i = 0; i < 8; i++) { const x = X + any(), z = Z + any(); if (water(x, z) > .8) { ripDrop(x, z, .2, .035 + .03 * Math.random()); RIP.fish = 1.2 + 3 * Math.random(); break; } } if (RIP.fish < 0) RIP.fish = .5; }
      for (const q of WATER.pierU) if (Math.abs(q.x - X) < L * .6 && Math.abs(q.y - Z) < L * .6 && Math.random() < dt * 9) { const a = Math.random() * 6.283, r = q.z + .15; ripDrop(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, .16, .012); } }
    if (wet > .2 && !flying) {
      if (!DRV.c && player.ground) { const s = RIP.step ||= [player.x, player.z, 1], d = Math.hypot(player.x - s[0], player.z - s[1]); if (d > .68) { s[2] = -s[2]; s[0] = player.x; s[1] = player.z; if (d < 4) ripDrop(player.x + Math.cos(player.yaw) * .13 * s[2], player.z - Math.sin(player.yaw) * .13 * s[2], .18, .04); } }
      const roll = (key, x, z, v) => { const q = RIP.wheel.get(key); if (!q) return RIP.wheel.set(key, [x, z]); const d = Math.hypot(x - q[0], z - q[1]); if (d < .22) return; if (d < 6) for (let n = Math.min(6, Math.ceil(d / .35)), i = 1; i <= n; i++) ripDrop(q[0] + (x - q[0]) * i / n, q[1] + (z - q[1]) * i / n, .19, Math.min(.04, .012 + .003 * v)); q[0] = x; q[1] = z; };
      const c = DRV.c?.sim && !DRV.c.sim.stub ? DRV.c.sim : null; if (c) { const e = c.axes, v = Math.hypot(c.v[0], c.v[2]); c.wheels.forEach((q, i) => { if (q.c) roll(i, c.p[0] + e[0] * q.x + e[2] * q.z, c.p[2] + e[6] * q.x + e[8] * q.z, v); }); }
      for (const b of HIT.on) { const v = Math.hypot(b.vx, b.vz); if (v > .4) roll(b, b.x, b.z, v); } } else RIP.wheel.clear();
  }
  RIP.calm += dt; const on = RIP.calm < 9 && low; if (on) { RIP.debt = Math.min(RIP.debt + dt, .067); let n = 0; while (RIP.debt >= 1 / 30) { RIP.debt -= 1 / 30; ripStep(); n++; } if (n) ripSlope(); if (RIP.calm > 2 && RIP.top < 1e-4) RIP.calm = 1e3; } else if (RIP.on) { RIP.h.fill(0); RIP.o.fill(0); }
  RIP.on = on; const g = RIP.g.p; g.x = 1 / RIP.L; g.y = on ? 1 : 0; g.z = X; g.w = Z; if (RIP.u) RIP.u.value.set(g.x, g.y, g.z, g.w); RIP.ms += (performance.now() - now - RIP.ms) * .05;
}
if (window.__W) { window.__rip = RIP; window.__lazy = () => LAZY; window.__warm = () => WARM; }
