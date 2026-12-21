// --- Vienybės aikštė (Unity Square) between K. Donelaičio and V. Putvinskio g., beside the War Museum garden:
//     the light granite square with sweeping dark lines, raised planting islands with white concrete rims and
//     timber decks (outlines from OSM), the dry fountain of jets, the steps down from V. Putvinskio g., and the
//     buildings around it: the BLC glass cube and the Donelaičio g. 60 complex (the organic-window wing B1, the
//     long block B with the colonnade and the glass top floor, the tower A).
// Shares the War Museum frame (karo.js): u east, v south, y relative to KLEV(). The square is level at -3.5;
// the flights joining it to the museum garden and to Putvinskio g. are in KFL (karo.js).
const VB_Y = -3.5;
// the Putvinskio steps: a landing at -2.5 and curved steps on arcs round P, from R0, n steps of tread t, between u uP..uE (a sloped bed uW..uP)
const VF = { P: [144, -100], R0: 20.4, t: 1.4, n: 6, y: -2.5, uW: 138, uP: 142.5, uE: 158, top: -86.8, s: -88 };
function vFan(u, v) { // walkable level (relative to KLEV) on the landing and the curved steps, or null
  if (u < VF.uW || u > VF.uE || v <= VF.top || v > -55) return null; const r = Math.hypot(u - VF.P[0], v - VF.P[1]);
  if (r < VF.R0) return VF.y + 0.05; const i = Math.floor((r - VF.R0) / VF.t); return i < VF.n ? VF.y - (i + 1) / 6 + 0.05 : null; }
