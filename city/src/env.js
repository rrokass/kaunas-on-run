// --- Phase 4: environment state shared by vegetation, water, terrain, fog, flags and particles ---
// One set of uniforms drives both renderers: a TSL uniform node on WebGPU, a plain {value} object on WebGL.
const SEASONS = __SEASONS__;
const ATMO = { // hour, haze (fog multiplier), cloud cover 0..1, river mist, ground haze, sun strength, sky turbidity / rayleigh
  'Clear summer':     { hour: 13.5, haze: .75, cloud: .30, mist: 0,   ground: 0,   sun: 1,   turb: 3.2, ray: 1.5 },
  'Summer afternoon': { hour: 16.5, haze: 1,   cloud: .45, mist: 0,   ground: .1,  sun: 1,   turb: 4.5, ray: 1.4 },
  'Golden hour':      { hour: 19.8, haze: 1.1, cloud: .45, mist: .15, ground: .2,  sun: 1,   turb: 5.5, ray: 1.8 },
  'Overcast':         { hour: 13,   haze: 1.7, cloud: 1,   mist: .1,  ground: .1,  sun: .22, turb: 9,   ray: .5 },
  'Early morning':    { hour: 6.2,  haze: 1.4, cloud: .35, mist: 1,   ground: .7,  sun: .9,  turb: 5,   ray: 1.7 },
  'Autumn':           { hour: 15.5, haze: 1.5, cloud: .65, mist: .4,  ground: .3,  sun: .8,  turb: 6,   ray: 1.3, season: 'autumn' },
  'Blue hour':        { hour: 21.6, haze: 1,   cloud: .40, mist: .3,  ground: .2,  sun: 1,   turb: 4,   ray: 2 },
  'Night':            { hour: 22,   haze: .9,  cloud: .35, mist: .2,  ground: .1,  sun: 1,   turb: 4,   ray: 1.4 }
};
const envSaved = (() => { try { return benchMode ? {} : JSON.parse(localStorage.getItem('kaunas.environment') || '{}'); } catch { return {}; } })();
const envQuery = new URLSearchParams(location.search);
const ENV = { season: SEASONS[envQuery.get('season') || envSaved.season] ? (envQuery.get('season') || envSaved.season) : 'summer',
  atmo: ATMO[envQuery.get('atmosphere') || envSaved.atmo] ? (envQuery.get('atmosphere') || envSaved.atmo) : 'Summer afternoon' };
ENV.a = ATMO[ENV.atmo]; ENV.s = SEASONS[ENV.season];
// light laid over the picture: adds its colour and leaves the alpha alone (alpha above 1 marks a light source for the bloom)
const ADDLIGHT = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const envU = v => WEBGPU ? TX.uniform(v) : { value: v };
const EU = {
  time: envU(0), wind: envU(new THREE.Vector4(.8, .6, .35, .4)),   // direction x/z, strength, turbulence
  eye: envU(new THREE.Vector3()), foot: envU(new THREE.Vector4()), // eye position; walker x, z, feet height, strength of the trampling
  season: envU(new THREE.Vector4(0, 1, .18, 1)),                    // autumn, leaf density, dryness, grass height
  wet: envU(.12), light: envU(new THREE.Vector3(0, 1, 0)),
  spin: envU(0)                                                     // moves the dots of a fading tree in every picture, so that mixing the pictures turns them into real transparency (calm.js)
};
const MIST = { x: 0, y: 21, z: 0, w: 0 }, MISTU = WEBGPU ? TX.uniform(new THREE.Vector4()) : null; // density, base height, ground haze, drift
const windGLSL = `
uniform vec4 uWind; uniform float uTime;
float windGust(vec2 p){
  float a=dot(p,uWind.xy)*.036-uTime*(.35+uWind.z*.9),b=dot(p,vec2(-uWind.y,uWind.x))*.021;
  float g=.55+.45*sin(a+1.4*sin(b+uTime*.13));
  g*=.72+.28*sin(a*2.6+b*3.7+uTime*.31);
  return clamp(g+uWind.w*.22*sin(a*6.3-b*8.1+uTime*1.7),0.,1.4);
}`;
const windUniforms = sh => { sh.uniforms.uWind = EU.wind; sh.uniforms.uTime = EU.time; };
const wgGust = p => { const T = TX, W = EU.wind, t = EU.time;
  const a = T.dot(p, W.xy).mul(.036).sub(t.mul(W.z.mul(.9).add(.35))), b = T.dot(p, T.vec2(W.y.negate(), W.x)).mul(.021);
  const g = T.sin(a.add(T.sin(b.add(t.mul(.13))).mul(1.4))).mul(.45).add(.55).mul(T.sin(a.mul(2.6).add(b.mul(3.7)).add(t.mul(.31))).mul(.28).add(.72));
  return T.clamp(g.add(W.w.mul(.22).mul(T.sin(a.mul(6.3).sub(b.mul(8.1)).add(t.mul(1.7))))), 0, 1.4); };
