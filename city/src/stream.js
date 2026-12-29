const MAPCOL = { 1: '#2f4a2c', 2: '#33492c', 3: '#35512f', 4: '#3e5a32', 5: '#36502f', 12: '#3e5a32', 0: '#3b6f8c', 11: '#2f4a3a', 18: '#262b31', 19: '#2a2f36' };
const ROADSTY = [[k => k === 4 || k === 5 || k === 6, '#4b525c', 0], [k => k === 7, '#4f5358', 0], [k => k === 2 || k === 3, '#6b737e', 1], [k => k === 1, '#8c95a1', 2], [k => k === 0, '#c9cfd8', 3]];
function chunkTile(areas) { // 1 px per metre map tile for the radar and the full map
  const c = cv(CH), g = c.getContext('2d'); g.fillStyle = '#20252b'; g.fillRect(0, 0, CH, CH); g.setTransform(1, 0, 0, 1, -G.x0, -G.z0);
  const fillA = (pg, col) => { g.beginPath(); for (const r of ringsM(pg)) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); } g.fillStyle = col; g.fill('evenodd'); };
  for (const [pg, k] of areas) if (MAPCOL[k]) fillA(pg, MAPCOL[k]);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3b6f8c'; for (const [l, w] of D.w) { const m = linesM(l); g.lineWidth = Math.max(2, w / 10); g.beginPath(); g.moveTo(m[0], m[1]); for (let i = 2; i < m.length; i += 2) g.lineTo(m[i], m[i + 1]); g.stroke(); }
  for (const b of D.b) fillA(b[0], '#3a414b');
  for (const [f, col, extra] of ROADSTY) { g.strokeStyle = col; for (const [l10, w10, k] of D.r) { if (!f(k)) continue; const l = linesM(l10); g.lineWidth = w10 / 10 + extra; g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); } }
  laTile(g); mcTile(g); dnTile(g); zmTile(g); ozTile(g); return c;
}
function buildChunk(key, lite, level) {
  const [cx, cz] = key.split('_').map(Number);
  setG(cx * CH, cz * CH, cx * CH + CH, cz * CH + CH);
  D = chunkData(key); LITE = lite;
  CK = { level, key, lite, cx, cz, group: new THREE.Group(), lamps: [], cells: new Set(), col: new Set() }; TGT = CK.group;
  buildGround(lite); CK.ground=CK.group.children[0]; if (!lite) buildPaving();
  if (!lite) CK.detail = new StreetBatch();
  if(level<3)buildStreets(); else skyline();
  buildBuildings();
  if (SOB.x >= G.x0 && SOB.x < G.x1 && SOB.z >= G.z0 && SOB.z < G.z1) placeSoboras();
  if (CAS.x >= G.x0 && CAS.x < G.x1 && CAS.z >= G.z0 && CAS.z < G.z1) placeCastle();
  placeLandmarks(); placeVytautas(); placeCathedral(); placeReda(); placeScience();
  if (!lite) {
    streetDetails();
    CK.detail.finish();
    delete CK.detail;
    buildTrees(); buildLamps();
  }
  if(level===2) buildTrees();
  noiseTree(CK.group);
  if(level<3) CK.tile = chunkTile(D.a.concat(bigNear()));
  CK.group.traverse(o=>{
    if(!o.isMesh)return;
    if(o.castShadow&&!o.userData.cityCaster)o.userData.cityCaster=true;
    if(o.userData.cityCaster)o.castShadow=level<2;
    if(o.material?.transparent&&!o.renderOrder)o.renderOrder=1;
  });
  scene.add(CK.group); chunks.set(key, CK); farMask(cx, cz, true); if(!lite)GRASS.dirty = true; TGT = scene; return CK;
}
function changeNearTerrain(C,level){
  // LOD 0 and 1 retain the same architecture, foliage, collision and textures.
  const x=C.cx*CH,z=C.cz*CH;
  setG(x,z,x+CH,z+CH);
  const old=C.ground.geometry;
  C.ground.geometry=groundMesh(gridSteps[level],C.ground.material).geometry;
  old.dispose();C.level=level;
}
function unloadChunk(C) {
  if(!C.lite)GRASS.dirty=true;
  scene.remove(C.group); farMask(C.cx, C.cz, false);
  C.group.traverse(o => {
    // The WebGPU renderer keeps a record per object, reachable from its shared material, until the object says it is gone.
    if (o.userData.ins) insFree(o); if (o.isInstancedMesh || o.isBatchedMesh && !o.geometry.userData.keep) o.dispose(); else if (o.isMesh || o.isLine || o.isPoints || o.isSprite) o.dispatchEvent({ type: 'dispose' });
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    const m = o.material; if (m && m.userData.own) { m.map && m.map.dispose(); m.roughnessMap && m.roughnessMap.dispose(); m.dispose(); }
  });
  for (const k of C.col) { const L = colGrid.get(k); if (!L) continue; const keep = L.filter(b => b.ck !== C.key); if (keep.length) colGrid.set(k, keep); else colGrid.delete(k); }
  for (const k of C.cells) {
    const list=roadHash.get(k);if(!list)continue;
    const keep=[];
    for(let i=0;i<list.length;i+=5)if(list.owners[i/5]!==C.key){
      (keep.owners||=[]).push(list.owners[i/5]);keep.push(...list.slice(i,i+5));
    }
    if(keep.length)roadHash.set(k,keep);else roadHash.delete(k);
  }
  CARVE.delete(C.cx*100000+C.cz);
  C.mask?.dispose();
  chunks.delete(C.key);
}
let residentKeys=new Set();
let want = [], lastWant = 0, pendingFree = true;
const CX0 = () => Math.floor(BX0 / CH), CX1 = () => Math.floor((BX1 - 1) / CH), CZ0 = () => Math.floor(BZ0 / CH), CZ1 = () => Math.floor((BZ1 - 1) / CH);
function travel(x, z) {
  player.x = clamp(x, BX0 + 5, BX1 - 5); player.z = clamp(z, BZ0 + 5, BZ1 - 5); player.vy = 0;
  if (!flying) player.feet = groundAt(player.x, player.z); else player.feet = Math.max(player.feet, H(player.x, player.z) + 60);
  pendingFree = true; lastWant = 0;
}
