/* ---------------------------------------------------------------------
   4b. STREAMING: 500 m chunks load around you, near ones in full detail
   --------------------------------------------------------------------- */
const chunks = new Map(), packs = new Map(); let KNOWN = new Set(), CK = null, LITE = false;
const packKey = key => { const [x, z] = key.split('_').map(Number); return Math.floor(x / 4) + '_' + Math.floor(z / 4); };
function loadPack(pk) {
  if (!packs.has(pk)) packs.set(pk, { p: fetch(`packs/${pk}.json`).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { packs.get(pk).j = j; return j; }) });
  return packs.get(pk);
}
const MAPCOL = { 1: '#2f4a2c', 2: '#33492c', 3: '#35512f', 4: '#3e5a32', 5: '#36502f', 12: '#3e5a32', 0: '#3b6f8c', 11: '#2f4a3a', 18: '#262b31', 19: '#2a2f36' };
const ROADSTY = [[k => k === 4 || k === 5 || k === 6, '#4b525c', 0], [k => k === 7, '#4f5358', 0], [k => k === 2 || k === 3, '#6b737e', 1], [k => k === 1, '#8c95a1', 2], [k => k === 0, '#c9cfd8', 3]];
function chunkTile(areas) { // 1 px per metre map tile for the radar and the full map
  const c = cv(CH), g = c.getContext('2d'); g.fillStyle = '#20252b'; g.fillRect(0, 0, CH, CH); g.setTransform(1, 0, 0, 1, -G.x0, -G.z0);
  const fillA = (pg, col) => { g.beginPath(); for (const r of ringsM(pg)) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); } g.fillStyle = col; g.fill('evenodd'); };
  for (const [pg, k] of areas) if (MAPCOL[k]) fillA(pg, MAPCOL[k]);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3b6f8c'; for (const [l, w] of D.w) { const m = linesM(l); g.lineWidth = Math.max(2, w / 10); g.beginPath(); g.moveTo(m[0], m[1]); for (let i = 2; i < m.length; i += 2) g.lineTo(m[i], m[i + 1]); g.stroke(); }
  for (const b of D.b) fillA(b[0], '#3a414b');
  for (const [f, col, extra] of ROADSTY) { g.strokeStyle = col; for (const [l10, w10, k] of D.r) { if (!f(k)) continue; const l = linesM(l10); g.lineWidth = w10 / 10 + extra; g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); } }
  return c;
}
function buildChunk(key, lite) {
  const [cx, cz] = key.split('_').map(Number), pk = packs.get(packKey(key));
  setG(cx * CH, cz * CH, cx * CH + CH, cz * CH + CH);
  D = (pk && pk.j && pk.j[key]) || { b: [], a: [], r: [], t: [], w: [] }; LITE = lite;
  CK = { key, lite, cx, cz, group: new THREE.Group(), lamps: [], cells: new Set(), col: new Set() }; TGT = CK.group;
  buildGround(lite); if (!lite) buildPaving();
  if (!lite) CK.detail = new StreetBatch();
  buildStreets(); buildBuildings();
  if (SOB.x >= G.x0 && SOB.x < G.x1 && SOB.z >= G.z0 && SOB.z < G.z1) placeSoboras();
  if (CAS.x >= G.x0 && CAS.x < G.x1 && CAS.z >= G.z0 && CAS.z < G.z1) placeCastle();
  placeLandmarks(); placeVytautas(); placeCathedral(); placeReda(); placeScience();
  if (!lite) {
    streetDetails();
    CK.detail.finish();
    delete CK.detail;
    buildTrees(); buildLamps();
  }
  CK.tile = chunkTile(D.a.concat(bigNear()));
  scene.add(CK.group); chunks.set(key, CK); farMask(cx, cz, true); GRASS.dirty = true; TGT = scene; return CK;
}
function unloadChunk(C) {
  scene.remove(C.group); farMask(C.cx, C.cz, false);
  C.group.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    const m = o.material; if (m && m.userData.own) { m.map && m.map.dispose(); m.roughnessMap && m.roughnessMap.dispose(); m.dispose(); }
  });
  for (const k of C.col) { const L = colGrid.get(k); if (!L) continue; const keep = L.filter(b => b.ck !== C.key); if (keep.length) colGrid.set(k, keep); else colGrid.delete(k); }
  for (const k of C.cells) roadHash.delete(k);
  chunks.delete(C.key);
}
let want = [], lastWant = 0, pendingFree = true;
const CX0 = () => Math.floor(BX0 / CH), CX1 = () => Math.floor((BX1 - 1) / CH), CZ0 = () => Math.floor(BZ0 / CH), CZ1 = () => Math.floor((BZ1 - 1) / CH);
function radii() {
  const alt = flying ? Math.max(0, player.feet - H(player.x, player.z)) : 0;
  return [flying ? clamp(650 + alt * 0.8, 650, 1000) : 650, flying ? clamp(1300 + alt * 3, 1300, 2600) : 1300];
}
function computeWant() {
  const [RF, RL] = radii(), out = [], px = player.x, pz = player.z;
  for (let cx = Math.max(CX0(), Math.floor((px - RL) / CH)); cx <= Math.min(CX1(), Math.floor((px + RL) / CH)); cx++)
    for (let cz = Math.max(CZ0(), Math.floor((pz - RL) / CH)); cz <= Math.min(CZ1(), Math.floor((pz + RL) / CH)); cz++) {
      const dx = Math.max(cx * CH - px, 0, px - cx * CH - CH), dz = Math.max(cz * CH - pz, 0, pz - cz * CH - CH), d = Math.hypot(dx, dz);
      if (d < RL) out.push([d, cx + '_' + cz, d < RF]);
    }
  out.sort((a, b) => a[0] - b[0]); want = out;
  // unload far chunks and the packs nobody needs any more
  const keep = new Set(out.map(w => w[1]));
  for (const C of [...chunks.values()]) if (!keep.has(C.key)) { const dx = Math.max(C.cx * CH - px, 0, px - C.cx * CH - CH), dz = Math.max(C.cz * CH - pz, 0, pz - C.cz * CH - CH); if (Math.hypot(dx, dz) > RL + 300) unloadChunk(C); }
  const needP = new Set([...keep, ...chunks.keys()].map(packKey)); for (const pk of [...packs.keys()]) if (!needP.has(pk) && packs.get(pk).j) packs.delete(pk);
}
function stream(now, budget = 1) {
  if (now - lastWant > 300) { computeWant(); lastWant = now; }
  let built = 0;
  for (const [d, key, full] of want) {
    const C = chunks.get(key); if (C && (C.lite === false || !full)) continue;
    if (KNOWN.has(key)) { const pk = loadPack(packKey(key)); if (!pk.j) continue; }
    if (C) unloadChunk(C);
    buildChunk(key, !full); built++;
    if (pendingFree && Math.floor(player.x / CH) + '_' + Math.floor(player.z / CH) === key) { pendingFree = false; if (!flying) { player.feet = groundAt(player.x, player.z); freeSpot(); } }
    if (built >= budget) break;
  }
  return built;
}
function travel(x, z) {
  player.x = clamp(x, BX0 + 5, BX1 - 5); player.z = clamp(z, BZ0 + 5, BZ1 - 5); player.vy = 0;
  if (!flying) player.feet = groundAt(player.x, player.z); else player.feet = Math.max(player.feet, H(player.x, player.z) + 60);
  pendingFree = true; lastWant = 0;
}
