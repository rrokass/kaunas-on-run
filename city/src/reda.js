// --- Rėda shopping centre (V. Krėvės pr. 49, Dainava): a grey concrete 1980s block with a recessed shop colonnade, engraved RĖDA
//     letters and two sign piers, a rounded corner, and the dark rounded wing (Boulder House) with a glass link; parking in front ---
const RD = { x: 5300, z: -2395, a: 0.70727 };
const RCOS = Math.cos(RD.a), RSIN = Math.sin(RD.a);
const rdWorld = (u, w) => [RD.x + u * RCOS + w * RSIN, RD.z - u * RSIN + w * RCOS];
const rdLocal = (x, z) => { const dx = x - RD.x, dz = z - RD.z; return [dx * RCOS - dz * RSIN, dx * RSIN + dz * RCOS]; };
const inReda = (x, z) => { const [u, w] = rdLocal(x, z); return u > -48 && u < 60 && w > -27 && w < 29; };
const RD_ARC = []; for (let k = 0; k <= 6; k++) { const t = k / 6 * Math.PI / 2; RD_ARC.push([-1.2 + 2.6 * Math.sin(t), 21.9 + 2.6 * Math.cos(t)]); } // rounded front corner
const RD_MAIN = [[-46.6, 24.5], ...RD_ARC, [1.3, 16.5], [4.3, 16.5], [4.3, 10.9], [10.8, 10.9], [10.7, -11.8], [14.5, -11.8], [14.5, -13.7], [7.9, -13.8], [7.8, -25.7], [-22.8, -25.8], [-22.7, -19.9], [-40.6, -19.9], [-40.5, 4.2], [-45, 4.2], [-44.9, 21.3], [-46.6, 21.3]];
const RD_LINK = [[10.7, 1.0], [27.5, 1.0], [27.5, -11.8], [10.7, -11.8]];
const RD_WING = [[27.5, 1.0], [27.6, 27.0], [35.1, 27.4], [42.4, 25.7], [48.9, 21.9], [53.9, 16.5], [57.2, 9.7], [58.4, 2.3], [58.4, -11.8], [27.5, -11.8]];
const RC = ['#a3a69f', 150, 215], RJ = ['#7b7e78', 95, 225], RDK = ['#6c706c', 120, 215], RGL = ['#2b353e', 40, 35], RMU = ['#4a4f55', 150, 120];
function rdText(g, F, txt, x, y, size, col, align = 'center', weight = '600') { g.save(); g.translate(x, y); g.scale(0.02, -0.02); g.font = `${weight} ${size * 50}px Barlow, Arial, sans-serif`; g.textAlign = align; g.fillStyle = F(col); g.fillText(txt, 0, 0); g.restore(); }
function rdBoard(g, F, x, y, w, h, bg, lines) { lmRect(g, F, ['#e9e9e6', 175, 120], x - 0.05, y - 0.05, w + 0.1, h + 0.1); lmRect(g, F, bg, x, y, w, h); for (const [t, ty, s, c, wt] of lines) rdText(g, F, t, x + w / 2, y + ty, s, c, 'center', wt || '700'); }
function rdRibbon(g, F, x0, x1, y0, y1, step = 1.6) { lmRect(g, F, RMU, x0 - 0.08, y0 - 0.08, x1 - x0 + 0.16, y1 - y0 + 0.16); lmRect(g, F, RGL, x0, y0, x1 - x0, y1 - y0); for (let x = x0 + step; x < x1 - 0.2; x += step) lmRect(g, F, RMU, x - 0.04, y0, 0.08, y1 - y0); }
function rdTileMat(w, h, draw, ppm = 20) { const m = lmMat(paintSet(w, h, ppm, (g, F) => { g.translate(0, 1); draw(g, F); }, 3)); m.userData.tile = [w, h]; return m; }
function rdInside(poly, x, z) { let a = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) a = !a; } return a; }
function rdFace(grp, mat, w, h, cx, y0, cz) { // a facade plane without the below-ground margin lmFace adds
  const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, (LB + uv.getY(k) * h) / (h + LB));
  return lmAdd(grp, geo.translate(cx, y0, cz), mat); }
