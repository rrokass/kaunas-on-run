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
rep('step="0.1" value="17.6"></label>', 'step="0.01" value="17.6"></label><button id="goldBtn" type="button" title="One warm sun, 14 degrees above the horizon">14° sun</button>');
rep('#flyBtn{font', '#goldBtn,#flyBtn{font');
rep("190 + fbm(u * 5, v * 5, 5, 3, 21) * 60", "202 + fbm(u * 5, v * 5, 5, 3, 21) * 60"); // dry asphalt: 0.85 on average
rep('<div id="top"><button id="flyBtn"', '<div id="top"><select id="dsel" aria-label="Travel to a district"></select><button id="flyBtn"');
rep('#top input{accent-color', '#dsel{font:500 14px Barlow,sans-serif;color:var(--ink);background:#ffffff14;border:1px solid #ffffff40;border-radius:8px;min-height:34px;padding:0 8px;max-width:170px}#dsel option{background:#1b1e23}\n#top input{accent-color');
rep('<b>M</b> map · <b>Esc</b>', '<b>M</b> map · <b>T</b> travel to waypoint · <b>Esc</b>');
rep('click to set a waypoint · right-click to clear · M to close', 'click to set a waypoint · right-click to clear · T travel there · M to close');
rep('@media(max-width:700px){', '@media(max-width:700px){#dsel{max-width:110px}');

// --- 1. data, terrain, water: streamed version ---
cut('const D = JSON.parse($(\'kdata\').textContent);', '/* =====================================================================\n   2.', P('sec1.js') + '\n');

// --- 3. renderer: altitude-aware fog ---
rep('sun.color.setRGB(1, 0.92 - 0.25 * gold, 0.84 - 0.45 * gold)', 'sun.color.setRGB(1, 0.92 - 0.42 * gold, 0.84 - 0.72 * gold)'); // a low sun is warm: about 4000 K at 14 degrees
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
cut('  const n = pts.length / 2, trunk =', '// --- street lamps', '  plantTrees(pts);\n}\n' + P('trees-phase3.js') + '\n');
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
rep("  glowMat = new THREE.ShaderMaterial({", "  if (!glowMat) glowMat = new THREE.ShaderMaterial({"); rep('uScale: { value: innerHeight } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,', 'uScale: { value: innerHeight } }, transparent: true, depthWrite: false, ...ADDLIGHT,');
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
rep("// --- trees: instanced", P('pom.js') + P('glass.js') + P('glazing.js') + P('frames.js') + P('soboras.js') + P('castle.js') + P('statue.js') + P('grass-phase3.js') + P('landmarks.js') + P('vytautas.js') + P('vytbuild.js') + P('vytstat.js') + P('cathedral.js') + P('bridge.js') + P('carve.js') + P('reda.js') + "// --- trees: instanced");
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
rep("addEventListener('resize', resize);", "addEventListener('resize', resize);\n" + P('softshadow.js') + P('noise.js') + P('scan.js') + P('ripple.js') + P('mirror.js') + P('volumetric.js') + P('grade.js') + P('calm.js') + P('render.js') + P('speed.js') + P('pool.js') + P('hdri.js') + P('bounce.js') + P('perf.js'));
// anisotropic filtering on every texture: the hardware maximum, whatever a module asked for (applies only to mipmapped ones)
rep('renderer.toneMapping = THREE.ACESFilmicToneMapping;', "const ANISO = WEBGPU ? renderer.getMaxAnisotropy() : renderer.capabilities.getMaxAnisotropy(); Object.defineProperty(THREE.Texture.prototype, 'anisotropy', { get() { return !this.isDepthTexture && !this.isRenderTargetTexture && this.magFilter === THREE.LinearFilter && this.minFilter === THREE.LinearMipmapLinearFilter ? ANISO : 1; }, set(v) {}, configurable: true });\nrenderer.toneMapping = THREE.ACESFilmicToneMapping;");
rep("renderer.toneMappingExposure = 0.42 + 0.2 * night;", "EXP.base = 0.35 + 0.27 * night;");
rep("specularIntensity: 1 });", "specularIntensity: 1 }); waterDetail(waterMat);"); // replaced again by src/water.js at the end
rep("if (fps < 50 && PR > 0.7)", "if (fps < 45 && PR <= 0.75 && !AO.cheap) aoAdapt(); else if (fps < 50 && PR > 0.7)");
rep("{ const alt = Math.max(0, camera.position.y - H(camera.position.x, camera.position.z)); scene.fog.density = fogBase / (1 + alt / 90); }", "updateAleksotasView(dt); updateRender(t); // height fog does the altitude thinning now");
// --- 8. boot ---
rep("const l = linesM(l10), n = l.length / 2; if (n < 2) continue;", "const l = linesM(l10), n = l.length / 2; if (n < 2) continue; { let all = true; for (let i = 0; i < l.length; i += 2) if (!inVytBridge(l[i], l[i + 1])) all = false; if (all) continue; }");
rep("  for (const m of facadeMats) m.emissiveIntensity = 0.04 + 1.5 * night;", "  for (const m of facadeMats) m.emissiveIntensity = 0.04 + 1.5 * night; if (typeof GLASS_U !== 'undefined' && GLASS_U) GLASS_U.gNight.value = night; if(VBR.pool)VBR.pool.opacity=.26*night; for (const m of (window.__glow || [])) m.emissiveIntensity = 0.05 + 2.5 * night;");
rep("    if (bridge) continue; const w = w10 / 10;", "    if (bridge || vytApproachSkip(l10)) continue; const w = w10 / 10;");
rep("const wet = (x, z) => !flying &&", "const wet = (x, z) => !flying && !onQuay(x,z) && !Number.isFinite(aleksotasFloor(x,z)) &&");
rep("function Hraw(x, z) {\n  const fx", "function Hbase(x, z) { return svFoot(x, z, Hbase0(x, z)); }\nfunction Hbase0(x, z) {\n  const fx");
rep("const H = (x, z) => Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z);", "const H0 = (x, z) => Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z);\nconst H = (x, z) => { const h = H0(x, z), c = carveAt(x, z); return c < h && !rwBank(x, z) ? c : h; };");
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
rep('function buildBasilica() {',P('science.js')+'\n'+P('science_hall.js')+'\n'+P('facade.js')+'\n'+P('fire.js')+'\n'+P('fire_rooms.js')+'\n'+P('fire_truck.js')+'\nfunction buildBasilica() {');
rep('if (basPart(cx, cz) ||','if (inFire(cx,cz) || inTheatre(cx,cz) || msSite(cx,cz,1) || basPart(cx, cz) ||');
rep('const b = basGrade(x, z, Hbase(x, z));','const b = msGrade(x,z,fsGrade(x,z,basGrade(x, z, Hbase(x, z))));');
rep('if (basBlocked(x, z, r) ||','if (msBlocked(x,z,r) || basBlocked(x, z, r) ||');
rep('if (basSite(x,z)) return basFloor(x,z);','if(msSite(x,z)) return msFloor(x,z); if (basSite(x,z)) return basFloor(x,z);');
rep('if (basSite(pts[i],pts[i+1])','if (msSite(pts[i],pts[i+1],6) || basSite(pts[i],pts[i+1])');
rep('if (!basSite(x,z) && !vytMouth','if (!msSite(x,z,2) && !basSite(x,z) && !vytMouth');
rep("basSite(player.x,player.z,6) ?", "msSite(player.x,player.z,4) ? 'Mokslo sala' : basSite(player.x,player.z,6) ?");
rep('for (const m of facadeMats) m.emissiveIntensity', 'msNight(night); for (const m of facadeMats) m.emissiveIntensity');
rep('updateGrass(t);','updateGrass(t); waveTownFlags(t);');
rep("'__KAUNAS_FLAG__'", JSON.stringify('data:image/svg+xml;base64,'+
  fs.readFileSync(path.join(__dirname,'LTU_Kaunas_flag.svg')).toString('base64')));
