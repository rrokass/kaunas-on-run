// --- Vytautas the Great War Museum (K. Donelaičio g. 64) with the carillon tower and its arcade, the square with the
//     fountain, the garden with the Freedom monument, and the M. K. Čiurlionis National Art Museum behind, joined by a glass link.
// Footprints from OSM (museum + gallery way, tower way, the square and the garden). Local frame: u east along the
// main facade, v south (out of the facade), origin on the centre of the middle facade plane.
const KM = { x: 1656.5, z: -290.2, a: 0.04934 };
const KM_COS = Math.cos(KM.a), KM_SIN = Math.sin(KM.a);
const kmWorld = (u, v) => [KM.x + u * KM_COS - v * KM_SIN, KM.z + u * KM_SIN + v * KM_COS];
const kmLocal = (x, z) => { const dx = x - KM.x, dz = z - KM.z; return [dx * KM_COS + dz * KM_SIN, -dx * KM_SIN + dz * KM_COS]; };
let KLEV_ = null; const KLEV = () => KLEV_ ?? (KLEV_ = Hbase(KM.x, KM.z + 12));
// Level terraces (heights relative to KLEV) joined only by concrete flights of 1/6 m risers, never by slopes:
// the museum site, its east lawn and the upper garden terrace, the lower garden terrace, Vienybės aikštė (the square
// in front of the BLC cube and Donelaičio g. 60) and the top of the steps on V. Putvinskio g.
const KST = { h: 1 / 6, t: 0.4 };
const KRECT = [[-80, 37, -67, 30.5, 0], [37, 60, -43, 57, -1], [-94, 60, 30.5, 57, -1], [-94, 62.4, 57, 72, -2], [60, 166, -45, 77, -3.5], [138, 166, -84.4, -43, -3.5], [138, 158, -88, -84.4, -3.5], [138, 164, -96, -88, -2]];
// a flight: steps across a0..a1 (u for ax 'v', v for ax 'u'), its top edge at s on the other axis, descending along d,
// top level y, n steps; up / lo: depth of the concrete landing above / below (0: the square's own paving covers it)
const KFL = [
  { ax: 'v', a0: -80, a1: 39.4, s: 30.5, d: 1, y: 0, n: 6, up: 5, lo: 5 },     // museum square -> garden
  { ax: 'v', a0: -94, a1: 60, s: 58, d: 1, y: -1, n: 6, up: 5, lo: 5 },        // upper -> lower garden terrace
  { ax: 'u', a0: -43, a1: 30.5, s: 37, d: 1, y: 0, n: 6, up: 5, lo: 5, cheek: 1 },       // museum -> its east lawn
  { ax: 'u', a0: -43, a1: 59.2, s: 60, d: 1, y: -1, n: 15, up: 5, lo: 0, cheek: 1 },     // east lawn / garden -> Vienybės aikštė
  { ax: 'u', a0: 59.2, a1: 77, s: 62.4, d: 1, y: -2, n: 9, up: 5, lo: 0 },     // lower garden -> Vienybės aikštė
  { ax: 'v', a0: 138, a1: 158, s: -88, d: 1, y: -2, n: 3, up: 3.7, lo: 0, vb: 1 },  // V. Putvinskio g. -> the landing of the curved steps (vienybe.js)
  { ax: 'v', a0: 158, a1: 164, s: -88, d: 1, y: -2, n: 9, up: 3.7, lo: 0, vb: 1 }];  // V. Putvinskio g. -> the square along B1
const kFl = (f, u, v) => [f.ax === 'v' ? u : v, ((f.ax === 'v' ? v : u) - f.s) * f.d]; // [along, distance down the flight]
// level of the graded plane at a local point, or null outside the levelled site. Under a flight (from 1 m behind its top
// to 1 m past its foot) the ground sinks 0.5 m below the foot, so the 4 m terrain cells never poke through a tread.
function kLevel(u, v) {
  let sunk = null;
  for (const f of KFL) { const [a, x] = kFl(f, u, v); if (a >= f.a0 && a <= f.a1 && x > -1 && x <= f.n * KST.t + 1) { const y = f.y - f.n * KST.h - 0.5; sunk = sunk === null ? y : Math.min(sunk, y); } }
  if (sunk !== null) return sunk;
  for (const [u0, u1, v0, v1, y] of KRECT) if (u >= u0 && u <= u1 && v >= v0 && v <= v1) return y;
  return null;
}
const inKaro = (x, z, m = 0) => { if (x < 1540 || x > 1760 || z < -400 || z > -180) return false; const [u, v] = kmLocal(x, z); return u > -78 - m && u < 34 + m && v > -66 - m && v < 30 + m; };
const kTreeSkip = (x, z) => { if (x < 1540 || x > 1850 || z < -400 || z > -180) return false; const [u, v] = kmLocal(x, z); return u > -48 && u < 38 && v > -66 && v < 30.5 || KFL.some(f => { const [a, x] = kFl(f, u, v); return a > f.a0 - 0.6 && a < f.a1 + 0.6 && x > -f.up - 0.6 && x < f.n * KST.t + Math.max(f.lo, 1) + 0.6; }) || u > -78 && u <= -48 && v > -67 && v < -34 || [[0, 47, 7], [-22, 40, 5], [-14, 45, 3], [14, 40, 3.5]].some(([a, b, r]) => Math.hypot(u - a, v - b) < r); };
// the city's own paving would lie over the museum square's granite
const kPaveSkip = (x, z) => { if (x < 1540 || x > 1760 || z < -400 || z > -180) return false; const [u, v] = kmLocal(x, z); return u > -42 && u < 39.5 && v > 4 && v < 32.5; };
const inKaroGarden = (x, z) => { if (x < 1540 || x > 1760 || z < -400 || z > -180) return false; const [u, v] = kmLocal(x, z); return u > -94 && u < 67 && v > -70 && v < 70; };
// the site (museum, gallery, tower, square) is one level plane; the garden is two lower level terraces with concrete steps
function kGrade(x, z, h) {
  if (x < 1500 || x > 1860 || z < -440 || z > -140) return h;
  const [u, v] = kmLocal(x, z), l = kLevel(u, v); if (l !== null) return KLEV() + l;
  // outside: ease back to the natural ground from the nearest levelled rectangle
  let best = 1e9, lv = 0;
  for (const [u0, u1, v0, v1, y] of KRECT) { const d = Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - v, 0, v - v1)); if (d < best) { best = d; lv = y; } }
  const B = v < -67 ? 14 : v > 72 ? 7 : 8;
  if (best >= B) return h; const t = 1 - best / B, f = t * t * (3 - 2 * t); return h + (KLEV() + lv - h) * f;
}
// walkable raised pieces: the terrace along the facade and the stair landing
function kFloor(x, z) {
  if (x < 1530 || x > 1850 || z < -410 || z > -170) return -1e9; const [u, v] = kmLocal(x, z);
  if (Math.abs(u) < 33 && v > 3.1 && v < 7.2) return KLEV() + 0.45;
  const vf = vFan(u, v); if (vf !== null) return KLEV() + vf;
  for (const f of KFL) { const [a, x] = kFl(f, u, v); if (a < f.a0 || a > f.a1) continue; const L = f.n * KST.t;
    if (x > -f.up && x <= 0) return KLEV() + f.y + 0.05;
    if (x > 0 && x <= L) return KLEV() + f.y - KST.h * (Math.floor(x / KST.t) + 1) + 0.05;
    if (x > L && x <= L + 5) return KLEV() + f.y - f.n * KST.h + (f.lo ? 0.05 : 0.04); }
  return -1e9;
}
function kBlocked(x, z, r) {
  if (!inKaro(x, z, 6)) return false; const [u, v] = kmLocal(x, z);
  const box = (u0, u1, v0, v1) => u > u0 - r && u < u1 + r && v > v0 - r && v < v1 + r;
  if (box(-32.6, 32.6, -50.5, 3.1) || box(-7.6, 7.6, 0, 6.1) || Math.abs(u) < 13.6 && v > 2.6 - r && v < 6.1 + r) return true;
  if (Math.hypot(u, v + 48) < 11 + r && v < -46) return true;
  if (box(-76.1, -50.7, -64.7, -39.5) || box(-50.7, -32.6, -47.3, -39.5) || box(-64, -56, -39.5, -36.8)) return true;
  if (box(-46.2, -39.6, 19.3, 27.3) || box(-46.4, -42.9, -4.4, 19.3) || box(-46.4, -32.6, -4.4, -2.4)) return true;
  if (Math.hypot(u, v - 19) < 3.8 + r) return true;
  for (const [mu, mv, mr] of [[0, 47, 2.9], [-22, 40, 2.2], [-14, 45, 0.7], [14, 40, 1.2], [-3.5, 8.6, 0.9], [3.5, 8.6, 0.9]]) if (Math.hypot(u - mu, v - mv) < mr + r) return true;
  return false;
}
function kLawnCut(g) { // no grass blades through the square, the terrace or the monuments
  if (!(KM.x > G.x0 - 150 && KM.x < G.x1 + 150 && KM.z > G.z0 - 150 && KM.z < G.z1 + 150)) return;
  g.fillStyle = '#000';
  for (const f of KFL) { const L = f.n * KST.t, p0 = f.s - f.d * f.up, p1 = f.s + f.d * (L + Math.max(f.lo, 1)), q0 = Math.min(p0, p1) - 0.3, q1 = Math.max(p0, p1) + 0.3;
    const r = f.ax === 'v' ? [[f.a0, q0], [f.a1, q0], [f.a1, q1], [f.a0, q1]] : [[q0, f.a0], [q1, f.a0], [q1, f.a1], [q0, f.a1]]; g.beginPath(); for (const [u, v] of r) g.lineTo(...kmWorld(u, v)); g.closePath(); g.fill(); }
  for (const q of [[-47, 38, -66, 30], [-3.6, 3.6, 43.5, 50.5], [-25, -19, 37, 43], [-15, -13, 44, 46], [12.6, 15.4, 38.6, 41.4]]) { g.beginPath(); for (const [u, v] of [[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]]) g.lineTo(...kmWorld(u, v)); g.closePath(); g.fill(); }
}
let kmGroup = null;
function placeKaro() { if (KM.x >= G.x0 && KM.x < G.x1 && KM.z >= G.z0 && KM.z < G.z1) { if (!kmGroup) kmGroup = buildKaro(); TGT.add(kmGroup); } }
function kStreet(x, z) { if (vRoadSkip(x, z)) return 'Vienybės aikštė'; if (!inKaroGarden(x, z)) return ''; const [u, v] = kmLocal(x, z); return u < -50 && v < -30 ? 'M. K. Čiurlionio dailės muziejus' : v > 30 ? 'Karo muziejaus sodelis' : 'Vytauto Didžiojo karo muziejus'; }
function visitKaro(target) {
  const air = target === 'karo-air', tower = target === 'karo-tower', gal = target === 'ciurlionis';
  if (flying !== air) toggleFly();
  const [u, v, tu, tv] = air ? [62, 95, -8, -20] : tower ? [-10, 52, -42, 16] : gal ? [-40, -22, -64, -45] : [0, 40, 0, 4];
  const [x, z] = kmWorld(u, v), [tx, tz] = kmWorld(tu, tv);
  travel(x, z); player.feet = air ? KLEV() + 48 : groundAt(x, z); player.ground = !air;
  player.yaw = Math.atan2(x - tx, z - tz); player.pitch = air ? -0.42 : tower ? 0.22 : gal ? 0.12 : 0.16;
}

