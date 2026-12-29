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
const KRECT = [[-80, 37, -67, 30.5, 0], [37, 60, -43, 57, -1], [-94, 60, 30.5, 57, -1], [-94, 62.4, 57, 72, -2], [60, 68, -72, -45, -2], [60, 166, -45, 77, -3.5], [138, 166, -84.4, -43, -3.5], [138, 164, -88, -84.4, -3.5], [138, 164, -96, -88, -2]];
// a flight: steps across a0..a1 (u for ax 'v', v for ax 'u'), its top edge at s on the other axis, descending along d,
// top level y, n steps; up / lo: depth of the concrete landing above / below (0: the square's own paving covers it)
const KFL = [
  { ax: 'v', a0: -80, a1: 39.4, s: 30.5, d: 1, y: 0, n: 6, up: 5, lo: 5 },     // museum square -> garden
  { ax: 'v', a0: -94, a1: 60, s: 58, d: 1, y: -1, n: 6, up: 5, lo: 5 },        // upper -> lower garden terrace
  { ax: 'u', a0: -43, a1: 30.5, s: 37, d: 1, y: 0, n: 6, up: 5, lo: 5, cheek: 1 },       // museum -> its east lawn
  { ax: 'u', a0: -43, a1: 10, s: 60, d: 1, y: -1, n: 6, up: 5, lo: 0, cheek: 1 },     // east lawn / garden -> the upper terrace of Vienybės aikštė
  { ax: 'u', a0: 10, a1: 59.2, s: 60, d: 1, y: -1, n: 15, up: 5, lo: 0, cheek: 1 },     // garden -> Vienybės aikštė
  { ax: 'u', a0: 59.2, a1: 70.4, s: 62.4, d: 1, y: -2, n: 9, up: 5, lo: 0 }];     // lower garden -> Vienybės aikštė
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
const kTreeSkip = (x, z) => { if (x < 1540 || x > 1850 || z < -400 || z > -180) return false; const [u, v] = kmLocal(x, z); return u > -40 && u < 35 && v>37 && v<53 || u > -48 && u < 38 && v > -66 && v < 30.5 || KFL.some(f => { const [a, x] = kFl(f, u, v); return a > f.a0 - 0.6 && a < f.a1 + 0.6 && x > -f.up - 0.6 && x < f.n * KST.t + Math.max(f.lo, 1) + 0.6; }) || u > -78 && u <= -48 && v > -67 && v < -34 || [[0, 47, 7], [-22, 40, 5], [-14, 45, 3], [14, 40, 3.5]].some(([a, b, r]) => Math.hypot(u - a, v - b) < r); };
// the city's own paving would lie over the museum square's granite
const kPaveSkip = (x, z) => { if (x < 1540 || x > 1760 || z < -400 || z > -180) return false; const [u, v] = kmLocal(x, z); return u > -42 && u < 39.5 && v > 4 && v < 32.5; };
const inKaroGarden = (x, z) => { if (x < 1540 || x > 1760 || z < -400 || z > -180) return false; const [u, v] = kmLocal(x, z); return u > -94 && u < 67 && v > -70 && v < 70; };
// the site (museum, gallery, tower, square) is one level plane; the garden is two lower level terraces with concrete steps
const kGrade = (x, z, h) => blGrade(x, z, kGrade0(x, z, h)); // the ground beside and under the BLC building: blc.js
function kGrade0(x, z, h) {
  if (x < 1500 || x > 1860 || z < -440 || z > -140 || KVN.don.holds(x, z)) return h; // the pavement of K. Donelaicio g. has its own level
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
  const vf = vFloor(u, v); if (vf !== null) return KLEV() + vf;
  for (const f of KFL) { const [a, x] = kFl(f, u, v); if (a < f.a0 || a > f.a1) continue; const L = f.n * KST.t;
    if (x > -f.up && x <= 0) return KLEV() + f.y + 0.05;
    if (x > 0 && x <= L) return KLEV() + f.y - KST.h * (Math.floor(x / KST.t) + 1) + 0.05;
    if (x > L && x <= L + 5) return KLEV() + f.y - f.n * KST.h + (f.lo ? 0.05 : 0.04); }
  return -1e9;
}
function kBlocked(x, z, r) {
  if (!inKaro(x, z, 6) && !inKaroGarden(x,z)) return false; const [u, v] = kmLocal(x, z);
  const box = (u0, u1, v0, v1) => u > u0 - r && u < u1 + r && v > v0 - r && v < v1 + r;
  if (box(-32.6, 32.6, -50.5, 3.1) || box(-7.6, 7.6, 0, 6.1) || Math.abs(u) < 13.6 && v > 2.6 - r && v < 6.1 + r) return true;
  if (Math.hypot(u, v + 48) < 11 + r && v < -46) return true;
  if (box(-76.1, -50.7, -64.7, -39.5) || box(-50.7, -32.6, -47.3, -39.5) || box(-64, -56, -39.5, -36.8)) return true;
  if (box(-46.2, -39.6, 19.3, 27.3) || box(-46.4, -42.9, -4.4, 19.3) || box(-46.4, -32.6, -4.4, -2.4)) return true;
  if (Math.hypot(u, v - 19) < 3.8 + r) return true;
  if(box(-25,-19,38,45.9)||box(-22.8,-21.2,46,47.5)||box(-3.15,3.15,43.85,50.15))return true;
  for (const [mu, mv, mr] of [[0, 47, 2.9], [-22, 40, 2.2], [-14, 45, 0.7], [14, 40, 1.2], [-3.5, 8.6, 0.9], [3.5, 8.6, 0.9]]) if (Math.hypot(u - mu, v - mv) < mr + r) return true;
  return false;
}
function kLawnCut(g) { // no grass blades through the square, the terrace or the monuments
  if (!(KM.x > G.x0 - 150 && KM.x < G.x1 + 150 && KM.z > G.z0 - 150 && KM.z < G.z1 + 150)) return;
  g.fillStyle = '#000';
  for (const f of KFL) { const L = f.n * KST.t, p0 = f.s - f.d * f.up, p1 = f.s + f.d * (L + Math.max(f.lo, 1)), q0 = Math.min(p0, p1) - 0.3, q1 = Math.max(p0, p1) + 0.3;
    const r = f.ax === 'v' ? [[f.a0, q0], [f.a1, q0], [f.a1, q1], [f.a0, q1]] : [[q0, f.a0], [q1, f.a0], [q1, f.a1], [q0, f.a1]]; g.beginPath(); for (const [u, v] of r) g.lineTo(...kmWorld(u, v)); g.closePath(); g.fill(); }
  for (const q of [[-40,35,37,53], [-47, 38, -66, 30], [-3.6, 3.6, 43.5, 50.5], [-25, -19, 37, 43], [-15, -13, 44, 46], [12.6, 15.4, 38.6, 41.4]]) { g.beginPath(); for (const [u, v] of [[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]]) g.lineTo(...kmWorld(u, v)); g.closePath(); g.fill(); }
}
let kmGroup = null;
function animateKaro(t){
  vAnimate(t);
  if(!kmGroup?.parent||Math.hypot(player.x-KM.x,player.z-KM.z)>180)return;
  kmGroup.userData.fountain(t);
  const fire=kmGroup.userData.fire;
  fire.scale.y=.94+.2*Math.sin(t*13)+.12*Math.sin(t*27);
  fire.rotation.z=.12*Math.sin(t*8);fire.rotation.y=t*1.1;
}
function placeKaro() { if (KM.x >= G.x0 && KM.x < G.x1 && KM.z >= G.z0 && KM.z < G.z1) { if (!kmGroup) kmGroup = buildKaro(); TGT.add(kmGroup); } }
function kStreet(x, z) { if (vRoadSkip(x, z)) return 'Vienybės aikštė'; if (!inKaroGarden(x, z)) return ''; const [u, v] = kmLocal(x, z); return u < -50 && v < -30 ? 'M. K. Čiurlionio dailės muziejus' : v > 30 ? 'Karo muziejaus sodelis' : 'Vytauto Didžiojo karo muziejus'; }
function visitKaro(target) {
  const air = target === 'karo-air', tower = target === 'karo-tower', gal = target === 'ciurlionis';
  if (flying !== air) toggleFly();
  const [u, v, tu, tv] = target==='karo-memorial'?[-20,51,-22,40]:target==='karo-liberty'?[8,65,0,47]:target==='karo-fountain'?[1.6,25,0,17]:air ? [62, 95, -8, -20] : tower ? [-10, 52, -42, 16] : gal ? [-40, -22, -64, -45] : [0, 40, 0, 4];
  const [x, z] = kmWorld(u, v), [tx, tz] = kmWorld(tu, tv);
  travel(x, z); player.feet = air ? KLEV() + 48 : groundAt(x, z); player.ground = !air;
  player.yaw = Math.atan2(x - tx, z - tz); player.pitch = target==='karo-liberty'?.34:target==='karo-memorial'?.01:target==='karo-fountain'?.05:air ? -0.42 : tower ? 0.22 : gal ? 0.12 : 0.16;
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
    const c = cv(256), g = c.getContext('2d'); g.fillStyle = '#bc998b'; g.fillRect(0, 0, 256, 256);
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
  const iron = M({ color: 0x1f2022, roughness: 0.5, metalness: 0.6 }), bronze = M({ color: 0xe8ead7, map: T2.bronze, roughness: 0.39, metalness: 0.45, emissive:0x101915, emissiveIntensity:.31 });
  const monu = M({ color: 0xcfc2b6, roughness: 0.72, map: T2.render }), monuDk = M({ color: 0xa39586, roughness: 0.75, map: T2.render }), stone = M({ color: 0xb8b3a8, roughness: 0.8, map: T2.render }), stoneDS = M({ color: 0xb8b3a8, roughness: 0.8, map: T2.render, side: THREE.DoubleSide }), boulder = M({ color: 0x8d8577, roughness: 0.92, flatShading: true, normalMap: rockNormal(), normalScale: new THREE.Vector2(1.1, 1.1) });
  const glass = glassInterior(M({ color: 0x2c3a44, roughness: 0.12, metalness: 0.25, emissive: 0x6a4220, emissiveIntensity: 0.04 + night }), { w: 6, d: 9 });
  facadeMats.push(glass);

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
  // Structural shells. Cut the apertures before batching to preserve real depth behind glass.
  const shells=[],lights=[];
  const pane=M({color:0x9bc6cb,transparent:true,opacity:.32,depthWrite:false,
    roughnessMap:paneFinish(false).roughnessMap,roughness:.13,metalness:.27,envMapIntensity:1.55});
  const oak=M({color:0x705038,roughness:.65}),gallery=M({color:0x928779,emissive:0x453123,emissiveIntensity:.42});
  const ball=(m,x,y,z,a,b=a,c=a,tilt=0)=>add(m,new THREE.SphereGeometry(1,12,8).scale(a,b,c).rotateZ(tilt).translate(x,y,z));
  function rod(m,a,b,r,t=r,n=8){
    const p=new THREE.Vector3(...a),d=new THREE.Vector3(...b).sub(p);
    const g=new THREE.CylinderGeometry(t,r,d.length(),n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));
    add(m,g.translate(...p.addScaledVector(d,.5).toArray()));
  }
  function opening(axis,plane,f,c,w,lo,hi){
    lights.push({axis,plane,f,c,w,lo,hi});
    const band=(m,a,b,y,h,d,e)=> {
      const l=plane+Math.min(f*d,f*e),r=plane+Math.max(f*d,f*e);
      if(axis==='x')box(m,l,r,y,h,a,b);else box(m,a,b,y,h,l,r);
    };
    const l=c-w/2,r=c+w/2;
    for(const a of [l,r])band(frame,a-.038,a+.038,lo,hi,-.15,.06);
    for(const y of [lo,hi])band(frame,l,r,y-.04,y+.04,-.15,.06);
    band(metal,l-.08,r+.08,lo-.04,lo,-.1,.24);
    if(hi-lo>5||axis!=='z'||f<0)return;
    // Display vitrines, contrasting panels and ceiling strips inside the front galleries.
    const d=1.35+ih(Math.round(c*20),lo*10,3)*.65;
    band(oak,l+.12,r-.12,lo-.32,lo+.21,-d-.48,-d);
    band(lightPanel,l+.19,r-.19,hi+.09,hi+.13,-2.25,-2.1);
    band(frame,l+.18,r-.18,lo+.21,lo+.26,-d-.45,-d);
    ball(bronze,c,lo+.49,plane-d-.2,.17,.24,.16);
    for(const a of [l+.15,r-.15])band(metal,a-.012,a+.012,lo+.21,lo+.94,-d-.06,-d);
    band(frame,l+.13,r-.13,lo+.94,lo+.965,-d-.46,-d);
  }
  function finishShells(){
    for(const [x,X,z,Z,h] of shells){
      for(const [axis,p,f,first,last] of [['z',Z,1,x,X],['z',z,-1,x,X],['x',X,1,z,Z],['x',x,-1,z,Z]]){
        const a=axis==='x'?-last:first,b=axis==='x'?-first:last;
        const shape=new THREE.Shape();
        shape.moveTo(a,.5);shape.lineTo(b,.5);shape.lineTo(b,h);shape.lineTo(a,h);shape.closePath();
        for(const q of lights){
          if(q.axis!==axis||q.plane!==p||q.f!==f||q.c<first||q.c>last)continue;
          const hole=new THREE.Path(),c=axis==='x'?-q.c:q.c,l=c-q.w/2,r=c+q.w/2;
          hole.moveTo(l,q.lo);hole.lineTo(l,q.hi);hole.lineTo(r,q.hi);hole.lineTo(r,q.lo);hole.closePath();
          shape.holes.push(hole);
        }
        const wall=new THREE.ExtrudeGeometry(shape,{depth:.28,bevelEnabled:false});
        wall.translate(0,0,p-(f>0?.28:0));
        if(axis==='x')wall.rotateY(Math.PI/2);
        add(render,wall,4);
      }
      box(render,x,X,h-.25,h,z,Z,4);
      if(Z===2.6)continue;
      box(gallery,x+.32,X-.32,2.77,3.04,z+.32,Z-.32);
      box(gallery,x+.32,X-.32,6.18,6.32,z+.32,Z-.32);
      box(gallery,x+.3,X-.3,.55,h-.3,Z-3.85,Z-3.65);
      box(gallery,x+.3,X-.3,.55,h-.3,z+3.45,z+3.65);
      for(const a of [x+3.55,X-3.55])box(gallery,a,a+.18,.55,h-.3,z+3.5,Z-3.8);
      for(const y of [2.77,6.29,h+.24])box(frame,x-.14,X+.14,y,y+.045,z-.14,Z+.14);
    }
  }
  // a facade plane at depth z (facing +z when f=1, -z when f=-1) or x (side = 'x'); windows placed along it
  // wing: a plaster block with plinth, string courses and a cornice
  const block = (x0, x1, z0, z1, h, cornice = 0.35) => {
    shells.push([x0,x1,z0,z1,h]);
    box(plinth, x0 - 0.06, x1 + 0.06, -0.5, 0.6, z0 - 0.06, z1 + 0.06, 2);
    box(renderLt, x0 - cornice, x1 + cornice, h - 0.12, h + 0.22, z0 - cornice, z1 + cornice, 4);
    for (const y of [2.85, 6.35]) box(renderLt, x0 - 0.12, x1 + 0.12, y, y + 0.22, z0 - 0.12, z1 + 0.12, 4);
  };
  // windows along a face: dir 'z+' etc; centres list; rows [[y0,y1,kind]]
  const winsZ = (zf, f, cs, w, rows) => { for (const c of cs) for (const [y0, y1, kind] of rows) {
    const z = zf + f * 0.02, g = new THREE.PlaneGeometry(w, y1 - y0); if (f < 0) g.rotateY(Math.PI); g.translate(c, (y0 + y1) / 2, z); opening('z',zf,f,c,w,y0,y1);part(pane, g.index ? g.toNonIndexed() : g);
    if (kind === 'g') { const gg = new THREE.PlaneGeometry(w, y1 - y0); if (f < 0) gg.rotateY(Math.PI); part(grilleM, gg.translate(c, (y0 + y1) / 2, z + f * 0.03).toNonIndexed()); }
    // reveals: the window sits behind piers and a sill
    box(renderDk, c - w / 2 - 0.16, c - w / 2, y0 - 0.1, y1 + 0.1, Math.min(zf, zf + f * 0.2), Math.max(zf, zf + f * 0.2), 4);
    box(renderDk, c + w / 2, c + w / 2 + 0.16, y0 - 0.1, y1 + 0.1, Math.min(zf, zf + f * 0.2), Math.max(zf, zf + f * 0.2), 4);
    box(renderLt, c - w / 2 - 0.16, c + w / 2 + 0.16, y0 - 0.16, y0, Math.min(zf, zf + f * 0.26), Math.max(zf, zf + f * 0.26), 4);
    box(frame, c - 0.03, c + 0.03, y0, y1, Math.min(zf, zf + f * 0.05), Math.max(zf, zf + f * 0.05));
    if (kind !== 'g') box(frame, c - w / 2, c + w / 2, y0 + (y1 - y0) * 0.62, y0 + (y1 - y0) * 0.62 + 0.05, Math.min(zf, zf + f * 0.05), Math.max(zf, zf + f * 0.05));
  } };
  const winsX = (xf, f, cs, w, rows) => { for (const c of cs) for (const [y0, y1, kind] of rows) {
    const x = xf + f * 0.02, g = new THREE.PlaneGeometry(w, y1 - y0).rotateY(f * Math.PI / 2).translate(x, (y0 + y1) / 2, c); opening('x',xf,f,c,w,y0,y1);part(pane, g.toNonIndexed());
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
    winsZ(0, 1, range(s * 8.67, s * 19.1, 7), 1.28, ROWS);
    box(renderLt, ...o(9.0, 19.2), 8.5, 10.8, -0.02, 0.06, 4);
    box(renderDk, ...o(8.9, 19.3), 8.42, 8.5, -0.02, 0.08, 4);
    // pavilion fronts: three windows per row, a blank attic
    winsZ(3.1, 1, range(s * 24.15, s * 28.65, 3), 1.65, ROWS);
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
  shells.push([-7.6,7.6,.02,2.6,18]); box(plinth, -7.66, 7.66, -0.5, 0.6, -2, 2.66, 2);
  box(renderLt, -7.9, 7.9, 17.8, 18.3, -2.2, 2.9, 4);
  box(render, -6.8, 6.8, 18.3, 19.1, -1.5, 2.3, 4); box(renderLt, -7.0, 7.0, 19.1, 19.3, -1.7, 2.5, 4);
  box(render, -4.8, 4.8, 19.3, 19.9, -1.2, 1.9, 4); box(render, -2.6, 2.6, 19.9, 20.5, -1.0, 1.5, 4); box(renderLt, -2.8, 2.8, 20.5, 20.7, -1.2, 1.7, 4);
  for (const x of [-7.15, -4.3, -1.43, 1.43, 4.3, 7.15]) box(renderLt, x - 0.45, x + 0.45, 6.9, 17.8, 2.6, 3.25, 4);
  for (const x of [-5.72, -2.86, 0, 2.86, 5.72]) {
    opening('z',2.6,1,x,1.5,7.5,16.9);part(pane, new THREE.PlaneGeometry(1.5, 9.4).translate(x, 12.2, 2.63).toNonIndexed());
    for (let y = 7.5; y <= 16.95; y += 0.62) box(frame, x - 0.75, x + 0.75, y, y + 0.05, 2.6, 2.68);
    box(frame, x - 0.03, x + 0.03, 7.5, 16.9, 2.6, 2.68);
  }
  part(signM, new THREE.PlaneGeometry(14.6, 0.75).translate(0, 6.42, 2.64).toNonIndexed());
  box(renderLt, -7.7, 7.7, 6.0, 6.08, 2.6, 2.78, 4); box(renderLt, -7.7, 7.7, 6.8, 6.9, 2.6, 2.78, 4);
  // the door on the landing with lattice side lights
  opening('z',2.6,1,0,2.3,3.1,5.6); part(pane, new THREE.PlaneGeometry(2.3, 2.5).translate(0, 4.35, 2.64).toNonIndexed());
  box(bronze, -0.04, 0.04, 3.0, 5.6, 2.6, 2.7); box(bronze, -1.35, 1.35, 5.55, 5.75, 2.6, 2.72); for (const s of [-1, 1]) box(bronze, s * 1.35 - 0.08, s * 1.35 + 0.08, 3.0, 5.75, 2.6, 2.72);
  for (const s of [-1, 1]) { opening('z',2.6,1,s*3.3,.7,3,5.6);part(pane, new THREE.PlaneGeometry(0.7, 2.6).translate(s * 3.3, 4.3, 2.63).toNonIndexed()); part(grilleM, new THREE.PlaneGeometry(0.7, 2.6).translate(s * 3.3, 4.3, 2.66).toNonIndexed()); }
  finishShells();
  for(const x of [-7.15,-4.3,-1.43,1.43,4.3,7.15]){
    box(renderDk,x-.2,x+.2,6.91,17.78,3.24,3.28);
    for(const d of [-.29,.29])box(renderLt,x+d-.115,x+d+.115,6.9,17.8,3.24,3.49);
  }
  box(renderLt,-7.62,7.62,17.05,17.81,2.61,3.52);
  box(metal,-7.92,7.92,18.3,18.4,-2.2,2.95);
  box(gallery,-7.2,7.2,6.45,6.88,.35,2.58);
  for(const x of [-5.72,-2.86,0,2.86,5.72]){
    box(oak,x-1,x+1,7,17,.32,.4);
    for(const y of [8,11,14])box(lightPanel,x-.47,x+.47,y,y+.048,.45,.68);
  }
  for(let i=0;i<5;i++)box(frame,-1.14,1.14,3.36+i*.45,3.4+i*.45,2.65,2.69);
  for(const side of [-1,1]){
    add(renderLt,new THREE.CylinderGeometry(.41,.44,2.97,24).translate(side*1.86,4.49,2.7),3);
    box(bronze,side*.16-.03,side*.16+.03,3.81,4.6,2.67,2.77);
    rod(iron,[side*5.45,4.28,2.65],[side*5.82,5.95,4.65],.033);
    for(let i=0;i<3;i++){
      const mat=M({color:(side===-1?[0xf4bc24,0x12634e,0xb12131]:[0x215296,0x215296,0xf4bc24])[i]});
      add(mat,new THREE.BoxGeometry(1.05,.235,.026).rotateX(.8).translate(side*6.28,5.85-i*.16,4.51-i*.17));
    }
  }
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
    for(let i=-9;i<=9;i++){
      const a=i*.079;
      rod(redBase,[r*Math.sin(a),yc+r*Math.cos(a),6.33],[(r+.55)*Math.sin(a),yc+(r+.55)*Math.cos(a),6.33],.016);
    }
    for(let i=-22;i<=22;i++){
      const x=i*.213;
      rod(iron,[x,.46,5.77],[x,yc+Math.sqrt(r*r-x*x),5.77],.018);
      if(Math.abs(i)<19)add(metal,new THREE.TorusGeometry(.09,.011,4,10).scale(1,2.2,1).translate(x,.81,5.78));
    }
    // the solid parapets along the front edge of both flights and the side posts
    for (const s of [-1, 1]) { const p = new THREE.Shape(); p.moveTo(s * xs, top); p.lineTo(s * xe, b + 0.25); p.lineTo(s * xe, b + 1.25); p.lineTo(s * xs, top + 1.0); p.lineTo(s * xs, top);
      add(pink, new THREE.ExtrudeGeometry(p, { depth: 0.4, bevelEnabled: false }).translate(0, 0, 5.8).toNonIndexed(), 1.5);
      box(pink, s * xe - 0.75, s * xe + 0.75, b, b + 1.6, 5.1, 6.5, 1.5); box(pink, s * (xe + 0.95) - 0.6, s * (xe + 0.95) + 0.6, b, b + 1.15, 5.5, 6.7, 1.5);
      box(pink, s * 5.6 - 0.55, s * 5.6 + 0.55, top, top + 1.15, 5.6, 6.3, 1.5); }
    box(pink, -5.2, 5.2, top, top + 0.95, 5.8, 6.2, 1.5);
    box(redBase,-5.27,5.27,3.95,4.04,5.73,6.27,1.3);
    for(const s of [-1,1]){
      add(redBase,new THREE.BoxGeometry(7.21,.1,.54).rotateZ(-s*.326).translate(s*8.6,2.88,6),1.3);
      for(const x of [5.6,12,12.95]){
        const y=x===5.6?4.15:x===12?2.05:1.6;
        box(redBase,s*x-.6,s*x+.6,y,y+.085,5.55,6.4);
      }
    }
  }
  // the two cast-iron lions with cannon balls, sea mines and old guns along the terrace
  const lion = (x, z, f) => {
    for(let j=0;j<20;j++){
      const a=j*Math.PI/10;
      ball(iron,x+f*(.57+.064*Math.cos(a*3)),1.65+.37*Math.cos(a),z+.34*Math.sin(a),.17,.155,.099,a*.4);
    }
    for(const s of [-1,1]){
      ball(iron,x+f*.79,1.99,z+s*.21,.074,.12,.08);
      ball(bronze,x+f*.98,1.79,z+s*.125,.034,.027,.035);
      for(const d of [-1,1])ball(iron,x+f*(d*.45+.05),.82,z+.18*s,.155,.083,.11);
    }
    ball(dark,x+f*1.14,1.72,z,.052,.059,.084);
    rod(iron,[x+f*.39,1.36,z+.22],[x+f*.74,1.16,z+.22],.115,.085);
    ball(iron,x+f*.8,1.16,z+.22,.15,.082,.115);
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
    // Lattice in the long reveal, dressed base courses and coping.
    for(let i=0;i<32;i++){
      const y=4.52+i*.525;
      for(const s of [-1,1])rod(frame,[cx-1.575-s*.164,y,z1+.04],[cx-1.575+s*.164,y+.522,z1+.04],.019);
    }
    for(let y=.56;y<3.2;y+=.53){
      box(plinth,x0-.135,x1+.135,y,y+.028,z1+.121,z1+.15);
      box(plinth,x1+.121,x1+.15,y,y+.028,z0-.13,z1+.12);
    }
    box(metal,x0-.45,x1+.45,H+.35,H+.43,z0-.45,z1+.45);
    box(metal,-46.61,-42.59,5.45,5.53,-4.62,19.28);
    for(let i=0;i<24;i++)box(iron,-42.85,-42.8,5.53,6.17,-4.36+i,-4.31+i);
    box(iron,-42.86,-42.79,6.16,6.21,-4.36,19.29);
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
    const ring=(m,r,y,t)=>add(m,new THREE.TorusGeometry(r,t,6,64).rotateX(Math.PI/2).translate(0,y,19));
    const ripples=T.waterN.clone();ripples.needsUpdate=true;const pool=M({color:0x3a5c58,roughness:.05,metalness:.12,transparent:true,opacity:.62,normalMap:ripples,normalScale:new THREE.Vector2(.12,.12)}),bed=M({color:0x6d8580,roughness:.8,map:T2.render});
    add(pink,new THREE.CylinderGeometry(4.2,4.24,.12,80).translate(0,.1,19),1.6);
    add(stone,new THREE.CylinderGeometry(3.76,3.8,.14,80).translate(0,.22,19),1.5);
    const profile=[[3,.23],[3.68,.23],[3.68,.53],[3.57,.57],[3.57,.69],[3.7,.73],[3.7,.95],[3,.95],[3,.23]].map(p=>new THREE.Vector2(...p));
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      add(stoneDS,new THREE.LatheGeometry(profile,5,a,.261).translate(0,0,19),1.1);
      if(i%6===0)add(stone,new THREE.BoxGeometry(.83,1,.97).rotateY(a).translate(3.42*Math.sin(a),.67,19+3.42*Math.cos(a)),1.4);
    }
    add(bed,new THREE.CircleGeometry(3.04,80).rotateX(-Math.PI/2).translate(0,.4,19),3);
    for(let i=0;i<9;i++)add(redBase,new THREE.DodecahedronGeometry(.42,0).scale(1,.62,1).rotateY(i).translate(.48*Math.sin(i),.83+i*.02,19+.48*Math.cos(i)));
    // Bronze bearded figure leaning against a tilted vessel.
    for(const s of [-1,1]){
      rod(bronze,[s*.25,1.14,19.1],[s*.14,1.81,19],.085,.15);
      ball(bronze,s*.26,1.17,19.16,.11,.08,.2);
      rod(bronze,[s*.21,2.1,19],[s*.32,1.88,19.17],.098,.075);
      rod(bronze,[s*.32,1.88,19.17],[s*.14,1.82,19.37],.075,.055);
      ball(bronze,s*.14,1.82,19.37,.074,.09,.07);
    }
    ball(bronze,0,1.94,19,.25,.36,.19,-.12);
    ball(bronze,-.04,2.37,19.07,.15,.2,.16);
    ball(bronze,-.04,2.34,19.23,.035,.05,.05);
    for(let i=-3;i<=3;i++)rod(bronze,[i*.038-.04,2.3,19.18],[i*.024-.02,2.06+Math.abs(i)*.041,19.25],.045,.012);
    add(bronze,new THREE.ConeGeometry(.22,.31,18).rotateZ(-.3).translate(-.02,2.62,19.07));
    ball(bronze,.46,1.47,19.24,.24,.43,.22,-.46);
    rod(bronze,[.53,1.67,19.24],[.68,1.89,19.24],.13,.21);
    // The jet: drops on ballistic paths, carried by the wind. The pool is a real wave equation on a 100 x 100 grid: every drop that lands
    // pushes the surface down where it falls, the rings spread, cross and come back from the granite wall.
    const N=100,R0=3.04,dx=2*R0/N,cen=19,jet=19.53,Yw=.77,h=new Float32Array(N*N),vel=new Float32Array(N*N),inside=new Uint8Array(N*N),cells=[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(Math.hypot((i+.5)*dx-R0,(j+.5)*dx-R0)<R0-.01){inside[j*N+i]=1;if(i&&j&&i<N-1&&j<N-1)cells.push(j*N+i);}
    const NR=46,NA=112,geo=new THREE.BufferGeometry(),P=new Float32Array((NR*NA+1)*3),Q=new Float32Array((NR*NA+1)*3),tuv=new Float32Array((NR*NA+1)*2),ix=[];
    P[1]=Yw;P[2]=cen;for(let r=0;r<NR;r++)for(let s=0;s<NA;s++){const o=1+r*NA+s,q=R0*(r+1)/NR,b=s/NA*2*Math.PI;P[o*3]=q*Math.cos(b);P[o*3+1]=Yw;P[o*3+2]=cen+q*Math.sin(b);tuv[o*2]=P[o*3]/1.1;tuv[o*2+1]=(P[o*3+2]-cen)/1.1;const n=1+r*NA+(s+1)%NA;if(!r)ix.push(0,n,o);else ix.push(o-NA,n-NA,n,o-NA,n,o);}
    for(let i=1;i<Q.length;i+=3)Q[i]=1;geo.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('normal',new THREE.BufferAttribute(Q,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('uv',new THREE.BufferAttribute(tuv,2));geo.setIndex(ix);
    const C=new Float32Array((NR*NA+1)*3).fill(1);geo.setAttribute('color',new THREE.BufferAttribute(C,3).setUsage(THREE.DynamicDrawUsage));pool.vertexColors=true;const surface=new THREE.Mesh(geo,pool);surface.receiveShadow=true;surface.renderOrder=2;grp.add(surface);
    const push=(x,zz,q,r=1)=>{const ci=(x+R0)/dx-.5,cj=(zz-cen+R0)/dx-.5;for(let j=-r-1;j<=r+1;j++)for(let i=-r-1;i<=r+1;i++){const a=Math.round(ci)+i,b=Math.round(cj)+j;if(a<1||b<1||a>N-2||b>N-2||!inside[b*N+a])continue;const d=Math.hypot(a-ci,b-cj);vel[b*N+a]-=q*Math.exp(-d*d/(r*r*.7));}};
    const step=()=>{const c2=3400,d=1/60;for(const o of cells){const y=h[o],lap=(inside[o-1]?h[o-1]:y)+(inside[o+1]?h[o+1]:y)+(inside[o-N]?h[o-N]:y)+(inside[o+N]?h[o+N]:y)-4*y;vel[o]=(vel[o]+lap*c2*.115*d)*.9955;}let m=0;for(const o of cells){h[o]+=vel[o]*d;m+=h[o];}m/=cells.length;for(const o of cells)h[o]-=m;};
    const at=(x,zz)=>{const a=clamp((x+R0)/dx-.5,0,N-1.01),b=clamp((zz-cen+R0)/dx-.5,0,N-1.01),i=a|0,j=b|0,u=a-i,w=b-j,o=j*N+i;return (h[o]*(1-u)+h[o+1]*u)*(1-w)+(h[o+N]*(1-u)+h[o+N+1]*u)*w;};
    const core=new THREE.Mesh(new THREE.CylinderGeometry(.011,.05,1,12,8,true).translate(0,.5,0),spray);core.position.set(0,Yw,jet);core.renderOrder=3;grp.add(core);
    const drops=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),spray,760);drops.frustumCulled=false;drops.renderOrder=4;grp.add(drops);
    const crowns=new THREE.InstancedMesh(new THREE.TorusGeometry(1,.05,4,22).rotateX(Math.PI/2),M({color:0xffffff,transparent:true,opacity:.16,depthWrite:false,roughness:.2}),40);crowns.frustumCulled=false;crowns.renderOrder=4;grp.add(crowns);const ringsOf=Array.from({length:40},()=>[0,-9,0]);let ringN=0;
    const D=Array.from({length:drops.count},(_,i)=>({v:7.4+2*ih(i,4,3),r:.12+.62*ih(i,4,8)**1.3,a:i*2.39996,s:.007+.014*ih(i,9,3)**2,o:ih(i,3,7)*7,n:-1}));
    const transform=new THREE.Matrix4(),quat=new THREE.Quaternion(),from=new THREE.Vector3(0,1,0),dir=new THREE.Vector3(),pos=new THREE.Vector3(),size=new THREE.Vector3();let last=-1,debt=0,tick=0;
    grp.userData.fountain=t=>{
      const dt=last<0?.02:clamp(t-last,0,.1);last=t;const W=EU.wind.value,power=.9+.07*Math.sin(t*1.7)+.05*Math.sin(t*4.3+1);core.scale.set(1+.12*Math.sin(t*23),4.1*power*power,1+.12*Math.sin(t*19));
      for(let i=0;i<D.length;i++){
        const d=D[i],v=d.v*(.96+.04*power),life=2*v/9.81,q=(t+d.o)/life,n=Math.floor(q),s=(q-n)*life,wx=(W.x||0)*(.06+.1*(W.w||0)),wz=(W.y||0)*(.06+.1*(W.w||0));
        const x=d.r*Math.sin(d.a)*s+wx*s*s,zz=jet+d.r*Math.cos(d.a)*s+wz*s*s,y=Yw+v*s-4.905*s*s,vy=v-9.81*s;
        if(n!==d.n){if(d.n>=0){const X=d.r*Math.sin(d.a)*life+wx*life*life,Z=jet+d.r*Math.cos(d.a)*life+wz*life*life;push(X,Z,.10+d.s*7,1);if(i%3===0)ringsOf[ringN++%40]=[X,t,Z];}d.n=n;}
        dir.set(d.r*Math.sin(d.a),vy,d.r*Math.cos(d.a)).normalize();quat.setFromUnitVectors(from,dir);pos.set(x,y,zz);size.set(d.s,d.s*(1.3+Math.abs(vy)*.42),d.s);drops.setMatrixAt(i,transform.compose(pos,quat,size));
      }
      drops.instanceMatrix.needsUpdate=true;
      for(let i=0;i<40;i++){const [x,t0,zz]=ringsOf[i],e=(t-t0)/.55,g=e>=0&&e<1?.02+.09*e:1e-4;crowns.setMatrixAt(i,transform.makeScale(g,(1-e)*.05+1e-4,g).setPosition(x,Yw+.008+at(x,zz),zz));}crowns.instanceMatrix.needsUpdate=true;
      debt=Math.min(debt+dt,.06);while(debt>1/60){tick+=1/60;push(.07*Math.sin(tick*31),jet+.07*Math.cos(tick*27),.13*Math.sin(tick*17),2);step();debt-=1/60;}
      for(let o=1;o<=NR*NA;o++){const x=P[o*3],zz=P[o*3+2],e=.05,a=(at(x-e,zz)-at(x+e,zz))/(2*e),b=(at(x,zz-e)-at(x,zz+e))/(2*e),l=1/Math.hypot(a*2.2,1,b*2.2);P[o*3+1]=Yw+at(x,zz);Q[o*3]=a*2.2*l;Q[o*3+1]=l;Q[o*3+2]=b*2.2*l;const lap=(at(x-.07,zz)+at(x+.07,zz)+at(x,zz-.07)+at(x,zz+.07)-4*at(x,zz))/.0049;C[o*3]=C[o*3+1]=C[o*3+2]=clamp(1-lap*.075,.55,2.2);} // crests focus the light like lensesP[1]=Yw+at(0,cen);
      geo.attributes.color.needsUpdate=true;geo.attributes.position.needsUpdate=true;geo.attributes.normal.needsUpdate=true;ripples.offset.set(t*.021,t*.034);
    };
    if(window.__W)window.__pool=()=>{let m=0,s=0;for(const o of cells){m=Math.max(m,Math.abs(h[o]));s+=h[o]*h[o];}return [m,Math.sqrt(s/cells.length)];};
    grp.userData.fountain(0);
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
  // Laisve: fluted granite shaft, bronze figure, feathers, banner and broken chain.
  {
    for(let i=0;i<4;i++){
      const r=[3.18,2.54,2.15,1.88][i];
      box(monu,-r,r,-.12+i*.31,.31+i*.31,47-r,47+r,2);
    }
    box(monu,-1.62,1.62,1.24,2.3,45.38,48.62,2);
    box(monuDk,-1.22,1.22,2.3,4.35,45.78,48.22,2);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      add(bronze,new THREE.BoxGeometry(1.13,1.28,.071).translate(0,3.3,1.235).rotateY(a).translate(0,0,47));
      for(const d of [-1,1])add(monu,new THREE.BoxGeometry(.24,2.02,.16).translate(d*.81,3.32,1.23).rotateY(a).translate(0,0,47),2);
    }
    box(monuDk,-.79,.79,4.35,11.3,46.21,47.79,2);
    for(const x of [-.78,.78])for(const z of [46.22,47.78])for(let i=0;i<3;i++)
      box(monu,x-.345,x+.345,4.35+i*2.31,6.64+i*2.31,z-.345,z+.345,2);
    box(monu,-.72,.72,11.28,12.79,46.28,47.72,2);
    box(bronze,-.45,.45,12.79,12.89,46.55,47.45);
    const y=12.89;
    const robe=new THREE.LatheGeometry([[.34,0],[.31,.27],[.26,.81],[.28,1.13],[.205,1.42],[.32,1.85],[.16,1.99],[.09,2.01]].map(p=>new THREE.Vector2(...p)),28);
    const p=robe.attributes.position;
    for(let i=0;i<p.count;i++){
      const h=p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i)),f=1+.1*Math.sin(12*a+2*h);
      p.setXYZ(i,p.getX(i)*f+.065*Math.sin(h*3),h,p.getZ(i)*f*.74);
    }
    robe.computeVertexNormals();add(bronze,robe.translate(0,y,47));
    rod(bronze,[0,y+1.93,47],[0,y+2.17,47],.095);
    ball(bronze,0,y+2.24,47.04,.15,.209,.154);
    ball(bronze,0,y+2.32,46.982,.168,.17,.174);
    ball(bronze,0,y+2.24,47.19,.028,.038,.03);
    for(const s of [-1,1]){
      rod(bronze,[s*.22,y+1.87,47],[s*.54,y+2.12,47.07],.122,.076);
      rod(bronze,[s*.54,y+2.12,47.07],[s*.66,y+2.51,47.2],.085,.05);
      ball(bronze,s*.66,y+2.53,47.2,.059,.096,.067);
      for(let j=0;j<13;j++){
        const f=j/12;
        const g=new THREE.SphereGeometry(1,8,6).scale(.095,.46+.32*f,.062)
          .rotateZ(-s*(1.12-.73*f)).rotateY(s*.54);
        add(bronze,g.translate(s*(.48+.12*f),y+1.64+.66*f,46.66-.18*f));
      }
    }
    rod(bronze,[-.65,y+2.19,47.2],[-.65,y+3.45,47.2],.022);
    const banner=new THREE.PlaneGeometry(.78,.45,10,3),pos=banner.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setZ(i,.085*Math.sin(9*pos.getX(i)));
    banner.computeVertexNormals();add(M({color:0x485046,side:THREE.DoubleSide,metalness:.6}),banner.translate(-1.04,y+3.13,47.21));
    for(let i=0;i<7;i++)add(iron,new THREE.TorusGeometry(.045,.012,5,10).scale(1,1.55,1).rotateY(i%2*1.35).translate(.72+.018*i,y+2.52-i*.102,47.22));
  }
  // Fieldstone cairn, inset relief and chained grave on the same axis as the aukuras.
  {
    function inscription(lines,y,z,w,h,bg,fg){
      const c=cv(768,384),ctx=c.getContext('2d');
      ctx.fillStyle=bg;ctx.fillRect(0,0,768,384);
      ctx.font='600 74px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
      lines.forEach((line,i)=>{
        const cy=192+(i-(lines.length-1)/2)*91;
        ctx.fillStyle='#ccc0aa';ctx.fillText(line,386,cy+3,728);
        ctx.fillStyle=fg;ctx.fillText(line,384,cy,728);
      });
      part(M({map:tex(c,true,false)}),new THREE.PlaneGeometry(w,h).translate(-22,y,z));
    }
    const rn={normalMap:rockNormal(),normalScale:new THREE.Vector2(1.1,1.1)},stones=[boulder,M({color:0x71675e,...rn}),M({color:0x98887b,...rn}),M({color:0x605e58,...rn})];
    box(stone,-24.46,-19.54,-.22,.19,38,42.38,1.3);
    for(let i=0;i<9;i++){
      const r=2.06-.123*i,y=.42+i*.395,depth=1.5-i*.084;
      box(stones[3],-22-r,-22+r,y-.26,y+.24,40-depth,40+depth);
      const n=Math.ceil(r*3.35);
      for(let j=0;j<=n;j++)for(const s of [-1,1]){
        const x=-r+2*r*j/n;
        if(s===1&&Math.abs(x)<1.12&&i<5)continue;
        add(stones[(i+j*3)%4],new THREE.DodecahedronGeometry(.39,0).rotateY(ih(i,j,7)*6).scale(1.02,.72,.83)
          .translate(-22+x,y+.05*ih(j,i,3),40+s*depth));
      }
      for(const s of [-1,1])for(let j=0;j<5;j++)
        add(stones[(i+j)%4],new THREE.DodecahedronGeometry(.41,0).rotateZ(j*.71).scale(.82,.69,1).translate(-22+s*r,y,40+(j-2)*depth*.39));
    }
    box(stone,-23.2,-20.8,.26,1.98,41.08,41.81,1);
    box(bronze,-22.79,-21.21,.46,1.71,41.8,41.86);
    box(stone,-23.34,-20.66,1.72,2.04,41.33,41.94);
    ball(bronze,-22,.72,41.87,.6,.12,.068,.12);
    ball(bronze,-22.43,1.07,41.9,.18,.42,.09,-.24);
    ball(bronze,-22.35,1.47,41.91,.123,.14,.08);
    rod(bronze,[-22.4,1.27,41.95],[-21.98,.86,41.95],.068);
    box(stone,-22.97,-21.03,2.45,3.21,40.86,41.43);
    inscription(['ŽUVUSIEMS','UŽ LIETUVOS LAISVĘ','1921'],2.83,41.444,1.91,.74,'#9b9180','#403b34');
    box(dark,-23.03,-20.97,.08,.23,42.49,45.21);
    box(granite,-22.92,-21.08,.23,.287,42.58,45.1);
    box(bronze,-22.06,-21.94,.29,.315,42.87,44.76);
    box(bronze,-22.5,-21.5,.29,.315,43.32,43.44);
    const posts=[[-24.35,42.32],[-24.35,45.56],[-22,45.56],[-19.65,45.56],[-19.65,42.32]];
    posts.forEach(([x,z],i)=>{
      rod(metal,[x,.07,z],[x,.69,z],.135,.119,14);
      rod(metal,[x,.69,z],[x,.93,z],.119,.025,14);
      add(iron,new THREE.TorusGeometry(.07,.016,5,12).translate(x,.965,z));
      if(!i)return;
      const [u,v]=posts[i-1];
      for(let j=0;j<18;j++){
        const point=f=>[x+(u-x)*f,.94-1.42*f*(1-f),z+(v-z)*f];
        rod(iron,point(j/18),point((j+1)/18),.023);
      }
    });
    box(stone,-22.81,-21.19,.06,.18,45.91,47.51);
    box(monuDk,-22.66,-21.34,.18,1.34,46.04,47.38);
    inscription(['REDDE','QUOD','DEBES'],.75,47.389,.85,.85,'#aa9c8b','#67594c');
    rod(bronze,[-22,1.34,46.73],[-22,1.46,46.73],.21,.36,24);
    const fire=new THREE.Group();
    fire.position.set(-22,1.45+kOff,46.73);
    for(let i=0;i<7;i++){
      const h=.29+.18*Math.cos(i*3);
      fire.add(new THREE.Mesh(new THREE.ConeGeometry(.084,h,8).rotateZ(.33*Math.sin(i)).translate(.11*Math.sin(i),h/2,.095*Math.cos(i)),flame));
    }
    fire.add(new THREE.Mesh(new THREE.ConeGeometry(.082,.27,10).translate(0,.134,0),new THREE.MeshBasicMaterial({color:0xffec8b})));
    grp.add(fire);grp.userData.fire=fire;
  }
  // Formal lawn panels and rose borders between the two terrace flights.
  const grass=M({color:0x59793d,normalMap:T.groundN,normalScale:new THREE.Vector2(.27,.27),roughness:1}),leaf=M({color:0x375934}),roses=[M({color:0xf6edda}),M({color:0xa22332})];
  box(paving,-40,35,-.1,.074,37.91,52.99,5);
  for(const [a,b] of [[-39,-27],[-17,-5],[5,11],[17,32]]){
    for(const z of [38.24,46.84]){
      box(stone,a,b,.07,.155,z,z+5.33,2);
      box(grass,a+.13,b-.13,.15,.192,z+.13,z+5.2,3);
      for(let i=0;i<b-a-1;i++){
        const x=a+.85+i;
        add(leaf,new THREE.IcosahedronGeometry(.46,0).scale(1.38,.8,1).translate(x,.38,z+.76));
        for(let j=0;j<5;j++)add(roses[z>40?1:0],new THREE.IcosahedronGeometry(.071,0).translate(x+.38*Math.cos(j*2.4),.62+.13*ih(i,j,7),z+.76+.26*Math.sin(j*2.4)));
      }
    }
    const x=(a+b)/2;
    for(const d of [-1,1])box(iron,x+d-.06,x+d+.06,.07,.53,44,44.55);
    for(let i=0;i<5;i++)box(oak,x-1.42,x+1.42,.51,.59,44+i*.12,44.098+i*.12);
    for(const d of [a+.24,b-.24]){
      rod(metal,[d,.12,44.02],[d,.91,44.02],.078);
      rod(lightPanel,[d,.78,44.02],[d,.878,44.02],.096);
      rod(iron,[d,.91,44.02],[d,.98,44.02],.119,.061);
    }
  }
  // busts and a seated group on granite pedestals
  { box(stone, -14.4, -13.6, 0, 1.9, 44.6, 45.4, 2); add(bronze, new THREE.CylinderGeometry(0.25, 0.32, 0.5, 12).translate(-14, 2.15, 45)); add(bronze, new THREE.SphereGeometry(0.19, 12, 10).scale(1, 1.15, 1).translate(-14, 2.6, 45));
    box(stone, 12.8, 15.2, 0, 1.1, 38.8, 41.2, 2); for (const [dx, dz, s] of [[-0.4, 0, 1], [0.45, 0.2, 0.8]]) { add(bronze, new THREE.CylinderGeometry(0.28 * s, 0.4 * s, 0.9 * s, 10).translate(14 + dx, 1.1 + 0.45 * s, 40 + dz)); add(bronze, new THREE.SphereGeometry(0.17 * s, 10, 8).translate(14 + dx, 1.1 + 1.05 * s, 40 + dz)); } }
  kOff = 0;
  part.finish();
  grp.traverse(o=>{if(o.material===pane||o.material===spray||o.material===flame)o.castShadow=false;});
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