function windAt(x, z) { // the same field on the CPU, for flags and particles
  const W = EU.wind.value, t = EU.time.value, a = (x * W.x + z * W.y) * .036 - t * (.35 + W.z * .9), b = (z * W.x - x * W.y) * .021;
  const g = (.55 + .45 * Math.sin(a + 1.4 * Math.sin(b + t * .13))) * (.72 + .28 * Math.sin(a * 2.6 + b * 3.7 + t * .31));
  return clamp(g + W.w * .22 * Math.sin(a * 6.3 - b * 8.1 + t * 1.7), 0, 1.4);
}
function applySeason(name) {
  const s = ENV.s = SEASONS[ENV.season = name], d = Math.hypot(...s.windDirection);
  EU.wind.value.set(s.windDirection[0] / d, s.windDirection[1] / d, s.windStrength, s.waterTurbulence);
  EU.season.value.set(s.autumn, s.leafDensity, s.grassDryness, s.grassHeightMultiplier); EU.wet.value = s.groundWetness;
}
applySeason(ENV.season);
function saveEnv() { try { localStorage.setItem('kaunas.environment', JSON.stringify({ season: ENV.season, atmo: ENV.atmo, street: FXS.street, look: FXS.look, bloom: FXS.bloom, calm: FXS.calm, traffic: FXS.traffic, sky: HDRI.mode })); } catch {} }
function setSeason(name) { applySeason(name); if (typeof VEG !== 'undefined') bakeImpostors(); saveEnv(); }
function setAtmosphere(name) {
  ENV.a = ATMO[ENV.atmo = name]; if (ENV.a.season && ENV.season !== ENV.a.season) { setSeason(ENV.a.season); if (ENV.seasonField) ENV.seasonField.value = ENV.a.season; }
  $('hour').value = ENV.a.hour; setHour(ENV.a.hour); saveEnv();
}
function updateEnvironment(t) {
  EU.time.value = t % 3600; EU.eye.value.copy(camera.position); EU.light.value.copy(sunDir);
  EU.foot.value.set(player.x, player.z, player.feet, flying || benchMode ? 0 : 1);
  const day = clamp((sunDir.y * 57.3 + 3) / 18, 0, 1), dawn = clamp(1 - Math.abs(sunDir.y) * 3.2, 0, 1);
  const cx = Math.round(camera.position.x / 40), cz = Math.round(camera.position.z / 40);
  if (cx !== ENV.mx || cz !== ENV.mz) { ENV.mx = cx; ENV.mz = cz; // the mist lies on the nearest water
    let best = 1e9; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const x = (cx + i * 2) * 40, z = (cz + j * 2) * 40, d = i * i + j * j; if (d < best && water(x, z) > .6) { best = d; ENV.level = waterLevel(x, z); } } }
  MIST.y += ((ENV.level ?? 21) - MIST.y) * .02;
  MIST.x = .011 * (ENV.a.mist + ENV.s.riverMist * (.15 + dawn)); MIST.z = .0012 * ENV.a.ground * (.4 + .6 * dawn + .2 * day); MIST.w = t * .02;
  if (MISTU) MISTU.value.set(MIST.x, MIST.y, MIST.z, MIST.w);
}
function environmentMenu(form, field) { // applied at once, without a reload
  const live = (label, list, now, on) => { const row = document.createElement('label'); row.textContent = label; const s = document.createElement('select'); for (const v of list) s.add(new Option(v[0].toUpperCase() + v.slice(1), v)); s.value = now; s.onchange = () => on(s.value); row.append(s); form.append(row); return s; };
  live('Atmosphere', Object.keys(ATMO), ENV.atmo, setAtmosphere);
  ENV.seasonField = live('Season', Object.keys(SEASONS), ENV.season, setSeason); effectsMenu(live);
}
