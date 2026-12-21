// Cuts a compact dataset of central Kaunas (old town, Naujamiestis, river banks, Aleksotas slope) for the single-file game.
const fs = require('fs'), path = require('path');
const [, , siteDir, terrainBin, out] = process.argv;
const X0 = -1000, X1 = 2400, Z0 = -1100, Z1 = 1000, CH = 500; // metres
const inBox = (bb, m = 0) => bb[0] / 10 < X1 + m && bb[2] / 10 > X0 - m && bb[1] / 10 < Z1 + m && bb[3] / 10 > Z0 - m;
const bbox = a => { let x0 = 1e12, z0 = 1e12, x1 = -1e12, z1 = -1e12; for (let i = 0; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); z0 = Math.min(z0, a[i + 1]); z1 = Math.max(z1, a[i + 1]); } return [x0, z0, x1, z1]; };
const simp = (a, tol) => { if (a.length < 8) return a; const o = [a[0], a[1]]; for (let i = 2; i < a.length - 2; i += 2) { const dx = a[i] - o[o.length - 2], dz = a[i + 1] - o[o.length - 1]; if (dx * dx + dz * dz > tol * tol) o.push(a[i], a[i + 1]); } o.push(a[a.length - 2], a[a.length - 1]); return o; };
const clip = (a, lo0, lo1, hi0, hi1) => a.map((v, i) => i % 2 ? Math.max(lo1, Math.min(hi1, v)) : Math.max(lo0, Math.min(hi0, v))); // clamp far vertices into a margin box
const B = [], R = [], A = [], W = [], T = [], seen = new Set();
const key = x => JSON.stringify(x).slice(0, 80) + JSON.stringify(x).length;
for (const f of fs.readdirSync(path.join(siteDir, 'packs'))) {
  const pack = JSON.parse(fs.readFileSync(path.join(siteDir, 'packs', f), 'utf8'));
  for (const [k, c] of Object.entries(pack)) {
    const [cx, cz] = k.split('_').map(Number); if ((cx + 1) * CH < X0 - 200 || cx * CH > X1 + 200 || (cz + 1) * CH < Z0 - 200 || cz * CH > Z1 + 200) continue;
    for (const b of c.b) { const bb = bbox(b[0][0]); if (!inBox(bb)) continue; B.push([b[0].map(r => simp(r, 3)), b[1], b[2], b[3], b[4], b[5], b[6]]); }
    for (const r of c.r) { const s = key(r); if (seen.has(s) || !inBox(bbox(r[0]), 50)) continue; seen.add(s); R.push([simp(r[0], 5), r[1], r[2], r[3], r[4]]); }
    for (const a of c.a) { const s = key(a); if (seen.has(s) || !inBox(bbox(a[0][0]), 50)) continue; seen.add(s); A.push([a[0].map(r => simp(r, 8)), a[1]]); }
    for (const w of c.w || []) { const s = key(w); if (seen.has(s) || !inBox(bbox(w[0]), 50)) continue; seen.add(s); W.push([simp(w[0], 10), w[1]]); }
    for (let i = 0; i < c.t.length; i += 2) if (c.t[i] / 10 > X0 && c.t[i] / 10 < X1 && c.t[i + 1] / 10 > Z0 && c.t[i + 1] / 10 < Z1) T.push(c.t[i], c.t[i + 1]);
  }
}
const M = 4000; // dm margin for clamping huge polygons (river, forests)
for (const a of JSON.parse(fs.readFileSync(path.join(siteDir, 'big.json'), 'utf8'))) if (inBox(a[2])) A.push([a[0].map(r => clip(simp(r, 15), X0 * 10 - M, Z0 * 10 - M, X1 * 10 + M, Z1 * 10 + M)), a[1]]);
// dedupe buildings (same building can sit in two packs? no — by centroid) and drop tiny duplicates
const bridges = JSON.parse(fs.readFileSync(path.join(siteDir, 'bridges.json'), 'utf8')).filter(b => inBox(bbox(b[0]), 50)).map(b => [b[0], b[1], b[2], b[3]]);
// terrain subset, 20 m grid
const tb = fs.readFileSync(terrainBin), cols = tb.readInt32LE(0), tx0 = tb.readInt32LE(8), tz0 = tb.readInt32LE(12);
const gx0 = Math.floor((X0 - 300 - tx0) / 20), gx1 = Math.ceil((X1 + 300 - tx0) / 20), gz0 = Math.floor((Z0 - 300 - tz0) / 20), gz1 = Math.ceil((Z1 + 300 - tz0) / 20);
const h = []; for (let j = gz0; j <= gz1; j++) for (let i = gx0; i <= gx1; i++) h.push(tb.readInt16LE(16 + (j * cols + i) * 2));
const terrain = { x0: tx0 + gx0 * 20, z0: tz0 + gz0 * 20, c: gx1 - gx0 + 1, r: gz1 - gz0 + 1, h };
const data = { box: [X0, Z0, X1, Z1], terrain, b: B, r: R, a: A, w: W, t: T, br: bridges };
const s = JSON.stringify(data); fs.writeFileSync(out, s);
console.log({ buildings: B.length, roads: R.length, areas: A.length, trees: T.length / 2, bridges: bridges.length, KB: (s.length / 1024) | 0 });
