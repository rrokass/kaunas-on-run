// --- 3D window frames: every window painted on a landmark facade also gets a real moulded surround and a stone sill ---
let WREC = null; // while a facade texture is painted, its windows are recorded here (metres, y from the ground line)
function winRec(kind, xc, y0, w, h) { if (WREC) WREC.push([kind, +xc.toFixed(3), +y0.toFixed(3), +w.toFixed(3), +h.toFixed(3)]); }
function winTake() { const seen = new Set(), out = []; for (const r of WREC || []) { const k = r.join(); if (!seen.has(k)) { seen.add(k); out.push(r); } } WREC = null; return out; }
let FRAME_M = null;
function frameMat() { if (!FRAME_M) { FRAME_M = new THREE.MeshStandardMaterial({ color: 0xf1ede5, roughness: 0.72, emissive: 0x2b2722 }); facadeMats.push(FRAME_M); } return FRAME_M; }
function winOutline(kind, xc, y0, w, h) { // the window opening as a closed path
  const p = new THREE.Path(), l = xc - w / 2, r = xc + w / 2;
  if (kind === 'rect') { p.moveTo(l, y0); p.lineTo(r, y0); p.lineTo(r, y0 + h); p.lineTo(l, y0 + h); p.closePath(); return p; }
  if (kind === 'arch') { const yc = y0 + h - w / 2; p.moveTo(l, y0); p.lineTo(r, y0); p.lineTo(r, yc); p.absarc(xc, yc, w / 2, 0, Math.PI, false); p.lineTo(l, y0); p.closePath(); return p; }
  const ys = y0 + h - w * 0.85; p.moveTo(l, y0); p.lineTo(r, y0); p.lineTo(r, ys); p.quadraticCurveTo(r, ys + w * 0.6, xc, y0 + h); p.quadraticCurveTo(l, ys + w * 0.6, l, ys); p.lineTo(l, y0); p.closePath(); return p; // pointed lancet
}
// frames for a facade plane of width w (centred on x = 0), painted on a texture texW wide; returns geometry in the plane's local frame or null
function winFrames(mat, w) {
  const wins = mat && mat.userData && mat.userData.wins; if (!wins || !wins.length) return null;
  const sx = w / (mat.userData.tw || w), geos = [], t = 0.13, d = 0.11;
  for (const [kind, xc0, y0, w0, h] of wins) {
    const xc = xc0 * sx - w / 2, ww = w0 * sx; if (ww < 0.25 || h < 0.4) continue;
    const outer = winOutline(kind, xc, y0 - t, ww + 2 * t, h + 2 * t), sh = new THREE.Shape(outer.getPoints(10)); sh.holes.push(winOutline(kind, xc, y0, ww, h));
    geos.push(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 10 }).toNonIndexed());
    geos.push(new THREE.BoxGeometry(ww + 0.5, 0.1, 0.24).translate(xc, y0 - t - 0.05, 0.1).toNonIndexed()); // sill
    if (kind === 'rect' && ww > 0.7) geos.push(new THREE.BoxGeometry(ww + 2 * t + 0.2, 0.12, 0.2).translate(xc, y0 + h + t + 0.06, 0.08).toNonIndexed()); // cornice cap
    if (ww > 0.9) geos.push(new THREE.BoxGeometry(0.06, h * (kind === 'rect' ? 1 : 0.82), 0.05).translate(xc, y0 + h * (kind === 'rect' ? 0.5 : 0.41), 0.02).toNonIndexed()); // mullion
  }
  if (!geos.length) return null;
  for (const g of geos) { g.deleteAttribute('uv'); }
  const m = mergeGeometries(geos); geos.forEach(g => g.dispose()); return m;
}
