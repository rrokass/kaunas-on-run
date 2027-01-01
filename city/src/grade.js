// --- colour grading that follows the hour. A look has four keys (day, golden hour, dusk, night); the picture gets the mix of the two that fit the sun. ---
// key: shadow tint, highlight tint (added), contrast of the S-curve, saturation, gamma (above 1 opens the shadows), black point lift
const LOOKS = {
  Natural:   { day: [[-.004, 0, .007], [.009, .004, -.006], .13, 1.035, 1, 0], gold: [[-.008, 0, .014], [.018, .008, -.012], .13, 1.035, 1, 0], dusk: [[-.004, 0, .007], [.009, .004, -.006], .13, 1.035, 1, 0], night: [[-.004, 0, .007], [.009, .004, -.006], .13, 1.035, 1, 0] },
  Cinematic: { day: [[-.010, .002, .013], [.016, .006, -.012], .24, 1.05, 1.03, .004], gold: [[-.014, -.002, .024], [.044, .013, -.034], .24, 1.09, 1.04, .006], dusk: [[-.016, -.002, .032], [.024, .004, -.004], .22, 1.05, 1.05, .008], night: [[-.012, -.001, .022], [.034, .010, -.026], .26, 1.07, 1.05, .004] },
  Warm:      { day: [[.004, 0, -.002], [.030, .013, -.026], .16, 1.05, 1.02, .003], gold: [[.006, -.002, .004], [.056, .018, -.048], .18, 1.10, 1.03, .004], dusk: [[.004, -.002, .014], [.036, .010, -.020], .16, 1.05, 1.04, .006], night: [[.002, -.001, .008], [.044, .014, -.036], .20, 1.06, 1.04, .004] },
  Cool:      { day: [[-.014, 0, .020], [-.010, .003, .014], .20, .93, 1.02, .004], gold: [[-.014, 0, .024], [.012, .006, -.004], .20, .97, 1.03, .004], dusk: [[-.020, -.002, .034], [-.004, .002, .012], .20, .94, 1.04, .008], night: [[-.018, -.001, .030], [.010, .006, .002], .24, .92, 1.05, .004] }
};
FXS.look = LOOKS[envQuery.get('look') || envSaved.look] ? (envQuery.get('look') || envSaved.look) : 'Cinematic';
const BLOOMS = { Off: 0, Soft: .6, Natural: 1, Strong: 1.7 }; FXS.bloom = BLOOMS[envQuery.get('bloom') || envSaved.bloom] !== undefined ? (envQuery.get('bloom') || envSaved.bloom) : 'Natural';
const _gk = ['day', 'gold', 'dusk', 'night'];
function updateGrade() {
  const el = sunDir.y * 57.3, w = { night: clamp((-5 - el) / 5, 0, 1), day: clamp((el - 9) / 16, 0, 1) }; const mid = 1 - w.night - w.day, g = clamp((el + 2) / 5, 0, 1); w.gold = mid * g; w.dusk = mid * (1 - g);
  const L = LOOKS[FXS.look], U = grade.uniforms, mix = f => _gk.reduce((s, k) => s + w[k] * f(L[k]), 0);
  U.uLo.value.set(mix(k => k[0][0]), mix(k => k[0][1]), mix(k => k[0][2])); U.uHi.value.set(mix(k => k[1][0]), mix(k => k[1][1]), mix(k => k[1][2])); U.uTone.value.set(mix(k => k[2]), mix(k => k[3]), mix(k => k[4]), mix(k => k[5]));
}
// The looks are defined on the finished picture. So that the ACES curve can come last and the sun still rolls off softly, the grade is worked out as if the curve had been applied (ACES forward),
// and taken back through the inverse curve; light above the reach of the curve keeps its ratio to it. Rows of the ACES matrices, there and back:
const ACES_M = { I: [0.59719,0.35458,0.04823,0.076,0.90834,0.01566,0.0284,0.13383,0.83777], O: [1.60475,-0.53108,-0.07367,-0.10208,1.10813,-0.00605,-0.00327,-0.07276,1.07602], i: [1.764741,-0.675778,-0.088963,-0.147028,1.160252,-0.013224,-0.036337,-0.162436,1.198773], o: [0.643038,0.311187,0.045775,0.059269,0.931436,0.009295,0.005962,0.063929,0.930118] };
const _am = k => { const m = ACES_M[k]; return 'mat3(' + [0, 3, 6, 1, 4, 7, 2, 5, 8].map(i => m[i].toFixed(6)).join() + ')'; };
const gradeGLSL = `uniform sampler2D tDiffuse;uniform vec3 uLo,uHi;uniform vec4 uTone;uniform float uExp;varying vec2 vUv;
  vec3 fw(vec3 c){c=${_am('I')}*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(${_am('O')}*c,0.,1.);return mix(1.055*pow(c,vec3(.41666))-.055,c*12.92,step(c,vec3(.0031308)));}
  vec3 bk(vec3 c){c=mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,step(c,vec3(.04045)));c=clamp(${_am('o')}*c,0.,.995);vec3 a=1.-.983729*c,b=.0245786-.432951*c,d=.000090537+.238081*c;return max(${_am('i')}*((sqrt(b*b+4.*a*d)-b)/(2.*a)),0.);}
  vec3 look(vec3 x);
  void main(){vec4 t=texture2D(tDiffuse,vUv);vec3 e=max(t.rgb,0.)*uExp/.6;float p=max(max(e.r,e.g),e.b),h=max(1.,p/2.2);vec3 l=e/h;gl_FragColor=vec4(bk(look(fw(l)))*h*.6/uExp,1.);}
  vec3 look(vec3 q){vec3 x=pow(max(q,0.),vec3(1./uTone.z));x=x*(1.-uTone.w)+uTone.w;float l=dot(x,vec3(.2126,.7152,.0722));
  x=mix(vec3(l),x,uTone.y);x=mix(x,x*x*(3.-2.*x),uTone.x);x+=mix(uLo,uHi,smoothstep(.12,.85,l))*smoothstep(0.,.06,l);
  return clamp(x,0.,.985);}`;