// ---------- textures ----------
function kTex() {
  const T2 = {};
  { // render: soft cement grain, slightly mottled
    const c = cv(256), g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const s = 0.75 + 0.25 * ih(i, 3, 7); g.fillStyle = `rgba(${s > .9 ? 255 : 120},${s > .9 ? 255 : 118},${s > .9 ? 250 : 112},${0.05 + 0.06 * ih(i, 9, 2)})`; g.fillRect(ih(i, 1, 1) * 256, ih(i, 2, 2) * 256, 1 + 3 * ih(i, 4, 4), 1 + 3 * ih(i, 5, 5)); }
    T2.render = tex(c, true);
  }
  { // dark granite cladding of the Čiurlionis gallery: 1.2 x 0.9 m slabs
    const c = cv(512), g = c.getContext('2d');
    for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { const k = ih(i, j, 11), l = 58 + 22 * k; g.fillStyle = `rgb(${l},${l + 2},${l + 3})`; g.fillRect(i * 85.33, j * 64, 85.33, 64);
      for (let s = 0; s < 70; s++) { const q = ih(i * 70 + s, j, 13); g.fillStyle = `rgba(${q > .5 ? 150 : 25},${q > .5 ? 152 : 27},${q > .5 ? 155 : 30},.22)`; g.fillRect(i * 85.33 + ih(s, i, j) * 85, j * 64 + ih(j, s, i) * 64, 2 + 5 * q, 2 + 3 * q); } }
    g.strokeStyle = '#2a2c2e'; g.lineWidth = 2; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * 85.33, 0); g.lineTo(i * 85.33, 512); g.stroke(); } for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(0, j * 64); g.lineTo(512, j * 64); g.stroke(); }
    T2.granite = tex(c, true);
  }
  { // pink granite of the entrance stair
    const c = cv(256), g = c.getContext('2d'); g.fillStyle = '#a77a6c'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { const q = ih(i, 7, 3); g.fillStyle = q < .3 ? 'rgba(60,40,38,.45)' : q < .55 ? 'rgba(220,200,190,.35)' : 'rgba(150,90,80,.35)'; g.fillRect(ih(i, 1, 9) * 256, ih(i, 2, 9) * 256, 1 + 2 * ih(i, 3, 9), 1 + 2 * ih(i, 4, 9)); }
    T2.pink = tex(c, true);
  }
  { // square paving: light granite slabs in a 6 m grid of pink bands
    const c = cv(1024), g = c.getContext('2d'), S = 1024 / 6;
    g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) { const k = ih(i, j, 21); g.fillStyle = `rgb(${172 + 22 * k},${169 + 22 * k},${162 + 20 * k})`; g.fillRect(i * S + 2, j * S / 2 + 2, S - 4, S / 2 - 4); }
    g.fillStyle = '#a98f86'; g.fillRect(0, 0, 1024, 0.6 * S); g.fillRect(0, 0, 0.6 * S, 1024);
    g.fillStyle = 'rgba(80,70,60,.5)'; for (let i = 0; i < 3; i++) g.fillRect(0, (0.2 * i) * S, 1024, 2);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${ih(i, 1, 4) > .5 ? 255 : 40},${ih(i, 1, 4) > .5 ? 255 : 40},${ih(i, 1, 4) > .5 ? 255 : 40},.08)`; g.fillRect(ih(i, 2, 4) * 1024, ih(i, 3, 4) * 1024, 2, 2); }
    T2.paving = tex(c, true);
  }
  { // art-deco window grilles of the ground floor (alpha-tested)
    const c = cv(128, 256), g = c.getContext('2d'); g.clearRect(0, 0, 128, 256); g.strokeStyle = '#1e1f21'; g.lineWidth = 5;
    g.strokeRect(3, 3, 122, 250); for (const y of [64, 128, 192]) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.stroke(); g.lineWidth = 3;
    for (let k = 0; k < 4; k++) { const y = k * 64; g.beginPath(); g.moveTo(64, y + 4); g.lineTo(120, y + 32); g.lineTo(64, y + 60); g.lineTo(8, y + 32); g.closePath(); g.stroke(); g.beginPath(); g.arc(64, y + 32, 9, 0, 7); g.stroke(); }
    T2.grille = tex(c, true, false);
  }
  { // the iron gate under the stair: bars with lily scrolls
    const c = cv(512, 128), g = c.getContext('2d'); g.clearRect(0, 0, 512, 128); g.strokeStyle = '#1c1c1d'; g.lineWidth = 4;
    for (let x = 8; x < 512; x += 22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
    g.lineWidth = 6; for (const y of [6, 70, 122]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.lineWidth = 2.5; for (let x = 19; x < 512; x += 44) { g.beginPath(); g.arc(x, 45, 9, Math.PI * .1, Math.PI * 1.6); g.stroke(); g.beginPath(); g.arc(x + 22, 100, 9, Math.PI * 1.1, Math.PI * 2.6); g.stroke(); }
    T2.gate = tex(c, true, false);
  }
  { // inscription over the entrance
    const c = cv(1536, 96), g = c.getContext('2d'); g.fillStyle = '#d9d4ca'; g.fillRect(0, 0, 1536, 96);
    g.fillStyle = '#3a3a3a'; g.font = '600 50px "Barlow Condensed", Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('VYTAUTO DIDŽIOJO', 400, 50); g.fillText('KARO MUZIEJUS', 1136, 50);
    T2.sign = tex(c, true, false);
  }
  { // clock face
    const c = cv(256), g = c.getContext('2d'); g.fillStyle = '#ece8de'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.strokeStyle = '#2b2b2b'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); g.lineTo(128 + Math.sin(a) * 84, 128 - Math.cos(a) * 84); g.stroke(); }
    g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 - 30); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 10, 128 - 90); g.stroke();
    T2.clock = tex(c, true, false);
  }
  { // skylight glazing: bars on a pale blue glass
    const c = cv(256), g = c.getContext('2d'); g.fillStyle = 'rgba(178,204,216,0.42)'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(70,78,84,1)'; for (let i = 0; i <= 8; i++) { g.fillRect(i * 32 - 2, 0, 4, 256); } for (let i = 0; i <= 2; i++) g.fillRect(0, i * 128 - 3, 256, 6);
    T2.sky = tex(c, true);
  }
  { // relief plaques / dark bronze
    const c = cv(128), g = c.getContext('2d'); g.fillStyle = '#3b3128'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { const q = ih(i, 5, 6); g.fillStyle = q > .6 ? 'rgba(120,140,110,.25)' : 'rgba(20,15,10,.3)'; g.fillRect(ih(i, 1, 6) * 128, ih(i, 2, 6) * 128, 2 + 4 * q, 2 + 4 * q); }
    T2.bronze = tex(c, true);
  }
  return T2;
}
// UVs in metres, picked by the face normal (u along the face, v up; horizontal faces use the plan)
function kUV(geo, s = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal; let uv = geo.attributes.uv;
  if (!uv) { uv = new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2); geo.setAttribute('uv', uv); }
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny > nx && ny > nz) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); else uv.setXY(i, (nx > nz ? p.getZ(i) : p.getX(i)) / s, p.getY(i) / s); }
  uv.needsUpdate = true; return geo;
}

function buildKaro() {
  const grp = new THREE.Group(), T2 = kTex(), part0 = castleParts(grp); let kOff = 0;
  const part = Object.assign((m, g) => part0(m, kOff ? g.translate(0, kOff, 0) : g), { finish: () => part0.finish() });
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
  const render = M({ color: 0xd9d4c9, map: T2.render, normalMap: T.groundN, normalScale: new THREE.Vector2(0.18, 0.18), emissive: 0x2b2722, emissiveIntensity: 0.04 + 1.5 * night });
  const renderLt = M({ color: 0xe6e2d9, map: T2.render, emissive: 0x2b2722, emissiveIntensity: 0.04 + 1.5 * night });
  const renderDk = M({ color: 0xbdb7ac, map: T2.render, emissive: 0x2b2722, emissiveIntensity: 0.04 + 1.5 * night });
  const towerW = M({ color: 0xe9e5dc, map: T2.render, normalMap: T.groundN, normalScale: new THREE.Vector2(0.15, 0.15), emissive: 0x2b2722, emissiveIntensity: 0.04 + 1.5 * night });
  facadeMats.push(render, renderLt, renderDk, towerW);
  const plinth = M({ color: 0x7d7b77, roughness: 0.7, map: T2.pink }), pink = M({ color: 0xffffff, map: T2.pink, roughness: 0.55 }), redBase = M({ color: 0xa88070, map: T2.pink, roughness: 0.6 });
  const granite = M({ color: 0xffffff, map: T2.granite, roughness: 0.45, metalness: 0.08 });
  const paving = M({ map: T2.paving, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const metal = M({ color: 0x9ca5aa, roughness: 0.42, metalness: 0.55 }), frame = M({ color: 0x3f4447, roughness: 0.5, metalness: 0.4 });
  const iron = M({ color: 0x1f2022, roughness: 0.5, metalness: 0.6 }), bronze = M({ color: 0x8a8070, map: T2.bronze, roughness: 0.42, metalness: 0.62 });
  const monu = M({ color: 0xcfc2b6, roughness: 0.72, map: T2.render }), monuDk = M({ color: 0xa39586, roughness: 0.75, map: T2.render }), stone = M({ color: 0xb8b3a8, roughness: 0.8, map: T2.render }), stoneDS = M({ color: 0xb8b3a8, roughness: 0.8, map: T2.render, side: THREE.DoubleSide }), boulder = M({ color: 0x8d8577, roughness: 0.92, flatShading: true });
  const glass = glassInterior(M({ color: 0x2c3a44, roughness: 0.12, metalness: 0.25, emissive: 0x6a4220, emissiveIntensity: 0.04 + night }), { w: 6, d: 9 });
  facadeMats.push(glass);
  const portGlass = glassInterior(M({ color: 0x3b5866, roughness: 0.1, metalness: 0.3, emissive: 0x6a4220, emissiveIntensity: 0.04 + night }), { hall: true, d: 16 });
  facadeMats.push(portGlass);
  const grilleM = M({ map: T2.grille, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  const gateM = M({ map: T2.gate, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.5 });
  const dark = M({ color: 0x15171a, roughness: 0.9 });
  const skyM = new THREE.MeshStandardMaterial({ map: T2.sky, transparent: true, depthWrite: false, roughness: 0.08, metalness: 0.5, side: THREE.DoubleSide });
  const clearG = new THREE.MeshStandardMaterial({ color: 0x9fb8bd, roughnessMap:paneFinish(false).roughnessMap, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide });
  const greenG = new THREE.MeshStandardMaterial({ color: 0x4d8a77, roughnessMap:paneFinish(false).roughnessMap, transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.06, metalness: 0.35, side: THREE.DoubleSide });
  const warm = M({ color: 0xe8d27a, roughness: 0.8, emissive: 0xffd77a, emissiveIntensity: 0.15 + 1.2 * night }); (window.__glow = window.__glow || []).push(warm);
  const lightPanel = M({ color: 0xffffff, emissive: 0xfff1d0, emissiveIntensity: 0.6 });
  const water = new THREE.MeshStandardMaterial({ color: 0x24363a, roughness: 0.04, metalness: 0.5, envMapIntensity: 1.2 });
  const spray = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.2 });
  const signM = M({ map: T2.sign, roughness: 0.8 }), clockM = M({ map: T2.clock, roughness: 0.6 });
  const flame = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9 });

  const add = (m, g, s = 1) => part(m, kUV(g, s));
  const box = (m, x0, x1, y0, y1, z0, z1, s) => add(m, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), s);
  const tri = (m, a, b, c) => { const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])); if (n.lengthSq() < 1e-8) return; if (n.y < 0) [b, c] = [c, b];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); add(m, g); };
  const quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };
  // a facade plane at depth z (facing +z when f=1, -z when f=-1) or x (side = 'x'); windows placed along it
  // wing: a plaster block with plinth, string courses and a cornice
  const block = (x0, x1, z0, z1, h, cornice = 0.35) => {
    box(render, x0, x1, -1.5, h, z0, z1, 4);
    box(plinth, x0 - 0.06, x1 + 0.06, -0.5, 0.6, z0 - 0.06, z1 + 0.06, 2);
    box(renderLt, x0 - cornice, x1 + cornice, h - 0.12, h + 0.22, z0 - cornice, z1 + cornice, 4);
    for (const y of [2.85, 6.35]) box(renderLt, x0 - 0.12, x1 + 0.12, y, y + 0.22, z0 - 0.12, z1 + 0.12, 4);
  };
  // windows along a face: dir 'z+' etc; centres list; rows [[y0,y1,kind]]
  const winsZ = (zf, f, cs, w, rows) => { for (const c of cs) for (const [y0, y1, kind] of rows) {
    const z = zf + f * 0.02, g = new THREE.PlaneGeometry(w, y1 - y0); if (f < 0) g.rotateY(Math.PI); g.translate(c, (y0 + y1) / 2, z); part(glass, g.index ? g.toNonIndexed() : g);
    if (kind === 'g') { const gg = new THREE.PlaneGeometry(w, y1 - y0); if (f < 0) gg.rotateY(Math.PI); part(grilleM, gg.translate(c, (y0 + y1) / 2, z + f * 0.03).toNonIndexed()); }
    // reveals: the window sits behind piers and a sill
    box(renderDk, c - w / 2 - 0.16, c - w / 2, y0 - 0.1, y1 + 0.1, Math.min(zf, zf + f * 0.2), Math.max(zf, zf + f * 0.2), 4);
    box(renderDk, c + w / 2, c + w / 2 + 0.16, y0 - 0.1, y1 + 0.1, Math.min(zf, zf + f * 0.2), Math.max(zf, zf + f * 0.2), 4);
    box(renderLt, c - w / 2 - 0.16, c + w / 2 + 0.16, y0 - 0.16, y0, Math.min(zf, zf + f * 0.26), Math.max(zf, zf + f * 0.26), 4);
    box(frame, c - 0.03, c + 0.03, y0, y1, Math.min(zf, zf + f * 0.05), Math.max(zf, zf + f * 0.05));
    if (kind !== 'g') box(frame, c - w / 2, c + w / 2, y0 + (y1 - y0) * 0.62, y0 + (y1 - y0) * 0.62 + 0.05, Math.min(zf, zf + f * 0.05), Math.max(zf, zf + f * 0.05));
  } };
  const winsX = (xf, f, cs, w, rows) => { for (const c of cs) for (const [y0, y1, kind] of rows) {
    const x = xf + f * 0.02, g = new THREE.PlaneGeometry(w, y1 - y0).rotateY(f * Math.PI / 2).translate(x, (y0 + y1) / 2, c); part(glass, g.toNonIndexed());
    if (kind === 'g') part(grilleM, new THREE.PlaneGeometry(w, y1 - y0).rotateY(f * Math.PI / 2).translate(x + f * 0.03, (y0 + y1) / 2, c).toNonIndexed());
    const a = Math.min(xf, xf + f * 0.2), b = Math.max(xf, xf + f * 0.2);
    box(renderDk, a, b, y0 - 0.1, y1 + 0.1, c - w / 2 - 0.16, c - w / 2, 4); box(renderDk, a, b, y0 - 0.1, y1 + 0.1, c + w / 2, c + w / 2 + 0.16, 4);
    box(renderLt, Math.min(xf, xf + f * 0.26), Math.max(xf, xf + f * 0.26), y0 - 0.16, y0, c - w / 2 - 0.16, c + w / 2 + 0.16, 4);
    box(frame, Math.min(xf, xf + f * 0.05), Math.max(xf, xf + f * 0.05), y0, y1, c - 0.03, c + 0.03);
  } };
  const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (n === 1 ? 0.5 : i / (n - 1)));
  const ROWS = [[0.95, 2.45, 'g'], [3.4, 5.95, 'w']];

  // ===== the War Museum =====
  block(-20.2, 20.2, -47, 0, 13);                                  // middle body
  for (const s of [-1, 1]) {
    const o = (a, b) => s < 0 ? [-b, -a] : [a, b];
    block(...o(20.2, 32.6), -10.6, 3.1, 16.5, 0.4);                // front pavilions
    block(...o(21.4, 31.4), -38.2, -10.6, 13);                     // side wings
    block(...o(19.6, 32.6), -50.5, -38.2, 16.5, 0.4);              // rear pavilions
    // front: middle wing windows, the recessed frieze panel above
    winsZ(0, 1, range(s * 9.1, s * 18.9, 6), 1.55, ROWS);
    box(renderLt, ...o(9.0, 19.2), 8.5, 10.8, -0.02, 0.06, 4);
    box(renderDk, ...o(8.9, 19.3), 8.42, 8.5, -0.02, 0.08, 4);
    // pavilion fronts: three windows per row, a blank attic
    winsZ(3.1, 1, range(s * 23.2, s * 29.6, 3), 1.7, ROWS);
    // pavilion sides: windows below, three tall slits above
    const xs = s * 32.6;
    winsX(xs, s, range(-8.6, 1.2, 4), 1.5, ROWS);
    winsX(xs, s, range(-46.6, -40.4, 3), 1.5, ROWS);
    for (const zc of [-6.5, -4.0, -1.5]) winsX(xs, s, [zc], 0.55, [[7.6, 14.6, 'w']]);
    for (const zc of [-48.0, -45.0, -42.0]) winsX(xs, s, [zc], 0.55, [[7.6, 14.6, 'w']]);
    // side wings
    winsX(s * 31.4, s, range(-36.4, -12.4, 9), 1.5, ROWS);
    // rear
    winsZ(-50.5, -1, range(s * 21.5, s * 30.6, 4), 1.5, ROWS);
    winsZ(-47, -1, range(s * 12, s * 18.6, 3), 1.5, ROWS);
    // pavilion roofs: low hips of standing-seam metal
    for (const [z0, z1, x0, x1] of [[-10.6, 3.1, 20.2, 32.6], [-50.5, -38.2, 19.6, 32.6]]) {
      const [a, b] = o(x0, x1), y = 16.72, cx = (a + b) / 2, cz = (z0 + z1) / 2, r = 1.5;
      const A = [a - 0.3, y, z0 - 0.3], B = [b + 0.3, y, z0 - 0.3], C = [b + 0.3, y, z1 + 0.3], D = [a - 0.3, y, z1 + 0.3], P = [cx - 0.01, y + r, cz - 2], Q = [cx + 0.01, y + r, cz + 2];
      quad(metal, D, C, Q, Q); quad(metal, B, A, P, P); quad(metal, C, B, P, Q); quad(metal, A, D, Q, P);
    }
    // side-wing roof: a low ridge with a glazed lantern along it
    { const [a, b] = o(21.4, 31.4), y = 13.22, cx = (a + b) / 2;
      quad(metal, [a - 0.35, y, -10.6], [a - 0.35, y, -38.2], [cx, y + 1.4, -38.2], [cx, y + 1.4, -10.6]);
      quad(metal, [cx, y + 1.4, -10.6], [cx, y + 1.4, -38.2], [b + 0.35, y, -38.2], [b + 0.35, y, -10.6]);
      for (const [z0, z1] of [[-36.4, -24.8], [-23.6, -12.2]]) { const w = 1.6, h = 1.5, yb = y + 1.4;
        const lantern = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([cx - w, yb, z0, cx - w, yb, z1, cx, yb + h, z1, cx - w, yb, z0, cx, yb + h, z1, cx, yb + h, z0, cx, yb + h, z0, cx, yb + h, z1, cx + w, yb, z1, cx, yb + h, z0, cx + w, yb, z1, cx + w, yb, z0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 3, 0, 3, 1, 0, 0, 3, 1, 0, 1, 0, 1, 3, 1, 3, 0, 0, 1, 3, 0, 0, 0], 2));
        lantern.computeVertexNormals();
        part(skyM, lantern);
        box(frame, cx - w - 0.05, cx + w + 0.05, yb - 0.05, yb + 0.08, z0, z1); } }
  }
  // middle roof: a flat metal deck with glass pyramids
  box(metal, -20.4, 20.4, 13.0, 13.25, -47.2, 0.2);
  const pyramid = (cx, cz, w, d, h) => {
    const y = 13.25, A = [cx - w / 2, y + 0.5, cz - d / 2], B = [cx + w / 2, y + 0.5, cz - d / 2], C = [cx + w / 2, y + 0.5, cz + d / 2], Dd = [cx - w / 2, y + 0.5, cz + d / 2], P = [cx, y + 0.5 + h, cz];
    box(metal, cx - w / 2 - 0.3, cx + w / 2 + 0.3, y, y + 0.5, cz - d / 2 - 0.3, cz + d / 2 + 0.3);
    for (const [a, b] of [[Dd, C], [C, B], [B, A], [A, Dd]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...P], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w / 4, 0, w / 8, 1], 2)); g.computeVertexNormals(); part(skyM, g);
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; for (const [p, q] of [[a, P], [m, P]]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), c = new THREE.CylinderGeometry(0.05, 0.05, L, 5); const dir = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); part(frame, kUV(c.toNonIndexed())); } }
  };
  pyramid(-10.3, -29.5, 11, 11, 3.4); pyramid(10.3, -29.5, 11, 11, 3.4);
  pyramid(-11.6, -14.5, 8.5, 7.5, 3.0); pyramid(0, -15.5, 7.5, 9, 3.6); pyramid(11.6, -14.5, 8.5, 7.5, 3.0);
  pyramid(0, -30, 4.6, 5, 2.2);
  for (const [x, z] of [[-6, -40], [6, -40], [-15, -40], [15, -40]]) box(renderLt, x - 0.9, x + 0.9, 13.25, 14.6, z - 0.9, z + 0.9);
  // the rotunda at the back: a half drum with a crown of merlons and a low metal dome
  { const R = 11, cz = -47, h = 15.2;
    const drum = new THREE.CylinderGeometry(R, R, h + 1.5, 40, 1, true, Math.PI / 2, Math.PI).translate(0, h / 2 - 0.75, cz); add(render, drum, 4);
    const Rs = (R * R + 6.25) / 5, th = Math.asin(R / Rs), dome = new THREE.SphereGeometry(Rs, 40, 8, Math.PI, Math.PI, 0, th).translate(0, h - Rs * Math.cos(th) + 0.2, cz); add(metal, dome);
    box(render, -R, R, 12.9, h, cz - 0.2, cz + 0.2, 4);
    add(renderLt, new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.35, 40, 1, false, Math.PI / 2, Math.PI).translate(0, h, cz), 4);
    add(plinth, new THREE.CylinderGeometry(R + 0.06, R + 0.06, 1.1, 40, 1, true, Math.PI / 2, Math.PI).translate(0, 0.05, cz), 2);
    for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + Math.PI * i / 16; if (i % 2) continue; const x = Math.sin(a) * (R - 0.1), z = cz + Math.cos(a) * (R - 0.1);
      add(renderLt, new THREE.BoxGeometry(1.1, 1.6, 0.9).rotateY(a).translate(x, h + 0.95, z), 4); add(metal, new THREE.BoxGeometry(1.25, 0.12, 1.05).rotateY(a).translate(x, h + 1.8, z)); }
    for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + Math.PI * (i + 1) / 8, x = Math.sin(a) * R, z = cz + Math.cos(a) * R, gw = new THREE.PlaneGeometry(1.2, 2.5).rotateY(a).translate(x * 1.002, 4.6, cz + (z - cz) * 1.002); part(glass, gw.toNonIndexed()); }
  }
  // the central portico: six pilasters, five tall glazed bays, a stepped attic and the flag
  box(render, -7.6, 7.6, -1.5, 18, -2, 2.6, 4); box(plinth, -7.66, 7.66, -0.5, 0.6, -2, 2.66, 2);
  box(renderLt, -7.9, 7.9, 17.8, 18.3, -2.2, 2.9, 4);
  box(render, -6.8, 6.8, 18.3, 19.1, -1.5, 2.3, 4); box(renderLt, -7.0, 7.0, 19.1, 19.3, -1.7, 2.5, 4);
  box(render, -4.8, 4.8, 19.3, 19.9, -1.2, 1.9, 4); box(render, -2.6, 2.6, 19.9, 20.5, -1.0, 1.5, 4); box(renderLt, -2.8, 2.8, 20.5, 20.7, -1.2, 1.7, 4);
  for (const x of [-7.15, -4.3, -1.43, 1.43, 4.3, 7.15]) box(renderLt, x - 0.45, x + 0.45, 6.9, 17.8, 2.6, 3.25, 4);
  for (const x of [-5.72, -2.86, 0, 2.86, 5.72]) {
    part(portGlass, new THREE.PlaneGeometry(1.5, 9.4).translate(x, 12.2, 2.63).toNonIndexed());
    for (let y = 7.5; y <= 16.95; y += 0.62) box(frame, x - 0.75, x + 0.75, y, y + 0.05, 2.6, 2.68);
    box(frame, x - 0.03, x + 0.03, 7.5, 16.9, 2.6, 2.68);
  }
  part(signM, new THREE.PlaneGeometry(14.6, 0.75).translate(0, 6.42, 2.64).toNonIndexed());
  box(renderLt, -7.7, 7.7, 6.0, 6.08, 2.6, 2.78, 4); box(renderLt, -7.7, 7.7, 6.8, 6.9, 2.6, 2.78, 4);
  // the door on the landing with lattice side lights
  box(dark, -1.35, 1.35, 3.0, 5.75, 2.55, 2.62); part(portGlass, new THREE.PlaneGeometry(2.3, 2.5).translate(0, 4.35, 2.64).toNonIndexed());
  box(bronze, -0.04, 0.04, 3.0, 5.6, 2.6, 2.7); box(bronze, -1.35, 1.35, 5.55, 5.75, 2.6, 2.72); for (const s of [-1, 1]) box(bronze, s * 1.35 - 0.08, s * 1.35 + 0.08, 3.0, 5.75, 2.6, 2.72);
  for (const s of [-1, 1]) { part(glass, new THREE.PlaneGeometry(0.7, 2.6).translate(s * 3.3, 4.3, 2.63).toNonIndexed()); part(grilleM, new THREE.PlaneGeometry(0.7, 2.6).translate(s * 3.3, 4.3, 2.66).toNonIndexed()); }
  // terrace in front of the facade, three steps down to the square
  box(stone, -33, 33, -0.5, 0.45, 3.1, 7.2, 3);
  for (let i = 0; i < 3; i++) box(stone, -33 + i * 0.3, 33 - i * 0.3, -0.5, 0.45 - (i + 1) * 0.15 + 0.15 - 0.15, 7.2 + i * 0.35, 7.55 + i * 0.35, 3);
  // the pink granite stair: two flights up to the landing, a segmental arch with the iron gate beneath
  { const sh = new THREE.Shape(), b = 0.45, top = 3.0, n = 13, xs = 5.2, xe = 12.0;
    sh.moveTo(-xe - 0.6, b); sh.lineTo(-xe - 0.6, b + 0.25);
    for (let i = 0; i < n; i++) { const x = -xe + i * (xe - xs) / n, y = b + 0.25 + (i + 1) * (top - b - 0.25) / n; sh.lineTo(x, y - (top - b - 0.25) / n); sh.lineTo(x, y); }
    sh.lineTo(xs, top); for (let i = 0; i < n; i++) { const x = xs + (i + 1) * (xe - xs) / n, y = top - i * (top - b - 0.25) / n; sh.lineTo(x, y); sh.lineTo(x, y - (top - b - 0.25) / n); }
    sh.lineTo(xe + 0.6, b + 0.25); sh.lineTo(xe + 0.6, b); sh.lineTo(-xe - 0.6, b);
    const arch = new THREE.Path(), r = 7.4, sp = 5.0, yc = b + 2.35 - r; arch.moveTo(-sp, b + 0.03); arch.lineTo(sp, b + 0.03); arch.lineTo(sp, yc + Math.sqrt(r * r - sp * sp)); arch.absarc(0, yc, r, Math.atan2(Math.sqrt(r * r - sp * sp), sp), Math.PI - Math.atan2(Math.sqrt(r * r - sp * sp), sp), false); arch.lineTo(-sp, b + 0.03); sh.holes.push(arch);
    add(pink, new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, 2.6).toNonIndexed(), 2);
    // arch ring of voussoirs, the dark vault and the gate
    const ring = new THREE.Shape(); ring.absarc(0, yc, r + 0.55, Math.atan2(Math.sqrt((r + .55) ** 2 - (sp + .6) ** 2), sp + 0.6), Math.PI - Math.atan2(Math.sqrt((r + .55) ** 2 - (sp + .6) ** 2), sp + 0.6), false); ring.absarc(0, yc, r, Math.PI - Math.atan2(Math.sqrt(r * r - sp * sp), sp), Math.atan2(Math.sqrt(r * r - sp * sp), sp), true);
    add(pink, new THREE.ExtrudeGeometry(ring, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, 6.2).toNonIndexed(), 1.2);
    box(dark, -sp, sp, b, b + 2.4, 2.6, 2.7);
    const gate = new THREE.PlaneGeometry(2 * sp, 2.4).translate(0, b + 1.2, 5.6); part(gateM, gate.toNonIndexed());
    // the solid parapets along the front edge of both flights and the side posts
    for (const s of [-1, 1]) { const p = new THREE.Shape(); p.moveTo(s * xs, top); p.lineTo(s * xe, b + 0.25); p.lineTo(s * xe, b + 1.25); p.lineTo(s * xs, top + 1.0); p.lineTo(s * xs, top);
      add(pink, new THREE.ExtrudeGeometry(p, { depth: 0.4, bevelEnabled: false }).translate(0, 0, 5.8).toNonIndexed(), 1.5);
      box(pink, s * xe - 0.75, s * xe + 0.75, b, b + 1.6, 5.1, 6.5, 1.5); box(pink, s * (xe + 0.95) - 0.6, s * (xe + 0.95) + 0.6, b, b + 1.15, 5.5, 6.7, 1.5);
      box(pink, s * 5.6 - 0.55, s * 5.6 + 0.55, top, top + 1.15, 5.6, 6.3, 1.5); }
    box(pink, -5.2, 5.2, top, top + 0.95, 5.8, 6.2, 1.5);
    box(pink, -33, -20.5, 0.45, 1.5, 6.4, 7.0, 1.5); box(pink, 20.5, 33, 0.45, 1.5, 6.4, 7.0, 1.5);
  }
  // the two cast-iron lions with cannon balls, sea mines and old guns along the terrace
  const lion = (x, z, f) => {
    box(stone, x - 0.9, x + 0.9, 0.45, 0.75, z - 0.55, z + 0.55);
    const body = new THREE.CapsuleGeometry(0.33, 0.85, 6, 12).rotateZ(Math.PI / 2).translate(x, 1.42, z); add(iron, body);
    add(iron, new THREE.SphereGeometry(0.42, 14, 10).scale(1, 1.05, 1.1).translate(x + f * 0.62, 1.68, z));
    add(iron, new THREE.SphereGeometry(0.24, 12, 8).scale(1.2, 1, 0.9).translate(x + f * 0.86, 1.66, z));
    for (const [dx, dz] of [[0.45, 0.18], [0.45, -0.18], [-0.45, 0.18], [-0.45, -0.18]]) add(iron, new THREE.CylinderGeometry(0.09, 0.11, 0.66, 8).translate(x + f * dx, 1.08, z + dz));
    add(iron, new THREE.CylinderGeometry(0.04, 0.03, 0.8, 6).rotateZ(f * 1.1).translate(x - f * 0.95, 1.35, z));
    add(iron, new THREE.SphereGeometry(0.2, 12, 8).translate(x + f * 0.78, 0.95, z + 0.2));
  };
  lion(-3.5, 8.6, -1); lion(3.5, 8.6, 1);
  for (const [x, z] of [[-9.8, 7.9], [9.8, 7.9]]) { add(iron, new THREE.SphereGeometry(0.5, 16, 12).translate(x, 0.95, z)); box(stone, x - 0.45, x + 0.45, 0.45, 0.55, z - 0.45, z + 0.45); }
  const cannon = (x, z, a) => { const g = new THREE.Group(); const p = castleParts(g);
    p(bronze, new THREE.CylinderGeometry(0.13, 0.22, 2.2, 12).rotateZ(Math.PI / 2 - 0.08).translate(0.3, 0.95, 0)); for (const s of [-1, 1]) p(iron, new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16).rotateX(Math.PI / 2).translate(-0.2, 0.55, s * 0.4)); p(iron, new THREE.BoxGeometry(1.8, 0.2, 0.5).rotateZ(-0.35).translate(-0.7, 0.55, 0)); p.finish();
    g.position.set(x, 0.45, z); g.rotation.y = a; grp.add(g); };
  cannon(-16, 5.4, -0.2); cannon(-25, 5.4, 0.15); cannon(16, 5.4, Math.PI + 0.2); cannon(25, 5.4, Math.PI - 0.1);
  // the state flag above the portico
  add(iron, new THREE.CylinderGeometry(0.05, 0.08, 10, 8).translate(0, 25.6, 0.2));
  // ===== the M. K. Čiurlionis National Art Museum: a dark granite cube, a green glass porch, the glass link =====
  box(granite, -76.1, -50.7, -1.5, 13.2, -64.7, -39.5, 7.2); box(frame, -76.3, -50.5, 13.2, 13.5, -64.9, -39.3);
  box(metal, -75.6, -51.2, 13.3, 13.45, -64.2, -40.0);
  // porch
  { const x0 = -64, x1 = -56, z0 = -39.5, z1 = -36.6, h = 4.2;
    for (const [a, b, c, d] of [[x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) { const L = Math.hypot(c - a, d - b), g = new THREE.PlaneGeometry(L, h).rotateY(a === c ? Math.PI / 2 : 0).translate((a + c) / 2, h / 2, (b + d) / 2); part(greenG, g.toNonIndexed()); }
    box(granite, x0 - 0.3, x1 + 0.3, h, h + 0.5, z0, z1 + 0.3, 3); for (const x of range(x0, x1, 5)) box(frame, x - 0.05, x + 0.05, 0, h, z1 - 0.05, z1 + 0.05);
    box(frame, x0, x1, h - 0.1, h, z1 - 0.06, z1 + 0.06); box(warm, x0 + 0.2, x1 - 0.2, 0, h, z0 - 0.1, z0 + 0.02); box(dark, -61, -59, 0.02, 2.5, z1 - 0.02, z1 + 0.01);
    box(stone, -61.4, -60.6, 0, 1.3, -33.5, -32.7); add(stone, new THREE.SphereGeometry(0.42, 12, 10).scale(0.8, 1.1, 0.8).translate(-61, 1.75, -33.1)); }
  // the link: glass both sides, lit yellow rooms inside, a flat roof, the dark reflecting pool along it
  { const x0 = -50.7, x1 = -32.6, z0 = -47.3, z1 = -39.5, h = 4.6;
    box(frame, x0, x1, h - 0.1, h + 0.35, z0 - 0.2, z1 + 0.25); box(stone, x0, x1, -0.5, 0.15, z0, z1);
    part(clearG, new THREE.PlaneGeometry(x1 - x0, h - 0.2).translate((x0 + x1) / 2, (h - 0.2) / 2 + 0.1, z1).toNonIndexed());
    part(clearG, new THREE.PlaneGeometry(x1 - x0, h - 0.2).translate((x0 + x1) / 2, (h - 0.2) / 2 + 0.1, z0).toNonIndexed());
    for (const x of range(x0 + 0.1, x1 - 0.1, 9)) for (const z of [z0, z1]) box(frame, x - 0.07, x + 0.07, 0.1, h - 0.1, z - 0.07, z + 0.07);
    for (const z of [z0, z1]) box(frame, x0, x1, 0.1, 0.25, z - 0.08, z + 0.08);
    for (const x of range(x0 + 1.6, x1 - 1.6, 6)) { box(warm, x - 0.9, x + 0.9, 0.15, h - 0.6, z0 + 2.6, z0 + 2.9); box(lightPanel, x - 0.6, x + 0.6, h - 0.15, h - 0.1, z0 + 1, z1 - 1); }
    box(warm, x0, x1, 0.15, h - 0.1, z0 + 0.05, z0 + 0.2);
    // pool
    box(stone, -50.2, -34.2, -0.3, 0.42, -38.9, -35.4); box(water, -49.9, -34.5, 0.3, 0.38, -38.6, -35.7);
  }
  // ===== the carillon tower and the arcade =====
  { const x0 = -46.2, x1 = -39.6, z0 = 19.3, z1 = 27.3, H = 32.2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    box(redBase, x0 - 0.12, x1 + 0.12, -1, 3.2, z0 - 0.12, z1 + 0.12, 1.5); box(stone, x0 - 0.18, x1 + 0.18, 3.2, 3.35, z0 - 0.18, z1 + 0.18, 2);
    box(towerW, x0, x1, 3.35, H, z0, z1, 4);
    box(towerW, x0 - 0.4, x1 + 0.4, H - 0.25, H + 0.35, z0 - 0.4, z1 + 0.4, 4); box(towerW, x0 + 0.6, x1 - 0.6, H + 0.35, H + 1.1, z0 + 0.6, z1 - 0.6, 4);
    for (const [a, b, c, d] of [[x0 - 0.35, z0 - 0.35, x1 + 0.35, z0 - 0.35], [x0 - 0.35, z1 + 0.35, x1 + 0.35, z1 + 0.35], [x0 - 0.35, z0 - 0.35, x0 - 0.35, z1 + 0.35], [x1 + 0.35, z0 - 0.35, x1 + 0.35, z1 + 0.35]]) {
      const L = Math.hypot(c - a, d - b), n = Math.round(L / 0.45); for (let i = 0; i <= n; i++) { const x = a + (c - a) * i / n, z = b + (d - b) * i / n; box(iron, x - 0.025, x + 0.025, H + 0.35, H + 1.25, z - 0.025, z + 0.025); }
      box(iron, Math.min(a, c) - 0.03, Math.max(a, c) + 0.03, H + 1.2, H + 1.26, Math.min(b, d) - 0.03, Math.max(b, d) + 0.03); }
    // belfry openings: south & north faces one arch and two slits, east & west faces an arch
    const opening = (face, off, w, y0, y1, arched) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, y0); sh.lineTo(w / 2, y0); if (arched) { sh.lineTo(w / 2, y1 - w / 2); sh.absarc(0, y1 - w / 2, w / 2, 0, Math.PI, false); } else { sh.lineTo(w / 2, y1); sh.lineTo(-w / 2, y1); } sh.lineTo(-w / 2, y0);
      const g = new THREE.ShapeGeometry(sh, 12); if (face === 'S') g.translate(cx + off, 0, z1 + 0.02); else if (face === 'N') g.rotateY(Math.PI).translate(cx - off, 0, z0 - 0.02); else if (face === 'E') g.rotateY(Math.PI / 2).translate(x1 + 0.02, 0, cz - off); else g.rotateY(-Math.PI / 2).translate(x0 - 0.02, 0, cz + off); part(dark, kUV(g.toNonIndexed())); };
    for (const f of ['S', 'N']) { opening(f, -1.6, 1.05, 26.3, 29.6, true); opening(f, 0.25, 0.62, 26.6, 29.0, false); opening(f, 1.35, 0.62, 26.6, 29.0, false); }
    for (const f of ['E', 'W']) { opening(f, 0, 1.15, 26.3, 29.8, true); }
    // clock faces (east and south) with a stone ring
    const clock = (face) => { const g = new THREE.CircleGeometry(1.0, 40), r = new THREE.TorusGeometry(1.05, 0.08, 8, 40);
      if (face === 'S') { g.translate(cx + 1.0, 23.0, z1 + 0.04); r.translate(cx + 1.0, 23.0, z1 + 0.06); } else { g.rotateY(Math.PI / 2).translate(x1 + 0.04, 23.0, cz); r.rotateY(Math.PI / 2).translate(x1 + 0.06, 23.0, cz); }
      part(clockM, g.toNonIndexed()); add(iron, r.toNonIndexed()); };
    clock('S'); clock('E');
    // the long recessed slot and the free-standing pilaster strip on the south face
    box(dark, cx - 1.75, cx - 1.4, 4.5, 21.4, z1 - 0.02, z1 + 0.02); box(towerW, cx + 0.25, cx + 0.95, 3.35, 19.6, z1, z1 + 0.45, 4);
    box(towerW, x1, x1 + 0.4, 3.35, 15.8, cz + 1.6, cz + 2.2, 4);
    // the soldier on his bracket at the south-east corner and the door
    box(stone, x1 - 0.2, x1 + 0.55, 17.4, 17.6, z1 - 0.2, z1 + 0.55);
    add(bronze, new THREE.CylinderGeometry(0.2, 0.28, 1.2, 10).translate(x1 + 0.17, 18.2, z1 + 0.17)); add(bronze, new THREE.SphereGeometry(0.15, 10, 8).translate(x1 + 0.17, 19.0, z1 + 0.17)); add(bronze, new THREE.CylinderGeometry(0.12, 0.14, 0.2, 10).translate(x1 + 0.17, 19.14, z1 + 0.17));
    box(dark, x1 - 0.02, x1 + 0.02, 0, 2.4, cz - 0.6, cz + 0.6); box(stone, x1, x1 + 0.12, 2.4, 2.6, cz - 0.8, cz + 0.8);
    add(iron, new THREE.CylinderGeometry(0.06, 0.1, 11, 8).translate(cx, H + 6.6, cz));
    // the arcade: a white wall with round arches facing the square, statues in the arches, a corridor behind
    const arcade = (len, h, arches, w, ah) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(len, 0); sh.lineTo(len, h); sh.lineTo(0, h); sh.lineTo(0, 0);
      for (const c of arches) { const p = new THREE.Path(); p.moveTo(c - w / 2, 0.35); p.lineTo(c + w / 2, 0.35); p.lineTo(c + w / 2, ah - w / 2); p.absarc(c, ah - w / 2, w / 2, 0, Math.PI, false); p.lineTo(c - w / 2, 0.35); sh.holes.push(p); }
      return new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false, curveSegments: 12 }); };
    const AL = 23.7, ach = Array.from({ length: 8 }, (_, i) => 1.55 + i * 2.95);
    add(towerW, arcade(AL, 5.0, ach, 1.75, 3.8).rotateY(-Math.PI / 2).translate(-42.9, 0, 19.3 - AL).toNonIndexed(), 4); // runs along z, faces +x
    box(towerW, -46.4, -45.9, -0.5, 5.0, -4.4, 19.3, 4);
    box(towerW, -46.6, -42.6, 5.0, 5.45, -4.6, 19.3, 4); box(stone, -46.2, -42.9, -0.5, 0.25, -4.4, 19.3, 2);
    add(towerW, arcade(10.3, 5.0, [3.0, 6.4], 1.75, 3.8).translate(-42.9, 0, -0.8 - 0.45).toNonIndexed(), 4);
    box(towerW, -42.9, -32.6, -0.5, 5.0, -4.4, -3.9, 4); box(towerW, -42.9, -32.6, 5.0, 5.45, -4.6, -0.6, 4); box(stone, -42.9, -32.6, -0.5, 0.25, -4.4, -0.8, 2);
    // statues in the arches (book-smugglers and volunteers, dark bronze on low plinths)
    for (const zc of ach.map(c => c + 19.3 - AL)) { const x = -44.9; box(stone, x - 0.35, x + 0.35, 0.25, 0.85, zc - 0.35, zc + 0.35); add(bronze, new THREE.CylinderGeometry(0.2, 0.3, 1.35, 10).translate(x, 1.52, zc)); add(bronze, new THREE.SphereGeometry(0.15, 10, 8).translate(x, 2.33, zc)); }
    for (const xc of [-39.9, -36.5]) { box(stone, xc - 0.35, xc + 0.35, 0.25, 0.85, -2.6, -1.9); add(bronze, new THREE.CylinderGeometry(0.2, 0.3, 1.35, 10).translate(xc, 1.52, -2.25)); add(bronze, new THREE.SphereGeometry(0.15, 10, 8).translate(xc, 2.33, -2.25)); }
  }
  // ===== the square: granite paving with pink bands, the fountain on the axis =====
  { const sq = [[-39.6, 7.2], [33, 7.2], [32.3, 7.8], [36.5, 11.2], [37, 29.7], [-39, 29.0], [-39.6, 27.3], [-39.6, 19.3], [-39.6, 7.2]];
    const sh = new THREE.Shape(); sq.forEach(([u, v], i) => i ? sh.lineTo(u, -v) : sh.moveTo(u, -v));
    const g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, 0.04, 0); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 3) / 6, (p.getZ(i) - 7.2) / 6); part(paving, g.toNonIndexed());
    // the fountain: a ring of granite blocks on a pink step, water, a rock and the bronze figure with the jet
    const F = [0, 19];
    add(pink, new THREE.CylinderGeometry(4.3, 4.3, 0.16, 48).translate(F[0], 0.1, F[1]), 1.5);
    add(stoneDS, new THREE.LatheGeometry([new THREE.Vector2(3.0, 0.15), new THREE.Vector2(3.75, 0.15), new THREE.Vector2(3.75, 0.62), new THREE.Vector2(3.35, 0.68), new THREE.Vector2(3.35, 0.9), new THREE.Vector2(3.0, 0.9), new THREE.Vector2(3.0, 0.15)], 48).translate(F[0], 0, F[1]), 1.2);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; add(stone, new THREE.BoxGeometry(0.75, 0.42, 0.95).rotateY(a).translate(F[0] + Math.sin(a) * 3.45, 1.1, F[1] + Math.cos(a) * 3.45), 1.2); }
    add(water, new THREE.CircleGeometry(3.02, 48).rotateX(-Math.PI / 2).translate(F[0], 0.72, F[1]));
    add(redBase, new THREE.DodecahedronGeometry(0.95, 1).scale(1.2, 0.55, 1).translate(F[0], 0.85, F[1]));
    add(bronze, new THREE.CylinderGeometry(0.2, 0.32, 1.0, 10).translate(F[0], 1.85, F[1])); add(bronze, new THREE.SphereGeometry(0.22, 12, 8).scale(1, 0.8, 1).translate(F[0], 1.32, F[1] - 0.15));
    add(bronze, new THREE.SphereGeometry(0.15, 10, 8).translate(F[0], 2.5, F[1])); add(bronze, new THREE.ConeGeometry(0.2, 0.25, 10).translate(F[0], 2.68, F[1]));
    add(bronze, new THREE.BoxGeometry(0.55, 0.45, 0.4).rotateZ(0.3).translate(F[0] + 0.35, 1.85, F[1] + 0.15));
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 4.2, 8, 1, true).translate(F[0] + 0.25, 3.0 + 0.72, F[1] + 0.2), spray); grp.add(jet);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8).scale(1, 0.6, 1).translate(F[0] + 0.25, 5.8, F[1] + 0.2), spray); grp.add(top);
  }
  // ===== the garden steps: two wide concrete flights with landings, down to the terraces of the garden =====
  { const conc = M({ color: 0xbdb8ae, roughness: 0.92, map: T2.render });
    for (const f of KFL) { if (f.vb) continue; const L = f.n * KST.t, bot = f.y - f.n * KST.h;
      const fb = (m, x0, x1, y0, y1, a0 = f.a0, a1 = f.a1) => { const p0 = f.s + f.d * x0, p1 = f.s + f.d * x1, q0 = Math.min(p0, p1), q1 = Math.max(p0, p1);
        if (f.ax === 'v') box(m, a0, a1, y0, y1, q0, q1, 3); else box(m, q0, q1, y0, y1, a0, a1, 3); };
      fb(conc, -f.up, 0, f.y - 1.7, f.y + 0.05);
      for (let i = 0; i < f.n; i++) { const top = f.y - KST.h * (i + 1) + 0.05; fb(conc, i * KST.t, (i + 1) * KST.t, bot - 0.7, top); fb(monuDk, i * KST.t, i * KST.t + 0.05, top, top + 0.012); } // worn nosing line
      if (f.lo) fb(conc, L, L + f.lo, bot - 1.2, bot + 0.05);
      if (f.cheek) { const c0 = f.a0, c1 = f.a0 + 0.6; // a stepped side wall at the north end, where the hill behind is higher
        fb(conc, -f.up, 0, f.y - 1.7, f.y + 0.5, c0, c1); for (let i = 0; i < f.n; i++) fb(conc, i * KST.t, (i + 1) * KST.t, bot - 0.7, f.y - KST.h * (i + 1) + 0.5, c0, c1);
        if (f.lo) fb(conc, L, L + f.lo, bot - 1.2, bot + 0.5, c0, c1); }
    }
  }
  kOff = -1; // the monuments stand on the upper garden terrace
  // ===== the garden: the Freedom monument and the grave of the Unknown Soldier on the axis, the stone mound, busts =====
  { const [u, v] = [0, 47];
    for (let i = 0; i < 3; i++) { const s = 6.4 - i * 1.2; box(monu, u - s / 2, u + s / 2, -0.5, 0.32 * (i + 1), v - s / 2, v + s / 2, 2); }
    box(monu, u - 1.5, u + 1.5, 0.96, 3.3, v - 1.5, v + 1.5, 2); box(monu, u - 1.65, u + 1.65, 3.3, 3.55, v - 1.65, v + 1.65, 2);
    for (const [dx, dz, r] of [[0, 1.51, 0], [0, -1.51, Math.PI], [1.51, 0, Math.PI / 2], [-1.51, 0, -Math.PI / 2]]) part(bronze, kUV(new THREE.PlaneGeometry(1.3, 1.1).rotateY(r).translate(u + dx * 1.003, 2.1, v + dz * 1.003).toNonIndexed()));
    let y = 3.55; for (const [w, hh] of [[2.2, 2.1], [1.85, 2.2], [1.55, 2.3], [1.3, 1.6]]) { box(monu, u - w / 2, u + w / 2, y, y + hh, v - w / 2, v + w / 2, 2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(monuDk, u + sx * w / 2 - 0.12, u + sx * w / 2 + 0.12, y + 0.05, y + hh - 0.05, v + sz * w / 2 - 0.12, v + sz * w / 2 + 0.12, 2); y += hh; }
    box(monu, u - 0.85, u + 0.85, y, y + 0.35, v - 0.85, v + 0.85, 2); y += 0.35;
    // Liberty: a robed woman with spread wings, the right arm raised
    add(bronze, new THREE.CylinderGeometry(0.22, 0.42, 1.6, 12).translate(u, y + 0.8, v)); add(bronze, new THREE.CylinderGeometry(0.17, 0.22, 0.7, 12).translate(u, y + 1.95, v));
    add(bronze, new THREE.SphereGeometry(0.15, 12, 10).translate(u, y + 2.45, v));
    add(bronze, new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8).rotateZ(-0.35).translate(u + 0.32, y + 2.55, v));
    for (const s of [-1, 1]) { const wsh = new THREE.Shape(); wsh.moveTo(0, 0); wsh.quadraticCurveTo(0.5, 0.9, 0.35, 1.9); wsh.quadraticCurveTo(0.1, 1.2, -0.15, 0.1); wsh.lineTo(0, 0);
      add(bronze, new THREE.ExtrudeGeometry(wsh, { depth: 0.05, bevelEnabled: false }).rotateY(s * 0.5 + Math.PI / 2).translate(u + s * 0.12, y + 1.75, v - 0.18).toNonIndexed()); }
    // the Unknown Soldier: a dark slab with the eternal flame in front of the monument
    box(dark, u - 1.1, u + 1.1, 0, 0.28, v - 6.2, v - 4.6); add(bronze, new THREE.CylinderGeometry(0.22, 0.28, 0.3, 12).translate(u, 0.43, v - 5.0));
    grp.add(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 8).translate(u, 0.8 + kOff, v - 5.0), flame));
  }
  // the stone mound "Žuvusiems už Lietuvos laisvę" with its framed relief
  { const [u, v] = [-22, 40];
    for (let i = 0; i < 46; i++) { const k = i / 46, a = i * 2.39996, r = 1.9 * (1 - k * 0.85), y = k * 2.9;
      add(boulder, new THREE.DodecahedronGeometry(0.42 + 0.18 * ih(i, 1, 3), 0).scale(1, 0.8, 1).rotateY(ih(i, 2, 3) * 6).translate(u + Math.sin(a) * r, y + 0.3, v + Math.cos(a) * r * 0.8)); }
    box(stone, u - 1.0, u + 1.0, 0.2, 1.7, v + 1.0, v + 1.8, 2); part(bronze, kUV(new THREE.PlaneGeometry(1.4, 1.0).translate(u, 0.95, v + 1.81).toNonIndexed()));
    box(stone, u - 2.4, u + 2.4, -0.3, 0.2, v - 2.2, v + 2.6, 2);
    for (const [cx, cz] of [[u - 2.6, v + 3.4], [u + 2.6, v + 3.4], [u - 2.6, v + 5.6], [u + 2.6, v + 5.6]]) { add(stone, new THREE.CylinderGeometry(0.16, 0.19, 0.75, 10).translate(cx, 0.38, cz)); add(stone, new THREE.ConeGeometry(0.16, 0.25, 10).translate(cx, 0.88, cz)); }
  }
  // busts and a seated group on granite pedestals
  { box(stone, -14.4, -13.6, 0, 1.9, 44.6, 45.4, 2); add(bronze, new THREE.CylinderGeometry(0.25, 0.32, 0.5, 12).translate(-14, 2.15, 45)); add(bronze, new THREE.SphereGeometry(0.19, 12, 10).scale(1, 1.15, 1).translate(-14, 2.6, 45));
    box(stone, 12.8, 15.2, 0, 1.1, 38.8, 41.2, 2); for (const [dx, dz, s] of [[-0.4, 0, 1], [0.45, 0.2, 0.8]]) { add(bronze, new THREE.CylinderGeometry(0.28 * s, 0.4 * s, 0.9 * s, 10).translate(14 + dx, 1.1 + 0.45 * s, 40 + dz)); add(bronze, new THREE.SphereGeometry(0.17 * s, 10, 8).translate(14 + dx, 1.1 + 1.05 * s, 40 + dz)); } }
  kOff = 0;
  part.finish();
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  // flags: the state flag over the museum, the national tricolour on the tower
  const state = cv(600, 360), sg = state.getContext('2d'); sg.fillStyle = '#c1272d'; sg.fillRect(0, 0, 600, 360);
  sg.fillStyle = '#f4f2ee'; sg.font = '230px serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('♞', 300, 190);
  flyingFlag(grp, false, 0.08, 29.4, 0.2, 1.7, 0.3, state);
  flyingFlag(grp, false, -42.85, 41.9, 23.3, 1.6, 1.1);
  grp.userData.flagSite = KM;
  grp.position.set(KM.x, KLEV(), KM.z); grp.rotation.y = -KM.a;
  return grp;
}
