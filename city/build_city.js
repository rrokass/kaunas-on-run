// Assembles city/index.html (streamed whole-city game) from ../game.html and the parts in src/
const fs = require('fs'), path = require('path');
const P = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let s = fs.readFileSync(path.join(__dirname, '..', 'game.html'), 'utf8');
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n} matches for: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const cut = (a, b, txt) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('cut markers missing: ' + a.slice(0, 60)); s = s.slice(0, i) + txt + s.slice(j); };

// --- page shell ---
rep('<title>Kaunas old town walk</title>', '<title>Kaunas 3D city walk</title>');
s = s.replace(/<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="A first-person 3D walk and flight through all of Kaunas, Lithuania: about 99,000 OpenStreetMap buildings in all 11 districts, streamed in configurable blocks on real terrain with the Nemunas and Neris valleys. Procedural PBR materials, physical sky and time of day, a radar and a GTA-style full map on M with waypoints and district travel.">');
rep('<h1>Kaunas old town</h1>', '<h1>Kaunas</h1>');
rep('<script type="application/json" id="kdata">__KDATA__</script>\n', '');
rep('<div id="top"><button id="flyBtn"', '<div id="top"><select id="dsel" aria-label="Travel to a district"></select><button id="flyBtn"');
rep('#top input{accent-color', '#dsel{font:500 14px Barlow,sans-serif;color:var(--ink);background:#ffffff14;border:1px solid #ffffff40;border-radius:8px;min-height:34px;padding:0 8px;max-width:170px}#dsel option{background:#1b1e23}\n#top input{accent-color');
rep('<b>M</b> map · <b>Esc</b>', '<b>M</b> map · <b>T</b> travel to waypoint · <b>Esc</b>');
rep('click to set a waypoint · right-click to clear · M to close', 'click to set a waypoint · right-click to clear · T travel there · M to close');
rep('@media(max-width:700px){', '@media(max-width:700px){#dsel{max-width:110px}');

// --- 1. data, terrain, water: streamed version ---
cut('const D = JSON.parse($(\'kdata\').textContent);', '/* =====================================================================\n   2.', P('sec1.js') + '\n');

// --- 3. renderer: altitude-aware fog ---
rep('function setHour(h) {', 'let fogBase = 0.0016;\nfunction setHour(h) {\n  updateRotuseClock(h);');
rep('scene.fog.density = 0.0012 + 0.0011 * gold + 0.0008 * night;', 'fogBase = 0.0012 + 0.0011 * gold + 0.0008 * night; scene.fog.density = fogBase;');

// --- 4. builders: build into the current chunk group, share materials ---
rep('const groundGroup = new THREE.Group(); scene.add(groundGroup);', 'let TGT = scene; // group the builders add to\nconst MC = new Map(), mat = (k, f) => { if (!MC.has(k)) MC.set(k, f()); return MC.get(k); };');
rep('function buildPaving() { // squares, yards and pavements of the old town (cobbles) and Naujamiestis (slabs)\n  for (const [x0, z0, x1, z1, kind] of PAVED) {',
  'function buildPaving() { // squares, yards and pavements of the old town (cobbles) and Naujamiestis (slabs)\n  for (const [px0, pz0, px1, pz1, kind] of PAVED) {\n    const x0 = Math.max(px0, G.x0), z0 = Math.max(pz0, G.z0), x1 = Math.min(px1, G.x1), z1 = Math.min(pz1, G.z1); if (x1 - x0 < 8 || z1 - z0 < 8) continue;');
rep("const m = new THREE.Mesh(g, pbr(T[kind], { roughness: 1, color: kind === 'tiles' ? 0xd8d4cc : 0xffffff }, -0.5)); m.receiveShadow = true; groundGroup.add(m);",
  "const m = new THREE.Mesh(g, mat('pave' + kind, () => pbr(T[kind], { roughness: 1, color: kind === 'tiles' ? 0xd8d4cc : 0xffffff }, -0.5))); m.receiveShadow = true; TGT.add(m);");
cut('function buildGround() {', '// --- streets as draped ribbons ---', P('ground.js'));
// streets: only the segments inside this chunk, lighter far away
rep('if (bridge) continue; const l = linesM(l10), w = w10 / 10;', 'if (bridge) continue; const w = w10 / 10; for (const l of clipRuns(linesM(l10))) {');
rep("if (k === 0 || k === 1) { sidewalk.add(l, w + 5.5", "if ((k === 0 || k === 1) && !LITE) { sidewalk.add(l, w + 5.5");
rep("if (k === 0 && w >= 8) dashes(", "if (!LITE && k === 0 && w >= 8) dashes(");
rep("if (k === 0 && w >= 10) { dashes(edge", "if (!LITE && k === 0 && w >= 10) { dashes(edge");
rep("else if (k === 4 || k === 6) foot.add(", "else if ((k === 4 || k === 6) && !LITE) foot.add(");
s = s.replace("roadHash.get(key).push(x, z, ni, k, w); } } }\n  }", "roadHash.get(key).push(x, z, ni, k, w); CK.cells.add(key); } } }\n  } }");
rep('  const tilesMat = pbr(T.tiles', '  const { tilesMat, asphaltMat, cobbleMat, footMat, gravelMat, markMat } = mat(\'streets\', () => { const tilesMat = pbr(T.tiles');
rep("const markMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });",
  "const markMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });\n  return { tilesMat, asphaltMat, cobbleMat, footMat, gravelMat, markMat }; });");
rep('{ const mesh = s.mesh(m); if (mesh) groundGroup.add(mesh); }', '{ const mesh = s.mesh(m); if (mesh) TGT.add(mesh); }');
// buildings
rep("  STYLES.forEach((s, i) => { const f = makeFacade(", "  if (!facadeMats.length) STYLES.forEach((s, i) => { const f = makeFacade(");
rep("  shopMat = new THREE.MeshStandardMaterial(", "  if (!shopMat) shopMat = new THREE.MeshStandardMaterial(");
rep("const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, color: 0xf2efe8 });", "const trimMat = mat('trim', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, color: 0xf2efe8 }));");
rep("const tileMat = new THREE.MeshStandardMaterial({ map: T.roofTiles.map, normalMap: T.roofTiles.normal, vertexColors: true, roughness: 0.62 });", "const tileMat = mat('roofTiles', () => new THREE.MeshStandardMaterial({ map: T.roofTiles.map, normalMap: T.roofTiles.normal, vertexColors: true, roughness: 0.62 }));");
rep("const flatMat = new THREE.MeshStandardMaterial({ map: T.flat.map, normalMap: T.flat.normal, vertexColors: true, roughness: 0.92 });", "const flatMat = mat('flatRoof', () => new THREE.MeshStandardMaterial({ map: T.flat.map, normalMap: T.flat.normal, vertexColors: true, roughness: 0.92 }));");
rep("m.castShadow = m.receiveShadow = true; scene.add(m); };", "m.castShadow = m.receiveShadow = true; TGT.add(m); };");
rep("shop = (style === 'plaster'", "shop = !LITE && (style === 'plaster'");
rep("if (style === 'plaster' && ri === 0 && h > 6) {", "if (!LITE && style === 'plaster' && ri === 0 && h > 6) {");
rep("const b = { x0, x1, z0, z1, r: rings, top, base };", "const b = { x0, x1, z0, z1, r: rings, top, base, ck: CK.key };");
rep("if (!colGrid.has(k)) colGrid.set(k, []); colGrid.get(k).push(b); }", "if (!colGrid.has(k)) colGrid.set(k, []); colGrid.get(k).push(b); CK.col.add(k); }");
// trees
rep("x0 = Math.max(x0, BX0); x1 = Math.min(x1, BX1); z0 = Math.max(z0, BZ0); z1 = Math.min(z1, BZ1);", "x0 = Math.max(x0, G.x0); x1 = Math.min(x1, G.x1); z0 = Math.max(z0, G.z0); z1 = Math.min(z1, G.z1);");
rep("const l = linesM(l10); for (let i = 0; i < l.length - 2; i += 2) { const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); for (let s = 5;", "for (const l of clipRuns(linesM(l10))) for (let i = 0; i < l.length - 2; i += 2) { const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); for (let s = 5;");
cut('  const n = pts.length / 2, trunk =', '// --- street lamps', '  plantTrees(pts);\n}\n' + P('trees.js') + '\n');
cut('function crownGeo(seed)', 'function buildTrees()', '');
rep("const pts = [], r = rng(99);", "const pts = [], r = rng(99 + Math.round(G.x0 * 7 + G.z0 * 13));");
// lamps: per chunk
rep("const lamps = [];\nfunction buildLamps() {\n", "function buildLamps() {\n  const lamps = CK.lamps;\n");
rep("if (!(k === 0 || k === 1 || k === 3) || bridge) continue; const l = linesM(l10), off =", "if (!(k === 0 || k === 1 || k === 3) || bridge) continue; for (const l of clipRuns(linesM(l10))) { const off =");
rep("      acc -= L; }\n  }\n  const n = lamps.length / 4;", "      acc -= L; } }\n  }\n  const n = lamps.length / 4; if (!n) return;");
rep("const pole = new THREE.CylinderGeometry(0.06, 0.1, 6, 8).translate(0, 3, 0), arm = new THREE.BoxGeometry(0.06, 0.06, 1.1).translate(0, 5.95, 0.5);", "const [pole, arm, headG] = mat('lampGeo', () => [new THREE.CylinderGeometry(0.06, 0.1, 6, 8).translate(0, 3, 0), new THREE.BoxGeometry(0.06, 0.06, 1.1).translate(0, 5.95, 0.5), new THREE.CylinderGeometry(0.22, 0.32, 0.18, 12).translate(0, 5.85, 1.0)].map(g => (g.userData.keep = true, g)));");
rep("  const headG = new THREE.CylinderGeometry(0.22, 0.32, 0.18, 12).translate(0, 5.85, 1.0);\n", "");
rep("const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c2f31, metalness: 0.85, roughness: 0.38 });", "const poleMat = mat('pole', () => new THREE.MeshStandardMaterial({ color: 0x2c2f31, metalness: 0.85, roughness: 0.38 }));");
rep("pm.castShadow = am.castShadow = true; scene.add(pm, am, hm);", "pm.castShadow = am.castShadow = true; TGT.add(pm, am, hm);");
rep("  glowMat = new THREE.ShaderMaterial({", "  if (!glowMat) glowMat = new THREE.ShaderMaterial({");
rep("const pts = new THREE.Points(gg, glowMat); pts.frustumCulled = false; scene.add(pts);", "const pts = new THREE.Points(gg, glowMat); pts.frustumCulled = false; TGT.add(pts);");
// water over the whole city, coarser grid
rep("const STEP = 10, nx = Math.round(G.w / STEP), nz = Math.round(G.d / STEP), pos = [], uv = []", "const STEP = 14, nx = Math.round(G.w / STEP), nz = Math.round(G.d / STEP), pos = [], uv = []");
// streaming manager goes before the player section
rep("/* =====================================================================\n   5. PLAYER", [P('partition.js'),P('assets.js'),P('models.js'),P('stream.js'),P('scheduler.js')].join('\n') + "\n/* =====================================================================\n   5. PLAYER");

// --- 5. player ---
rep("const e = flying ? 420 : 110; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, far: flying ? 2000 : 900 }); sun.shadow.camera.updateProjectionMatrix();", "");
rep("if (e.code === 'KeyF' && !mapOpen) toggleFly();", "if (e.code === 'KeyF' && !mapOpen) toggleFly(); if (e.code === 'KeyT' && waypoint) { travel(waypoint[0], waypoint[1]); if (mapOpen) toggleMap(); }");
rep("const nx = clamp(player.x + mx * sp * dt, BX0 - (flying ? 250 : 0), BX1 + (flying ? 250 : 0)), nz = clamp(player.z + mz * sp * dt, BZ0 - (flying ? 250 : 0), BZ1 + (flying ? 250 : 0));", "const nx = clamp(player.x + mx * sp * dt, BX0, BX1), nz = clamp(player.z + mz * sp * dt, BZ0, BZ1);");
rep("sp = flying ? (run ? 95 : 28) : (run ? 6.2 : 2.2)", "sp = flying ? (run ? 160 : 30) : (run ? 6.2 : 2.2)");

// --- 6. HUD ---
cut('let mapImg, mapS = 1;', '/* =====================================================================\n   7.', P('sec6.js'));

// --- 7. loop: streaming, fog by altitude, night lights from loaded chunks ---
rep("  if (!mapOpen) updatePlayer(dt, t);", "  if (!mapOpen) updatePlayer(dt, t);\n  stream(now, 1);\n  { const alt = Math.max(0, camera.position.y - H(camera.position.x, camera.position.z)); scene.fog.density = fogBase / (1 + alt / 90); }");
cut('  sun.position.copy(camera.position).addScaledVector(sunDir, 450);','// texel snapping','  updateSunShadow(); ');
rep("const best = []; for (let i = 0; i < lamps.length; i += 4) { const d = (lamps[i] - camera.position.x) ** 2 + (lamps[i + 2] - camera.position.z) ** 2; if (d < 3600) best.push([d, i]); }",
  "const best = []; for (const C of chunks.values()) { const lamps = C.lamps; for (let i = 0; i < lamps.length; i += 4) { const d = (lamps[i] - camera.position.x) ** 2 + (lamps[i + 2] - camera.position.z) ** 2; if (d < 3600) best.push([d, i, lamps]); } }");
rep("if (b) { l.position.set(lamps[b[1]], lamps[b[1] + 1] + 5.6, lamps[b[1] + 2]);", "if (b) { l.position.set(b[2][b[1]], b[2][b[1] + 1] + 5.6, b[2][b[1] + 2]);");

rep('  lens.uniforms.uTime.value = t % 100;', '  lens.uniforms.uTime.value = t % 100; sky.position.copy(camera.position); // the sky dome travels with you');
// St Michael's church (Soboras)
rep("import { mergeVertices } from", "import { mergeVertices, mergeGeometries } from");
rep("// --- trees: instanced", P('pom.js') + P('glass.js') + P('glazing.js') + P('frames.js') + P('soboras.js') + P('castle.js') + P('statue.js') + P('grass.js') + P('landmarks.js') + P('vytautas.js') + P('cathedral.js') + P('bridge.js') + P('carve.js') + P('reda.js') + "// --- trees: instanced");
rep("if (water(cx, cz) > 0.6) continue;", "if (water(cx, cz) > 0.6 || Math.hypot(cx - SOB.x, cz - SOB.z) < 27) continue;\n    if (Math.hypot(cx - CAS.x, cz - CAS.z) < 30 || landmarkSkip(cx, cz)) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); z0 = Math.min(z0, o[i + 1]); z1 = Math.max(z1, o[i + 1]); } const b = { x0, x1, z0, z1, r: rings, top: g + 16, base: g - 2, ck: CK.key }; for (let gx = Math.floor(x0 / 40); gx <= Math.floor(x1 / 40); gx++) for (let gz = Math.floor(z0 / 40); gz <= Math.floor(z1 / 40); gz++) { const k = gx + ',' + gz; if (!colGrid.has(k)) colGrid.set(k, []); colGrid.get(k).push(b); CK.col.add(k); } continue; } // castle: hand-built model, OSM outline kept for collision");
rep("for (let i = 0; i < D.t.length; i += 2) pts.push(D.t[i] / 10, D.t[i + 1] / 10);", "for (let i = 0; i < D.t.length; i += 2) if (Math.hypot(D.t[i] / 10 - SOB.x, D.t[i + 1] / 10 - SOB.z) > 34) pts.push(D.t[i] / 10, D.t[i + 1] / 10);");
rep("plantTrees(pts);", "for (let i = pts.length - 2; i >= 0; i -= 2) if (Math.hypot(pts[i] - SOB.x, pts[i + 1] - SOB.z) < 50 || nearCastle(pts[i], pts[i + 1]) || Math.hypot(pts[i] - VYT.x, pts[i + 1] - VYT.z) < 16 || inVytTerrace(pts[i], pts[i + 1]) || inReda(pts[i], pts[i + 1]) || inCathedral(pts[i], pts[i + 1])) pts.splice(i, 2); // open square around the church\n  plantAleksotas(pts); plantTrees(pts);");
rep("    for (let i = 0; i < n - 1; i++) {\n      const A = P[i], B = P[i + 1], al =", "    if (Math.hypot((l[0] + l[l.length - 2]) / 2 + 15, (l[1] + l[l.length - 1]) / 2 + 229) < 30) { woodBridge(P, hw); for (let i = 0; i < n - 1; i++) bridgeSegs.push({ ax: P[i][0], az: P[i][2], ay: P[i][1], bx: P[i + 1][0], bz: P[i + 1][2], by: P[i + 1][1], hw }); continue; } // castle footbridge in timber\n    for (let i = 0; i < n - 1; i++) {\n      const A = P[i], B = P[i + 1], al =");
rep('sky.position.copy(camera.position); // the sky dome travels with you', 'sky.position.copy(camera.position); updateGrass(t); // the sky dome travels with you');
rep("function deckAt(x, z) { let best = -1e9;", "function deckAt(x, z) { let best = vytDeck(x, z);");
rep("  if (flying && r === 0.32) return false;\n", "  if (flying && r === 0.32) return false;\n  if (vytWall(x, z, r)) return true;\n");
rep("const sidewalk = new Strip(), asphalt = new Strip(),", "const field = new Strip(), sidewalk = new Strip(), asphalt = new Strip(),");
rep("    if ((k === 0 || k === 1) && !LITE) { sidewalk.add(", "    if (FIELD_ST.has(name) && !LITE) field.add(l, w + 1.5, 0.14, true, fieldTex().scale);\n    else if ((k === 0 || k === 1) && !LITE) { sidewalk.add(");
rep("for (const [s, m] of [[sidewalk, tilesMat],", "for (const [s, m] of [[field, pbr(fieldTex(), { roughness: 1 }, -2)], [sidewalk, tilesMat],");
rep("import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';", "import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';\nimport { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';");
rep("addEventListener('resize', resize);", "addEventListener('resize', resize);\n" + P('render.js') + P('perf.js'));
// anisotropic filtering on every texture: the hardware maximum, whatever a module asked for (applies only to mipmapped ones)
rep('renderer.toneMapping = THREE.ACESFilmicToneMapping;', "const ANISO = WEBGPU ? renderer.getMaxAnisotropy() : renderer.capabilities.getMaxAnisotropy(); Object.defineProperty(THREE.Texture.prototype, 'anisotropy', { get() { return !this.isDepthTexture && !this.isRenderTargetTexture && this.magFilter === THREE.LinearFilter && this.minFilter === THREE.LinearMipmapLinearFilter ? ANISO : 1; }, set(v) {}, configurable: true });\nrenderer.toneMapping = THREE.ACESFilmicToneMapping;");
rep("renderer.toneMappingExposure = 0.42 + 0.2 * night;", "EXP.base = 0.35 + 0.27 * night;");
rep("specularIntensity: 1 });", "specularIntensity: 1 }); waterDetail(waterMat);");
rep("if (fps < 50 && PR > 0.7)", "if (fps < 45 && PR <= 0.75 && !AO.cheap) aoAdapt(); else if (fps < 50 && PR > 0.7)");
rep("{ const alt = Math.max(0, camera.position.y - H(camera.position.x, camera.position.z)); scene.fog.density = fogBase / (1 + alt / 90); }", "updateAleksotasView(dt); updateRender(t); // height fog does the altitude thinning now");
// --- 8. boot ---
rep("const l = linesM(l10), n = l.length / 2; if (n < 2) continue;", "const l = linesM(l10), n = l.length / 2; if (n < 2) continue; { let all = true; for (let i = 0; i < l.length; i += 2) if (!inVytBridge(l[i], l[i + 1])) all = false; if (all) continue; }");
rep("  for (const m of facadeMats) m.emissiveIntensity = 0.04 + 1.5 * night;", "  for (const m of facadeMats) m.emissiveIntensity = 0.04 + 1.5 * night; if (typeof GLASS_U !== 'undefined' && GLASS_U) GLASS_U.gNight.value = night; if(VBR.pool)VBR.pool.opacity=.26*night; for (const m of (window.__glow || [])) m.emissiveIntensity = 0.05 + 2.5 * night;");
rep("    if (bridge) continue; const w = w10 / 10;", "    if (bridge || vytApproachSkip(l10)) continue; const w = w10 / 10;");
rep("const wet = (x, z) => !flying &&", "const wet = (x, z) => !flying && !onQuay(x,z) && !Number.isFinite(aleksotasFloor(x,z)) &&");
rep("function Hraw(x, z) {\n  const fx", "function Hbase(x, z) {\n  const fx");
rep("const H = (x, z) => Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z);", "const H0 = (x, z) => Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z);\nconst H = (x, z) => { const h = H0(x, z), c = carveAt(x, z); return c < h ? c : h; };");
rep("function buildGround(lite) { // one 500 m chunk of painted, draped terrain\n", "function buildGround(lite) { // one 500 m chunk of painted, draped terrain\n  carveChunk();\n");
rep("TGT.add(groundMesh(lite ? 25 : 60, mat));", "TGT.add(groundMesh(gridSteps[CK.level], mat));");
rep("      for (const sd of [-1, 1]) { const x = res[i][0] - dz * hw * sd, z = res[i][1] + dx * hw * sd; this.p.push(x, Math.max(H(x, z), Hraw(x, z) - 0.4) + yOff, z);", "      const yc = roadCentreY(res[i][0], res[i][1]); // level across the width; the ground below is carved to match\n      for (const sd of [-1, 1]) { const x = res[i][0] - dz * hw * sd, z = res[i][1] + dx * hw * sd; this.p.push(x, yc + yOff, z);");
rep("const keys = {}; let flying = false;", "const keys = {}; let flying = false; window.__p = player; window.__fly = () => { if (!flying) toggleFly(); };");
cut('class Strip {', '// --- buildings ---', P('streets.js'));
cut('async function boot() {', '</script>', P('boot.js'));
rep('function buildBuildings() {', P('neighbourhood.js') + '\nfunction buildBuildings() {');
rep('pal = PAL[style];', "pal = style === 'panel' ? panelPalette(cx, cz) : PAL[style];");
rep('    rings.forEach((r, ri) => {\n      const sgn =', '    if (!LITE && !mh && type === 2) panelDetails(o, rings, cx, cz, g, top, pitched, uOff);\n    rings.forEach((r, ri) => {\n      const sgn =');
rep('  stream(now, 1);', '  stream(now, 1);\n  updateStreetDetail(camera.position);');
rep('          const su0 =', '          if (L > 8 && type !== 1) shopDetails(ax, az, dx/L, dz/L, nx, nz, L, gy);\n          const su0 =');
// Whole shop bays keep Lithuanian words intact even on short facades.
rep('1024x256: four shop fronts', '2048x256: eight shop fronts');
rep('[su0[0], su0[3], su0[2], su0[1]]', '[su0[1], su0[2], su0[3], su0[0]]');
rep('const W = 1024, Hh = 256, A = cv(W, Hh)', 'const W = 2048, Hh = 256, A = cv(W, Hh)');
rep('for (let i = 0; i < 4; i++) {\n    const x = i * 256;', 'for (let i = 0; i < signs.length; i++) {\n    const x = i * 256;');
rep("'#4a4238'][i]", "'#4a4238', '#713c30', '#364856', '#3d524a', '#503536'][i]");
rep('ag.fillText(signs[i * 2 + (r() < 0.5 ? 0 : 1)], x + 128, 46);', 'ag.fillText(signs[i], x + 128, 46, 226);');
rep('eg.fillText(signs[i * 2], x + 128, 46);', 'eg.fillText(signs[i], x + 128, 46, 226); paintShopWindow(ag,eg,x,i);');
rep('8) * 4 | 0, s0 = su / 4, s1 = s0 + L / 24;', '8) * 8 | 0, s0 = su / 8, s1 = s0 + Math.max(1,Math.round(L/6)) / 8;');
rep('if (!blocked(x, z, 0.6) && water(x, z) < 0.3)', 'if (!vytMouth(x, z) && !blocked(x, z, 0.6) && water(x, z) < 0.3)');

// The basilica spans two chunks. Build once and suppress its mapped parts
// in both chunks, leaving other Žaliakalnis buildings intact.
rep('function buildBuildings() {', P('basilica.js') + '\nfunction buildBuildings() {');
rep('if (water(cx, cz) > 0.6 || Math.hypot(cx - SOB.x', 'if (basPart(cx, cz) || water(cx, cz) > 0.6 || Math.hypot(cx - SOB.x');
rep('function Hraw(x, z) { const b = Hbase(x, z);', 'function Hraw(x, z) { const b = basGrade(x, z, Hbase(x, z));');
rep('if (vytWall(x, z, r))', 'if (basBlocked(x, z, r) || vytWall(x, z, r))');
rep('function groundAt(x, z) { const t =', 'function groundAt(x, z) { if (basSite(x,z)) return basFloor(x,z); const t =');
rep('if (Math.hypot(pts[i] - SOB.x', 'if (basSite(pts[i],pts[i+1]) || Math.hypot(pts[i] - SOB.x');
rep('if (!vytMouth(x, z) && !blocked', 'if (!basSite(x,z) && !vytMouth(x, z) && !blocked');
rep("if (e.code === 'KeyF' && !mapOpen)", "if (e.code === 'KeyB' && !mapOpen && !e.repeat) visitBasilica(); if (e.code === 'KeyF' && !mapOpen)");
rep('<b>M</b> map', '<b>B</b> basilica / terrace · <b>M</b> map');
rep("nearestStreet() || dn;", "basSite(player.x,player.z,6) ? (basRoof(player.x,player.z) ? 'Prisikėlimo bazilika · Terasa' : 'Kristaus Prisikėlimo bazilika') : nearestStreet() || dn;");
rep('function buildBasilica() {',P('science.js')+'\nfunction buildBasilica() {');
rep('if (basPart(cx, cz) ||','if (msSite(cx,cz,1) || basPart(cx, cz) ||');
rep('const b = basGrade(x, z, Hbase(x, z));','const b = msGrade(x,z,basGrade(x, z, Hbase(x, z)));');
rep('if (basBlocked(x, z, r) ||','if (msBlocked(x,z,r) || basBlocked(x, z, r) ||');
rep('if (basSite(x,z)) return basFloor(x,z);','if(msSite(x,z)) return msFloor(x,z); if (basSite(x,z)) return basFloor(x,z);');
rep('if (basSite(pts[i],pts[i+1])','if (msSite(pts[i],pts[i+1],6) || basSite(pts[i],pts[i+1])');
rep('if (!basSite(x,z) && !vytMouth','if (!msSite(x,z,2) && !basSite(x,z) && !vytMouth');
rep("basSite(player.x,player.z,6) ?", "msSite(player.x,player.z,4) ? 'Mokslo sala' : basSite(player.x,player.z,6) ?");
rep('for (const m of facadeMats) m.emissiveIntensity', 'if(MS.soffit)MS.soffit.emissiveIntensity=.48+night; for (const m of facadeMats) m.emissiveIntensity');
rep('updateGrass(t);','updateGrass(t); waveTownFlags(t);');
rep("'__KAUNAS_FLAG__'", JSON.stringify('data:image/svg+xml;base64,'+
  fs.readFileSync(path.join(__dirname,'LTU_Kaunas_flag.svg')).toString('base64')));
rep('const b = msGrade(x,z,basGrade(x, z, Hbase(x, z)));','const b = castleGrade(x,z,msGrade(x,z,basGrade(x, z, Hbase(x, z))));');
rep('if (msBlocked(x,z,r) ||','if (cathedralBlocked(x,z,r) || msBlocked(x,z,r) ||');
// St George the Martyr, the castle amphitheatre and the yard wall
rep('// --- trees: instanced', P('jurgis.js') + P('karo.js') + P('vienybe.js') + '// --- trees: instanced');
rep('|| inCathedral(x, z) || inReda(x, z);', '|| inCathedral(x, z) || inReda(x, z) || inGeorge(x, z);');
rep('const H0 = (x, z) => Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z);', 'const H0 = (x, z) => amphGrade(x, z, Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z));');
rep('function groundAt(x, z) { if(msSite(x,z))', 'function groundAt(x, z) { const kf = kFloor(x, z); if (kf > -1e9) return kf; const af = amphFloor(x, z); if (af > -1e9) return af; if(msSite(x,z))');
rep('if (cathedralBlocked(x,z,r) ||', 'if (jBlocked(x,z,r) || cathedralBlocked(x,z,r) ||');
rep('|| inCathedral(pts[i], pts[i + 1])) pts.splice', '|| inCathedral(pts[i], pts[i + 1]) || inGeorge(pts[i], pts[i + 1], 8) || inAmph(pts[i], pts[i + 1], 4)) pts.splice');
rep('rdLawnCut(g);', 'rdLawnCut(g); jgLawnCut(g); kLawnCut(g); vLawnCut(g);');
rep('paintAreas(g, rg, D.a.concat(bigNear()), gmg);', 'paintAreas(g, rg, D.a.concat(bigNear()), gmg); jgPaint(g, rg, gmg);');
rep('water(x, z) > 0.15 || greenAt(x, z)', 'water(x, z) > 0.15 || greenAt(x, z) || jGrassBank(x,z)');
rep('placeReda(); placeScience();', 'placeReda(); placeScience(); placeGeorge(); placeKaro(); placeVienybe();');
rep('<option value="cathedral-air">Arkikatedra – panorama</option>', '<option value="cathedral-air">Arkikatedra – panorama</option><option value="george">Šv. Jurgio Kankinio bažnyčia</option><option value="george-door">Šv. Jurgio bažnyčia – durys</option><option value="george-air">Šv. Jurgio bažnyčia – panorama</option><option value="george-domus">Domus Pacis</option><option value="george-court">Bernardinų kiemas</option><option value="george-roof">Bernardinų vienuolynas – panorama</option><option value="george-steps">Pilies amfiteatras</option><option value="karo">Vytauto Didžiojo karo muziejus</option><option value="karo-fountain">Karo muziejus - fontanas</option><option value="karo-liberty">Laisv\u0117s paminklas</option><option value="karo-memorial">Ne\u017einomo kareivio kapas ir aukuras</option><option value="karo-tower">Karo muziejaus sodelis ir bokštas</option><option value="karo-air">Karo muziejus – panorama</option><option value="ciurlionis">M. K. Čiurlionio dailės muziejus</option><option value="vienybe">Vienybės aikštė</option><option value="vienybe-top">Vienybės aikštė – laiptai nuo Putvinskio g.</option><option value="vienybe-air">Vienybės aikštė – panorama</option>');
rep("else if(target==='cathedral'||target==='cathedral-air')", "else if(target.startsWith('george'))visitGeorge(target);\n    else if(target.startsWith('karo')||target==='ciurlionis')visitKaro(target);\n    else if(target.startsWith('vienybe'))visitVienybe(target);\n    else if(target==='cathedral'||target==='cathedral-air')");
rep("$('street').textContent = inVytTerrace(player.x,player.z) ?", "$('street').textContent = inGeorge(player.x,player.z,3) ? 'Šv. Jurgio Kankinio bažnyčia' : inAmph(player.x,player.z,1) ? 'Pilies amfiteatras' : inVytTerrace(player.x,player.z) ?");
rep('const b = castleGrade(x,z,msGrade(x,z,basGrade(x, z, Hbase(x, z))));', 'const b = kGrade(x,z,jGrade(x,z,castleGrade(x,z,msGrade(x,z,basGrade(x, z, Hbase(x, z))))));');
rep('|| jGrassBank(x,z)) continue;', '|| jGrassBank(x,z) || vPaveSkip(x, z) || kPaveSkip(x, z)) continue;');
rep("&& jRoadSkip(mx, mz))", "&& jRoadSkip(mx, mz)) && !vRoadSkip(mx, mz)");
rep('|| inGeorge(x, z);', '|| inGeorge(x, z) || jSkip(x, z) || inKaro(x, z) || inVienybe(x, z);');
rep("inGeorge(pts[i], pts[i + 1], 8) ||", "inGeorge(pts[i], pts[i + 1], 8) || jSkip(pts[i], pts[i + 1]) || kTreeSkip(pts[i], pts[i + 1]) || vTreeSkip(pts[i], pts[i + 1]) ||");
rep("$('street').textContent = inGeorge(player.x,player.z,3) ?", "$('street').textContent = kStreet(player.x,player.z) ? kStreet(player.x,player.z) : inDomus(player.x,player.z,2) ? 'Domus Pacis – piligrimų namai' : inGeorge(player.x,player.z,3) ?");
rep('if (jBlocked(x,z,r) ||','if (kBlocked(x,z,r) || aleksotasBlocked(x,z,r) || jBlocked(x,z,r) ||');
rep('const af = amphFloor(x, z);','const av=aleksotasFloor(x,z); if(Number.isFinite(av))return av; const af = amphFloor(x, z);');
rep('if (msSite(pts[i],pts[i+1],6)', 'if (aleksotasClear(pts[i],pts[i+1]) || msSite(pts[i],pts[i+1],6)');
rep("inDomus(player.x,player.z,2) ?", "Math.hypot(player.x-AVP.x,player.z-AVP.z)<14 ? 'Aleksoto panorama  ·  Hold V to zoom' : inVytBridge(player.x,player.z) && player.feet>24 ? 'Vytauto Didžiojo tiltas' : inDomus(player.x,player.z,2) ?");
// --- rendering backends: WebGPU (three.js WebGPURenderer + TSL) where available, the WebGL 2 pipeline as the fallback ---
rep('<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>', P('gpu_boot.html'));
cut("import { Sky } from 'three/addons/objects/Sky.js';", "import { mergeVertices, mergeGeometries }", `const WEBGPU = window.__GPU === 'webgpu';
// three r171+ keeps the TSL node functions in three/tsl: TX is THREE plus those, for the WebGPU code
const TX = WEBGPU ? Object.assign({}, THREE, await import('three/tsl')) : THREE;
// no usable adapter (blocked, old driver): reload on the WebGL pipeline
if (WEBGPU && !(await navigator.gpu.requestAdapter().catch(() => null))) { try { const u = new URL(location.href); u.searchParams.set('gpu', 'webgl'); location.replace(u.href); await new Promise(() => {}); } catch (e) {} }
// no WebGL 2 either (graphics acceleration off, or blocked after a driver reset): try WebGPU once, else say so instead of a silent stall
if (!WEBGPU && !document.createElement('canvas').getContext('webgl2')) {
  const ad = !/[?&]gpu=/.test(location.search) && navigator.gpu ? await navigator.gpu.requestAdapter().catch(() => null) : null;
  if (ad) { const u = new URL(location.href); u.searchParams.set('gpu', 'webgpu'); location.replace(u.href); }
  else { document.getElementById('lmsg').innerHTML = '<b>This browser cannot draw 3D graphics right now.</b><br>WebGL 2 is unavailable: hardware acceleration is turned off, or the browser blocked the GPU after a driver reset.<br>Restart the browser (or the app showing this page) and check that hardware acceleration is on.'; document.getElementById('bar').style.display = 'none'; }
  await new Promise(() => {});
}
const imp = fs => Promise.all(fs.map(f => import('three/addons/' + f)));
const [{ Sky }, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { OutputPass }, { GTAOPass }] = WEBGPU ? Array(7).fill({}) :
  await imp(['objects/Sky.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/OutputPass.js', 'postprocessing/GTAOPass.js']);
const [{ SkyMesh }, { ao: aoNode }, { denoise: denoiseNode }, { bloom: bloomNode }] = WEBGPU ? await imp(['objects/SkyMesh.js', 'tsl/display/GTAONode.js', 'tsl/display/DenoiseNode.js', 'tsl/display/BloomNode.js']) : Array(4).fill({});
const WGN = { aoNode, denoiseNode, bloomNode };
function skyU(s) { return WEBGPU ? { turbidity: s.turbidity, rayleigh: s.rayleigh, mieCoefficient: s.mieCoefficient, mieDirectionalG: s.mieDirectionalG, sunPosition: s.sunPosition } : s.material.uniforms; }
`);
rep("renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });",
  "if (WEBGPU) { renderer = new THREE.WebGPURenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); await renderer.init(); wgPatchDepthSamplers(); wgPatchInstancing(); wgPatchPolygonOffset(); wgPatchNormalMaps();\n  // a lost device (driver reset, GPU memory exhausted) would leave a frozen frame: continue on the WebGL pipeline instead\n  renderer.onDeviceLost = info => { console.warn('WebGPU device lost, switching to WebGL', info && info.message); if (window.__W) return; try { const u = new URL(location.href); u.searchParams.set('gpu', 'webgl'); location.replace(u.href); } catch (e) {} };\n  if (window.__W) { window.__R = renderer; renderer.backend.device.addEventListener('uncapturederror', e => __W.length < 40 && __W.push('GPU: ' + e.error.message)); } }\nelse renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });");
{ const k = 'const ANISO = WEBGPU ? renderer.getMaxAnisotropy() : renderer.capabilities.getMaxAnisotropy();'; rep(k, '@@ANISO@@'); s = s.split('renderer.capabilities.getMaxAnisotropy()').join('16').replace('@@ANISO@@', k); }
rep('const sky = new Sky();', 'const sky = WEBGPU ? new SkyMesh() : new Sky();');
rep('const SU = sky.material.uniforms;', 'const SU = skyU(sky);');
rep('s2 = new Sky();', 's2 = WEBGPU ? new SkyMesh() : new Sky();');
s = s.split('s2.material.uniforms').join('skyU(s2)');
{ const a = s.indexOf('const rtMS = new THREE.WebGLRenderTarget('), b = s.indexOf('function resize() {', a); if (a < 0 || b < 0) throw new Error('composer block');
  const blk = s.slice(a, b).replace('const composer =', 'composer =').replace('const bloom =', 'bloom =').replace('const lens =', 'lens =');
  s = s.slice(0, a) + P('gpu.js') + '\nlet composer, bloom, lens;\nif (WEBGPU) ({ composer, bloom, lens } = WG);\nelse {\n' + blk + '}\n' + s.slice(b); }
rep('function frame() {\n', 'function frame() {\n  perfBegin();\n');
rep('  composer.render(dt);\n', '  composer.render(dt); perfEnd();\n');
rep('const pts = new THREE.Points(gg, glowMat); pts.frustumCulled = false;', 'const pts = new THREE.Points(gg, glowMat); pts.frustumCulled = false; pts.visible = !WEBGPU;');
rep('GRASS.mesh.visible = alt < 70;', 'GRASS.mesh.visible = alt < 70 && !WEBGPU;');
rep('<b>M</b> map ·', '<b>M</b> map · <b>P</b> performance ·');
rep('#credit a{color:var(--ink)}', '#credit a{color:var(--ink)}#perfb,#perfp{pointer-events:auto}');
// WebGPU: TSL versions of the GLSL material patches
rep("fm.customProgramCacheKey = () => 'farground';", "fm.customProgramCacheKey = () => 'farground'; if (WEBGPU) wgFarMask(fm);");
rep("mat.customProgramCacheKey = () => 'lawn';", "mat.customProgramCacheKey = () => 'lawn'; if (WEBGPU) wgLawn(mat, mask, tile);");
rep("mat.customProgramCacheKey = () => 'blades';", "mat.customProgramCacheKey = () => 'blades'; if (WEBGPU) wgBlades(mat, U, geo);");
rep("GRASS.mesh.visible = alt < 70 && !WEBGPU;", "GRASS.mesh.visible = alt < 70;");
rep("m.customProgramCacheKey = () => 'brickdecor';", "m.customProgramCacheKey = () => 'brickdecor'; if (WEBGPU) wgBrick(m, bt.map, new THREE.Vector2(W / 2, Hh / 2));");
rep("pts.frustumCulled = false; pts.visible = !WEBGPU; TGT.add(pts);", "pts.frustumCulled = false; TGT.add(WEBGPU ? wgGlow(gp) : pts);");
// WebGPU builds render pipelines lazily: a few frames behind the loading screen build the first view's, so the walk starts smoothly
rep("    updatePlayer(0, 0); composer.render(0);\n", "    if (WEBGPU) { await step('Preparing GPU shaders…', 97); for (let i = 0; i < 3; i++) { updatePlayer(0, 0); composer.render(0); await new Promise(r => requestAnimationFrame(r)); } }\n    updatePlayer(0, 0); composer.render(0);\n");
rep('  fpsAcc += dt; fpsN++;\n', '  if (now - START_T > 3000) { fpsAcc += dt; fpsN++; } else lastAdapt = now; // the first seconds include pipeline building\n');
rep('function frame() {\n', 'let START_T = 0;\nfunction frame() {\n  if (!START_T) START_T = performance.now();\n');
rep('GRASS.mesh = mesh; GRASS.U = U; scene.add(mesh);', 'GRASS.mesh = mesh; GRASS.U = U; scene.add(mesh); if (window.__W) window.__G = GRASS;');
rep("m.customProgramCacheKey = () => prevKey + '|glass' + (paint ? 'P' : 'G'); m.needsUpdate = true; return m;", "m.customProgramCacheKey = () => prevKey + '|glass' + (paint ? 'P' : 'G'); m.needsUpdate = true; if (WEBGPU) wgGlass(m, U, paint); return m;");

rep('  scene.add(CK.group); chunks.set(key, CK);','  if(!lite)glazeLandmark(CK.group); scene.add(CK.group); chunks.set(key, CK);');
s=require('./benchmark.cjs')(s);
rep('const MAXPR = Math.min(devicePixelRatio || 1, 2);',P('graphics.js')+'\nconst MAXPR = Math.min(devicePixelRatio || 1, quality.scale);');
rep('await renderer.init(); wgPatchDepthSamplers(); wgPatchInstancing(); wgPatchPolygonOffset(); wgPatchNormalMaps();', "await renderer.init(); if(!renderer.backend.isWebGPUBackend){window.gpuFallback('No WebGPU device');await new Promise(()=>{});} renderer.backend.device.addEventListener('uncapturederror',e=>{console.error(e.error.message); if(e.error instanceof GPUValidationError || e.error instanceof GPUOutOfMemoryError)window.gpuFallback(e.error.message)});");
rep('renderer.toneMapping = THREE.ACESFilmicToneMapping;', 'renderer.toneMapping = tones[quality.tone];');
rep('renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;', 'renderer.shadowMap.enabled = !!quality.shadow; renderer.shadowMap.type = THREE.PCFShadowMap;');
rep('sun.castShadow = true;', 'sun.castShadow = !!quality.shadow;');
rep('sun.shadow.mapSize.set(4096, 4096);','sun.shadow.mapSize.set(quality.shadow||1,quality.shadow||1);');
rep('type: THREE.HalfFloatType, samples: 4','type: THREE.HalfFloatType, samples: quality.aa');

rep('envRT = pmrem.fromScene(es, 0.02);','envRT = pmrem.fromScene(es, 0.02); s2.geometry.dispose();s2.material.dispose();gnd.geometry.dispose();gnd.material.dispose();');
rep('if (now - START_T > 3000) { fpsAcc += dt;', 'if (now - START_T > 3000) { fpsAcc += Math.min(.25,PERF.hist[PERF.hi]/1000);');
rep('if (fps < 45 && PR <= 0.75 && !AO.cheap)', 'if (quality.ao && fps < 45 && PR <= 0.75 && !AO.cheap)');
// Daylight balance and shadow detail shared by both city renderers.
rep('sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.35; sun.shadow.radius = 3;', 'sun.shadow.radius = 1.65;');
rep('sun.intensity = 3.6 * day','sun.intensity = 3.35 * day');
rep('hemi.intensity = 0.15 + 0.55 * day','hemi.intensity = 0.15 + 0.36 * day');
rep('scene.environmentIntensity = 0.75;', 'scene.environmentIntensity = 0.75 - 0.23 * day;');
rep('bloom.strength = 0.18 + 0.55 * night; bloom.threshold = 0.95 - 0.25 * night;', 'bloom.strength = 0.045 + 0.58 * night; bloom.threshold = 1.85 - 1.15 * night;');
rep('fogBase = 0.0012 + 0.0011 * gold + 0.0008 * night;', 'fogBase = 0.00087 + 0.0011 * gold + 0.00113 * night;');
rep('uCA: { value: 0.0009 }','uCA: { value: 0.00018 }');
rep('uGrain: { value: 0.035 }','uGrain: { value: 0.018 }');
rep('    // mullions',P('window_detail.js')+'\n    // mullions');
rep("metalness: s === 'glass' ? 0.85 : 0.6","metalness: s === 'glass' ? 0.38 : 0.18");
// three r171+ sky: restore the r170 dome (see skyClassic in src/gpu.js)
rep('const sky = WEBGPU ? new SkyMesh() : new Sky();', 'const sky = skyClassic(WEBGPU ? new SkyMesh() : new Sky());');
rep('s2 = WEBGPU ? new SkyMesh() : new Sky();', 's2 = skyClassic(WEBGPU ? new SkyMesh() : new Sky());');
// Soboras: walkable interior (walls, doors, stairs and the raised sanctuary in src/soboras.js)
rep('for (const m of facadeMats) m.emissiveIntensity = 0.04 + 1.5 * night;', 'for (const m of facadeMats) m.emissiveIntensity = 0.04 + 1.5 * night; for (const m of SOB_GLOW) m.emissiveIntensity = 0.24 + 0.7 * night;');
rep('const b = kGrade(x,z,jGrade(x,z,castleGrade(x,z,msGrade(x,z,basGrade(x, z, Hbase(x, z))))));', 'const b = sobGrade(x,z,kGrade(x,z,jGrade(x,z,castleGrade(x,z,msGrade(x,z,basGrade(x, z, Hbase(x, z)))))));');
rep('if (kBlocked(x,z,r) ||', 'if (sobBlocked(x,z,r) || kBlocked(x,z,r) ||');
rep('function groundAt(x, z) { const kf = kFloor(x, z);', 'function groundAt(x, z) { if (sobSite(x, z)) return sobFloor(x, z); const kf = kFloor(x, z);');
rep("msSite(player.x,player.z,4) ? 'Mokslo sala' :", "sobSite(player.x,player.z) ? 'Šv. arkangelo Mykolo bažnyčia' : msSite(player.x,player.z,4) ? 'Mokslo sala' :");
rep('  updateStreetDetail(camera.position);','  updateStreetDetail(camera.position); animateKaro(t);');
s = require('./phase2.cjs')(s);
fs.writeFileSync(path.join(__dirname, 'index.html'), s);
console.log('city/index.html', (s.length / 1024).toFixed(0), 'KB');
