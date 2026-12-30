// ---------- BLC, the business leaders centre (K. Donelaicio g. 62 / V. Putvinskio g. 53): levels, floors, collisions, ground ----------
// Frame of the War Museum (karo.js): u east, v south, heights over KLEV(). Outline from OSM: the glass cube 67.9..137.9 x -76.6..-43.1 and
// the grey wing on V. Putvinskio g. 76.3..133.6 x -84.3..-76.6; the car deck and the sloping road beside the museum lie to the west.
const BL = { L: [-1.95, 2.2, 6.1, 9.7, 13.3, 16.9], top: 17.35, u0: 67.9, u1: 137.9, v0: -76.6, v1: -43.1, w0: 76.3, w1: 133.6, wn: -84.3, walls: [], things: [], cars: [],
  A: [103, 120.5, -67, -53.5], B: [80, 97, -63.5, -57.5], st: [99.4, 120.4], in: [104.2, 107, -84.3, -78.7], deck: 2.2, lot: -1.95 }; // A, B: the two courts; st: west edges of the stairs; in: steps from the street
const BL_NP = [[44, 4.9], [48, 4.45], [52, 3.6], [56, 3.32], [60, 2.85], [64, 2.32], [68, 1.75], [72, 1.33], [76, .92], [80, .53], [84, .24], [88, -.04], [92, -.32], [96, -.59], [100, -.83], [104, -1.02], [108, -1.22], [112, -1.42], [116, -1.62], [120, -1.82], [124, -1.94], [128, -1.95], [150, -1.95]];
const blNP = u => stLerp(BL_NP, u), blSm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; // pavement along the street
const blR = v => v < -86 ? 3.42 - .06 * (v + 91.5) - .0 : v < -48 ? 3.09 - 4.04 * (.8 * (v + 86) / 38 + .2 * blSm(-86, -48, v)) : -.95; // the sloping road, on its axis
const blApron = u => -.95 - 1 * blSm(54.5, 62, u), blRoad = (u, v) => { const r = blR(v) + (v < -86 ? (blNP(u) - blNP(53.6)) * (-86 - v) / 5.5 : 0); return r + (blApron(u) + .95) * blSm(-56, -49, v); };
const BL_YW = [[-91.5, 5.25], [-82, 4], [-74, 2.2], [-67, .55], [-62, .02], [-47, .02], [-43, -.95]], blYard = (u, v) => { const a = stLerp(BL_YW, v), t = blSm(39, 49.5, u); return a + (Math.max(blRoad(50.4, v) + .1, -.95) - a) * t; }; // the paved yard between the museum and the road
const blDrive = (u, v) => { const n = blNP(u); return n + (BL.deck - n) * blSm(-91, -85.2, v); };
const blIn = (r, u, v, m = 0) => u > r[0] - m && u < r[1] + m && v > r[2] - m && v < r[3] + m;
const blUV = (x, z) => x < 1680 || x > 1815 || z < -395 || z > -320 ? null : kmLocal(x, z);
function blStair(s, u, v, see) { // two flights with a landing halfway; s: west edge
  if (u < s || u > s + 3.2 || v < -76.4 || v > -71.2) return false; for (let k = 0; k < 4; k++) { const a = BL.L[k], h = (BL.L[k + 1] - a) / 2, n = 12; if (v < -74.6) see(a + h); else if (u < s + 1.6) see(a + h * Math.ceil(clamp((-71.2 - v) / 3.4, 0, 1) * n) / n); else see(a + h + h * Math.ceil(clamp((v + 74.6) / 3.4, 0, 1) * n) / n); } return true;
}
function blFloor(x, z) {
  const l = blUV(x, z); if (!l) return -1e9; const [u, v] = l; if (u < 37 || u > 138 || v < -91.5 || v > -43) return -1e9;
  const y = player.feet - KLEV(), lim = y + .62; let best = -1e9, low = 1e9; const see = q => { if (q <= lim && q > best) best = q; if (q < low) low = q; }, L = BL.L;
  if (u < 50) see(blYard(u, v)); else if (u < 57.3) see(blRoad(u, v)); else if (v > -50.5 && u < 62) see(blApron(u)); else if (v > -50.5 && u < BL.u0) see(L[0]);
  if (u >= 57.3 && u < BL.u0 && v > BL.v0 && v <= -50.5) see(BL.lot);
  if (u >= 57.3 && u < 75.9 && v > -85 && v < -55.3) see(BL.deck);
  if (v <= -84.3 || v <= -85 + .7 && u < 76.3) { if (u >= 57.3 && u < 68.5) see(blDrive(u, v)); else if (u >= 68.5) { if (v < -85 || u > 76.3) see(blNP(u)); } }
  if (u > BL.w1 && v > BL.wn && v < BL.v0) see(blNP(u));
  if (blIn(BL.in, u, v)) see(blNP(105.6) + (L[1] - blNP(105.6)) * Math.ceil(clamp((v + 84.3) / 5.6, 0, 1) * 20) / 20);
  if (u >= BL.u0 && v >= BL.v0) { const s = blStair(BL.st[0], u, v, see) || blStair(BL.st[1], u, v, see); see(L[0]); if (!s) for (let k = 1; k < 5; k++) if (!blIn(BL.A, u, v) && !(k > 1 && blIn(BL.B, u, v)) && !(k === 1 && u < 75.9 && v < -55.5)) see(L[k]); }
  if (u >= BL.w0 && u <= BL.w1 && v >= BL.wn && v < BL.v0) for (let k = 1; k < 5; k++) if (k > 1 || !blIn(BL.in, u, v)) see(L[k]);
  if (best < -1e8) { if (low > 1e8 || low > y + 3) return -1e9; best = low; } return KLEV() + best;
}
function blBlocked(x, z, r) {
  const l = blUV(x, z); if (!l) return false; const [u, v] = l; if (u < 48 || u > 163 || v < -93 || v > -30) return false; if (r !== .32) return u > 50 && u < 138.2 && v < -43 && v > -91;
  const y = player.feet - KLEV(), lo = y + .4, hi = y + 1.6, R = r * .8;
  for (const [a, b, c, d, y0, y1, t] of BL.walls) { if (hi < y0 || lo > y1) continue; const dx = c - a, dz = d - b, q = dx * dx + dz * dz || 1, k = clamp(((u - a) * dx + (v - b) * dz) / q, 0, 1); if (Math.hypot(u - a - dx * k, v - b - dz * k) < R + t) return true; }
  for (const L of [BL.things, BL.cars]) for (const [a, b, q, y0, y1] of L) if (hi > y0 && lo < y1 && Math.hypot(u - a, v - b) < R + q) return true; return false;
}
function blGrade(x, z, h) { // the ground under the paving, the decks and the floors
  const l = blUV(x, z); if (!l) return h; const [u, v] = l, K = KLEV(); if (u < 28 || u > 139 || v < -91.5 || v > -43.2) return h;
  if (u < 53) { if (u >= 50) return K + blRoad(u, v) - .2; const y = K + blYard(Math.max(37, u), v) - .03 - .36 * blSm(36.5, 40, u); return u > 37 ? y : y + (h - y) * blSm(37, 28, u); }
  const deep = K - 2.52, s = K + (u < 68.5 && u > 57 && v < -85 ? Math.min(blNP(u), blDrive(u, v)) : blNP(u)) - .16; if (v < -77) return s + (deep - s) * clamp((v + 84.3) / 6, 0, 1); return u > 138 && v > -88 ? Math.min(h, K - 2.3) : deep;
}
const blZone = (x, z, m = 0) => { const l = blUV(x, z); return !!l && l[0] > 50 - m && l[0] < 138 + m && l[1] > -91.4 - m && l[1] < -43 + m * .2; };
const blPaveSkip = (x, z) => { const l = blUV(x, z); return !!l && l[0] > 37 && l[0] < 138.3 && l[1] > -91.7 && l[1] < -43; }, blRoadSkip = (x, z) => blZone(x, z, 0), blTreeSkip = (x, z) => blZone(x, z, 1.5);
function blLawnCut(g) { if (!(KM.x > G.x0 - 300 && KM.x < G.x1 + 300 && KM.z > G.z0 - 300 && KM.z < G.z1 + 300)) return; g.fillStyle = '#000'; g.beginPath(); for (const [u, v] of [[49.6, -92], [139, -92], [139, -42.6], [49.6, -42.6]]) g.lineTo(...kmWorld(u, v)); g.closePath(); g.fill(); }
const blMamma = (u, v) => u > 124.1 && u < 137.9 && v > -76.6 && v < -52 || u > 137.9 && u < 156 && v > -78 && v < -42;
const blName = (x, z) => { const l = blUV(x, z); if (!l) return ''; const [u, v] = l, y = player.feet - KLEV(); if (blMamma(u, v) && y < 1) return '„MAMMA | Kitchen Stories“ – BLC centras'; if (u > 57.3 && u < 98.6 && v > -76.6 && v < -57 && y < 1 && !(u > 67.9 && v > -58.4)) return 'BLC požeminis parkingas'; if (u > 50 && u < 57.3 && v < -46) return 'Nuovaža prie Karo muziejaus'; if (u > 57.3 && u < 75.9 && v < -55 && v > -91 && y < 5) return 'BLC automobilių aikštelė'; return u > 67.9 && u < 138 && v > -84.3 && v < -43.1 ? 'BLC verslo centras' + (y > 1 ? ' – ' + (BL.L.findIndex((q, i) => y < BL.L[i + 1] - .8) + 1) + ' aukštas' : '') : ''; };
function placeBlc() { if (!(KM.x >= G.x0 && KM.x < G.x1 && KM.z >= G.z0 && KM.z < G.z1)) return; if (!BL.group) { BL.group = new THREE.Group(); BL.group.name = 'BLC'; BL.group.position.set(KM.x, KLEV(), KM.z); BL.group.rotation.y = -KM.a; const [x, z] = kmWorld(103, -60); BL.group.userData.flagSite = { x, z }; BL.job = blSteps(BL.group); } TGT.add(BL.group); }
const blOn = (x, z) => { const l = blUV(x, z); return !!l && l[0] > 50 && l[0] < 138.7 && l[1] > -91.4 && l[1] < -42.3; }; // here only this file's walls count: the mapped outline and the cars know nothing of floors
function blCars() { // cars on the deck, under the cube and in the garage
  if (!(KM.x >= G.x0 && KM.x < G.x1 && KM.z >= G.z0 && KM.z < G.z1)) return; BL.cars = []; const put = (u, v, y, du, dv, set, c) => { for (const q of [-1.55, -.5, .5, 1.55]) BL.cars.push([u + du * q, v + dv * q, .92, y - .3, y + 1.4]); const [x, z] = kmWorld(u, v), [X, Z] = kmWorld(u + du, v + dv); parkedCar(x, KLEV() + y, z, X - x, Z - z, c, set); };
  for (const [i, v] of [-82.2, -79.4, -71, -68.2, -62.6, -59.8].entries()) if (i !== 3) put(60.5, v, BL.deck + .02, i % 3 ? -1 : 1, 0); for (const [i, v] of [-72.6, -65.8].entries()) put(72, v, BL.deck + .02, i === 1 ? -1 : 1, 0);
  for (const v of [-73.8, -65.4, -59.8]) put(60.8, v - .1, BL.lot + .02, 1, 0); for (const [i, u] of [71.2, 76.9, 79.6, 85.2, 88, 93.6].entries()) put(u, -61.2, BL.lot + .02, 0, i % 2 ? 1 : -1); for (const [i, u] of [74, 82.4, 85.2, 90.8, 96.2].entries()) put(u, -73.8, BL.lot + .02, 0, i % 2 ? -1 : 1);
}
function blLamps() { if (!(KM.x >= G.x0 && KM.x < G.x1 && KM.z >= G.z0 && KM.z < G.z1)) return; const gp = []; for (const [u, v, y] of [[127, -42.4, .8], [140, -50, .5], [140, -60, .5], [140, -70, .5], [105.6, -83, 4], [72, -70, 4.5], [72, -61, 4.5]]) { const [x, z] = kmWorld(u, v); CK.lamps.push(x, KLEV() + y - 4.6, z, 0); gp.push(x, KLEV() + y, z); } tnGlow(gp.filter((q, i) => Math.floor(i / 3) < 5)); }
function blWork(ms) { const t0 = performance.now(); while (BL.job && performance.now() - t0 < ms) { const q = performance.now(), n = jobStep(BL.job, 'BL.job').done, e = performance.now() - q; (BL.ms ||= []).push(Math.round(e)); if (n) { BL.job = null; BL.done = true; if (BL.pend) { const p = BL.pend; BL.pend = null; visitBlc(p); } } } }
function blAnimate(t) {
  if (BL.job && myTurn(BL.pend)) blWork(BL.pend ? 60 : 6); if (!BL.group || !BL.group.parent || !BL.inner) return; const [u, v] = kmLocal(player.x, player.z), d = Math.hypot(Math.max(0, Math.abs(u - 103) - 35), Math.max(0, Math.abs(v + 64) - 20)), on = BL.done && d < 95;
  BL.inner.visible = on; if (BL.far) BL.far.visible = !on; if (BL.yard) BL.yard.visible = d < 140;
}
const BL_SEE = { // from u, v, height of the feet, towards U, V, Y; the last number: flying height
  blc: [104, -14, -1.95, 106, -60, 5.5], 'blc-air': [150, -8, 0, 96, -66, 2, 34], 'blc-vakarai': [54, -45, -.95, 82, -64, 5.2], 'blc-putvinskio': [57, -93.5, 3, 92, -70, 5.6], 'blc-siaure': [139, -104, -1.6, 104, -80, 6], 'blc-aikstele': [66, -83, 2.2, 64, -58, 3], 'blc-slaitas': [53.6, -88, 3.2, 54.5, -50, .4], 'blc-parkingas': [64.6, -47, -1.95, 65.5, -66, -.4], 'blc-garazas': [71, -67.4, -1.95, 96, -66.4, -.5],
  'blc-foje': [102, -68.4, -1.95, 117.5, -52, .6], 'blc-atriumas': [101.4, -68.4, 9.7, 116, -54, 5], 'blc-galerija': [121.8, -55.6, 9.7, 107, -69.4, 9.6], 'blc-antras': [99.8, -56.8, 2.2, 80, -65, 3.6], 'blc-virsus': [98.4, -60.5, 9.7, 80, -60.5, 3.6], 'blc-biuras': [80, -52.8, 6.1, 108, -46, 7], 'blc-baras': [134.8, -69.2, -1.95, 127.4, -75, -.9], 'blc-terasa': [152.2, -44.5, -3.2, 139.5, -66, -.9], 'blc-terasa-stalai': [140, -44.6, -1.95, 146, -64, -1.4] };
function visitBlc(name) { if (!BL.done) BL.pend = name; const [u, v, h, U, V, Y, up] = BL_SEE[name] || BL_SEE.blc, [x, z] = kmWorld(u, v), [X, Z] = kmWorld(U, V); if (flying !== !!up) toggleFly(); const y0 = KLEV() + h + .15; player.feet = y0; travel(x, z); player.x = x; player.z = z; player.feet = up ? KLEV() + up : y0; if (!up) { player.feet = groundAt(x, z); player.ground = true; } player.vy = 0; player.yaw = Math.atan2(x - X, z - Z); player.pitch = Math.atan2(KLEV() + Y - player.feet - 1.7, Math.hypot(X - x, Z - z)); }
if (window.__W) window.__bl = BL;