rep('const b = msGrade(x,z,fsGrade(x,z,basGrade(x, z, Hbase(x, z))));','const b = castleGrade(x,z,msGrade(x,z,fsGrade(x,z,basGrade(x, z, Hbase(x, z)))));');
rep('if (msBlocked(x,z,r) ||','if (cathedralBlocked(x,z,r) || msBlocked(x,z,r) ||');
// St George the Martyr, the castle amphitheatre and the yard wall
rep('// --- trees: instanced', P('diskwork.js') + P('instance.js') + P('jurgis.js') + P('karo.js') + P('vienybe.js') + P('parodos.js') + P('prospektas.js').replace('__PROSPEKTAS__', () => P('prospektas.json')) + P('tiltgalis.js') + P('prospektas_build.js') + P('prospektas_items.js')+'\n'+P('daukanto.js') + P('blc.js') + P('blc_build.js') + P('blc_rooms.js') + P('magnum.js') + P('akropolis.js').replace('__AKROPOLIS__', () => P('akropolis.json')) + P('akropolis_build.js') + P('railway.js') + P('tunelio.js').replace('__TUNELIO__', () => P('tunelio.json')) + P('tunelio_items.js') + P('dainu.js') + P('dainu_build.js') + P('dainu_items.js') + P('avenue.js').replace('__CIURLIONIO__', () => P('ciurlionio.json')) + P('ciurlionio.js') + P('vyduno.js').replace('__VYDUNO__', () => P('vyduno.json')) + P('kovo.js').replace('__KOVO__', () => P('kovo.json')) + P('kovo_net.js').replace('__KOVO_NET__', () => P('kovo_net.json')) + P('prospektai.js').replace('__PROSPEKTAI__', () => P('prospektai.json')) + P('kovo_items.js').replace('__KOVO_ITEMS__', () => P('kovo_items.json')) + P('kalnieciai.js').replace('__KALNIECIAI__', () => P('kalnieciai.json')) + P('kalnieciai_items.js') + P('mcd.js') + P('mcd_rooms.js') + P('maciuno_face.js') + P('maciuno.js') + P('donelaicio.js').replace('__DONELAICIO__', () => P('donelaicio.json')) + P('donelaicio_items.js') + P('zemaiciu.js') + P('zemaiciu_laiptai.js') + P('zemaiciu_items.js') + P('stotis.js') + P('laisves.js') + P('daukg.js') + P('laisves_build.js') + P('laisves_houses.js') + P('laisves_post.js') + P('laisves_pastas.js') + P('fountain.js') + P('laisves_items.js') + P('ozeskienes.js') + P('ozeskienes_items.js') + P('kovo_houses.js') + P('donelaicio_houses.js') + P('oz_kit.js') + P('sinagoga.js') + P('sinagoga_rooms.js') + P('filharmonija.js') + P('filharmonija_rooms.js') + P('ozeskienes_houses.js') + P('daukg_houses.js') + P('daukg_items.js') + P('vytvidus.js') + P('oz_hooks.js') + P('rotuse.js') + P('rotuse_stone.js') + P('rotuse_build.js') + P('krantine.js') + P('vytyard.js') + P('krantine_build.js') + P('vaizgantas.js') + P('kultura.js') + P('kultura_rooms.js') + P('ratas.js') + P('salos_tiltai.js') + P('privazos.js') + P('apreiskimas.js') + P('apreiskimas_out.js') + P('apreiskimas_in.js') + P('apreiskimas_kiemas.js') + P('girstutis.js') + P('theatre.js') + P('theatre_rooms.js') + P('theatre_hall.js') + P('stotis_build.js') + P('stotis_yard.js') + P('cars.js') + P('bmw5_shape.js') + P('bmw5_phys.js') + P('cars5_shape.js') + P('cars5_models.js') + P('cars5_q7.js') + P('cars5_vw.js') + P('cars5_toyota.js') + P('cars5_merc.js') + P('cars5_suv.js') + P('cars5_seat.js') + P('cars5_van.js') + P('cars5_lexus.js') + P('cars5_roadster.js') + P('cars5_bmwx.js') + P('cars5_mercx.js') + P('cars5_volvo.js') + P('bmw5.js') + P('regplates.js') + '// --- trees: instanced');
rep('|| inCathedral(x, z) || inReda(x, z);', '|| inCathedral(x, z) || inReda(x, z) || inGeorge(x, z);');
rep('const H0 = (x, z) => Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z);', 'const H0 = (x, z) => amphGrade(x, z, Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z));');
rep('function groundAt(x, z) { if(msSite(x,z))', 'function groundAt(x, z) { const kf = kFloor(x, z); if (kf > -1e9) return kf; const af = amphFloor(x, z); if (af > -1e9) return af; if(msSite(x,z))');
rep('if (cathedralBlocked(x,z,r) ||', 'if (jBlocked(x,z,r) || cathedralBlocked(x,z,r) ||');
rep('|| inCathedral(pts[i], pts[i + 1])) pts.splice', '|| inCathedral(pts[i], pts[i + 1]) || inGeorge(pts[i], pts[i + 1], 8) || inAmph(pts[i], pts[i + 1], 4)) pts.splice');
rep('rdLawnCut(g);', 'rdLawnCut(g); jgLawnCut(g); kLawnCut(g); vLawnCut(g); msLawnCut(g); pdLawnCut(g); mpLawnCut(g);');
rep('paintAreas(g, rg, D.a.concat(bigNear()), gmg);', 'paintAreas(g, rg, D.a.concat(bigNear()), gmg); jgPaint(g, rg, gmg);');
rep('water(x, z) > 0.15 || greenAt(x, z)', 'water(x, z) > 0.15 || greenAt(x, z) || jGrassBank(x,z)');
rep('placeReda(); placeScience();', 'placeReda(); placeScience(); placeGeorge(); placeKaro(); placeVienybe(); placeFire(); placeTheatre(); placeParodos(); placeMindaugo(); placeMagnum();');
rep('<option value="cathedral-air">Arkikatedra – panorama</option>', '<option value="cathedral-air">Arkikatedra – panorama</option><option value="george">Šv. Jurgio Kankinio bažnyčia</option><option value="george-door">Šv. Jurgio bažnyčia – durys</option><option value="george-air">Šv. Jurgio bažnyčia – panorama</option><option value="george-domus">Domus Pacis</option><option value="george-court">Bernardinų kiemas</option><option value="george-roof">Bernardinų vienuolynas – panorama</option><option value="george-steps">Pilies amfiteatras</option><option value="karo">Vytauto Didžiojo karo muziejus</option><option value="karo-fountain">Karo muziejus - fontanas</option><option value="karo-liberty">Laisv\u0117s paminklas</option><option value="karo-memorial">Ne\u017einomo kareivio kapas ir aukuras</option><option value="karo-tower">Karo muziejaus sodelis ir bokštas</option><option value="karo-air">Karo muziejus – panorama</option><option value="ciurlionis">M. K. Čiurlionio dailės muziejus</option><option value="vienybe">Vienybės aikštė</option><option value="vienybe-top">Vienybės aikštė – laiptai nuo Putvinskio g.</option><option value="vienybe-air">Vienybės aikštė – panorama</option>');
rep("else if(target==='cathedral'||target==='cathedral-air')", "else if(target.startsWith('mindaugas'))visitMindaugas(target);\n    else if(target.startsWith('theatre'))visitTheatre(target);\n    else if(target.startsWith('parodos'))visitParodos(target);\n    else if(target.startsWith('george'))visitGeorge(target);\n    else if(target.startsWith('karo')||target==='ciurlionis')visitKaro(target);\n    else if(target.startsWith('vienybe'))visitVienybe(target);\n    else if(target==='cathedral'||target==='cathedral-air')");
rep("$('street').textContent = inVytTerrace(player.x,player.z) ?", "$('street').textContent = inGeorge(player.x,player.z,3) ? 'Šv. Jurgio Kankinio bažnyčia' : inAmph(player.x,player.z,1) ? 'Pilies amfiteatras' : inVytTerrace(player.x,player.z) ?");
rep('const b = castleGrade(x,z,msGrade(x,z,fsGrade(x,z,basGrade(x, z, Hbase(x, z)))));', 'const b = kGrade(x,z,jGrade(x,z,castleGrade(x,z,msGrade(x,z,fsGrade(x,z,basGrade(x, z, Hbase(x, z)))))));');
rep('|| jGrassBank(x,z)) continue;', '|| jGrassBank(x,z) || fsYard(x, z) || mtSkip(x, z) || pdPaveSkip(x, z) || mpPaveSkip(x, z) || vPaveSkip(x, z) || kPaveSkip(x, z)) continue;');
rep("&& jRoadSkip(mx, mz))", "&& jRoadSkip(mx, mz)) && !vRoadSkip(mx, mz) && !msRoadSkip(mx, mz) && !pdRoadSkip(mx, mz)");
rep('|| inGeorge(x, z);', '|| inGeorge(x, z) || jSkip(x, z) || inKaro(x, z) || inVienybe(x, z) || inFire(x, z) || inTheatre(x, z);');
rep("inGeorge(pts[i], pts[i + 1], 8) ||", "inGeorge(pts[i], pts[i + 1], 8) || jSkip(pts[i], pts[i + 1]) || kTreeSkip(pts[i], pts[i + 1]) || vTreeSkip(pts[i], pts[i + 1]) ||");
rep("$('street').textContent = inGeorge(player.x,player.z,3) ?", "$('street').textContent = mpName(player.x,player.z) ? mpName(player.x,player.z) : pdName(player.x,player.z) || mtName(player.x,player.z) || carName(player.x,player.z) ? carName(player.x,player.z) || pdName(player.x,player.z) || mtName(player.x,player.z) : kStreet(player.x,player.z) ? kStreet(player.x,player.z) : inDomus(player.x,player.z,2) ? 'Domus Pacis – piligrimų namai' : inGeorge(player.x,player.z,3) ?");
rep('if (jBlocked(x,z,r) ||','if (kBlocked(x,z,r) || aleksotasBlocked(x,z,r) || jBlocked(x,z,r) ||');
rep('const af = amphFloor(x, z);','const av=aleksotasFloor(x,z); if(Number.isFinite(av))return av; const mo=msOuter(x,z); if(mo>-1e9)return mo; const af = amphFloor(x, z);');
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
  "if (WEBGPU) { renderer = new THREE.WebGPURenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); await renderer.init(); wgPatchDepthSamplers(); wgPatchInstancing(); wgPatchPolygonOffset(); wgPatchNormalMaps();\n  // a lost device (driver reset, GPU memory exhausted) would leave a frozen frame: continue on the WebGL pipeline instead\n  renderer.onDeviceLost = info => { console.warn('WebGPU device lost', info && info.message); if (window.__W || info?.reason === 'destroyed') return; graphicsLost(info?.message); };\n  if (window.__W) { window.__R = renderer; renderer.backend.device.addEventListener('uncapturederror', e => __W.length < 40 && __W.push('GPU: ' + e.error.message)); } }\nelse { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); $('view').addEventListener('webglcontextlost', () => { if (!window.__W) graphicsLost('WebGL context lost'); }); }");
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
rep('bloom.strength = 0.18 + 0.55 * night; bloom.threshold = 0.95 - 0.25 * night;', 'bloomHour();');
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
rep('const b = kGrade(x,z,jGrade(x,z,castleGrade(x,z,msGrade(x,z,fsGrade(x,z,basGrade(x, z, Hbase(x, z)))))));', 'const b = mtGrade(x,z,pdGrade(x,z,sobGrade(x,z,kGrade(x,z,jGrade(x,z,castleGrade(x,z,msGrade(x,z,fsGrade(x,z,basGrade(x, z, mpGrade(x, z, Hbase(x, z)))))))))));');
rep('if (kBlocked(x,z,r) ||', 'if (sobBlocked(x,z,r) || fsBlocked(x,z,r) || kBlocked(x,z,r) || vBlocked(x,z,r) || pdBlocked(x,z,r) || mpBlocked(x,z,r) || mtBlocked(x,z,r) ||');
rep('function groundAt(x, z) { const kf = kFloor(x, z);', 'function groundAt(x, z) { if (sobSite(x, z)) return sobFloor(x, z); const ff = fsFloor(x, z); if (ff > -1e9) return ff; const pf = pdFloor(x, z); if (pf > -1e9) return pf; const mp = mpFloor(x, z); if (mp > -1e9) return mp; const mf = mtFloor(x, z); if (mf > -1e9) return mf; const kf = kFloor(x, z);');
rep("msSite(player.x,player.z,4) ? 'Mokslo sala' :", "sobSite(player.x,player.z) ? 'Šv. arkangelo Mykolo bažnyčia' : msSite(player.x,player.z,4) ? 'Mokslo sala' :");
rep('  updateStreetDetail(camera.position);','  updateStreetDetail(camera.position); animateKaro(t);');
s = require('./phase2.cjs')(s);
rep('function streetDetails() {',P('streetscape.js')+'\nfunction streetDetails() {');
rep('  T.asphalt = { map: tex(A, true)', '  roadPatch(ag,hg);finishAggregate(ag,408);\n  T.asphalt = { map: tex(A, true)');
rep("H1 = cv(S), hg = H1.getContext('2d'), A = cv(S), ag = A.getContext('2d');",
    "H1 = cv(S), hg = H1.getContext('2d'), A = cv(Math.max(S,quality.facadeSize)), ag = A.getContext('2d'); ag.scale(A.width/S,A.height/S);");
rep("const S = 512, A = cv(S), ag = A.getContext('2d'), Hc = cv(S), hg = Hc.getContext('2d'), R = cv(S), rg = R.getContext('2d'), r = rng(kind", "const S = 512, A = cv(quality.facadeSize), ag = A.getContext('2d'), Hc = cv(S), hg = Hc.getContext('2d'), R = cv(S), rg = R.getContext('2d'), r = rng(kind");
rep("const rowH = kind === 'cobble' ? 22 : 64","ag.scale(A.width/S,A.height/S); const rowH = kind === 'cobble' ? S/24 : 64");
rep("T[kind] = { map: tex(A, true)", "finishAggregate(ag,kind==='cobble'?411:412); T[kind] = { map: tex(A, true)");
rep('class StreetBatch {',P('architecture.js')+'\n'+P('rooms.js')+'\n'+P('bays.js')+'\n'+P('arena.js')+'\nclass StreetBatch {');
rep('style = styleOf(type, ar, cx, cz)',"arenaSite=isArenaFootprint(o), style = arenaSite?'glass':styleOf(type, ar, cx, cz)");
rep('if (sgn > 0) acc.quad(A0, A1, B1, B0, nrm,', 'if(arenaSite&&!LITE){arenaFace(ax,az,g,top,L,dx/L,dz/L,nx,nz);u=u1;continue;}\n        if (sgn > 0) acc.quad(A0, A1, B1, B0, nrm,');
rep('const ANISO = WEBGPU ? renderer.getMaxAnisotropy() : renderer.capabilities.getMaxAnisotropy();',
    'const ANISO = Math.min(quality.filtering,WEBGPU ? renderer.getMaxAnisotropy() : renderer.capabilities.getMaxAnisotropy());');
rep('B = 128, r = rng(seed), A = cv(S)', 'B = 128, r = rng(seed), A = cv(quality.facadeSize)');
rep('ag.fillStyle = wall;', 'ag.scale(A.width/S,A.height/S); ag.fillStyle = wall;');
rep('  // rain streaks / grime from sills','  archPaint(ag,style,seed);\n  // rain streaks / grime from sills');
rep('facadeMats.push(new THREE.MeshStandardMaterial({ map: f.map', "facadeMats.push(archMaterial('facade-'+s,s,{ map: f.map");
rep('    if (!LITE && !mh && type === 2) panelDetails', '    const buildingProfile=!LITE&&!mh&&archRecord(cx,cz,type,style,top-g,pitched,hs);\n    if (!LITE && !mh && type === 2) panelDetails');
rep('if (shop && ri === 0 && L > 5 && nearRoad(mxw, mzw, 9) && !inRings(rings, mxw, mzw)) {',
    'const hasStore=shop && ri === 0 && L > 5 && nearRoad(mxw, mzw, 9) && !inRings(rings, mxw, mzw);\n        if(!ri&&buildingProfile)registerBays(buildingProfile,ax,az,g,L,dx/L,dz/L,nx,nz,sgn,u,top,hasStore);\n        if (hasStore) {');
rep('if (!LITE && !mh && type === 2) panelDetails','if (!LITE && !mh && !arenaSite && type === 2) panelDetails');
rep('function buildBuildings() {',P('ridge.js')+'\nfunction buildBuildings() {');
rep('for (let i = 0; i < o.length; i += 2) { const j = (i + 2) % o.length; upTri(T0.tiles,',
  'if(type===5||!roofRidge(T0.tiles,o,top,rh,RC,T.roofTiles.scale))for (let i = 0; i < o.length; i += 2) { const j = (i + 2) % o.length; upTri(T0.tiles,');
rep('updateStreetDetail(camera.position);','updateStreetDetail(camera.position); updateArchitecture(camera.position);');
// A stationary player can reuse the existing canvas until any mapped tile changes.
rep('chunks.set(key, CK);','chunks.set(key, CK); radarCache.dirty=true;');
rep('chunks.delete(C.key);','chunks.delete(C.key); radarCache.dirty=true;');
rep('function drawRadar() {',`const radarCache={dirty:true};
function drawRadar() {
  const c0=radarCache;
  if(!c0.dirty&&c0.x===player.x&&c0.z===player.z&&c0.yaw===player.yaw&&
      c0.wx===waypoint?.[0]&&c0.wz===waypoint?.[1])return;
  c0.dirty=false;c0.x=player.x;c0.z=player.z;c0.yaw=player.yaw;
  c0.wx=waypoint?.[0];c0.wz=waypoint?.[1];`);
