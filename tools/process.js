// Turns raw Overpass tiles into compact 500 m chunk files for the 3D viewer.
// Coordinates: metres from Town Hall square, x = east, z = south, stored as decimetres (ints).
const fs = require('fs'), path = require('path');
const [, , tilesDir, distFile, outDir] = process.argv;
const LAT0 = 54.8972, LON0 = 23.8861, MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MZ = 110574, CH = 500;
const P = g => [Math.round((g.lon - LON0) * MX * 10), Math.round(-(g.lat - LAT0) * MZ * 10)];
const seen = new Set(), els = [];
for (const f of fs.readdirSync(tilesDir)) {
  for (const e of JSON.parse(fs.readFileSync(path.join(tilesDir, f), 'utf8')).elements) {
    const k = e.type[0] + e.id; if (seen.has(k)) continue; seen.add(k); els.push(e);
  }
}
console.log('elements', els.length);

const flat = pts => { const a = []; for (const p of pts) { const q = P(p); a.push(q[0], q[1]); } return a; };
const closed = g => g.length > 3 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon;
function assemble(ways) { // join way geometries into closed rings
  const rings = [], open = ways.filter(w => w.length > 1).map(w => w.slice());
  while (open.length) {
    let r = open.pop();
    for (let guard = 0; guard < 500 && !closed(r); guard++) {
      const end = r[r.length - 1]; let found = false;
      for (let i = 0; i < open.length; i++) {
        const w = open[i], eq = (a, b) => a.lat === b.lat && a.lon === b.lon;
        if (eq(w[0], end)) { r = r.concat(w.slice(1)); } else if (eq(w[w.length - 1], end)) { r = r.concat(w.slice(0, -1).reverse()); } else continue;
        open.splice(i, 1); found = true; break;
      }
      if (!found) break;
    }
    if (r.length > 3) rings.push(r);
  }
  return rings;
}
function polys(e) { // -> [[outerFlat, ...holeFlats], ...]
  if (e.type === 'way') return e.geometry && e.geometry.length > 3 ? [[flat(e.geometry)]] : [];
  if (!e.members) return [];
  const outer = assemble(e.members.filter(m => m.role !== 'inner' && m.geometry).map(m => m.geometry));
  const inner = assemble(e.members.filter(m => m.role === 'inner' && m.geometry).map(m => m.geometry)).map(flat);
  return outer.map(o => [flat(o), ...inner]); // holes attached to every outer (fine for drawing with evenodd)
}
const bbox = a => { let x0 = 1e12, z0 = 1e12, x1 = -1e12, z1 = -1e12; for (let i = 0; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); z0 = Math.min(z0, a[i + 1]); z1 = Math.max(z1, a[i + 1]); } return [x0, z0, x1, z1]; };
const area = a => { let s = 0; for (let i = 0, n = a.length; i < n; i += 2) { const j = (i + 2) % n; s += a[i] * a[j + 1] - a[j] * a[i + 1]; } return Math.abs(s) / 200; }; // m²
const chunks = new Map();
const chunk = (cx, cz) => { const k = cx + '_' + cz; if (!chunks.has(k)) chunks.set(k, { b: [], a: [], r: [], t: [], w: [] }); return chunks.get(k); };
const addByBox = (bb, key, item) => { for (let cx = Math.floor(bb[0] / 10 / CH); cx <= Math.floor(bb[2] / 10 / CH); cx++) for (let cz = Math.floor(bb[1] / 10 / CH); cz <= Math.floor(bb[3] / 10 / CH); cz++) chunk(cx, cz)[key].push(item); };
const num = v => { if (v == null) return NaN; const m = String(v).replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : NaN; };
const colour = v => {
  if (!v) return 0; v = v.trim().toLowerCase();
  const named = { white: 0xf2f0ea, red: 0xa8432f, brown: 0x7a5236, grey: 0x8f9090, gray: 0x8f9090, yellow: 0xe3cf7a, beige: 0xd9c7a3, green: 0x6f8f5f, blue: 0x5c7ea8, black: 0x2d2d2d, orange: 0xd98a4a, pink: 0xe0a9a0, darkgrey: 0x5a5a5a, silver: 0xb8bcc0, maroon: 0x6e2c22, cream: 0xefe3c2, lightgrey: 0xc8c8c8, darkred: 0x7c2a22 };
  if (named[v]) return named[v]; const m = v.match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/); if (!m) return 0;
  let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join(''); return parseInt(h, 16) || 1;
};
// facade type: 0 old-town plaster, 1 house, 2 panel block, 3 glass office, 4 industrial, 5 church, 6 shed/garage, 7 brick/mid-rise, 8 interwar modernist
const AREA_KIND = { water: 0, wood: 1, forest: 1, scrub: 2, grassland: 3, grass: 3, meadow: 3, village_green: 3, recreation_ground: 3, heath: 2, park: 4, garden: 4, golf_course: 4, cemetery: 5, allotments: 6, orchard: 6, farmland: 7, industrial: 8, railway: 8, construction: 9, brownfield: 9, sand: 10, beach: 10, wetland: 11, pitch: 12, playground: 13, stadium: 12, track: 14 };
const ROAD = { motorway: [14, 0], trunk: [12, 0], primary: [11, 0], secondary: [9.5, 0], tertiary: [8, 1], motorway_link: [7, 0], trunk_link: [7, 0], primary_link: [7, 0], secondary_link: [6.5, 1], tertiary_link: [6, 1], residential: [6, 1], unclassified: [5.5, 1], living_street: [5, 1], service: [3.6, 2], pedestrian: [6, 3], footway: [2.2, 4], path: [1.8, 5], cycleway: [2.2, 6], steps: [2.2, 4], track: [3, 5], bridleway: [2, 5], road: [5, 1], busway: [6, 1] };
const big = [], allB = [];
let nb = 0, nr = 0, na = 0, nt = 0, bridges = [];
for (const e of els) {
  const t = e.tags || {};
  if (e.type === 'node') { if (t.natural === 'tree') { const p = P(e); chunk(Math.floor(p[0] / 10 / CH), Math.floor(p[1] / 10 / CH)).t.push(p[0], p[1]); nt++; } continue; }
  if ((t.building && t.building !== 'no') || (t['building:part'] && t['building:part'] !== 'no')) {
    const isPart = !!t['building:part'] && !(t.building && t.building !== 'no');
    for (const pg of polys(e)) {
      const o = pg[0], bb = bbox(o), cx = (bb[0] + bb[2]) / 20, cz = (bb[1] + bb[3]) / 20, ar = area(o);
      if (ar < 6) continue;
      const b = isPart ? (t['building:part'] === 'yes' ? 'yes' : t['building:part']) : t.building, lv = num(t['building:levels']), dist = Math.hypot(cx, cz);
      const oldTown = cx > -700 && cx < 500 && cz > -450 && cz < 350; // Senamiestis
      const centre = cx > 400 && cx < 2900 && cz > -900 && cz < 400 && !oldTown; // Naujamiestis
      let type = 7;
      if (/church|cathedral|chapel|monastery|mosque|synagogue/.test(b) || t.amenity === 'place_of_worship') type = 5;
      else if (/garage|garages|shed|hut|carport|kiosk|roof|greenhouse|cabin|toilets/.test(b) || ar < 30) type = 6;
      else if (/industrial|warehouse|manufacture|hangar|service|transportation|farm_auxiliary|barn|storage_tank|silo/.test(b)) type = 4;
      else if (oldTown) type = 0;
      else if (/office|commercial|retail|supermarket|hotel|university|hospital/.test(b) && (lv >= 4 || ar > 1500)) type = 3;
      else if (/house|detached|semidetached_house|terrace|bungalow|dacha/.test(b) || (b === 'yes' && ar < 220 && !(lv > 3))) type = 1;
      else if (centre) type = 8;
      else if (/apartments|dormitory|residential/.test(b) || (b === 'yes' && ar > 500)) type = (lv >= 5 || ar > 700) ? 2 : 7;
      let h = num(t.height), mh = num(t.min_height) || 0;
      if (!(h > 0)) {
        if (lv > 0) h = lv * 3.1 + (type === 1 || type === 0 ? 1.5 : 0.8);
        else h = { 0: 11, 1: 6.5, 2: ar > 1600 ? 27 : 15.5, 3: 16, 4: 8, 5: 18, 6: 3, 7: 9.5, 8: 12 }[type] + ((cx * 7 + cz * 13) % 3);
      }
      if (t['roof:levels']) h += num(t['roof:levels']) * 2.5;
      if (t.name && /Kristaus Prisikėlimo/.test(t.name) && h < 40) h = 70;
      const rs = t['roof:shape'] || (type === 1 || (type === 0 && ar < 900) ? 'hipped' : type === 5 ? 'gabled' : 'flat');
      const rec = [pg, Math.round(h * 10), Math.round(mh * 10), type, colour(t['building:colour']), colour(t['roof:colour']), rs === 'flat' ? 0 : 1];
      if (t.name && (type === 5 || h > 30 || t.tourism || t.historic)) rec.push(t.name);
      rec.part = isPart || (t['building:part'] && t['building:part'] !== 'no'); rec.cx = cx; rec.cz = cz; rec.isBuilding = !isPart; allB.push(rec);
    }
    continue;
  }
  if (e.type === 'way' && (t.highway || t.railway) && e.geometry && !(t.area === 'yes')) {
    if (t.tunnel && t.tunnel !== 'no') continue;
    const line = flat(e.geometry); let w, k;
    if (t.railway) { if (!/^(rail|tram|light_rail)$/.test(t.railway)) continue; w = 3.2; k = 7; }
    else { const r = ROAD[t.highway]; if (!r) continue; [w, k] = r; if ((k === 1 || k === 2) && /sett|cobblestone|paving_stones/.test(t.surface || '')) k = 3; if (t.width) w = Math.min(30, num(t.width) || w); if (t.lanes && k < 2) w = Math.max(w, num(t.lanes) * 3.2); }
    const isBridge = t.bridge && t.bridge !== 'no';
    const rec = [line, Math.round(w * 10), k, t.name || '', isBridge ? 1 : 0];
    addByBox(bbox(line), 'r', rec); nr++;
    if (isBridge && (k <= 4 || k === 6 || k === 7)) bridges.push([line, Math.round(w * 10), k, t.name || '', +(t.layer || 1)]);
    continue;
  }
  if (e.type === 'way' && t.waterway && e.geometry) { const line = flat(e.geometry); addByBox(bbox(line), 'w', [line, t.waterway === 'river' ? 120 : t.waterway === 'canal' ? 60 : 25]); continue; }
  let kind = null;
  if (t.natural === 'water' || t.water || t.landuse === 'reservoir' || t.landuse === 'basin') kind = 0;
  else if ((t.highway && t.area === 'yes') || t.place === 'square' || t['area:highway']) kind = 15; // pedestrian squares
  else if (t.amenity === 'parking') kind = 17;
  else if (t.landuse === 'residential') kind = 18;
  else if (t.landuse === 'commercial' || t.landuse === 'retail') kind = 19;
  else if (t.man_made === 'bridge') kind = 16;
  else kind = AREA_KIND[t.leisure] ?? AREA_KIND[t.natural] ?? AREA_KIND[t.landuse] ?? null;
  if (kind == null) continue;
  for (const pg of polys(e)) {
    const bb = bbox(pg[0]); if (area(pg[0]) < 20) continue;
    if ((bb[2] - bb[0]) > 12000 || (bb[3] - bb[1]) > 12000) big.push([pg, kind, bb]); else addByBox(bb, 'a', [pg, kind]); na++;
  }
}
// Buildings mapped with building:part: draw the parts, not the outline
{
  const pip = (r, x, z) => { let ins = false; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) ins = !ins; return ins; };
  const parts = allB.filter(b => b.part), grid = new Map();
  for (const p of parts) { const k = Math.floor(p.cx / 100) + '_' + Math.floor(p.cz / 100); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  let dropped = 0;
  for (const b of allB) {
    let has = false;
    if (b.isBuilding) { const bb = bbox(b[0][0]); for (let gx = Math.floor(bb[0] / 1000); gx <= Math.floor(bb[2] / 1000) && !has; gx++) for (let gz = Math.floor(bb[1] / 1000); gz <= Math.floor(bb[3] / 1000) && !has; gz++) for (const p of grid.get(gx + '_' + gz) || []) if (p !== b && pip(b[0][0], p.cx * 10, p.cz * 10)) { has = true; break; } }
    if (has) { dropped++; continue; }
    chunk(Math.floor(b.cx / CH), Math.floor(b.cz / CH)).b.push(b.slice()); nb++;
  }
  console.log('outlines replaced by parts', dropped, 'parts', parts.length);
}
// Draw order: big land first, water later, small things last
for (const c of chunks.values()) c.a.sort((p, q) => { const o = k => [18, 19, 7, 8, 9, 3, 2, 6, 1, 4, 5, 11, 10, 0, 17, 12, 13, 14, 15, 16].indexOf(k); return o(p[1]) - o(q[1]); });
fs.mkdirSync(path.join(outDir, 'packs'), { recursive: true });
const index = [], packs = new Map();
let bytes = 0;
for (const [k, c] of chunks) { const [x, z] = k.split('_').map(Number), pk = Math.floor(x / 4) + '_' + Math.floor(z / 4); if (!packs.has(pk)) packs.set(pk, {}); packs.get(pk)[k] = c; index.push(k); }
for (const [pk, p] of packs) { const s = JSON.stringify(p); fs.writeFileSync(path.join(outDir, 'packs', pk + '.json'), s); bytes += s.length; }
console.log('packs', packs.size);
fs.writeFileSync(path.join(outDir, 'big.json'), JSON.stringify(big));
fs.writeFileSync(path.join(outDir, 'bridges.json'), JSON.stringify(bridges));
// Districts (seniūnijos)
const LT = { 'Dainavos seniūnija': 'Dainava', 'Gričiupio seniūnija': 'Gričiupis', 'Centro seniūnija': 'Centras', 'Šančių seniūnija': 'Šančiai', 'Aleksoto seniūnija': 'Aleksotas', 'Panemunės seniūnija': 'Panemunė', 'Šilainių seniūnija': 'Šilainiai', 'Vilijampolės seniūnija': 'Vilijampolė', 'Žaliakalnio seniūnija': 'Žaliakalnis', 'Petrašiūnų seniūnija': 'Petrašiūnai', 'Eigulių seniūnija': 'Eiguliai' };
const simplify = (a, tol) => { const out = [a[0], a[1]]; for (let i = 2; i < a.length; i += 2) { const dx = a[i] - out[out.length - 2], dz = a[i + 1] - out[out.length - 1]; if (dx * dx + dz * dz > tol * tol) out.push(a[i], a[i + 1]); } return out; };
const districts = [];
for (const e of JSON.parse(fs.readFileSync(distFile, 'utf8')).elements) {
  const nm = LT[e.tags.name] || (e.id === 1067534 ? 'Kaunas' : null); if (!nm) continue;
  const rings = assemble(e.members.filter(m => m.role === 'outer' && m.geometry).map(m => m.geometry)).map(r => simplify(flat(r), 150));
  districts.push({ n: nm, r: rings });
}
fs.writeFileSync(path.join(outDir, 'districts.json'), JSON.stringify(districts));
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index));
// Low-detail overview for the far landscape and minimap: big areas + main roads
const ov = { a: [], r: [] }, oseen = new Set();
for (const c of [...chunks.values(), { a: big, r: [] }]) {
  for (const a of c.a) { if (oseen.has(a) || ![0, 1, 2, 3, 4, 5, 7, 11, 18, 19].includes(a[1]) || area(a[0][0]) < 3000) continue; oseen.add(a); ov.a.push([a[0].map(r => simplify(r, 60)), a[1]]); }
  for (const r of c.r) { if (oseen.has(r) || !(r[2] === 0 || r[2] === 7 || (r[2] === 1 && r[1] >= 80))) continue; oseen.add(r); ov.r.push([simplify(r[0], 80), r[1], r[2]]); }
}
fs.writeFileSync(path.join(outDir, 'overview.json'), JSON.stringify(ov));
console.log({ buildings: nb, roads: nr, areas: na, trees: nt, bridges: bridges.length, chunks: chunks.size, MB: (bytes / 1e6).toFixed(1) });