function buildReda() {
  const grp = new THREE.Group(), add = (geo, mat, cast = true) => lmAdd(grp, geo, mat, cast);
  let gy = 1e9; for (const [u, w] of RD_MAIN.concat(RD_WING)) { const [x, z] = rdWorld(u, w); gy = Math.min(gy, H(x, z)); }
  const HM = 11, HR = 4.5, HL = 7.5, HW = 8.5, FW = 45.4, FX = -46.6; // heights: main, ground-floor recess, glass link, wing; front width and start
  // --- materials ---
  const concWin = rdTileMat(12, HM + 1, (g, F) => { lmRect(g, F, RC, 0, -1, 12, HM + 1); lmRect(g, F, RDK, 0, -1, 12, 1.3); for (const y of [4.5, 8.0, HM - 0.6]) lmRect(g, F, RJ, 0, y, 12, 0.05); lmRect(g, F, RJ, 5.98, 0.3, 0.05, HM - 0.9); lmRect(g, F, RJ, 11.95, 0.3, 0.05, HM - 0.9); rdRibbon(g, F, 1.2, 10.8, 8.5, 10.0); });
  const concPlain = rdTileMat(12, HM + 1, (g, F) => { lmRect(g, F, RC, 0, -1, 12, HM + 1); lmRect(g, F, RDK, 0, -1, 12, 1.3); for (const y of [4.5, 8.0, HM - 0.6]) lmRect(g, F, RJ, 0, y, 12, 0.05); lmRect(g, F, RJ, 5.98, 0.3, 0.05, HM - 0.9); lmRect(g, F, RJ, 11.95, 0.3, 0.05, HM - 0.9); });
  const DKC = ['#434952', 120, 160], DKL = ['#8d939b', 150, 150];
  const wingM = rdTileMat(12, HW + 1, (g, F) => { lmRect(g, F, DKC, 0, -1, 12, HW + 1); g.strokeStyle = F(DKL); g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 1.5); g.lineTo(6, HW - 0.8); g.lineTo(12, 1.5); g.moveTo(0, HW - 2.6); g.lineTo(3.5, 4.2); g.moveTo(12, HW - 2.6); g.lineTo(8.5, 4.2); g.stroke();
    lmRect(g, F, ['#2f343a', 110, 150], 0, HW - 0.4, 12, 0.4); rdRibbon(g, F, 0.6, 5.4, 0.4, 3.1, 1.2); lmRect(g, F, ['#e3c13c', 170, 160], 7.2, 0.6, 1.6, 2.2); lmRect(g, F, ['#2a6fa8', 170, 160], 9.2, 0.6, 1.6, 2.2); });
  const wingBack = rdTileMat(12, HW + 1, (g, F) => { lmRect(g, F, DKC, 0, -1, 12, HW + 1); lmRect(g, F, ['#2f343a', 110, 150], 0, HW - 0.4, 12, 0.4); g.strokeStyle = F(DKL); g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 1.5); g.lineTo(6, HW - 0.8); g.lineTo(12, 1.5); g.stroke(); });
  const glassM = rdTileMat(6, HW + 1, (g, F) => { lmRect(g, F, RMU, 0, -1, 6, HW + 1); lmRect(g, F, ['#33414d', 40, 30], 0, 0, 6, HW - 0.5); for (let x = 0; x <= 6; x += 1.5) lmRect(g, F, RMU, x - 0.05, 0, 0.1, HW - 0.5); for (const y of [0, 3.4, 6.2]) lmRect(g, F, RMU, 0, y - 0.05, 6, 0.1); lmRect(g, F, RMU, 0, HW - 0.5, 6, 0.5); });
  const roofM = new THREE.MeshStandardMaterial({ color: 0x5f6266, roughness: 0.95, side: THREE.DoubleSide }), parM = new THREE.MeshStandardMaterial({ color: 0x9ea19a, roughness: 0.9 });
  const skyM = new THREE.MeshStandardMaterial({ color: 0xe8ebec, roughness: 0.5 }), hvacM = new THREE.MeshStandardMaterial({ color: 0x8b8f93, roughness: 0.6, metalness: 0.3 }), wingRoofM = new THREE.MeshStandardMaterial({ color: 0x45484d, roughness: 0.9, side: THREE.DoubleSide });
  for(const m of [concWin,wingM,glassM])glassInterior(m,{paint:true,w:6,d:9});
  // --- walls from a footprint: one textured plane per edge, facing out; tiles repeat along the wall ---
  const walls = (poly, h, pick, skip) => { const n = poly.length;
    for (let i = 0; i < n; i++) { const [px, pz] = poly[i], [qx, qz] = poly[(i + 1) % n], L = Math.hypot(qx - px, qz - pz); if (L < 0.05 || (skip && skip(px, pz, qx, qz))) continue;
      const mx = (px + qx) / 2, mz = (pz + qz) / 2; let nx = (qz - pz) / L, nz = -(qx - px) / L; if (rdInside(poly, mx + nx * 0.2, mz + nz * 0.2)) { nx = -nx; nz = -nz; }
      const m = pick(px, pz, qx, qz), [tw, th] = m.userData.tile, geo = new THREE.PlaneGeometry(L, h + 1).translate(0, (h + 1) / 2 - 1, 0), uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * L / tw, uv.getY(k) * (h + 1) / th);
      add(geo.rotateY(Math.atan2(nx, nz)).translate(mx, 0, mz), m); } };
  const cap = (poly, h, mat) => { const sh = new THREE.Shape(poly.map(([u, w]) => new THREE.Vector2(u, -w))); add(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, h, 0), mat, false);
    for (let i = 0; i < poly.length; i++) { const [px, pz] = poly[i], [qx, qz] = poly[(i + 1) % poly.length], L = Math.hypot(qx - px, qz - pz); if (L < 0.05) continue; add(new THREE.BoxGeometry(L + 0.3, 0.55, 0.3).rotateY(Math.atan2(-(qz - pz), qx - px)).translate((px + qx) / 2, h + 0.27, (pz + qz) / 2), parM); } };
  const isFront = (px, pz, qx, qz) => pz > 24.45 && qz > 24.45;
  walls(RD_MAIN, HM, (px, pz, qx, qz) => Math.abs(pz - qz) < 0.5 && pz < 0 ? concPlain : concWin, isFront); cap(RD_MAIN, HM, roofM);
  walls(RD_LINK, HL, (px, pz, qx, qz) => pz > 0.9 && qz > 0.9 ? glassM : concPlain, (px, pz, qx, qz) => px > 27.4 && qx > 27.4); cap(RD_LINK, HL, roofM);
  walls(RD_WING, HW, (px, pz, qx, qz) => px < 27.7 && qx < 27.7 ? glassM : (pz < -11 && qz < -11) || (px > 58 && qx > 58) ? wingBack : wingM); cap(RD_WING, HW, wingRoofM);
  // raised back hall over the main block, rooftop skylights and plant
  { const bx0 = -40.6, bx1 = 7.8, bz0 = -19.9, bz1 = 12, h = 2.3; add(new THREE.BoxGeometry(bx1 - bx0, h, bz1 - bz0).translate((bx0 + bx1) / 2, HM + h / 2, (bz0 + bz1) / 2), parM); add(new THREE.PlaneGeometry(bx1 - bx0 - 0.2, bz1 - bz0 - 0.2).rotateX(-Math.PI / 2).translate((bx0 + bx1) / 2, HM + h + 0.01, (bz0 + bz1) / 2), roofM, false);
    for (let u = -36; u <= 2; u += 7.5) for (const w of [-14, -4, 6]) add(new THREE.BoxGeometry(3, 0.5, 1.5).translate(u, HM + h + 0.25, w), skyM);
    for (const [u, w] of [[-30, 18], [-14, 19], [-40, 9]]) add(new THREE.BoxGeometry(2.4, 1.4, 1.6).translate(u, HM + 0.7, w), hvacM);
    for (let u = 33; u <= 52; u += 6.5) for (const w of [-6, 4, 14]) if (rdInside(RD_WING, u, w)) add(new THREE.BoxGeometry(2.6, 0.45, 1.3).translate(u, HW + 0.22, w), skyM); }
  // --- the front: upper wall with the engraved RĖDA letters, ribbon windows and the shopping-centre lettering ---
  const front = lmFaceMat(FW, HM - HR, (g, F) => {
    g.translate(0, LB); lmRect(g, F, RC, 0, -LB, FW, HM - HR + LB);
    lmRect(g, F, RJ, 0, HM - HR - 0.6, FW, 0.05); for (let x = 6; x < FW; x += 6) lmRect(g, F, RJ, x, 0, 0.05, HM - HR - 0.6);
    rdRibbon(g, F, 1.0, 9.6, 4.0, 5.6); rdRibbon(g, F, 10.4, 21.2, 4.0, 5.6);
    for (const [ch, x] of [['R', 3.0], ['Ė', 7.6], ['D', 11.6], ['A', 16.2]]) { g.save(); g.translate(x, 0.4); g.scale(0.02, -0.02); g.font = `300 ${4.4 * 50}px Barlow, Arial, sans-serif`; g.lineWidth = 3; g.strokeStyle = F(['#7d817b', 85, 220]); g.strokeText(ch, 0, 0); g.restore(); }
    lmRect(g, F, RDK, 22, 0, 6.2, HM - HR - 0.6); rdRibbon(g, F, 22.4, 27.8, 0.7, 2.6, 1.8); rdRibbon(g, F, 22.4, 27.8, 3.6, 5.4, 1.8);
    lmRect(g, F, RDK, 31.6, 0, 8.4, HM - HR - 0.6); rdRibbon(g, F, 32.4, 39.2, 3.6, 5.4, 1.7);
    g.strokeStyle = F(['#e4e2dc', 190, 150]); g.lineWidth = 0.05; g.strokeRect(35, 1.3, 3.6, 1.3); for (const [cx, r] of [[35.8, 0.45], [36.8, 0.6], [37.8, 0.45]]) { g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; g.moveTo(cx - Math.cos(a) * r, 1.95 - Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * r, 1.95 + Math.sin(a) * r); } g.stroke(); }
    rdText(g, F, 'P R E K Y B O S   C E N T R A S', 36.4, 0.55, 0.3, ['#3c3f3d', 100, 200], 'center', '500'); rdText(g, F, 'I-V 9-19   VI 9-16', 36.4, 0.12, 0.26, ['#3c3f3d', 100, 200], 'center', '700');
  });
  rdFace(grp, front, FW, HM - HR, FX + FW / 2, HR, 24.5);
  // ground floor: glazed shopfronts set back behind square pillars, under the concrete soffit
  const shops = lmFaceMat(FW, HR, (g, F) => {
    g.translate(0, LB); lmRect(g, F, ['#3a3f44', 110, 140], 0, -LB, FW, HR + LB); lmRect(g, F, RDK, 0, 0, FW, 0.35);
    const warm = ['#d9b77a', 60, 60], dark = ['#26303a', 40, 30];
    for (let x = 0.3; x < FW - 0.5; x += 2.2) { const lit = x < 16 || (x > 38 && x < 43); lmRect(g, F, lit ? warm : dark, x, 0.4, 2.0, 3.6); if (lit) for (let k = 0; k < 3; k++) lmRect(g, F, ['#fff4d8', 50, 40], x + 0.3 + k * 0.6, 3.4, 0.25, 0.12); }
    for (let x = 0; x < FW; x += 2.2) lmRect(g, F, RMU, x, 0.35, 0.12, 3.75); lmRect(g, F, RMU, 0, 3.0, FW, 0.08); lmRect(g, F, RMU, 0, 4.0, FW, 0.3);
    for (const dx of [5.5, 34.0]) { lmRect(g, F, ['#1b2026', 30, 40], dx, 0.35, 2.4, 2.6); lmRect(g, F, RMU, dx + 1.17, 0.35, 0.06, 2.6); }
  });
  lmFace(grp, shops, FW, HR, FX + FW / 2, 0, 22.3, 0);
  add(new THREE.PlaneGeometry(FW, 2.2).rotateX(Math.PI / 2).translate(FX + FW / 2, HR, 23.4), parM, false); // soffit
  add(new THREE.BoxGeometry(0.4, HR, 2.2).translate(-1.4, HR / 2, 23.4), parM); // end of the colonnade by the rounded corner
  for (let u = FX + 5.6; u < -2; u += 5.6) add(new THREE.BoxGeometry(0.65, HR, 0.65).translate(u, HR / 2, 24.05), parM);
  // sign piers: the climbing-centre / parcel / restaurant pier, and the tenants' board pier by the rounded corner
  const pier1 = lmFaceMat(3.4, 10.6, (g, F) => { g.translate(0, LB); lmRect(g, F, RC, 0, -LB, 3.4, 10.6 + LB);
    lmRect(g, F, ['#e9e9e6', 175, 120], 0.2, 7.3, 3.0, 2.8); lmRect(g, F, ['#33b3b5', 160, 120], 0.3, 7.4, 2.8, 2.6);
    g.fillStyle = F(['#f2c230', 170, 120]); g.beginPath(); g.moveTo(0.4, 9.2); for (let k = 0; k <= 8; k++) g.lineTo(0.4 + k * 0.325, k % 2 ? 9.75 : 9.35); g.lineTo(2.99, 9.2); g.closePath(); g.fill();
    g.fillStyle = F(['#ffffff', 175, 120]); for (const [ex, es] of [[1.25, 0.55], [2.05, 0.4]]) { g.beginPath(); g.ellipse(ex, 8.25 + es * 0.4, es * 0.65, es * 0.45, 0, 0, 7); g.fill(); g.fillRect(ex - es * 0.55, 7.85, es * 0.25, es * 0.5); g.fillRect(ex + es * 0.25, 7.85, es * 0.25, es * 0.5); }
    rdText(g, F, 'laipiojimo centras', 1.7, 7.55, 0.28, ['#ffffff', 175, 120], 'center', '600');
    rdBoard(g, F, 0.25, 5.6, 2.9, 1.25, ['#ffffff', 170, 120], [['pigu.lt', 0.32, 0.75, ['#3a3f4a', 150, 120], '800']]);
    lmRect(g, F, ['#2f4a8a', 160, 120], 0.15, 5.1, 3.1, 0.38); rdText(g, F, 'PREKIŲ ATSIĖMIMO PUNKTAS', 1.7, 5.2, 0.17, ['#ffffff', 175, 120]);
    g.fillStyle = F(['#e9e9e6', 175, 120]); g.beginPath(); g.arc(1.7, 3.8, 0.82, 0, 7); g.fill(); g.fillStyle = F(['#9b2232', 160, 120]); g.beginPath(); g.arc(1.7, 3.8, 0.76, 0, 7); g.fill(); rdText(g, F, 'PATATA', 1.7, 3.68, 0.26, ['#ffffff', 175, 120]);
    lmRect(g, F, ['#e3c13c', 165, 120], 2.6, 1.2, 0.35, 0.45); });
  { const u0 = FX + 28.2, u1 = FX + 31.6, d = 0.8, h = 10.6, side = lmMat(paintSet(1, 1, 8, (g, F) => lmRect(g, F, RC, 0, 0, 1, 1))); add(new THREE.BoxGeometry(u1 - u0, h, d).translate((u0 + u1) / 2, h / 2, 24.5 + d / 2), side); lmFace(grp, pier1, u1 - u0, h, (u0 + u1) / 2, 0, 24.5 + d + 0.01, 0); }
  const pier2 = lmFaceMat(4.6, 10.8, (g, F) => { g.translate(0, LB); lmRect(g, F, RC, 0, -LB, 4.6, 10.8 + LB);
    rdBoard(g, F, 0.2, 8.6, 4.2, 2.0, ['#2f7277', 150, 120], [['elmo', 0.85, 0.95, ['#ffffff', 175, 120], '700'], ['LED ŠVIESTUVAI', 0.25, 0.3, ['#ffffff', 175, 120]]]);
    rdBoard(g, F, 0.2, 7.3, 4.2, 1.1, ['#e8834a', 160, 120], [['Židiniai ir kaminai', 0.36, 0.38, ['#ffffff', 175, 120]]]);
    const B = [[['#f3d21c', 165, 120], 'LIETUVOS PAŠTAS', '#2b2b2b'], [['#f4f2ee', 170, 120], 'Super Prekės', '#d63a3a'], [['#2a2d33', 150, 120], 'PadangosPlius.lt', '#f3d21c'], [['#f4f2ee', 170, 120], 'SPORTAS · BUITIS', '#5a5d63'], [['#f4f2ee', 170, 120], 'PARTNER', '#30353a'], [['#f4f2ee', 170, 120], 'Travel You', '#b0306a'], [['#dcefd2', 165, 120], 'Lordina', '#2f8a3f'], [['#f4f2ee', 170, 120], 'RAKTŲ DIRBTUVĖ', '#30353a']];
    B.forEach(([bg, t, c], k) => { const col = k % 2, row = k >> 1, x = 0.2 + col * 2.15, y = 6.0 - row * 1.2; rdBoard(g, F, x, y, 2.05, 1.05, bg, [[t, 0.4, t.length > 12 ? 0.21 : 0.3, [c, 150, 120]]]); });
    rdBoard(g, F, 2.35, 1.55, 2.05, 0.6, ['#f4f2ee', 170, 120], [['PATALPŲ NUOMA', 0.22, 0.22, ['#30353a', 150, 120]]]); });
  { const u0 = FX + 40.0, u1 = FX + 44.6, d = 0.45, h = 10.8, side = lmMat(paintSet(1, 1, 8, (g, F) => lmRect(g, F, RC, 0, 0, 1, 1))); add(new THREE.BoxGeometry(u1 - u0, h, d).translate((u0 + u1) / 2, h / 2, 24.5 + d / 2), side); lmFace(grp, pier2, u1 - u0, h, (u0 + u1) / 2, 0, 24.5 + d + 0.01, 0); }
  // big RĖDA sign over the glass link, the way it hangs today
  { const sg = lmFaceMat(9, 1.6, (g, F) => { g.translate(0, LB); lmRect(g, F, ['#33b3b5', 160, 120], 0, -LB, 9, 1.6 + LB); rdText(g, F, 'RĖDA', 4.5, 0.25, 1.25, ['#ffffff', 180, 120], 'center', '800'); }); rdFace(grp, sg, 9, 1.6, 19, HL - 2.2, 1.05); }
  // --- pavement and parking in front, draped on the ground ---
  const geos = { tiles: [], asph: [], line: [] };
  const drape = (list, u0, u1, w0, w1, nu, nw, yo, sc) => { const pos = [], uv = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { const u = u0 + (u1 - u0) * i / nu, w = w0 + (w1 - w0) * j / nw, [x, z] = rdWorld(u, w); pos.push(u, H(x, z) - gy + yo, w); uv.push(x / sc, z / sc); if (i && j) { const o = i * (nw + 1) + j; idx.push(o - nw - 2, o - nw - 1, o - 1, o - 1, o - nw - 1, o); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); list.push(g); };
  drape(geos.tiles, FX, 1.4, 22.3, 25.9, 24, 2, 0.14, T.tiles.scale);
  drape(geos.asph, FX - 1, 27.5, 25.9, 40.6, 30, 8, 0.1, T.asphalt.scale); drape(geos.asph, 27.5, 62, 27.6, 40.6, 14, 6, 0.1, T.asphalt.scale);
  const line = (u0, w0, u1, w1) => { const L = Math.hypot(u1 - u0, w1 - w0), [x, z] = rdWorld((u0 + u1) / 2, (w0 + w1) / 2); geos.line.push(new THREE.PlaneGeometry(L, 0.12).rotateX(-Math.PI / 2).rotateY(Math.atan2(-(w1 - w0), u1 - u0)).translate((u0 + u1) / 2, H(x, z) - gy + 0.16, (w0 + w1) / 2)); };
  for (let u = FX + 1; u <= 25; u += 2.6) { line(u, 26.2, u, 30.6); line(u, 35.6, u, 40.2); }
  line(FX + 1, 30.6, 25, 30.6); line(FX + 1, 35.6, 25, 35.6);
  for (let u = 30; u <= 60; u += 2.6) line(u, 35.6, u, 40.2);
  const merged = (list, m) => { if (list.length) add(mergeGeometries(list), m, false); list.forEach(g => g.dispose()); };
  merged(geos.tiles, pbr(T.tiles, { roughness: 1, color: 0xd8d4cc }, -1)); merged(geos.asph, pbr(T.asphalt, { roughness: 1 }, -2)); merged(geos.line, new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  grp.position.set(RD.x, gy, RD.z); grp.rotation.y = RD.a; grp.updateMatrixWorld(true);
  return grp;
}
let rdGroup = null;
function placeReda() { if (RD.x >= G.x0 && RD.x < G.x1 && RD.z >= G.z0 && RD.z < G.z1) { if (!rdGroup) rdGroup = buildReda(); TGT.add(rdGroup); window.__rdg = rdGroup; } }
function rdLawnCut(g) { // no lawn (or grass blades) on the shopping centre, its pavement and its car park
  if (!(RD.x > G.x0 - 120 && RD.x < G.x1 + 120 && RD.z > G.z0 - 120 && RD.z < G.z1 + 120)) return;
  g.fillStyle = '#000'; for (const q of [[-48, 22, 28.5, 41], [27, 62.5, 27, 41], [-48, 60, -27, 29]]) { g.beginPath(); for (const [u, w] of [[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]]) g.lineTo(...rdWorld(u, w)); g.closePath(); g.fill(); }
}