rep('function isArenaFootprint(o){',P('perkunas.js')+'\nfunction isArenaFootprint(o){');
const addresses=require('./address-index.cjs')();
rep('function addObstacle(points) {','const addressIndex='+JSON.stringify(addresses)+';\n'+P('plates.js')+'\nfunction addObstacle(points) {');
rep('if(this.labels.length) streetLabels(this.labels);','if(this.labels.length) streetLabels(this.labels);\n    if(CK.plates){addressMesh(CK.plates);delete CK.plates;}');
rep('const buildingProfile=!LITE','if(!LITE&&!mh&&quality.arch&&h>3.32&&!arenaSite)addAddress(o,pg[0],g);\n    const buildingProfile=!LITE');
rep('if (Math.hypot(cx - CAS.x, cz - CAS.z) < 30 || landmarkSkip(cx, cz)) {',
  'const isPerkunas=isThunderHouse(rec,o);\n    if(isPerkunas)placeThunderHouse(o,g,h10/10,LITE);\n    const pdH=pdHouseOf(o);if(pdH)pdHouse(o,g,gm,h10/10,pdH);\n    if (isPerkunas || pdH || Math.hypot(cx - CAS.x, cz - CAS.z) < 30 || landmarkSkip(cx, cz)) {');
rep('r: rings, top: g + 16, base: g - 2, ck: CK.key','r: rings, top: isPerkunas?g+h10/10:g+16, base: g - 2, ck: CK.key');
rep('<option value="rotuse">','<option value="perkunas">Perkūno namas</option><option value="rotuse">');
rep("else if(target==='rotuse') {", "else if(target==='perkunas'){if(flying)toggleFly();travel(33.6,194);player.yaw=.32;player.pitch=.39;}\n    else if(target==='rotuse') {");
rep('function captureArch(){',P('nature-test.js')+'\nfunction captureArch(){');
rep("panel.prepend(a);","if(envTest)a.download='Kaunas-nature-'+id+'.html';panel.prepend(a);");
// ===== Phase 4: natural environment. The Phase 3 trees, grass and water are swapped for the new modules after every earlier patch. =====
const swap=(a,b,x)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0||s.indexOf(a,i+1)>=0)throw Error('Phase 4 anchor: '+a);s=s.slice(0,i)+x+'\n'+s.slice(j)};
swap('// --- trees: instanced','// --- street lamps',P('trees.js')+'\n'+P('plants.js')+'\n'+P('terrain.js')+'\n'+P('particles.js')+'\n'+P('plume.js'));
swap('// --- realistic grass','// --- Town Hall Square',P('grass.js'));
rep('rdLawnCut(g);', 'rdLawnCut(g); jgLawnCut(g); kLawnCut(g); vLawnCut(g); msLawnCut(g); pdLawnCut(g); mpLawnCut(g);'); // the swap above brings back a file without the lawn cuts
swap('// --- rivers: reflective','// --- bridges ---',P('water.js'));
rep('const MAXPR = Math.min(devicePixelRatio || 1, quality.scale);',P('env.js').replace('__SEASONS__',()=>fs.readFileSync(path.join(__dirname,'src/seasons.json'),'utf8').trim())+'\nconst MAXPR = Math.min(devicePixelRatio || 1, quality.scale);');
rep('buildTrees(); buildLamps();','buildTrees(level); buildLamps(); pdLamps(); mpLamps(); mtLamps();');
rep('if(level===2) buildTrees();','if(level>=2) buildTrees(level);');
rep('GRASS.dirty = true; TGT = scene; return CK;','GRASS.dirty = true; TGT = scene; markChunk(CK); if (POOL.live) poolLater(CK.group); return CK;');
rep('function unloadChunk(C) {','function unloadChunk(C) {\n  if(VEG.lists.delete(C.key))VEG.dirty=true;');
rep('buildBasilica();\n','buildBasilica(); for(const u of [43,92,139,188]){const L=Math.hypot(VBR.b[0]-VBR.a[0],VBR.b[1]-VBR.a[1]);WATER.piers.push([VBR.a[0]+(VBR.b[0]-VBR.a[0])*u/L,VBR.a[1]+(VBR.b[1]-VBR.a[1])*u/L,5])} buildParticles(); markStatic();\n');
rep('function setHour(h) {\n','function setHour(h) {\n  SU.turbidity.value=ENV.a.turb;SU.rayleigh.value=ENV.a.ray;\n');
rep('scene.fog.density = fogBase;','fogBase*=ENV.a.haze*(.85+ENV.s.atmosphericHaze); scene.fog.density = fogBase; sun.intensity*=ENV.a.sun; hemi.intensity*=1+(1-ENV.a.sun)*1.1; if(ENV.a.cloud>.7){const f=scene.fog.color,g=f.r*.3+f.g*.5+f.b*.2;f.lerp(new THREE.Color(g,g*1.02,g*1.05),.8*(ENV.a.cloud-.7)/.3);} waterSky(day,gold);');
rep('v * 3, 3, 2, 1) * 0.8, v * 10, 6, 4, 77)', 'v * 3, 3, 2, 1) * 0.8, v * 12, 6, 4, 77)'); // the ripple map did not meet itself at the edge and drew straight lines on the water
rep("  if (waterMat) { waterMat.normalMap.offset.set(t * 0.012, t * 0.02); }\n",'  updateEnvironment(t); vegUpdate(); updateParticles();\n');
rep('updateGrass(t); waveTownFlags(t);','updateGrass(t,dt); waveTownFlags(t); pdAnimate(t,dt); mpAnimate(t); mtAnimate(t,dt); trfTick(t,dt); updateCars(t); farTick(); updateBmw5(t,dt); trfDraw();');
rep('const mesh=new THREE.InstancedMesh(geo,m,list.length);\n    list.forEach(([matrix,col],i)=>',"const mesh=new THREE.InstancedMesh(geo,m,list.length);if(/solid|plaster|pane|stained|lit/.test(kind))mesh.userData.out=1;\n    list.forEach(([matrix,col],i)=>");rep('skin.instanceMatrix=mesh.instanceMatrix;root.add(skin);','skin.instanceMatrix=mesh.instanceMatrix;skin.userData.out=1;root.add(skin);');
rep('composer.render(dt); perfEnd();','mirrorSet(0); updateWater(); occBefore(); updateMirror(); lightAround(false, now); occMain(); shadowOnce(); composer.render(dt); occAfter(); perfEnd();');
rep("sky.visible = false; clouds.visible = false; r0(...a); sky.visible = sv; clouds.visible = cv;","sky.visible = false; clouds.visible = false; VEG.group.visible = false; const gv = VEG.ground.visible; VEG.ground.visible = false; r0(...a); sky.visible = sv; clouds.visible = cv; VEG.group.visible = true; VEG.ground.visible = gv;");
rep("3: '#5f7d3b', 4: '#587a35'","3: '#616b40', 4: '#59683a'");rep("12: '#4d8a3a'","12: '#55703a'"); // muted greens under and beyond the grass
rep('Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z)','Hw(x, z) - castleMoat(x, z)');
rep('const H0 = (x, z) =>','const Hw = (x, z) => { const w = water(x, z); return w ? Hraw(x, z) - 3.4 * w - bedDrop(x, z, w) : Hraw(x, z); };\nconst H0 = (x, z) =>');
rep("if (WEBGPU) { await step('Preparing GPU shaders…', 97); for (let i = 0; i < 3; i++) { updatePlayer(0, 0); composer.render(0); await new Promise(r => requestAnimationFrame(r)); } }",
  "updatePlayer(0, 0); updateSunShadow(); lightAll(); if (!benchMode) { const yaw0 = player.yaw; for (let i = 0; i < 4; i++) { // look all the way round once behind the loading screen: every material, mirror and shadow variant is compiled here, not on the first turn of the walk\n      await step('Preparing GPU shaders (this takes a few seconds)…', 95 + i); player.yaw = yaw0 + (i + 1) * Math.PI * 2 / 4; updatePlayer(0, 0); updateEnvironment(0); vegUpdate(); const cull = [], hid = [], dup = [], seen = new Set(); if (!i) scene.traverse(o => { if (!o.visible) { let lit = false; o.traverse(q => { if (q.isLight) lit = true; }); if (!lit) { hid.push(o); o.visible = true; } }\n        if (!o.isMesh) return; const key = [].concat(o.material).map(m => m.uuid) + Object.keys(o.geometry.attributes) + !!o.geometry.index + !!o.isInstancedMesh + o.castShadow + o.receiveShadow + o.layers.mask; if (seen.has(key) && !o.children.length) { dup.push(o); o.visible = false; } else { seen.add(key); if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } } }); // one mesh of every material, interiors and near details too, except where that would switch lights on\n      if (!i) await warmSlowly(step); WATER.last = -99; WATER.warm = true; mirrorSet(0); updateWater(); updateMirror(); composer.render(0); for (const o of cull) o.frustumCulled = true; for (const o of dup) o.visible = true; for (const o of hid) o.visible = false; WATER.warm = false;\n      if (WEBGPU) await renderer.backend.device.queue.onSubmittedWorkDone(); await new Promise(r => requestAnimationFrame(r)); } player.yaw = yaw0; }\n    else if (WEBGPU) for (let i = 0; i < 3; i++) { updatePlayer(0, 0); composer.render(0); await new Promise(r => requestAnimationFrame(r)); }");