function wgGrade(rgb) {
  const T = TX, G = WG.grade.uniforms, mul = (k, c) => { const m = ACES_M[k], r = i => T.dot(c, T.vec3(m[i], m[i + 1], m[i + 2])); return T.vec3(r(0), r(3), r(6)); };
  const fw = c0 => { const c = mul('I', c0).toVar(), d = T.clamp(mul('O', c.mul(c.add(.0245786)).sub(.000090537).div(c.mul(c.mul(.983729).add(.4329510)).add(.238081)).toVar()), 0, 1).toVar(); return T.mix(T.pow(d, T.vec3(.41666)).mul(1.055).sub(.055), d.mul(12.92), T.step(d, T.vec3(.0031308))); };
  const bk = c0 => { const c = T.clamp(mul('o', T.mix(T.pow(c0.add(.055).div(1.055), T.vec3(2.4)), c0.div(12.92), T.step(c0, T.vec3(.04045))).toVar()), 0, .995).toVar(), a = T.vec3(1).sub(c.mul(.983729)), b = T.vec3(.0245786).sub(c.mul(.432951)).toVar(), d = c.mul(.238081).add(.000090537); return T.max(mul('i', T.sqrt(b.mul(b).add(a.mul(d).mul(4))).sub(b).div(a.mul(2)).toVar()), 0); };
  return T.Fn(() => { const e = T.max(rgb, 0).mul(G.uExp.div(.6)).toVar(), h = T.max(1, T.max(e.r, T.max(e.g, e.b)).div(2.2)).toVar(), x = T.pow(T.max(fw(e.div(h).toVar()), 0), T.vec3(T.float(1).div(G.uTone.z))).toVar(); x.assign(x.mul(T.float(1).sub(G.uTone.w)).add(G.uTone.w)); const l = T.luminance(x).toVar();
    x.assign(T.mix(T.vec3(l), x, G.uTone.y)); x.assign(T.mix(x, x.mul(x).mul(T.float(3).sub(x.mul(2))), G.uTone.x)); x.addAssign(T.mix(G.uLo, G.uHi, T.smoothstep(.12, .85, l)).mul(T.smoothstep(0, .06, l))); return T.vec4(bk(T.clamp(x, 0, .985).toVar()).mul(h).mul(T.float(.6).div(G.uExp)), 1); })();
}
// --- bloom of light sources: the alpha of the picture is 1 plus the light the surface emits, so a lamp or a lit window glows and a white wall in the sun does not ---
const bloomPass = `float e=max(texel.a-1.,0.);float v=dot(texel.rgb,vec3(.2126,.7152,.0722));vec3 emi=texel.rgb*min(1.,e/max(v,.02))*emitGain;gl_FragColor=vec4(emi,1.);`; // only what gives light itself; a white wall in the sun stays crisp however bright it is
function bloomGL() {
  const m = bloom.materialHighPassFilter; bloom.emitGain = m.uniforms.emitGain = { value: 1 };
  m.fragmentShader = `uniform sampler2D tDiffuse;uniform float luminosityThreshold,emitGain;varying vec2 vUv;void main(){vec4 texel=texture2D(tDiffuse,vUv);${bloomPass}}`; m.needsUpdate = true;
}
const wgBloomPass = g => TX.Fn(([t, th]) => { const T = TX, x = T.vec4(t).toVar(), v = T.luminance(x.rgb).toVar(); return T.vec4(x.rgb.mul(T.min(1, T.max(x.a.sub(1), 0).div(T.max(v, .02)))).mul(g), 1); });
let bloomIn = 0; // under a roof most surfaces give light only to stand in for the lamps of the room, so far less of it spreads
function bloomRoom() { const t = mirrorIndoors() ? 1 : 0; if (Math.abs(t - bloomIn) < .004) return; bloomIn += (t - bloomIn) * .08; bloomHour(); }
function bloomHour() { // strength of the blur, how bright a mirrored or sunlit spot must be, and how much of the emitted light spreads
  const k = BLOOMS[FXS.bloom], s = .045 + .25 * night; bloom.strength = s * k; bloom.threshold = 1.85 - .25 * night; bloom.emitGain.value = (.14 + .24 * night) * (1 - .78 * bloomIn) / s;
}
function effectsMenu(live) {
  hdriMenu(live);
  live('Calm edges', Object.keys(CALMS), FXS.calm, v => { FXS.calm = v; saveEnv(); });
  live('Traffic', ['Off', 'Light', 'Normal', 'Dense'], [envQuery.get('traffic'), envSaved.traffic].find(k => ['Off', 'Light', 'Normal', 'Dense'].includes(k)) || (presetName === 'Low' ? 'Light' : 'Normal'), v => { FXS.traffic = v; TRF.first = true; saveEnv(); });
  live('Street surface', Object.keys(STREET), FXS.street, v => { FXS.street = v; saveEnv(); });
  live('Colour grading', Object.keys(LOOKS), FXS.look, v => { FXS.look = v; saveEnv(); });
  live('Bloom', Object.keys(BLOOMS), FXS.bloom, v => { FXS.bloom = v; bloomHour(); saveEnv(); });
}