const VB_BEDS = [[3,138.3,50.7,135.7,52.7,133.8,55.4,132.9,58.1,133.4,60.4,134.9,61.9,138,64,142.6,64.6,145.4,64.6,146.5,61.4,146.3,58.2,145.6,55.5,144.3,53.8,142.1,52.5],[3,131.2,-0.2,136.7,-4.4,137.8,-4.9,138.7,-4.6,139.2,-3.9,139.4,-1.7,138.7,0.1,137.9,2,136.4,3.1,134.7,3.5,133.1,3,131.5,1.6,131.3,0.8],[3,135.6,-14.4,135.1,-13.9,134.3,-13.6,132.7,-14.2,131.6,-15.2,131.5,-17.1,131.7,-18.6,132.9,-20.1,134.4,-21.4,136.4,-22.2,137.8,-22.3,138.3,-21.9,138.4,-20.3,136.1,-16.4],[4,129.3,3.9,128.7,2.7,128.7,0.5,129,-2.1,128.4,-3.6,126.7,-4.4,124.6,-4.3,121.3,-2.9,118.7,-1.6,116.3,0.4,115.1,1.6,114.8,3.3,116.3,5.8,118.7,7.9,121.5,9,124.3,9.4,128.1,9.3,130.9,9.1,132.4,8.5,133,7.6,132.9,7,132.2,6.5,130.6,5.5,129.8,4.9],[4,136,-13.3,135.6,-14.4,136.1,-16.4,138.4,-20.3,138.3,-21.9,137.8,-22.3,136.4,-22.2,134.4,-21.4,132.9,-20.1,131.7,-18.6,131.5,-17.1,131.6,-15.2,132.7,-14.2,133.6,-13.3,133.9,-12.5,133.3,-11.9,132.2,-11.8,130.7,-12.2,129.8,-12.5,128.9,-13.5,128.5,-14.5,128.6,-15.7,128.6,-16.9,128.9,-18,130,-19.7,131.6,-20.8,134.3,-22,136.3,-22.5,137.8,-22.8,138.6,-23.7,139.1,-24.6,139.5,-25.1,140.4,-24.8,140.7,-23.3,140.6,-20.9,140.3,-18.6,139.8,-17.1,139.1,-15.5,138.6,-14.5,137.9,-13.6,137,-13.3],[4,147.3,-36.1,144.4,-37.6,142.1,-38.1,140.5,-37.6,140,-36.3,140.1,-35.3,141.7,-34.5,144.1,-34.2,146.3,-33.9,147.6,-34.3,148.3,-35,147.9,-35.5],[4,155.1,-35.5,153.1,-36.5,150.8,-37.3,149.1,-37.8,148.4,-37.4,148.8,-36,151.9,-33.9,154,-32.6,155.7,-32.5,156.6,-33.2,156.4,-34.3,156,-34.9],[4,143.9,-43,144.4,-42.6,147.9,-41.3,151.9,-40.7,153.5,-41.2,153.3,-42.1,151.1,-44.1,149.3,-45,147.5,-45.1,145.8,-44.9,144.3,-44],[4,96.5,-30.8,94.1,-32.7,93.9,-34.4,94.9,-35.8,97.7,-36.1,103,-35.3,108.3,-33.1,111.5,-31,113,-28.5,113.1,-26.1,111.7,-24,109.1,-21.5,105.9,-19.8,104.5,-19.9,104.3,-20.9,105.5,-23.5,106.9,-25.6,107.3,-26.9,106.6,-28.2,104.9,-29,101,-28.6,98.4,-29.8],[4,95,-27.2,92.8,-28.1,91.7,-29.4,91.4,-31.1,91.4,-33.3,89.7,-35.1,87.3,-35.7,85.7,-35.8,84.9,-35.1,84.9,-33.3,86.6,-30.6,88.9,-27.6,90.9,-25.3,93,-23.5,96.9,-20.8,99.1,-19.8,100.7,-19.9,102,-20.7,102.4,-22.5,101.8,-24.7,100.4,-26.3,98.8,-26.9,97.1,-27.2],[4,66,-29.3,65.4,-28.4,65.4,-26.9,67,-25.1,70.5,-23.2,77.5,-20.9,81.9,-20.3,83.5,-21.4,83.3,-23,81,-26.7,78.4,-29.2,75.9,-30.5,73.9,-31.3,71.1,-31.2,68.9,-30.7,67.3,-30.1],[4,84.6,-14.3,81.7,-13.9,79.4,-13.5,78,-13.1,76.6,-12.3,75.9,-11.6,75.5,-10.5,75.5,-9.4,76,-8.4,78,-6.9,81,-6.1,83.6,-6.2,84.1,-7,83.8,-7.8,82.2,-9.1,82.4,-10.6,83.3,-11.6,85.7,-11.6,87.8,-11.4,89.6,-11.9,90,-12.8,89.7,-13.5,88.7,-14.1,86.9,-14.3],[4,79.4,-2.8,81.8,-0.6,84.2,-0.2,87.4,-1,90.3,-3.7,93.2,-7.3,94.2,-9.8,94.4,-11.9,93.5,-12.3,91.7,-12.1,89.9,-11,88.9,-9,88.6,-6.1,88.5,-4.2,87.7,-2.7,86.2,-2.7,84.4,-3.1,82.2,-4.2,80.4,-4.9,79,-5.2,78.3,-5.1,78.1,-4.2,78.4,-3.6],[4,157.5,22.3,158.3,23.6,158.5,25.1,157.7,26.2,154.1,28.2,149.9,29.4,145.3,29.4,142.7,28.1,143.2,26.2,145.1,23.8,147.4,22.1,150,20.7,153.1,20.1,154.9,20.8,156.2,21.3],[4,138.3,50.7,143,48.2,145.7,47.6,150.2,47.4,154.9,48.3,156.7,50.9,157.4,54.8,156.2,59,153.7,61.7,149.9,63.9,145.4,64.6,146.5,61.4,146.3,58.2,145.6,55.5,144.3,53.8,142.1,52.5],[4,70.2,-7,70.1,2.4,70.6,5.8,72.9,7.5,75,7.3,75.5,5.4,74,0.8,72.4,-4.3,71.3,-8.9,71.5,-12.6,71.7,-14.5,71.6,-16.1,70.7,-16.5,69,-16,67.7,-12.5,70.2,-12.4]];
// building footprints (local): the BLC cube, B1 (organic windows), B (colonnade, glass top floor), tower A
const VB_CUBE = [68, 138, -84, -43], VB_B1 = [164, 190, -84, -50], VB_B = [166, 182, -50, 28], VB_A = [164, 182, 28, 54];
const vbIn = (u, v, r, m = 0) => u > r[0] - m && u < r[1] + m && v > r[2] - m && v < r[3] + m;
const vbLocal = (x, z) => (x < 1640 || x > 1880 || z < -420 || z > -180) ? null : kmLocal(x, z);
// OSM buildings replaced here (by footprint centre)
function inVienybe(x, z) { const l = vbLocal(x, z); if (!l) return false; const [u, v] = l; return [VB_CUBE, VB_B1, VB_B, VB_A].some(r => vbIn(u, v, r, 1)); }
// the footways mapped across the square are drawn as its dark inlaid lines instead
function vPaveSkip(x, z) { const l = vbLocal(x, z); if (!l) return false; const [u, v] = l; return u > 59 && u < 166 && v > -89 && v < 75.5; }
function vRoadSkip(x, z) { const l = vbLocal(x, z); if (!l) return false; const [u, v] = l; return u > 59 && u < 166 && v > -85 && v < 75.5; }
const vTreeSkip = (x, z) => { const l = vbLocal(x, z); if (!l) return false; const [u, v] = l; return [VB_CUBE, VB_B1, VB_B, VB_A].some(r => vbIn(u, v, r, 2)) || u > 136 && u < 166 && v > -96 && v < -60 || u > 73 && u < 97 && v > 40 && v < 63; };
function vLawnCut(g) {
  if (!(KM.x > G.x0 - 300 && KM.x < G.x1 + 300 && KM.z > G.z0 - 300 && KM.z < G.z1 + 300)) return;
  g.fillStyle = '#000'; g.beginPath(); for (const [u, v] of [[60, -43], [138, -43], [138, -96], [166, -96], [166, 77], [60, 77]]) g.lineTo(...kmWorld(u, v)); g.closePath(); g.fill();
}
let vbGroup = null;
function placeVienybe() { if (KM.x >= G.x0 && KM.x < G.x1 && KM.z >= G.z0 && KM.z < G.z1) { if (!vbGroup) vbGroup = buildVienybe(); TGT.add(vbGroup); } }
function visitVienybe(target) {
  const air = target === 'vienybe-air', top = target === 'vienybe-top';
  if (flying !== air) toggleFly();
  const [u, v, tu, tv] = air ? [118, 110, 112, -20] : top ? [152, -92, 140, 20] : [112, 68, 110, -40];
  const [x, z] = kmWorld(u, v), [tx, tz] = kmWorld(tu, tv);
  travel(x, z); player.feet = air ? KLEV() + 42 : groundAt(x, z); player.ground = !air;
  player.yaw = Math.atan2(x - tx, z - tz); player.pitch = air ? -0.45 : top ? -0.12 : 0.1;
}
function vbTex() {
  const T3 = {};
  { // granite slabs, 1.2 x 0.6 m in a running bond, 6 m tile
    const c = cv(512), g = c.getContext('2d'), s = 512 / 6; g.fillStyle = '#c9c7c2'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 10; r++) for (let k = -1; k < 6; k++) { const x = (k * 1.2 + (r % 2) * 0.6) * s, y = r * 0.6 * s, t = 188 + 26 * ih(r, k, 5);
      g.fillStyle = `rgb(${t},${t - 2},${t - 6})`; g.fillRect(x + 1, y + 1, 1.2 * s - 2, 0.6 * s - 2); }
    for (let i = 0; i < 9000; i++) { const t = ih(i, 1, 9) > 0.5 ? 255 : 90; g.fillStyle = `rgba(${t},${t},${t},0.07)`; g.fillRect(ih(i, 2, 9) * 512, ih(i, 3, 9) * 512, 1.5, 1.5); }
    T3.paving = tex(c, true);
  }
  { // BLC curtain wall: a 6 m x 3.6 m tile of four panels, mullions, a fritted band and a spandrel
    const c = cv(256), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9fb6c6'); gr.addColorStop(0.6, '#6f8ea3'); gr.addColorStop(1, '#5d7b90'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(255,255,255,${0.04 + 0.08 * ih(k, 4, 1)})`; g.fillRect(k * 64, 0, 64, 256); }
    g.fillStyle = 'rgba(235,240,242,0.55)'; for (let y = 176; y < 214; y += 5) g.fillRect(0, y, 256, 2); // fritted stripes
    g.fillStyle = '#3a4a55'; g.fillRect(0, 214, 256, 42); // spandrel
    g.fillStyle = '#c8d0d4'; for (let k = 0; k <= 4; k++) g.fillRect(k * 64 - 2, 0, 4, 256); g.fillRect(0, 212, 256, 4); g.fillRect(0, 0, 256, 3);
    T3.curtain = tex(c, true);
  }
  { // block B / tower A: one bay x one storey, a square deep window in a white grid
    const c = cv(128), g = c.getContext('2d'); g.fillStyle = '#ecebe6'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#b9b8b2'; g.fillRect(22, 18, 84, 4); g.fillRect(22, 18, 4, 92);
    const gr = g.createLinearGradient(0, 22, 0, 108); gr.addColorStop(0, '#3a5970'); gr.addColorStop(1, '#1b2c3a'); g.fillStyle = gr; g.fillRect(26, 22, 78, 88);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(26, 22, 78, 10); g.fillStyle = '#8c949a'; g.fillRect(64, 22, 2, 88);
    T3.grid = tex(c, true);
    const e = cv(512), h = e.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, 512, 512); // 4 x 4 bays, some lit at night
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (ih(i, j, 31) > 0.45) { h.fillStyle = ih(i, j, 7) > 0.5 ? '#ffd9a0' : '#f4efe0'; h.fillRect(i * 128 + 26, j * 128 + 22, 78, 88); }
    T3.gridE = tex(e, true);
  }
  { // B1: the organic windows (whole facade, 40 x 22 m)
    const c = cv(1024, 560), g = c.getContext('2d'), e = cv(1024, 560), h = e.getContext('2d'), s = 1024 / 40;
    g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, 1024, 560); h.fillStyle = '#000'; h.fillRect(0, 0, 1024, 560);
    const rr = (gg, x, y, w, hh, r) => { gg.beginPath(); gg.moveTo(x + r, y); gg.arcTo(x + w, y, x + w, y + hh, r); gg.arcTo(x + w, y + hh, x, y + hh, r); gg.arcTo(x, y + hh, x, y, r); gg.arcTo(x, y, x + w, y, r); gg.closePath(); gg.fill(); };
    for (let f = 0; f < 6; f++) { let x = 0.8 + 1.4 * ih(f, 0, 3); const y = 22 - (f + 1) * 3.55 + 0.55;
      while (x < 38) { const w = 2.2 + 4.2 * ih(f, x | 0, 5), hh = 2.1 + 0.5 * ih(f, x | 0, 6), dy = 0.3 * (ih(f, x | 0, 8) - 0.5);
        if (x + w > 39.2) break;
        const gr = g.createLinearGradient(0, (y + dy) * s, 0, (y + dy + hh) * s); gr.addColorStop(0, '#5e7f97'); gr.addColorStop(1, '#22323f'); g.fillStyle = gr;
        rr(g, x * s, (y + dy) * s, w * s, hh * s, 0.9 * s); if (ih(f, x | 0, 12) > 0.5) { h.fillStyle = '#ffdcae'; rr(h, x * s, (y + dy) * s, w * s, hh * s, 0.9 * s); }
        x += w + 0.7 + 1.6 * ih(f, x | 0, 9); } }
    T3.organic = tex(c, true, false); T3.organicE = tex(e, true, false);
  }
  { // the BLC logo: a teal ring with the b, and "lc"
    const c = cv(512, 256), g = c.getContext('2d'); g.clearRect(0, 0, 512, 256);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 136, 104, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2aa6a0'; g.beginPath(); g.arc(128, 136, 92, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = 'bold 180px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('b', 128, 128);
    g.fillStyle = '#2aa6a0'; g.font = 'bold 190px sans-serif'; g.fillText('lc', 372, 120);
    T3.logo = tex(c, true, false);
  }
  { // wood slats
    const c = cv(128), g = c.getContext('2d'); g.fillStyle = '#8a6646'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${ih(i, 1, 2) > 0.5 ? 60 : 160},${ih(i, 1, 2) > 0.5 ? 40 : 120},20,0.25)`; g.fillRect(0, i * 8, 128, 6); g.fillStyle = 'rgba(30,20,10,0.6)'; g.fillRect(0, i * 8 + 6, 128, 2); }
    T3.wood = tex(c, true);
  }
  return T3;
}
function buildVienybe() {
  const grp = new THREE.Group(), T3 = vbTex(), part = castleParts(grp), Y = VB_Y;
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
  const add = (m, g) => part(m, g.index ? g.toNonIndexed() : g);
  const box = (m, x0, x1, y0, y1, z0, z1) => add(m, kUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), 2));
  const white = M({ color: 0xf2f1ec, roughness: 0.6, emissive: 0x2b2722, emissiveIntensity: 0.04 + 1.5 * night });
  const conc = M({ color: 0xe4e2dc, roughness: 0.75 }), soil = M({ color: 0x3c2f24, roughness: 1 }), wood = M({ map: T3.wood, roughness: 0.8 });
  const steel = M({ color: 0xb9bdbf, roughness: 0.3, metalness: 0.8 }), darkM = M({ color: 0x24282b, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const paving = M({ map: T3.paving, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const wet = new THREE.MeshStandardMaterial({ color: 0x5b6266, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const spray = new THREE.MeshStandardMaterial({ color: 0xe8f2f6, transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.1 });
  const curtain = M({ map: T3.curtain, color: 0xe4edf3, roughness: 0.1, metalness: 0.45, envMapIntensity: 1.6 });
  const store = glassInterior(M({ color: 0x2b3a44, roughness: 0.1, metalness: 0.3, emissive: 0x6a4220, emissiveIntensity: 0.04 + night }), { w: 6, d: 10 });
  const grid = M({ map: T3.grid, emissiveMap: T3.gridE, emissive: 0xffffff, emissiveIntensity: 0.04 + 1.5 * night, roughness: 0.55 });
  const organic = M({ map: T3.organic, emissiveMap: T3.organicE, emissive: 0xffffff, emissiveIntensity: 0.04 + 1.5 * night, roughness: 0.4, metalness: 0.15 });
  const topGlass = M({ color: 0x4f6f86, roughness: 0.06, metalness: 0.7, envMapIntensity: 1.2 }), blueGlass = M({ color: 0x2f6fa6, roughness: 0.08, metalness: 0.6 });
  officeWindows(grid);officeWindows(organic);officeWindows(curtain,true);
  for(const m of [blueGlass,topGlass])glassInterior(m,{w:5.4,d:7});
  const roof = M({ color: 0x4a4c4e, roughness: 0.9 }), logo = new THREE.MeshStandardMaterial({ map: T3.logo, transparent: true, alphaTest: 0.3, emissive: 0xffffff, emissiveMap: T3.logo, emissiveIntensity: 0.1 + night });
  const bushM = [0x3f5f2a, 0x4e6f30, 0x5d7c3a, 0x37522a].map(c => M({ color: c, roughness: 0.95 })), grassM = M({ color: 0xb6a46a, roughness: 0.95 });
  facadeMats.push(white, grid, organic, store); (window.__glow = window.__glow || []).push(logo);
  // ===== the square: granite slabs from the museum steps to the buildings, up to V. Putvinskio g. =====
  { const sh = new THREE.Shape(); [[66, -43], [138, -43], [138, -84.4], [166, -84.4], [166, 76.5], [66, 76.5]].forEach(([u, v], i) => i ? sh.lineTo(u, -v) : sh.moveTo(u, -v));
    const g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, Y + 0.04, 0), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 6); add(paving, g); }
  // the sweeping dark lines inlaid in the paving
  const line = (pts) => { const crv = new THREE.CatmullRomCurve3(pts.map(([u, v]) => new THREE.Vector3(u, 0, v))), n = 90, pos = [];
    for (let i = 0; i < n; i++) { const a = crv.getPoint(i / n), b = crv.getPoint((i + 1) / n), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L * 0.08, nz = dx / L * 0.08, y = Y + 0.05;
      pos.push(a.x - nx, y, a.z - nz, a.x + nx, y, a.z + nz, b.x + nx, y, b.z + nz, a.x - nx, y, a.z - nz, b.x + nx, y, b.z + nz, b.x - nx, y, b.z - nz); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals();
    for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i, 0, 1, 0); add(darkM, g); };
  line([[66, 12], [95, 4], [128, -6], [150, -20], [156, -36], [157, -60], [158, -84]]);
  line([[66, 22], [82, 34], [96, 52], [104, 76]]);
  line([[112, 76], [124, 58], [142, 44], [160, 37], [166, 36]]);
  line([[100, -42], [110, -30], [126, -26], [142, -28], [160, -27]]);
  line([[125, 76], [131, 66], [133, 56]]);
  // ===== raised planting islands: white concrete rims, shrubs and grasses, timber decks =====
  { const rnd = rng(9461);
    for (const b of VB_BEDS) { const kind = b[0], P = []; for (let i = 1; i < b.length; i += 2) P.push([b[i], b[i + 1]]);
      // the rim: the outline pushed out 0.4 m along the averaged edge normals
      let area = 0; for (let i = 0; i < P.length; i++) { const [a, c] = [P[i], P[(i + 1) % P.length]]; area += a[0] * c[1] - c[0] * a[1]; } const sg = area > 0 ? 1 : -1;
      const out = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length]; let n1 = [p[1] - a[1], a[0] - p[0]], n2 = [c[1] - p[1], p[0] - c[0]];
        const l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1; let nx = n1[0] / l1 + n2[0] / l2, nz = n1[1] / l1 + n2[1] / l2; const l = Math.hypot(nx, nz) || 1; return [p[0] + sg * nx / l * 0.4, p[1] + sg * nz / l * 0.4]; });
      const shp = (pts) => { const s = new THREE.Shape(); pts.forEach(([u, v], i) => i ? s.lineTo(u, -v) : s.moveTo(u, -v)); return s; };
      const rim = shp(out); rim.holes.push(new THREE.Path(P.map(([u, v]) => new THREE.Vector2(u, -v))));
      add(conc, kUV(new THREE.ExtrudeGeometry(rim, { depth: 0.5 + 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, Y - 0.2, 0), 2));
      const top = new THREE.ShapeGeometry(shp(P)).rotateX(-Math.PI / 2).translate(0, Y + (kind === 3 ? 0.47 : 0.38), 0); kUV(top, kind === 3 ? 1.6 : 2); add(kind === 3 ? wood : soil, top);
      if (kind === 3) continue;
      // shrubs and ornamental grasses scattered inside the outline
      const inP = (u, v) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > v) !== (P[j][1] > v) && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [u, v] of P) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const n = Math.round(Math.abs(area) / 2 / 0.7);
      for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) { const u = u0 + rnd() * (u1 - u0), v = v0 + rnd() * (v1 - v0); if (!inP(u, v)) continue; k++;
        if (rnd() < 0.3) { const h = 0.6 + rnd() * 0.5; add(grassM, new THREE.ConeGeometry(0.35 + rnd() * 0.2, h, 6, 1, true).translate(u, Y + 0.38 + h / 2, v)); }
        else { const r = 0.3 + rnd() * 0.35; add(bushM[(rnd() * 4) | 0], new THREE.IcosahedronGeometry(r, 0).scale(1, 0.75, 1).rotateY(rnd() * 3).translate(u, Y + 0.38 + r * 0.55, v)); } }
    }
  }
  // ===== the dry fountain: jets from bronze grates, wet slabs around =====
  { const g = new THREE.PlaneGeometry(20, 19).rotateX(-Math.PI / 2).translate(85, Y + 0.045, 51.5); add(wet, g);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const u = 76 + i * 3 + (j % 2) * 1.5, v = 43.5 + j * 3.2; box(darkM, u - 0.25, u + 0.25, Y + 0.04, Y + 0.055, v - 0.25, v + 0.25);
      const h = 1.2 + 2.6 * ih(i, j, 4); grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, h, 6, 1, true).translate(u, Y + h / 2, v), spray)); } }
  // ===== handrails on the flights and wooden bench slats on the Putvinskio steps =====
  { const rail = (pts) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      add(steel, new THREE.CylinderGeometry(0.03, 0.03, L, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); }
      for (const p of pts) add(steel, new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6).translate(p[0], p[1] - 0.475, p[2])); };
    for (const v of [-22, 4, 30, 52]) rail([[59.4, -1 + 0.95, v], [66.2, Y + 0.95, v], [67.2, Y + 0.95, v]]);
    rail([[61.8, -2 + 0.95, 68], [66.2, Y + 0.95, 68], [67.2, Y + 0.95, 68]]);
    // ===== the steps down from V. Putvinskio g. between the BLC cube and B1 =====
    // a narrow straight flight with handrails along B1 (KFL, east), and to the west three steps to a landing from which
    // the curved amphitheatre steps with timber benches fan down to the square, a sloped bed of grasses against the cube
    { const stepM = M({ map: T3.paving, color: 0xf0eee8, roughness: 0.7 }), edgeM = M({ color: 0x86837c, roughness: 0.7 }), tact = M({ color: 0x77797a, roughness: 0.9 });
      const [PU, PV] = VF.P, th = (u, r) => Math.acos((u - PU) / r), at = (r, a) => [PU + r * Math.cos(a), PV + r * Math.sin(a)];
      const ringA = (r0, r1, a0, a1, n = 20) => { const P = []; for (let k = 0; k <= n; k++) P.push(at(r1, a0 + (a1 - a0) * k / n)); for (let k = n; k >= 0; k--) P.push(at(r0, a0 + (a1 - a0) * k / n)); return P; };
      const ring = (r0, r1, ua, ub, n = 24) => { const P = []; for (let k = 0; k <= n; k++) P.push(at(r1, th(ub, r1) + (th(ua, r1) - th(ub, r1)) * k / n)); for (let k = 0; k <= n; k++) P.push(at(r0, th(ua, r0) + (th(ub, r0) - th(ua, r0)) * k / n)); return P; };
      const prism = (m, P, y0, y1, s = 6) => { const sh = new THREE.Shape(); P.forEach(([u, v], i) => i ? sh.lineTo(u, -v) : sh.moveTo(u, -v));
        add(m, kUV(new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), s)); };
      const box6 = (m, x0, x1, y0, y1, z0, z1) => add(m, kUV(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), 6));
      const { R0, t, n, y: FY, uW, uP, uE, top: VT } = VF, R6 = R0 + n * t, stTop = (i) => FY - (i + 1) / 6 + 0.05;
      // the straight flights (light granite): three steps west, nine along B1, and the Putvinskio pavement above them
      for (const f of KFL.filter(f => f.vb)) { const L = f.n * KST.t;
        box6(stepM, f.a0, f.a1, f.y - 1.7, f.y + 0.05, f.s - f.up, f.s); box6(tact, f.a0 + 0.3, f.a1 - 0.3, f.y + 0.05, f.y + 0.062, f.s - 0.9, f.s - 0.3);
        for (let i = 0; i < f.n; i++) { const tp = f.y - KST.h * (i + 1) + 0.05, z = f.s + i * KST.t; box6(stepM, f.a0, f.a1, f.y - f.n * KST.h - 0.7, tp, z, z + KST.t); box6(edgeM, f.a0, f.a1, tp, tp + 0.008, z, z + 0.05); } }
      // the landing
      { const P = [[uW, VT], [uE, VT]]; for (let k = 0; k <= 24; k++) P.push(at(R0, th(uE, R0) + (th(uW, R0) - th(uE, R0)) * k / 24)); prism(stepM, P, Y - 0.7, FY + 0.05);
        prism(edgeM, ring(R0 - 0.06, R0, uP, uE), FY + 0.05, FY + 0.058); }
      // the curved steps, every other one with two curved timber benches
      for (let i = 0; i < n; i++) { const r0 = R0 + i * t, r1 = r0 + t, tp = stTop(i);
        prism(stepM, ring(r0, r1, uP, uE), Y - 0.7, tp); if (i < n - 1) prism(edgeM, ring(r1 - 0.09, r1, uP, uE), tp, tp + 0.008);
        if (i % 2 || i === n - 1) continue;
        const rm = r0 + 0.38, a0 = th(uE - 0.6, rm), a1 = th(uP + 0.6, rm);
        for (const [f0, f1] of [[0.04, 0.46], [0.54, 0.96]]) { const b0 = a0 + (a1 - a0) * f0, b1 = a0 + (a1 - a0) * f1;
          for (let j = 0; j < 4; j++) prism(wood, ringA(rm - 0.22 + j * 0.115, rm - 0.13 + j * 0.115, b0, b1, 16), tp + 0.39, tp + 0.44, 1.5);
          for (const b of [b0 + 0.004, (b0 + b1) / 2, b1 - 0.004]) prism(steel, ringA(rm - 0.18, rm + 0.18, b - 0.0025, b + 0.0025, 1), tp, tp + 0.39); } }
      // the sloped bed against the cube: grasses and shrubs falling from the landing to the square, held by a stepped curb
      { const sl = (r) => FY + 0.2 - (r - R0) / (R6 - R0), NU = 6, NR = 12, pos = [], uvs = [], idx = [];
        for (let a = 0; a <= NR; a++) for (let b = 0; b <= NU; b++) { const r = R0 + (R6 - R0) * a / NR, u = uW + 0.05 + (uP - 0.3 - uW) * b / NU, v = PV + Math.sqrt(r * r - (u - PU) ** 2); pos.push(u, sl(r), v); uvs.push(u / 2, v / 2); }
        for (let a = 0; a < NR; a++) for (let b = 0; b < NU; b++) { const p = a * (NU + 1) + b, q = p + NU + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
        if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const s = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = s; } g.computeVertexNormals(); }
        add(soil, g);
        for (let i = 0; i < n; i++) { const r0 = R0 + i * t, r1 = r0 + t; prism(conc, ring(r0, r1, uW, uP - 0.3), Y - 0.7, stTop(i)); // the mass under the bed
          const v0 = PV + Math.sqrt(r0 * r0 - (uP - PU) ** 2), v1 = PV + Math.sqrt(r1 * r1 - (uP - PU) ** 2); box6(stepM, uP - 0.3, uP, Y - 0.7, sl(r0) + 0.12, v0, v1); }
        prism(stepM, ring(R6 - 0.3, R6, uW, uP), Y - 0.7, sl(R6) + 0.15); prism(stepM, ring(R0 - 0.3, R0, uW, uP - 0.3), FY, FY + 0.32);
        const rnd = rng(5521);
        for (let k = 0; k < 70; k++) { const r = R0 + 0.3 + rnd() * (R6 - R0 - 0.6), u = uW + 0.3 + rnd() * (uP - 0.6 - uW); const v = PV + Math.sqrt(r * r - (u - PU) ** 2), y = sl(r);
          if (rnd() < 0.55) { const h = 0.7 + rnd() * 0.6; add(grassM, new THREE.ConeGeometry(0.3 + rnd() * 0.2, h, 6, 1, true).translate(u, y + h / 2, v)); }
          else { const rr = 0.3 + rnd() * 0.3; add(bushM[(rnd() * 4) | 0], new THREE.IcosahedronGeometry(rr, 0).scale(1, 0.75, 1).rotateY(rnd() * 3).translate(u, y + rr * 0.5, v)); } } }
      // the stepped wall between the fan and the flight along B1, a handrail on it
      { const segs = [[VF.s, VT, -2 + 0.4], [VT, PV + Math.sqrt(R0 * R0 - (uE - PU) ** 2), FY + 0.5]];
        for (let i = 0; i < n; i++) { const r0 = R0 + i * t; segs.push([PV + Math.sqrt(r0 * r0 - (uE - PU) ** 2), PV + Math.sqrt((r0 + t) ** 2 - (uE - PU) ** 2), stTop(i) + 0.45]); }
        for (const [v0, v1, yt] of segs) box6(stepM, uE - 0.2, uE + 0.35, Y - 0.7, yt, v0, v1);
        rail(segs.map(([v0, v1, yt]) => [uE + 0.08, yt + 0.9, (v0 + v1) / 2])); }
      rail([[161, -2 + 0.95, -88.6], [161, -3.5 + 0.95 + 0.2, -84.6], [161, Y + 0.95, -83.4]]); rail([[163.5, -2 + 0.95, -88.6], [163.5, -3.5 + 0.95 + 0.2, -84.6], [163.5, Y + 0.95, -83.4]]);
      for (const u of [145, 151]) rail([[u, -2 + 0.95, -88.6], [u, FY + 0.95 + 0.05, -86.6], [u, FY + 0.95, -85.6]]);
    }
  }
  // ===== lamp posts and benches on the square =====
  { for (const [u, v] of [[78, -40], [104, -40], [128, -40], [74, 18], [100, 14], [122, 24], [150, 10], [96, 66], [124, 70], [152, 72], [150, -60]]) {
      box(steel, u - 0.08, u + 0.08, Y, Y + 7.5, v - 0.08, v + 0.08); box(steel, u - 0.12, u + 0.9, Y + 7.4, Y + 7.6, v - 0.2, v + 0.2); }
    for (const [u, v, r] of [[88, -18, 0.4], [110, -12, -0.3], [120, 16, 0.2], [140, 36, 0.6], [104, 38, -0.5], [150, 0, 1.2]]) {
      const g = new THREE.BoxGeometry(2.2, 0.08, 0.6).rotateY(r).translate(u, Y + 0.45, v); add(wood, kUV(g, 1)); add(steel, new THREE.BoxGeometry(0.1, 0.42, 0.5).rotateY(r).translate(u + Math.cos(r) * 0.8, Y + 0.21, v - Math.sin(r) * 0.8)); add(steel, new THREE.BoxGeometry(0.1, 0.42, 0.5).rotateY(r).translate(u - Math.cos(r) * 0.8, Y + 0.21, v + Math.sin(r) * 0.8)); } }
  // ===== facades =====
  // a vertical face on a fixed coordinate, facing N/S/E/W, textured with a tile of tw x th metres (offset ou)
  const face = (m, dir, fixed, a0, a1, y0, y1, tw, th, ou = 0) => { const w = a1 - a0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ou + uv.getX(i) * w / tw, uv.getY(i) * h / th);
    if (dir === 'S') g.translate((a0 + a1) / 2, (y0 + y1) / 2, fixed); else if (dir === 'N') g.rotateY(Math.PI).translate((a0 + a1) / 2, (y0 + y1) / 2, fixed);
    else if (dir === 'E') g.rotateY(Math.PI / 2).translate(fixed, (y0 + y1) / 2, (a0 + a1) / 2); else g.rotateY(-Math.PI / 2).translate(fixed, (y0 + y1) / 2, (a0 + a1) / 2);
    add(m, g); };
  // --- BLC: a glass cube, the ground floor recessed behind the curtain wall, a flat roof with the skylight grid and the logo
  { const [x0, x1, z0, z1] = VB_CUBE, g0 = Y + 4.6, top = Y + 25.2, r = 1.2;
    face(curtain, 'S', z1, x0, x1, g0, top, 6, 3.6); face(curtain, 'N', z0, x0, x1, g0, top, 6, 3.6); face(curtain, 'E', x1, z0, z1, g0, top, 6, 3.6); face(curtain, 'W', x0, z0, z1, g0, top, 6, 3.6);
    box(steel, x0, x1, g0 - 0.35, g0, z0, z1); // soffit edge
    box(white, x0, x1 - r, Y - 2, g0, z0 + r, z1 - r); // core behind the shop fronts (flush on the lane side)
    face(store, 'S', z1 - r + 0.06, x0, x1 - r, Y, g0 - 0.35, 6, g0 - 0.35 - Y); face(store, 'E', x1 - r + 0.06, z0 + r, z1 - r, Y, g0 - 0.35, 6, g0 - 0.35 - Y); 
    for (let u = x0 + 6; u < x1; u += 6) { box(steel, u - 0.2, u + 0.2, Y, g0, z1 - 0.4, z1); } for (let v = z0 + 6; v < z1; v += 6) box(steel, x1 - 0.4, x1, Y, g0, v - 0.2, v + 0.2);
    box(roof, x0 + 0.05, x1 - 0.05, top - 0.6, top - 0.05, z0 + 0.05, z1 - 0.05); box(steel, x0, x1, top - 0.05, top + 0.9, z0, z0 + 0.3); box(steel, x0, x1, top - 0.05, top + 0.9, z1 - 0.3, z1); box(steel, x0, x0 + 0.3, top - 0.05, top + 0.9, z0, z1); box(steel, x1 - 0.3, x1, top - 0.05, top + 0.9, z0, z1);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) box(topGlass, 100 + i * 2.2, 101.6 + i * 2.2, top - 0.05, top + 0.45, -72 + j * 2.2, -70.4 + j * 2.2);
    box(roof, 76, 84, top, top + 2.2, -70, -62); box(roof, 116, 126, top, top + 1.6, -56, -50);
    // the logo on its frame at the south-west of the roof, read from the square
    const L = new THREE.PlaneGeometry(10, 5).translate(84, top + 3.2, z1 - 3); add(logo, L); const L2 = new THREE.PlaneGeometry(10, 5).rotateY(Math.PI).translate(84, top + 3.2, z1 - 3.05); add(logo, L2);
    box(steel, 79.2, 79.4, top, top + 1.2, z1 - 3.4, z1 - 2.6); box(steel, 88.6, 88.8, top, top + 1.2, z1 - 3.4, z1 - 2.6);
  }
  // --- B1: white with the organic windows, a strip-window end bay, flat roof
  { const [x0, x1, z0, z1] = VB_B1, top = Y + 22;
    face(organic, 'W', x0, z0, z1, Y, top, 40, 22); face(organic, 'N', z0, x0, x1, Y - 3, top, 40, 22, 0.15);
    face(grid, 'E', x1, z0, z1, Y, top, 2.6, 3.6); face(white, 'S', z1, x0, x1, Y, top, 4, 4);
    box(white, x0 + 0.2, x1 - 0.2, top - 0.5, top + 0.6, z0 + 0.2, z1 - 0.2); box(roof, x0 + 0.5, x1 - 0.5, top + 0.6, top + 0.65, z0 + 0.5, z1 - 0.5);
    box(white, x0 - 0.3, x1 + 0.3, top + 0.6, top + 1.1, z0 - 0.3, z0 + 0.4); box(white, x0 - 0.3, x0 + 0.4, top + 0.6, top + 1.1, z0, z1);
  }
  // --- B: the long block, the ground floor colonnade on the square, five storeys of the window grid, the glass top floor under a thin roof
  { const [x0, x1, z0, z1] = VB_B, g0 = Y + 4.8, gTop = g0 + 5 * 3.4, top = gTop + 3.5;
    face(grid, 'W', x0, z0, z1, g0, gTop, 2.6, 3.4); face(grid, 'E', x1, z0, z1, g0, gTop, 2.6, 3.4); face(grid, 'S', z1, x0, x1, g0, gTop, 2.6, 3.4); face(grid, 'N', z0, x0, x1, g0, gTop, 2.6, 3.4);
    box(white, x0 + 0.01, x1 - 0.01, g0 - 0.6, g0, z0, z1); // the band over the colonnade
    box(white, x0 + 3.2, x1, Y, g0 - 0.6, z0, z1); face(store, 'W', x0 + 3.14, z0, z1, Y, g0 - 0.6, 6, g0 - 0.6 - Y); face(store, 'S', z1 + 0.06, x0 + 3.2, x1, Y, g0 - 0.6, 6, g0 - 0.6 - Y);
    for (let v = z0 + 2.6; v < z1; v += 5.2) add(white, kUV(new THREE.CylinderGeometry(0.42, 0.42, g0 - 0.6 - Y, 16).translate(x0 + 0.8, (Y + g0 - 0.6) / 2, v), 2));
    box(white, x0 + 1, x1 - 1, gTop, top, z0 + 1, z1 - 1); face(topGlass, 'W', x0 + 0.99, z0 + 1, z1 - 1, gTop, top, 3, 3.5); face(topGlass, 'E', x1 - 0.99, z0 + 1, z1 - 1, gTop, top, 3, 3.5); face(topGlass, 'S', z1 - 0.99, x0 + 1, x1 - 1, gTop, top, 3, 3.5); face(topGlass, 'N', z0 + 0.99, x0 + 1, x1 - 1, gTop, top, 3, 3.5);
    for (let v = z0 + 1; v <= z1 - 1; v += 3) { box(steel, x0 + 0.92, x0 + 1.02, gTop, top, v - 0.04, v + 0.04); box(steel, x1 - 1.02, x1 - 0.92, gTop, top, v - 0.04, v + 0.04); }
    box(white, x0 - 1.6, x1 + 1.2, top, top + 0.45, z0 - 0.5, z1 + 1.6); box(steel, x0 - 1.6, x1 + 1.2, top - 0.02, top + 0.02, z0 - 0.5, z1 + 1.6); // the overhanging roof slab
    box(white, 171, 179, Y, gTop, 23, 28.2);
  }
  // --- A: the tower, a white window grid on a column storey, the blue glass slot at the corner, the bc mark at the top
  { const [x0, x1, z0, z1] = VB_A, g0 = Y + 4.4, top = Y + 40;
    face(grid, 'W', x0, z0 + 3, z1, g0, top, 2.6, 3.2); face(grid, 'S', z1, x0, x1, g0, top, 2.6, 3.2); face(grid, 'E', x1, z0, z1, g0, top, 2.6, 3.2); face(grid, 'N', z0, x0 + 2.6, x1, g0, top, 2.6, 3.2);
    box(blueGlass, x0 - 0.05, x0 + 2.6, g0, top + 0.6, z0, z0 + 3); // the blue glass slot
    box(white, x0 + 2.6, x1, top, top + 0.8, z0, z1); box(roof, x0 + 3, x1 - 0.4, top + 0.8, top + 0.85, z0 + 0.4, z1 - 0.4);
    box(white, x0 + 1.5, x1 - 1.5, Y, g0, z0 + 1.5, z1 - 1.5); face(store, 'W', x0 + 1.44, z0 + 1.5, z1 - 1.5, Y, g0, 6, g0 - Y); face(store, 'S', z1 - 1.44, x0 + 1.5, x1 - 1.5, Y, g0, 6, g0 - Y);
    for (const [u, v] of [[x0 + 0.4, z1 - 0.4], [x1 - 0.4, z1 - 0.4], [x0 + 0.4, z0 + 7], [x0 + 0.4, z0 + 15], [(x0 + x1) / 2, z1 - 0.4]]) box(white, u - 0.35, u + 0.35, Y, g0, v - 0.35, v + 0.35);
    box(white, x0, x1, g0 - 0.5, g0, z0, z1);
    const mk = new THREE.PlaneGeometry(4, 4).rotateY(-Math.PI / 2).translate(x0 - 0.06, top - 3, z0 + 8); add(logo, mk);
  }
  // flags in front of the cube
  flyingFlag(grp, false, 72, Y + 11, -38, 1.3, 0.4); flyingFlag(grp, true, 75, Y + 11, -38, 1.3, 1.6);
  for (const u of [72, 75]) box(steel, u - 0.06, u + 0.06, Y, Y + 11, -38.06, -37.94);
  part.finish();
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  grp.userData.flagSite = { x: KM.x + 110, z: KM.z - 20 };
  grp.position.set(KM.x, KLEV(), KM.z); grp.rotation.y = -KM.a;
  return grp;
}