rep("    if(!flying){player.feet = groundAt(player.x, player.z); freeSpot();} pendingFree = false;\n    window.claude",
  "    // (Compiling the shaders in parallel with compileAsync was tried and dropped: it crashed the browser's GPU process.)\n    // Detailed landmarks take up to a few seconds each to model. Those within view are built now instead of freezing the walk later.\n    if (!benchMode) { const marks = new Set([SOB, CAS, LM.th, LM.ch, VYT, MS, BAS, KM, VYC, JG, KC].map(p => Math.floor(p.x / CH) + '_' + Math.floor(p.z / CH))), late = want.filter(w => marks.has(w[1]) && !chunks.has(w[1]));\n      await Promise.all(late.flatMap(w => dependencies(w[1])).map(k => loadPack(k).p));\n      if (!sobGroup) { await step('Building the landmarks of Kaunas…', 91); sobGroup = buildSoboras(); sobGroup.userData.noNoise = true; } for (let i = 0; i < late.length; i++) { await step('Building the landmarks of Kaunas…', 91 + 4 * i / late.length); const [, key, full, level] = late[i]; if (!chunks.has(key) && !dependencies(key).some(pk => !loadPack(pk).j)) buildChunk(key, !full, level); } }\n    if(!flying){player.feet = groundAt(player.x, player.z); freeSpot();} pendingFree = false;\n    window.claude");
{ // the lamp halo material is shared: a block without ordinary street lamps may be the first to need it
  const a = s.indexOf('  if (!glowMat) glowMat = '), b = s.indexOf('});\n  const pts = new THREE.Points(gg, glowMat)', a) + 3; if (a < 0 || b < 3) throw Error('glow anchor');
  const t = s.slice(a, b); s = s.slice(0, a) + '  glowReady();' + s.slice(b); rep('function buildLamps() {', 'function glowReady() {\n' + t + ' glowMat.uniforms.uOn.value = night;\n}\nfunction buildLamps() {');
}
rep('D = chunkData(key); LITE = lite;', 'D = mpTrim(chunkData(key), key); LITE = lite;'); rep('n = l.length / 2; if (n < 2) continue;','n = l.length / 2; if (n < 2 || akBridgeSkip(l)) continue;'); rep('if (inFire(cx,cz) ||', 'if (mgOpen(cx, cz) || inFire(cx,cz) ||'); rep('if (sobBlocked(x,z,r) ||', 'if (r === .32 && mpTunnel(x, z)) return mpBlocked(x, z, r);\n  if (sobBlocked(x,z,r) ||'); rep('+ arch * Math.sin(Math.PI * cum[i] / L);','+ arch * Math.sin(Math.PI * cum[i] / L), bY = i => mpBridgeY(l[i * 2], l[i * 2 + 1], Y(i));'); rep('P.push([l[i * 2], Y(i), l[i * 2 + 1]','P.push([l[i * 2], bY(i), l[i * 2 + 1]');
// the railway bridge by the station
rep('placeMagnum();', 'placeMagnum(); placeRailway();'); rep("if(target.startsWith('mindaugas'))", "if(target.startsWith('gelezinkelis'))visitRailway(target);\n    else if(target.startsWith('mindaugas'))");
rep('basGrade(x, z, mpGrade(x, z, Hbase(x, z)))', 'basGrade(x, z, rwGrade(x, z, mpGrade(x, z, Hbase(x, z))))'); rep('const mp = mpFloor(x, z);', 'const rw = rwFloor(x, z); if (rw > -1e9) return rw; const mp = mpFloor(x, z);');
rep('function deckAt(x, z) { let best = vytDeck(x, z);', 'function deckAt(x, z) { let best = Math.max(vytDeck(x, z), rwDeck(x, z));'); rep('n < 2 || akBridgeSkip(l)', 'n < 2 || akBridgeSkip(l) || rwBridgeSkip(l)');
rep('if (r === .32 && mpTunnel(x, z)) return', 'if (r === .32 && rwOn(x, z)) return rwBlocked(x, z, r);\n  if (rwBlocked(x, z, r)) return true;\n  if (r === .32 && mpTunnel(x, z)) return'); rep('mpTreeSkip(x, z) ||', 'mpTreeSkip(x, z) || rwTreeSkip(x, z) ||');
rep('mpAnimate(t);', 'mpAnimate(t); rwAnimate();'); rep("$('street').textContent = mpName(", "$('street').textContent = rwName(player.x,player.z) ? rwName(player.x,player.z) : mpName("); rep('buildParticles(); markStatic();', 'for (const u of RW.piers) WATER.piers.push([...rwXZ(u, 0), 5]); buildParticles(); markStatic();');
// Tunelio g.
rep('D = mpTrim(chunkData(key), key);', 'D = tnTrim(mpTrim(chunkData(key), key), key);'); rep('rwGrade(x, z, mpGrade(x, z, Hbase(x, z)))', 'rwGrade(x, z, mpGrade(x, z, tnGrade(x, z, Hbase(x, z))))');
rep('placeRailway();', 'placeRailway(); placeTunelio();'); rep('rwBridgeSkip(l)) continue;', 'rwBridgeSkip(l) || tnBridgeSkip(l)) continue;'); rep('Math.max(vytDeck(x, z), rwDeck(x, z))', 'Math.max(vytDeck(x, z), rwDeck(x, z), tnDeck(x, z))'); rep('const rw = rwFloor(x, z);', 'const tn = tnFloor(x, z); if (tn > -1e9) return tn; const rw = rwFloor(x, z);'); rep('if (rwBlocked(x, z, r)) return true;', 'if (rwBlocked(x, z, r) || tnBlocked(x, z, r)) return true;');
rep('rwTreeSkip(x, z) ||', 'rwTreeSkip(x, z) || tnTreeSkip(x, z) ||'); rep('mpPaveSkip(x, z) ||', 'mpPaveSkip(x, z) || tnZone(x, z, .4) ||'); rep('if (mgOpen(cx, cz) ||', 'if (tnRoofSkip(cx, cz) || mgOpen(cx, cz) ||'); rep('mpLamps(); mtLamps();', 'mpLamps(); tnLamps(); mtLamps();'); rep('rwAnimate();', 'rwAnimate(); tnAnimate(t);');
rep("$('street').textContent = rwName(player.x,player.z) ?", "$('street').textContent = tnName(player.x,player.z) ? tnName(player.x,player.z) : rwName(player.x,player.z) ?"); rep("if(target.startsWith('gelezinkelis'))", "if(target.startsWith('tunelio'))visitTunelio(target);\n    else if(target.startsWith('gelezinkelis'))"); rep('pdLawnCut(g); mpLawnCut(g);', 'pdLawnCut(g); mpLawnCut(g); tnLawnCut(g);');
rep("return mpY(MS_.s) + MPH.turf; return H(x, z); };", "return mpY(MS_.s) + MPH.turf; return tnLawnY(x, z) ?? H(x, z); };");
// Dainu slenis
rep('tnGrade(x, z, Hbase(x, z))))))', 'dsGrade(x, z)))))'); rep('D = tnTrim(mpTrim(chunkData(key), key), key);', 'D = dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key);'); rep('placeTunelio();', 'placeTunelio(); placeDainu();');
rep('const tn = tnFloor(x, z);', 'const ds = dsFloor(x, z); if (ds > -1e9) return ds; const tn = tnFloor(x, z);'); rep('|| tnBlocked(x, z, r)) return true;', '|| tnBlocked(x, z, r) || dsBlocked(x, z, r)) return true;'); rep('tnTreeSkip(x, z) ||', 'tnTreeSkip(x, z) || dsTreeSkip(x, z) ||'); rep('tnZone(x, z, .4) ||', 'tnZone(x, z, .4) || dsPaveSkip(x, z) ||');
rep('if (tnRoofSkip(cx, cz) ||', 'if (tnRoofSkip(cx, cz) || dsRoofSkip(cx, cz) ||'); rep('tnLamps(); mtLamps();', 'tnLamps(); dsLamps(); mtLamps();'); rep('tnLawnCut(g);', 'tnLawnCut(g); dsLawnCut(g);'); rep('mpTrees(P); plantList(', 'mpTrees(P); dsTrees(P); plantList(');
rep("$('street').textContent = tnName(", "$('street').textContent = dsName(player.x,player.z) ? dsName(player.x,player.z) : tnName("); rep("if(target.startsWith('tunelio'))", "if(target.startsWith('dainu'))visitDainu(target);\n    else if(target.startsWith('tunelio'))");
rep('tnAnimate(t); mtAnimate', 'tnAnimate(t); dsAnimate(); mtAnimate');
// finer ground where the relief is steep and exact
rep("const grid=io.grids.get(n); for(const i of grid)idx.push(i);", "const grid=io.grids.get(n), fine=n>=60?fineCells(n):null; if(!fine)for(const i of grid)idx.push(i); else for(let k=0;k<grid.length;k+=3){const q=Math.min(grid[k],grid[k+1],grid[k+2]),i=Math.min(grid[k]%(n+1),grid[k+1]%(n+1),grid[k+2]%(n+1)),j=Math.floor(q/(n+1));if(!fine.has(j*n+i))idx.push(grid[k],grid[k+1],grid[k+2]);}");
rep("const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); geo.setIndex(idx); geo.computeVertexNormals();",
  "const extra = !yOff && n >= 60 && fineCells(n), A3 = extra ? fineGround(n, extra, pos, uv, uv1, idx) : [pos, uv, uv1], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(A3[0], 3)); geo.setAttribute('uv', new THREE.BufferAttribute(A3[1], 2)); geo.setAttribute('uv1', new THREE.BufferAttribute(A3[2], 2)); geo.setIndex(idx); geo.computeVertexNormals(); if (extra) { const N = geo.attributes.normal, P = A3[0]; for (let p = len; p < P.length / 3; p++) { const x = P[3 * p], z = P[3 * p + 2], e = 1.5, a = H(x - e, z) - H(x + e, z), b = H(x, z - e) - H(x, z + e), l = Math.hypot(a, 2 * e, b); N.setXYZ(p, a / l, 2 * e / l, b / l); } }");
// M. K. Ciurlionio g., Vytauto pr. by the station, K. Barsausko g., VI forto ziedas
rep('mpGrade(x, z, dsGrade(x, z))', 'mpGrade(x, z, avGrade(x, z, dsGrade(x, z)))'); rep('D = dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key);', 'D = avTrim(dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key);'); rep('placeTunelio(); placeDainu();', 'placeTunelio(); placeDainu(); placeAvenues();');
rep('const tn = tnFloor(x, z);', 'const avF = avSurf(x, z); if (avF !== null) return avF; const tn = tnFloor(x, z);'); rep('|| dsBlocked(x, z, r)) return true;', '|| dsBlocked(x, z, r) || avBlocked(x, z, r)) return true;'); rep('|| dsTreeSkip(x, z) ||', '|| dsTreeSkip(x, z) || avTreeSkip(x, z) ||'); rep('|| dsPaveSkip(x, z) ||', '|| dsPaveSkip(x, z) || avZone(x, z, .4) ||');
rep('dsLamps(); mtLamps();', 'dsLamps(); avLamps(); mtLamps();'); rep('dsLawnCut(g);', 'dsLawnCut(g); avLawnCut(g);'); rep("$('street').textContent = dsName(", "$('street').textContent = avName(player.x,player.z) ? avName(player.x,player.z) : dsName("); rep("if(target.startsWith('dainu'))", "if(AV_VIEW[target])visitAvenue(target);\n    else if(target.startsWith('dainu'))");
rep('dsAnimate(); mtAnimate', 'dsAnimate(); avAnimate(t); mtAnimate'); // the railway station with its yard and the passage under the street
rep('mpGrade(x, z, avGrade(x, z, dsGrade(x, z)))', 'mpGrade(x, z, stGrade(x, z, avGrade(x, z, dsGrade(x, z))))'); rep('D = avTrim(dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key);', 'D = stTrim(avTrim(dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key), key);'); rep('placeAvenues();', 'placeAvenues(); placeStation();');
rep('const avF = avSurf(x, z);', 'const stF = stFloor(x, z); if (stF > -1e9) return stF; const avF = avSurf(x, z);'); rep('|| avBlocked(x, z, r)) return true;', '|| avBlocked(x, z, r) || stBlocked(x, z, r)) return true;'); rep('if (r === .32 && rwOn(x, z))', 'if (r === .32 && stTunnel(x, z)) return stBlockedU(x, z, r);\n  if (r === .32 && rwOn(x, z))'); rep('|| avTreeSkip(x, z) ||', '|| avTreeSkip(x, z) || stTreeSkip(x, z) ||'); rep('|| avZone(x, z, .4) ||', '|| avZone(x, z, .4) || stZone(x, z, .2) ||');
rep('|| dsRoofSkip(cx, cz) ||', '|| dsRoofSkip(cx, cz) || stRoofSkip(cx, cz) ||'); rep('avLamps(); mtLamps();', 'avLamps(); stLamps(); mtLamps();'); rep('avLawnCut(g);', 'avLawnCut(g); stLawnCut(g);'); rep("$('street').textContent = avName(", "$('street').textContent = stName(player.x,player.z) ? stName(player.x,player.z) : avName("); rep("if(AV_VIEW[target])", "if(target.startsWith('stotis'))visitStation(target);\n    else if(AV_VIEW[target])"); rep('avAnimate(t); mtAnimate', 'avAnimate(t); stAnimate(t); mtAnimate');
rep('return tnLawnY(x, z) ?? H(x, z); };', 'return tnLawnY(x, z) ?? avLawnY(x, z) ?? H(x, z); };');
rep('const t = H(x, z), d = deckAt(x, z); return d > t && player.feet', 'const t = avLip(x, z, H(x, z)), d = deckAt(x, z); return d > t && player.feet');
// the S. Daukantas footbridge
rep('placeAvenues(); placeStation();', 'placeAvenues(); placeStation(); placeDaukanto();'); rep('avTreeSkip(x, z) || stTreeSkip(x, z) ||', 'avTreeSkip(x, z) || stTreeSkip(x, z) || mdTreeSkip(x, z) ||'); rep('stLawnCut(g);', 'stLawnCut(g); mdLawnCut(g);'); rep('stLamps(); mtLamps();', 'stLamps(); mdLamps(); mtLamps();'); rep('stAnimate(t); mtAnimate', 'stAnimate(t); mdAnimate(); mtAnimate');
rep("$('street').textContent = stName(", "$('street').textContent = mdName(player.x,player.z) ? mdName(player.x,player.z) : stName("); rep("if(target.startsWith('stotis'))", "if(target.startsWith('daukantas'))visitDaukanto(target);\n    else if(target.startsWith('stotis'))");
rep('n < 2 || akBridgeSkip(l)', 'n < 2 || akBridgeSkip(l) || mdWaySkip(l)');
rep("if(target.startsWith('daukantas'))", "if(isCarView(target))visitBmw(target);\n    else if(target.startsWith('daukantas'))"); // the detailed cars in the car park of the Song Valley
rep('envRT = pmrem.fromScene(es, 0.02); s2', 'envRT = pmrem.fromScene(es, 0.02, .1, 100, WEBGPU && envRT ? { renderTarget: envRT } : {}); carEnv(es, day); s2'); rep('if (envRT) envRT.dispose();', 'if (envRT && !WEBGPU) envRT.dispose();'); // WebGPU: the same texture is filled again; a new one made every material of the city build its shader anew at each change of the hour
rep('dt, gy + 0.3, gy + 900)', 'dt, gy + (b5Low(player.x, player.z) ? -1.3 : 0.3), gy + 900)');
// the BLC building with the Mamma bar, its car deck, garage and the sloping road by the museum
rep('placeStation(); placeDaukanto();', 'placeStation(); placeDaukanto(); placeBlc();'); rep('const stF = stFloor(x, z);', 'const blF = blFloor(x, z); if (blF > -1e9) return blF; const stF = stFloor(x, z);'); rep('|| stBlocked(x, z, r)) return true;', '|| stBlocked(x, z, r) || blBlocked(x, z, r)) return true;');
rep('if (r === .32 && stTunnel(x, z))', 'if (r === .32 && blOn(x, z)) return blBlocked(x, z, r) || vBlocked(x, z, r);\n  if (r === .32 && stTunnel(x, z))'); rep('stTreeSkip(x, z) || mdTreeSkip(x, z) ||', 'stTreeSkip(x, z) || mdTreeSkip(x, z) || blTreeSkip(x, z) ||'); rep('|| stZone(x, z, .2) ||', '|| stZone(x, z, .2) || blPaveSkip(x, z) ||'); rep('!vRoadSkip(mx, mz) &&', '!vRoadSkip(mx, mz) && !blRoadSkip(mx, mz) &&'); rep('mdLawnCut(g);', 'mdLawnCut(g); blLawnCut(g);'); rep('mdLamps(); mtLamps();', 'mdLamps(); blLamps(); mtLamps();'); rep('mdAnimate(); mtAnimate', 'mdAnimate(); blAnimate(t); mtAnimate');
rep('parkingDetails();kerbCars();', 'parkingDetails();blCars();kerbCars();'); rep("$('street').textContent = mdName(", "$('street').textContent = blName(player.x,player.z) ? blName(player.x,player.z) : mdName("); rep("if(isCarView(target))", "if(BL_SEE[target])visitBlc(target);\n    else if(isCarView(target))");
// Laisves aleja: level paving, limes, houses, post office, Pieno centras, fountain
rep('avGrade(x, z, dsGrade(x, z))', 'avGrade(x, z, laGrade(x, z, dsGrade(x, z)))'); rep('D = stTrim(', 'D = nsTrim(laTrim(stTrim('); rep('dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key), key);', 'dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key), key), key));'); rep('placeStation(); placeDaukanto();', 'placeStation(); placeLaisves(); placeDaukanto();');
rep('const pdH=pdHouseOf(o);if(pdH)pdHouse(o,g,gm,h10/10,pdH);', 'const pdH=pdHouseOf(o),laH=laHouseOf(cx,cz);if(pdH)pdHouse(o,g,gm,h10/10,pdH);if(laH){laAll();laHouse(o,laH);}'); rep('if (isPerkunas || pdH ||', 'if (isPerkunas || pdH || laH ||');
rep('if (r === .32 && blOn(x, z))', 'if (r === .32) { const q = laPorch(x, z, r); if (q !== null) return q; } if (r === .32 && blOn(x, z))'); rep('const avF = avSurf(x, z);', 'const laF = laSurf(x, z); if (laF !== null) return laF; const avF = avSurf(x, z);'); rep('avTreeSkip(x, z) || stTreeSkip(x, z) ||', 'avTreeSkip(x, z) || laTreeSkip(x, z) || stTreeSkip(x, z) ||'); rep('|| stZone(x, z, .2) ||', '|| stZone(x, z, .2) || laZone(x, z, .3) ||');
rep('stLamps(); mdLamps();', 'stLamps(); laLamps(); mdLamps();'); rep('stLawnCut(g); mdLawnCut(g);', 'stLawnCut(g); laLawnCut(g); mdLawnCut(g);'); rep('return tnLawnY(x, z) ?? avLawnY(x, z) ??', 'return tnLawnY(x, z) ?? laLawnY(x, z) ?? avLawnY(x, z) ??');
rep("$('street').textContent = blName(", "$('street').textContent = laName(player.x,player.z) ? laName(player.x,player.z) : blName("); rep('stAnimate(t); mdAnimate();', 'stAnimate(t); laAnimate(t); mdAnimate();'); rep("if(isCarView(target))", "if(LA_SEE[target])visitLaisves(target);\n    else if(isCarView(target))"); rep('msNight(night);', 'msNight(night); laNight(night);');
// the bridges to the Nemunas island and the observation wheel
rep('water(x, z) > 0.45 && deckAt(x, z) < -1e8;', 'water(x, z) > 0.45 && deckAt(x, z) < -1e8 && nsFloor(x, z) < -1e8;');
rep('return c < h && !rwBank(x, z) ? c : h; };', 'return nsGrade(x, z, c < h && !rwBank(x, z) ? c : h); };'); rep('function Hraw(x, z) {', 'function Hraw(x, z) { return nsGrade(x, z, HrawA(x, z)); }\nfunction HrawA(x, z) {'); rep('n < 2 || akBridgeSkip(l) || mdWaySkip(l)', 'n < 2 || akBridgeSkip(l) || mdWaySkip(l) || nsWaySkip(l)'); rep('placeStation(); placeLaisves();', 'placeStation(); placeSala(); placeLaisves();');
rep('const blF = blFloor(x, z);', 'const nsF = nsFloor(x, z); if (nsF > -1e9) return nsF; const blF = blFloor(x, z);'); rep('|| stBlocked(x, z, r) || blBlocked(x, z, r)) return true;', '|| stBlocked(x, z, r) || blBlocked(x, z, r) || nsBlocked(x, z, r)) return true;');
rep('if (r === .32) { const q = laPorch(', 'if (r === .32 && nsOn(x, z)) return nsBlocked(x, z, r);\n  if (r === .32) { const q = laPorch('); rep('laTreeSkip(x, z) || stTreeSkip(x, z) ||', 'laTreeSkip(x, z) || nsTreeSkip(x, z) || stTreeSkip(x, z) ||');
rep('laLamps(); mdLamps();', 'laLamps(); nsLamps(); mdLamps();'); rep('laLawnCut(g); mdLawnCut(g);', 'laLawnCut(g); nsLawnCut(g); mdLawnCut(g);'); rep("$('street').textContent = laName(", "$('street').textContent = nsName(player.x,player.z) ? nsName(player.x,player.z) : laName("); rep('laAnimate(t); mdAnimate();', 'laAnimate(t); nsAnimate(t); mdAnimate();');
rep("if(LA_SEE[target])", "if(NS_SEE[target])visitSala(target);\n    else if(LA_SEE[target])"); rep('laNight(night);', 'laNight(night); nsNight(night);');
// the Orthodox Cathedral of the Annunciation and the old Resurrection church
rep('placeStation(); placeSala();', 'placeStation(); placeSala(); placeAp();'); rep('const nsF = nsFloor(x, z);', 'const apFl = apFloor(x, z); if (apFl > -1e9) return apFl; const nsF = nsFloor(x, z);'); rep('|| nsBlocked(x, z, r)) return true;', '|| nsBlocked(x, z, r) || apBlocked(x, z, r)) return true;');
rep('if (tnRoofSkip(cx, cz) ||', 'if (tnRoofSkip(cx, cz) || apRoofSkip(cx, cz) ||');
rep('nsTreeSkip(x, z) || stTreeSkip(x, z) ||', 'nsTreeSkip(x, z) || apTreeSkip(x, z) || stTreeSkip(x, z) ||'); rep('const al = []; plantAleksotas(al);', 'apTreesInto(P); const al = []; plantAleksotas(al);'); rep('laLamps(); nsLamps();', 'laLamps(); nsLamps(); apLamps();'); rep('nsLawnCut(g); mdLawnCut(g);', 'nsLawnCut(g); apLawnCut(g); mdLawnCut(g);');
rep("$('street').textContent = nsName(player.x,player.z)", "$('street').textContent = apName(player.x,player.z) ? apName(player.x,player.z) : nsName(player.x,player.z)"); rep('nsAnimate(t);', 'nsAnimate(t); apAnimate();'); rep('nsNight(night);', 'nsNight(night); apNight(night);'); rep("if(NS_SEE[target])", "if(AP_SEE[target])visitAp(target);\n    else if(NS_SEE[target])");
// getting into a parked car and driving it; the bridge over Karaliaus Mindaugo prospektas carries whoever is on it
rep('if (mp > -1e9) return mp; const mf', 'if (mp > -1e9) { const d = player.feet > mp + 3 ? deckAt(x, z) : -1e9; return d > mp + 3 && player.feet > d - 1.8 ? d : mp; } const mf');
rep('  const gy = groundAt(player.x, player.z);\n', '  const gy = flying ? groundAt(player.x, player.z) : walkY(player.x, player.z);\n');
rep('id = new Int32Array((nx + 1) * (nz + 1));\n', 'id = new Int32Array((nx + 1) * (nz + 1)), pv = { x0, z0, z1, nx, on: new Uint8Array(nx * nz) }; (CK.pave ||= []).push(pv);\n'); rep('idx.push(a, c, b, b, c, d); }\n    const g = new THREE.BufferGeometry(); g.setAttribute(\'position\', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute(\'uv\', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();\n    const m = new THREE.Mesh(g, mat(\'pave\'', 'idx.push(a, c, b, b, c, d); pv.on[j * nx + i] = 1; }\n    const g = new THREE.BufferGeometry(); g.setAttribute(\'position\', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute(\'uv\', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();\n    const m = new THREE.Mesh(g, mat(\'pave\'');
rep('[track, trackMat], [rails, railMat], [marks, markMat], [edge, markMat]]) { const mesh = s.mesh(m); if (mesh) TGT.add(mesh); }', '[track, trackMat], [rails, railMat], [marks, markMat], [edge, markMat]]) { const mesh = s.mesh(m); if (mesh) TGT.add(mesh); if (!LITE && s !== rails && s !== marks && s !== edge) drvLay(s); }');
rep('let mapImg; const OVS', P('carspec.js') + P('carlights.js') + P('carhit.js') + P('drive.js') + P('traffic.js').replace('__TRAFFIC__', () => P('traffic.json')) + '\nlet mapImg; const OVS'); rep('function updatePlayer(dt, t) {', 'function updatePlayer(dt, t) {\n  if (DRV.c) { drvUpdate(dt, t); if (DRV.c) return; } drvAsk(performance.now());');
rep('for (const C of chunks.values()) if (C.cars) stamp += C.key', 'for (const C of drvLists()) if (C.cars) stamp += C.key'); rep('for (const C of chunks.values()) if (C.cars) for (const c of C.cars) { const d =', 'for (const C of drvLists()) if (C.cars) for (const c of C.cars) { if (c === DRV.c && !DCX.get(c.m)?.hi) continue; const d =');
rep('on = gap < .42 && !flying;', 'on = gap < .42 && !flying && c !== DRV.c;'); rep('if (c.sim.awake) { c.sim.step(', 'if (c === DRV.c) moved.add(X); else if (c.sim.awake) { c.sim.step('); rep("let best = 6.5, n = '';", "let best = 6.5, n = ''; if (DRV.c) return n;");
rep('nightLights.forEach((l, k) => { const b', 'nightLights.forEach((l, k) => { if (DRV.c && k > 3) return; const b'); rep(' · <b>M</b> map ·', ' · <b>E</b> beside a car: get in and drive · <b>M</b> map ·');
// Kovo 11-osios g.: the Girstutis centre
rep('if (tnRoofSkip(cx, cz) ||', 'if (gsRoofSkip(cx, cz) || tnRoofSkip(cx, cz) ||'); rep('|| inTheatre(x, z);', '|| inTheatre(x, z) || gsRoofSkip(x, z);'); rep('placeSala(); placeAp();', 'placeSala(); placeAp(); placeGirstutis();');
rep('const apFl = apFloor(x, z);', 'const gsF = gsFloor(x, z); if (gsF > -1e9) return gsF; const apFl = apFloor(x, z);'); rep('|| apBlocked(x, z, r)) return true;', '|| apBlocked(x, z, r) || gsBlocked(x, z, r)) return true;'); rep('return nsGrade(x, z, HrawA(x, z));', 'return gsGrade(x, z, nsGrade(x, z, HrawA(x, z)));');
rep('apTreeSkip(x, z) || stTreeSkip(x, z) ||', 'apTreeSkip(x, z) || gsTreeSkip(x, z) || stTreeSkip(x, z) ||'); rep('|| stZone(x, z, .2) ||', '|| stZone(x, z, .2) || gsPaveSkip(x, z) ||'); rep('!blRoadSkip(mx, mz) &&', '!blRoadSkip(mx, mz) && !gsZone(mx, mz) &&'); rep('apLawnCut(g);', 'apLawnCut(g); gsLawnCut(g);'); rep('nsLamps(); apLamps();', 'nsLamps(); apLamps(); gsLamps();'); rep('apAnimate();', 'apAnimate(); gsAnimate();');
rep("$('street').textContent = apName(player.x,player.z)", "$('street').textContent = gsName(player.x,player.z) ? gsName(player.x,player.z) : apName(player.x,player.z)"); rep("if(AP_SEE[target])", "if(GS_SEE[target])visitGirstutis(target);\n    else if(AP_SEE[target])");
// its poles, wires, stops, benches and planting
rep('placeAvenues(); placeStation();', 'placeAvenues(); kvItemsNet(); kvPlant(); dnPlant(); placeStation();'); rep('avLamps(); stLamps();', 'avLamps(); kvLamps(); mcLamps(); dnLamps(); stLamps();'); rep('|| laTreeSkip(x, z) ||', '|| laTreeSkip(x, z) || kvTreeSkip(x, z) || dnTreeSkip(x, z) ||');
rep('if(VEG.lists.delete(C.key))VEG.dirty=true;', "if(VEG.lists.delete(C.key))VEG.dirty=true; if(VEG.lists.delete('kv'+C.key))VEG.dirty=true;");
// and its apartment houses
rep('if(laH){laAll();laHouse(o,laH);}', 'if(laH){laAll();laHouse(o,laH);}const kvhH=kvhOf(o),dnH=dnhOf(o),ozH=ozhOf(o);if(kvhH)kvhHouse(o,kvhH);if(dnH)dnhHouse(o,dnH);if(ozH)ozhHouse(o,ozH);'); rep('if (isPerkunas || pdH || laH ||', 'if (isPerkunas || pdH || laH || kvhH || dnH || ozH ||'); rep('top: isPerkunas?g+h10/10:g+16', 'top: isPerkunas?g+h10/10:kvhH?g+kvhTop(kvhH):g+16');
rep('placeStation(); placeSala();', 'placeStation(); placeKvHouses(); placeDnHouses(); placeOzHouses(); placeSala();'); rep('laNight(night);', 'laNight(night); kvhNight(night);');
// Deck of a bridge: the piece one stands over counts; only where there is none (outer side of a bend, ends) the nearest end of a piece. Before, the rounded ends of
// neighbouring pieces overlapped and the higher one won, so that every falling deck was a staircase under the wheels
rep('let best = Math.max(vytDeck(x, z), rwDeck(x, z), tnDeck(x, z)); for (const s of bridgeSegs)', 'let best = Math.max(vytDeck(x, z), rwDeck(x, z), tnDeck(x, z), vytBridgeFloor(x, z)), on = -1e9, cap = -1e9; for (const s of bridgeSegs)');
rep('t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / L2, 0, 1), ex = s.ax + dx * t - x, ez = s.az + dz * t - z; if (ex * ex + ez * ez < s.hw * s.hw) best = Math.max(best, s.ay + (s.by - s.ay) * t); } return best; }', 'r = ((x - s.ax) * dx + (z - s.az) * dz) / L2, t = clamp(r, 0, 1), ex = s.ax + dx * t - x, ez = s.az + dz * t - z; if (ex * ex + ez * ez < s.hw * s.hw) { const y = s.ay + (s.by - s.ay) * t; if (r === t) on = Math.max(on, y); else cap = Math.max(cap, y); } } return Math.max(best, on > -1e9 ? on : cap); }');
// the deck comes before every floor that lies under it: near the town the ground of the avenue won, and wheels sank through the last metres
rep('function groundAt(x, z) { if (sobSite(x, z))', 'function groundAt(x, z) { const vb = vytBridgeFloor(x, z); if (vb > -1e9 && player.feet > vb - 1.8) return vb; if (sobSite(x, z))');
// the junction at the town end of the bridge (src/tiltgalis.js)
rep('rwGrade(x, z, mpGrade(x, z, stGrade(', 'rwGrade(x, z, vjGrade(x, z, stGrade('); rep('if (vb > -1e9 && player.feet > vb - 1.8) return vb;', 'if (vb > -1e9 && player.feet > vb - 1.8) return vb; const vj = vjFloor(x, z); if (vj > -1e9 && player.feet > vj - 1.2) return vj;');
// A light that is switched off by "visible" changes the number of lights, and every shader of the city was built again: a freeze of 6 s at nightfall. Spare lights now wait far below the ground.
rep('l.visible = true; } else l.visible = false; });', '} else l.position.y = -4000; });');
// particles of the cars (src/plume.js)
rep('if (PR !== prev) resize(); }', 'if (PR !== prev) resizeNext = true; }'); rep('function frame() {\n', 'let resizeNext = false; // a new size empties the canvas: change it before drawing, not after, or the screen flashes black for one picture\nfunction frame() {\n  if (resizeNext) { resizeNext = false; resize(); }\n');
rep('vegUpdate(); updateParticles();', 'vegUpdate(); updateParticles(); updatePlume(); updateRipples(); warmStep();'); rep('VEG.ground.visible = false; r0(...a);', 'VEG.ground.visible = false; const pv = PLM.mesh?.visible; if (pv) PLM.mesh.visible = false; const ob = OCC.box?.visible; if (ob) OCC.box.visible = false; r0(...a); if (ob) OCC.box.visible = true; if (pv) PLM.mesh.visible = true;');
// Kalnieciai park with its pond, and McDonald's on Savanoriu pr. (src/kalnieciai.js, src/kalnieciai_items.js, src/mcd.js)
rep('return gsGrade(x, z, nsGrade(x, z, HrawA(x, z)));', 'return kpGrade(x, z, gsGrade(x, z, nsGrade(x, z, HrawA(x, z))));'); rep('D = nsTrim(', 'D = kpTrim(nsTrim('); rep('key), key), key), key), key), key));', 'key), key), key), key), key), key)), key);');
rep('if (gsRoofSkip(cx, cz) ||', 'if (kpRoofSkip(cx, cz) || gsRoofSkip(cx, cz) ||'); rep('|| gsRoofSkip(x, z);', '|| gsRoofSkip(x, z) || kpRoofSkip(x, z);'); rep('placeAp(); placeGirstutis();', 'placeAp(); placeGirstutis(); yield* placeKalnieciai();');
rep('const gsF = gsFloor(x, z);', 'const kpFl = kpFloor(x, z); if (kpFl > -1e9) return kpFl; const gsF = gsFloor(x, z);'); rep('gsTreeSkip(x, z) || stTreeSkip(x, z) ||', 'gsTreeSkip(x, z) || kpTreeSkip(x, z) || stTreeSkip(x, z) ||'); rep('|| gsPaveSkip(x, z) ||', '|| gsPaveSkip(x, z) || kpZone(x, z) || mcdZone(x, z) ||'); rep('!gsZone(mx, mz) &&', '!gsZone(mx, mz) && !kpZone(mx, mz) && !mcdZone(mx, mz) &&');
rep('dsTrees(P); plantList(', 'dsTrees(P); kpTrees(P); plantList('); rep('gsLawnCut(g);', 'gsLawnCut(g); kpLawnCut(g);'); rep('apLamps(); gsLamps();', 'apLamps(); gsLamps(); kpLamps();'); rep('gsAnimate();', 'gsAnimate(); kpAnimate(t);'); rep('kvhNight(night);', 'kvhNight(night); kpNight(night);');
rep("$('street').textContent = gsName(player.x,player.z)", "$('street').textContent = kpName(player.x,player.z) ? kpName(player.x,player.z) : gsName(player.x,player.z)"); rep("if(GS_SEE[target])", "if(target.startsWith('donelaicio'))visitDn(target);\n    else if(target.startsWith('kalnieciai')||target.startsWith('mcdonalds'))visitKp(target);\n    else if(GS_SEE[target])");
// the cafe-bar "Kultura" and the picture gallery above it (src/kultura.js, src/kultura_rooms.js)
rep('return kpGrade(x, z, gsGrade(', 'return kgGrade(x, z, kpGrade(x, z, gsGrade('); rep('nsGrade(x, z, HrawA(x, z))));', 'nsGrade(x, z, HrawA(x, z)))));'); rep('if (kpRoofSkip(cx, cz) ||', 'if (kgRoofSkip(cx, cz) || kpRoofSkip(cx, cz) ||'); rep('|| kpRoofSkip(x, z);', '|| kpRoofSkip(x, z) || kgRoofSkip(x, z);'); rep('yield* placeKalnieciai();', 'yield* placeKalnieciai(); placeKultura();');
rep('const kpFl = kpFloor(x, z);', 'const kgFl = kgFloor(x, z); if (kgFl > -1e9) return kgFl; const kpFl = kpFloor(x, z);'); rep('kpTreeSkip(x, z) ||', 'kpTreeSkip(x, z) || kgZone(x, z) ||'); rep('|| mcdZone(x, z) ||', '|| mcdZone(x, z) || kgZone(x, z) ||'); rep('!mcdZone(mx, mz) &&', '!mcdZone(mx, mz) && !kgZone(mx, mz) &&');
rep('kpTrees(P);', 'kpTrees(P); kgTrees(P);'); rep('kpLamps();', 'kpLamps(); kgLamps();'); rep('kpAnimate(t);', 'kpAnimate(t); kgAnimate();'); rep('kpNight(night);', 'kpNight(night); kgNight(night);');
rep("$('street').textContent = kpName(player.x,player.z) ?", "$('street').textContent = kgName(player.x,player.z) ? kgName(player.x,player.z) : kpName(player.x,player.z) ?"); rep("if(target.startsWith('donelaicio'))visitDn(target);", "if(target.startsWith('kultura'))visitKg(target);\n    else if(target.startsWith('donelaicio'))visitDn(target);");
// Zemaiciu g., Gedimino g. and the arched stairs between them, on a corrected slope (src/zemaiciu*.js)
rep('function Hbase(x, z) {', P('zemaiciu_hill.js').replace('__ZEMAICIU__', () => P('zemaiciu.json')) + 'function Hbase(x, z) { return zmHill(x, z, HbaseT(x, z)); }\nfunction HbaseT(x, z) {');
rep('const kgFl = kgFloor(x, z);', 'const zmFl = zmFloor(x, z); if (zmFl > -1e9) return zmFl; const kgFl = kgFloor(x, z);'); rep('|| dnTreeSkip(x, z) ||', '|| dnTreeSkip(x, z) || zmTreeSkip(x, z) ||'); rep('placeKultura();', 'placeKultura(); placeZsStairs();'); rep('kgTrees(P);', 'kgTrees(P); zmTrees(P);'); rep('kgLamps();', 'kgLamps(); zmLamps();');
rep('const T0 = tile(cx, cz), acc = T0.f[si],', 'const zmc = zmHouse(cx, cz); if (zmc) C.setHex(zmc); const T0 = tile(cx, cz), acc = T0.f[si],'); // the colours of the houses beside the stairs, from the photographs
rep("if(target.startsWith('kultura'))visitKg(target);", "if(ZM_SEE[target])visitZm(target);\n    else if(target.startsWith('kultura'))visitKg(target);");
// E. Ozeskienes g. with its slope, side streets and the junction with K. Donelaicio g. (src/ozeskienes*.js)
rep('function Hbase(x, z) { return zmHill(x, z, HbaseT(x, z)); }', P('ozeskienes_hill.js').replace('__OZESKIENES__', () => P('ozeskienes.json')) + 'function Hbase(x, z) { return ozHill(x, z, zmHill(x, z, HbaseT(x, z))); }');
rep('|| zmTreeSkip(x, z) ||', '|| zmTreeSkip(x, z) || ozTreeSkip(x, z) ||'); rep('zmTrees(P);', 'zmTrees(P); ozTrees(P);'); rep('zmLamps();', 'zmLamps(); ozLamps();');
rep("if(ZM_SEE[target])visitZm(target);", "if(OZ_SEE[target])visitOz(target);\n    else if(ZM_SEE[target])visitZm(target);");
// the Synagogue and the Philharmonic (src/oz_kit.js, sinagoga*.js, filharmonija*.js, oz_hooks.js)
rep('return kgGrade(x, z, kpGrade(', 'return ozbGrade(x, z, kgGrade(x, z, kpGrade('); rep('nsGrade(x, z, HrawA(x, z)))));', 'nsGrade(x, z, HrawA(x, z))))));'); rep('if (kgRoofSkip(cx, cz) ||', 'if (ozbSkip(cx, cz) || kgRoofSkip(cx, cz) ||'); rep('|| kgRoofSkip(x, z)', '|| kgRoofSkip(x, z) || ozbSkip(x, z)'); rep('placeKultura(); placeZsStairs();', 'placeKultura(); placeZsStairs(); placeOzb();');
rep('const zmFl = zmFloor(x, z);', 'const ozFl = ozbFloor(x, z); if (ozFl > -1e9) return ozFl; const zmFl = zmFloor(x, z);'); rep('|| ozTreeSkip(x, z) ||', '|| ozTreeSkip(x, z) || ozbZone(x, z) ||'); rep('|| mcdZone(x, z) || kgZone(x, z) ||', '|| mcdZone(x, z) || kgZone(x, z) || ozbZone(x, z) ||'); rep('!mcdZone(mx, mz) && !kgZone(mx, mz) &&', '!mcdZone(mx, mz) && !kgZone(mx, mz) && !ozbZone(mx, mz) &&');
rep('ozTrees(P);', 'ozTrees(P); ozbTrees(P);'); rep('ozLamps();', 'ozLamps(); ozbLamps();'); rep('kgAnimate();', 'kgAnimate(); ozbAnimate();'); rep('kgNight(night);', 'kgNight(night); ozbNight(night);'); rep('function blocked(x, z, r = 0.32) {', 'function blocked(x, z, r = 0.32) { if (ozbBlock(x, z)) return true;');
rep("$('street').textContent = kgName(player.x,player.z) ?", "$('street').textContent = ozbName(player.x,player.z) ? ozbName(player.x,player.z) : kgName(player.x,player.z) ?"); rep("if(OZ_SEE[target])visitOz(target);", "if(OZB_SEE[target])visitOzb(target);\n    else if(OZ_SEE[target])visitOz(target);");
// Rotuses aikste: granite slabs, the cobbled street round them (src/rotuse*.js)
rep('D = kpTrim(', 'D = rtTrim(kpTrim('); rep('dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key), key), key)), key);', 'dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key), key), key)), key), key);'); rep('placeZsStairs(); placeOzb();', 'placeZsStairs(); placeOzb(); placeRotuse();');
rep('const ozFl = ozbFloor(x, z);', 'const rtF = rtSurf(x, z); if (rtF > -1e9) return rtF; const ozFl = ozbFloor(x, z);'); rep('ozbZone(x, z) || laZone(x, z, .3) ||', 'ozbZone(x, z) || rtDeep(x, z) || laZone(x, z, .3) ||'); rep('ozbLamps();', 'ozbLamps(); rtLamps();');
rep("$('street').textContent = ozbName(player.x,player.z) ?", "$('street').textContent = rtName(player.x,player.z) ? rtName(player.x,player.z) : ozbName(player.x,player.z) ?");
// Prieplaukos krantine: terrace, cobbled slope, the seats of T. Daugirdas, the bank; the house of Vaizgantas (src/krantine*.js, src/vaizgantas.js)
rep('return ozbGrade(x, z, kgGrade(x, z, kpGrade(', 'return krGrade(x, z, ozbGrade(x, z, kgGrade(x, z, kpGrade('); rep('nsGrade(x, z, HrawA(x, z))))));', 'nsGrade(x, z, HrawA(x, z)))))));'); rep('D = rtTrim(kpTrim(', 'D = krTrim(rtTrim(kpTrim('); rep('key), key), key), key), key), key)), key), key);', 'key), key), key), key), key), key)), key), key), key);');
rep('placeOzb(); placeRotuse();', 'placeOzb(); placeRotuse(); placeKrantine(); placeVaizgantas();'); rep('const rtF = rtSurf(x, z);', 'const vvF = vvFloor(x, z); if (vvF > -1e9) return vvF; const krF = krSurf(x, z); if (krF > -1e9) return krF; const rtF = rtSurf(x, z);'); rep('|| rtDeep(x, z) ||', '|| rtDeep(x, z) || krPaveSkip(x, z) ||'); rep('ozbLamps(); rtLamps();', 'ozbLamps(); rtLamps(); krLamps();');
rep('ozbTrees(P);', 'ozbTrees(P); krTrees(P);'); rep('|| ozTreeSkip(x, z) ||', '|| ozTreeSkip(x, z) || krTreeSkip(x, z) ||'); rep('gsLawnCut(g);', 'gsLawnCut(g); krLawnCut(g);'); rep('mpDry(), rwDry();', 'mpDry(), rwDry(), krDry();'); rep('if (ozbBlock(x, z)) return true;', 'if (!flying && vvWithin(x, z)) return vvBlock(x, z, r); if (ozbBlock(x, z, r) || krBlock(x, z, r)) return true;');
rep('const wet = (x, z) => !flying &&', 'const wet = (x, z) => !flying && !krOn(x, z) &&'); rep('if(ozH)ozhHouse(o,ozH);', 'if(ozH)ozhHouse(o,ozH);const krH=krHouseOf(cx,cz);if(krH)krHouse(krH);'); rep('|| dnH || ozH ||', '|| dnH || ozH || krH ||'); rep('zmTile(g); ozTile(g);', 'zmTile(g); ozTile(g); krTile(g);'); rep('const GFINE = [', 'const GFINE = [[-216, 196, 84, 292], ');
rep("if(OZB_SEE[target])visitOzb(target);", "if(KR_SEE[target])visitKr(target);\n    else if(OZB_SEE[target])visitOzb(target);"); rep("$('street').textContent = rtName(player.x,player.z) ?", "$('street').textContent = krName(player.x,player.z) ? krName(player.x,player.z) : rtName(player.x,player.z) ?");
rep('<option value="ozeskienes">', '<option value="krantine">Prieplaukos krantinė – promenada</option><option value="krantine-terasa">Prieplaukos krantinė – terasa prie Vytauto bažnyčios</option><option value="krantine-gatve">Prieplaukos krantinė – gatvė virš šlaito</option><option value="krantine-amfiteatras">T. Daugirdo amfiteatras – nuo upės</option><option value="krantine-amfiteatras-virsus">T. Daugirdo amfiteatras – iš viršaus</option><option value="krantine-is-virsaus">Nemuno krantinė iš viršaus</option><option value="vytauto-iejimas">Vytauto bažnyčia – įėjimas</option><option value="vytauto-vidus">Vytauto bažnyčia – vidus</option><option value="vytauto-altorius">Vytauto bažnyčia – presbiterija</option><option value="vytauto-koplycia">Vytauto bažnyčia – šiaurinė koplyčia</option><option value="vytauto-vargonai">Vytauto bažnyčia – vargonų choras</option><option value="vaizganto-paminklas">Paminklas Vaižgantui</option><option value="vaizgantas">Juozo Tumo-Vaižganto namas</option><option value="vaizgantas-aleksoto">Juozo Tumo-Vaižganto namas – nuo upės</option><option value="ozeskienes">');
// the photographed sky (src/hdri.js) takes over dome, fog colour, water colours and the light of the city
rep('waterSky(day,gold);', 'waterSky(day,gold); hdriHour(h, elev, day);'); rep('es.add(s2);', 'es.add(HDRI.on ? hdriEnvMesh() : s2);');
rep('fineGround(n, extra, pos, uv, uv1, idx)', 'yield* fineGround(n, extra, pos, uv, uv1, idx)'); rep('for (let p = len; p < P.length / 3; p++) {', 'for (let p = len; p < P.length / 3; p++) { if (!(p & 63)) yield;'); rep('for (let j = 0; j <= nz; j++) for (let i = 0; i <= n; i++) if (!i || !j || i === n || j === nz) fix(', 'for (let j = 0; j <= nz; j++, yield) for (let i = 0; i <= n; i++) if (!i || !j || i === n || j === nz) fix('); rep('for (let p = count; p < len; p++) fix(', 'yield; for (let p = count; p < len; p++) fix(');
// the town is built in slices (src/slices.js): the builders of a block become step by step functions
rep('function buildChunk(key, lite, level) {', 'function* chunkSteps(key, lite, level) {'); rep('buildGround(lite); CK.ground=CK.group.children[0]; if (!lite) buildPaving();', 'yield* buildGround(lite); CK.ground=CK.group.children[0]; yield; if (!lite) yield* buildPaving(); yield;');
rep('if(level<3)buildStreets(); else skyline();\n  buildBuildings();', 'if(level<3)buildStreets(); else skyline(); yield;\n  yield* buildBuildings(); yield;');
rep('for(const [,key,full,level] of want){', 'for(const [d,key,full,level] of want){'); rep('col: new Set() }; TGT = CK.group;', 'col: new Set() }; TGT = CK.group; sliceHold(CK); yield;');
{ const a = s.indexOf('  placeLandmarks(); placeVytautas();'), b = s.indexOf('\n', a), l = s.slice(a, b); s = s.slice(0, a) + l.replace(/; (?=place|kv)/g, '; yield; ') + ' yield;' + s.slice(b); }
rep('    streetDetails();\n    CK.detail.finish();', '    streetDetails(); yield;\n    CK.detail.finish(); yield;'); rep('buildTrees(level); buildLamps();', 'yield* buildTrees(level); yield; buildLamps(); yield;'); rep('if(level>=2) buildTrees(level);', 'if(level>=2) yield* buildTrees(level); yield;');
rep('  noiseTree(CK.group);\n  if(level<3) CK.tile = chunkTile(D.a.concat(bigNear()));', '  if(level<3) { CK.tile = chunkTile(D.a.concat(bigNear())); yield; }\n  while (SLICE.on && PAINT.q.some(f => f.slice)) yield "wait"; sliceLate(CK); noiseTree(CK.group);');
rep('function buildGround(lite) {', 'function* buildGround(lite) {'); rep('  carveChunk();\n  const PX', '  yield* carveChunk(); yield;\n  const PX'); rep('jgPaint(g, rg, gmg);\n', 'jgPaint(g, rg, gmg); yield;\n');
rep('const gmask = lite ? null : grassMask(lite); if (gmask)', 'yield; const gmask = lite ? null : grassMask(lite); yield; if (gmask)'); rep('TGT.add(groundMesh(gridSteps[CK.level], mat));', 'yield; TGT.add(yield* groundSteps(gridSteps[CK.level], mat));');
rep('function carveChunk() {', 'function* carveChunk() {'); rep('l = linesM(l10);\n    for (let p = 0; p < l.length - 2; p += 2) { const ax = l[p]', 'l = linesM(l10); yield;\n    for (let p = 0; p < l.length - 2; p += 2) { const ax = l[p]');
rep('function groundMesh(n, mat, yOff = 0) {', 'function* groundSteps(n, mat, yOff = 0) {'); rep('for (let j = 0, p = 0; j <= nz; j++) for (let i = 0; i <= n; i++, p++) { const x = G.x0 + i * G.w / n', 'for (let j = 0, p = 0; j <= nz; j++, yield) for (let i = 0; i <= n; i++, p++) { const x = G.x0 + i * G.w / n');
rep('function buildBuildings() {', 'function* buildBuildings() {'); rep('  for (const rec of D.b) {\n    const [pg, h10, mh10,', '  for (const rec of D.b) {\n    yield; const [pg, h10, mh10,');
rep('function buildTrees(level = 0) {', 'function* buildTrees(level = 0) {');
rep('    if(C&&C.level<2&&full)changeNearTerrain(C,level);\n', '    if(sliced){sliceStart(key,C&&C.level<2&&full?nearSteps(C,level):chunkSteps(key,!full,level),C&&!(C.level<2&&full)?C:null,!C&&d<150);break}\n    if(C&&C.level<2&&full)changeNearTerrain(C,level);\n');
rep('function stream(now,budget=1){', 'function stream(now,budget=1,sliced=false){'); rep('  const start=performance.now();\n  let built=0;\n', '  const start=performance.now();\n  let built=0;\n  const here=chunks.has(Math.floor(player.x/CH)+\'_\'+Math.floor(player.z/CH));\n  if(SLICE.job){if(!here||streamTurn(SLICE.job.near))sliceWork(!here?1e9:SLICE.job.near?10:SLICE.ms);lastBuild=performance.now()-start}else if(PAINT.q.length&&!DESK())paintStep();\n  sliced&&=here;\n  if(!SLICE.job)');
rep('    if(keep.has(C.key))continue;\n', '    if(keep.has(C.key)||C.key===SLICE.job?.key)continue;\n'); rep('  stream(now, 1);', '  SLICE.ms = 5; turnStart(); occFrustum(); stream(now, 1, true); idleWork();');
rep('function unloadChunk(C) {\n', 'function unloadChunk(C) { unloadBook(C); unloadBody(C); }\nfunction unloadBook(C, swap) { // what is noted under the name of the block; for a swap its trees and its place in the far view stay for now\n');
rep("if(VEG.lists.delete(C.key))VEG.dirty=true; if(VEG.lists.delete('kv'+C.key))VEG.dirty=true;", "for(const k of [C.key,'kv'+C.key,'dn'+C.key]){const l=VEG.lists.get(k);if(l){VEG.lists.delete(k);if(swap)VEG.lists.set('old'+k,l);else VEG.dirty=true}}");
rep('  scene.remove(C.group); farMask(C.cx, C.cz, false);\n  C.group.traverse(o => {', '  if(!swap){farMask(C.cx, C.cz, false);CARVE.delete(C.cx*100000+C.cz);chunks.delete(C.key);radarCache.dirty=true}');
{ const a = s.indexOf('    // The WebGPU renderer keeps a record per object, reachable'), b = s.indexOf('  });\n', a) + 6, body = s.slice(a, b); s = s.slice(0, a) + s.slice(b); rep('  CARVE.delete(C.cx*100000+C.cz);\n  C.mask?.dispose();\n  chunks.delete(C.key); radarCache.dirty=true;\n}', "}\nfunction unloadBody(C, swap) {\n  if(swap)for(const k of ['old'+C.key,'oldkv'+C.key,'olddn'+C.key])if(VEG.lists.delete(k))VEG.dirty=true;\n  scene.remove(C.group);\n  C.group.traverse(o => {\n" + body + '  C.mask?.dispose();\n}'); }
s = s.replace(/^(function\* chunkSteps\()/m, m => fs.readFileSync(path.join(__dirname, 'src/slices.js'), 'utf8') + m);
// the cutting of the mapped streets and the building of the avenues: one step in a slice each
rep('D = krTrim(rtTrim(kpTrim(nsTrim(laTrim(stTrim(avTrim(dsTrim(tnTrim(mpTrim(chunkData(key), key), key), key), key), key), key)), key), key), key); LITE = lite;', 'LITE = lite; { let d = TRIMMED.get(key); if (!d) { d = chunkData(key); yield; for (const f of [mpTrim, tnTrim, dsTrim, ...avTrims(), avTrimR, stTrim, laTrim, nsTrim, kpTrim, rtTrim, krTrim]) { d = f(d, key); if (d.next) d = yield* d; yield; } TRIMMED.set(key, d); if (TRIMMED.size > 60) TRIMMED.delete(TRIMMED.keys().next().value); } D = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.slice()])); }');
rep(' placeAvenues(); yield;', ' yield* placeAvenues(); yield;'); rep(' placeOzb(); yield;', ' yield* placeOzb(); yield;'); rep(' placeMagnum(); yield;', ' yield* placeMagnum(); yield;'); rep(' placeLaisves(); yield;', ' yield* placeLaisves(); yield;');
rep('const MC = new Map(), mat = (k, f) => { if (!MC.has(k)) MC.set(k, f()); return MC.get(k); };', 'const MC = new Map(), MATF = { f: f => f() }, mat = (k, f) => { if (!MC.has(k)) MC.set(k, MATF.f(f)); return MC.get(k); };'); // pictures of new materials are painted beside the game
rep('    window.cityReady=true;', '    await poolBoot(step); window.cityReady=true;');
rep('function buildPaving() {', P('far.js') + P('paving.js') + 'function* buildPaving() {'); rep("pv.on[j * nx + i] = 1; }\n    const g = new THREE.BufferGeometry();", "pv.on[j * nx + i] = 1; }\n    yield* pvFine(pos, uv, idx, pv, nz, T[kind].scale); const g = new THREE.BufferGeometry();");
// "Akropolis": the inside, the car park decks and the entrances
rep('function blocked(x, z, r = 0.32) {', 'function blocked(x, z, r = 0.32) { if (!flying && r === .32 && akpOn(x, z)) return akpBlocked(x, z, r);'); rep('|| gsBlocked(x, z, r)) return true;', '|| gsBlocked(x, z, r) || akpBlocked(x, z, r)) return true;');
rep('function groundAt(x, z) {', 'function groundAt(x, z) { const akF = akpFloor(x, z); if (akF > -1e9) return akF;'); rep('&& nsFloor(x, z) < -1e8;', '&& nsFloor(x, z) < -1e8 && !akpUp(x, z);');
rep('return nsGrade(x, z, c < h && !rwBank(x, z) ? c : h); };', 'return akpGrade(x, z, nsGrade(x, z, c < h && !rwBank(x, z) ? c : h)); };'); rep('function Hraw(x, z) { return krGrade(', 'function Hraw(x, z) { return akpGrade(x, z, HrawB(x, z)); }\nfunction HrawB(x, z) { return krGrade(');
rep('|| laTreeSkip(x, z) ||', '|| laTreeSkip(x, z) || akpTree(x, z) ||'); rep('|| stZone(x, z, .2) ||', '|| stZone(x, z, .2) || akpZone(x, z) ||'); rep('!blRoadSkip(mx, mz) &&', '!blRoadSkip(mx, mz) && !akpZone(mx, mz) &&'); rep('blLawnCut(g);', 'blLawnCut(g); akpLawnCut(g);'); rep('blLamps(); mtLamps();', 'blLamps(); akpLamps(); mtLamps();'); rep('blAnimate(t); mtAnimate', 'blAnimate(t); akpAnimate(); mtAnimate');
rep("$('street').textContent = krName(", "$('street').textContent = akpName(player.x,player.z) ? akpName(player.x,player.z) : krName("); rep("else if(isCarView(target))", "else if(AKP_SEE[target])visitAkropolis(target);\n    else if(isCarView(target))");
// S. Daukanto g. with the crossing of Kestucio g. and the university (src/daukg*.js)
rep('function Hraw(x, z) { return akpGrade(x, z, HrawB(x, z)); }', 'function Hraw(x, z) { return akpGrade(x, z, dkGrade(x, z, HrawB(x, z))); }');
rep('const laF = laSurf(x, z); if (laF !== null) return laF;', 'const laF = laSurf(x, z); if (laF !== null) return laF; const dkF = dkSurf(x, z); if (dkF !== null) return dkF;');
rep('r0(...a); if (ob)', 'const fw = laFt ? laFt.thin.filter(o => o.visible) : []; for (const o of fw) o.visible = false; r0(...a); for (const o of fw) o.visible = true; if (ob)'); // thin water does not darken what is behind it
rep('|| laZone(x, z, .3) ||', '|| laZone(x, z, .3) || dkZone(x, z, .3) ||'); rep('|| laTreeSkip(x, z) || akpTree', '|| laTreeSkip(x, z) || dkTreeSkip(x, z) || akpTree'); rep('avTrimR, stTrim, laTrim,', 'avTrimR, stTrim, laTrim, dkTrim,');
rep('if(ozH)ozhHouse(o,ozH);', 'if(ozH)ozhHouse(o,ozH);const dkH=dkhOf(o);if(dkH)dkhHouse(o,dkH);'); rep('|| dnH || ozH ||', '|| dnH || ozH || dkH ||'); rep(' yield* placeLaisves(); yield;', ' yield* placeLaisves(); yield; yield* placeDaukg(); yield;');
rep('laLamps(); nsLamps();', 'laLamps(); dkLamps(); nsLamps();'); rep('laLawnCut(g); nsLawnCut(g);', 'laLawnCut(g); dkLawnCut(g); nsLawnCut(g);'); rep('laAnimate(t); nsAnimate(t);', 'laAnimate(t); dkAnimate(t); nsAnimate(t);');
rep(": nsName(player.x,player.z) ?", ": dkName(player.x,player.z) ? dkName(player.x,player.z) : nsName(player.x,player.z) ?"); rep('if(LA_SEE[target])visitLaisves(target);', 'if(DK_SEE[target])visitDaukg(target);\n    else if(LA_SEE[target])visitLaisves(target);'); rep('  laTile(g);', '  laTile(g); dkTile(g);');
rep('<option value="laisves">', '<option value="dk-gatve">S. Daukanto g. – nuo Kęstučio g. link tilto</option><option value="dk-kestucio">S. Daukanto g. ir Kęstučio g. sankryža</option><option value="dk-vdu">VDU didžioji salė, S. Daukanto g. 28</option><option value="dk-vdu-aikste">VDU – Studentų skveras</option><option value="dk-laisves">S. Daukanto g. – nuo Laisvės alėjos link VDU</option><option value="dk-i-laisves">S. Daukanto g. – link Laisvės alėjos</option><option value="dk-sugihara">Č. Sugiharos atminimo skulptūra</option><option value="dk-tiltas">S. Daukanto g. – prie pėsčiųjų tilto</option><option value="dk-is-virsaus">S. Daukanto ir Kęstučio g. – iš viršaus</option><option value="dk-vdu-is-virsaus">VDU – iš viršaus</option><option value="laisves">');
rep('function blocked(x, z, r = 0.32) {', 'function blocked(x, z, r = 0.32) { if (r === .32 && !TRF.free && !flying && trfSolid(x, z, r)) return true;'); // moving cars (src/traffic.js)
// ordinary houses: roofs, walls, doors, balconies, shops (src/variety.js)
rep("const STYLES = ['plaster', 'panel', 'glass', 'brick', 'concrete'];", "const STYLES = ['plaster', 'panel', 'glass', 'brick', 'concrete', 'timber', 'silicate'];");
rep("brick: '#8a4f3a', concrete: '#a29e95' }[style];", "brick: '#8a4f3a', concrete: '#a29e95', timber: '#e0d9cb', silicate: '#e9e3d6' }[style];");
rep("  archPaint(ag,style,seed);\n", "  wallPaint(style,ag,hg,S,rng(seed+5)); archPaint(ag,style,seed);\n");
rep("else if (style === 'brick') { wx = 34; wy = 26; ww = 60; wh = 74; }", "else if (style === 'brick') { wx = 34; wy = 26; ww = 60; wh = 74; }\n    else if (extraWindow[style]) [wx, wy, ww, wh] = extraWindow[style];");
rep("    // interior: curtains by day, lights by night\n", "    // interior: curtains by day, lights by night\n    if (style !== 'glass' && style !== 'concrete') curtainPaint(ag, X, Y, ww, wh, b, f, seed);\n");
rep("const W = 2048, Hh = 256, A = cv(W, Hh)", "const W = 4096, Hh = 256, A = cv(W, Hh)");
rep("'SUVENYRAI', 'RESTORANAS'];", "'SUVENYRAI', 'RESTORANAS', 'KIRPYKLA', 'KEPYKLA', 'DVIRAČIAI', 'MAISTO PREKĖS', 'SIUVYKLA', 'ŽAISLAI', 'VYNINĖ', 'AVALYNĖ'];");
rep("'#3d524a', '#503536'][i]", "'#3d524a', '#503536', '#d9d4c8', '#b98a3c', '#2c4f46', '#8c2f2c', '#6b6f72', '#2f5f8a', '#3b2336', '#c9c2b2'][i]");
rep("ag.fillStyle = '#e9e2d0'; ag.font = '600 30px Barlow, sans-serif'; ag.textAlign = 'center'; ag.fillText(signs[i]", "shopLook(ag, x, i); ag.textAlign = 'center'; ag.fillText(signs[i]");
rep("eg.font = '600 30px Barlow, sans-serif';", "eg.font = ag.font;");
rep("su = ih(Math.round(ax), Math.round(az), 8) * 8 | 0, s0 = su / 8, s1 = s0 + Math.max(1,Math.round(L/6)) / 8;", "su = ih(Math.round(ax), Math.round(az), 8) * 16 | 0, s0 = su / 16, s1 = s0 + Math.max(1,Math.round(L/6)) / 16;");
rep("flat: new Acc(), tiles: new Acc() }); return tiles.get(k); };", "flat: new Acc(), tiles: new Acc(), seam: new Acc(), pane: new Acc() }); return tiles.get(k); };");
rep("style = arenaSite?'glass':styleOf(type, ar, cx, cz)", "style = arenaSite?'glass':houseStyle(styleOf(type, ar, cx, cz), type, cx, cz, h10 / 10, pitched)");
rep("top = Math.max(g + h, gm + 2.8);", "top = houseTop(Math.max(g + h, gm + 2.8), g, gm, style, mh);");
rep("pal = style === 'panel' ? panelPalette(cx, cz) : PAL[style];", "pal = housePal(style, style === 'panel' ? panelPalette(cx, cz) : PAL[style], cx, cz);");
rep(": 0x6b6b6b));", ": VAR_ON ? varPick([0x6b6b6b, 0x8b8a86, 0x9c9a94, 0x7a7672, 0x6f7274], vary(cx, cz, 20)) : 0x6b6b6b));");
rep("if (sgn > 0) acc.quad(A0, A1, B1, B0, nrm, [uvs[0], uvs[3], uvs[2], uvs[1]], C);\n        else acc.quad(A0, B0, B1, A1, nrm, uvs, C);", "const CW = wallTone(style, cx, cz, L, C, VC.t); if (sgn > 0) acc.quad(A0, A1, B1, B0, nrm, [uvs[0], uvs[3], uvs[2], uvs[1]], CW);\n        else acc.quad(A0, B0, B1, A1, nrm, uvs, CW);");
rep("    // roof\n    if (pitched && rings.length === 1 && o.length <= 24 && ar < 2600) {", "    if (!LITE && !mh && !arenaSite) { houseDoor(o, rings, g, top, uOff, type, style, pitched, cx, cz); if (!pitched) flatRoof(rings, o, top, ar, type, cx, cz); }\n    // roof\n    if (pitched && rings.length === 1 && o.length <= 24 && ar < 2600) {");
rep("if(type===5||!roofRidge(T0.tiles,o,top,rh,RC,T.roofTiles.scale))", "if(type===5||!houseRoof(T0,o,top,type,ar,style,C,cx,cz,rc)&&!roofRidge(T0.tiles,o,top,rh,RC,T.roofTiles.scale))");
rep("  for (const t of tiles.values()) {\n    const add = (acc, mat)", "  const seamMat = mat('roofSeam', () => new THREE.MeshStandardMaterial({ normalMap: seamTexture(), vertexColors: true, roughness: 0.58, metalness: 0.12 })), paneMat = mat('roofPane', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.35 }));\n  for (const t of tiles.values()) {\n    const add = (acc, mat)");
rep("add(t.tiles, tileMat); add(t.flat, flatMat);", "add(t.tiles, tileMat); add(t.flat, flatMat); add(t.seam, seamMat); add(t.pane, paneMat);");
rep('function* buildBuildings() {', P('variety.js') + '\nfunction* buildBuildings() {');
s = s.replace('__WORKID__', () => require('crypto').createHash('sha256').update(fs.readdirSync(path.join(__dirname, 'src')).filter(n => /^(bmw5|cars|diskwork)/.test(n)).sort().map(n => fs.readFileSync(path.join(__dirname, 'src', n), 'utf8')).join('')).digest('hex').slice(0, 16));
fs.writeFileSync(path.join(__dirname, 'index.html'), s);
console.log('city/index.html', (s.length / 1024).toFixed(0), 'KB');
