// Extracts the Kaunas features from a Geofabrik .osm.pbf into Overpass-style JSON ("out geom").
const fs = require('fs'), parser = require('osm-pbf-parser'), { Writable } = require('stream');
const [, , pbf, outFile] = process.argv;
const S = 54.82, N = 54.98, W = 23.74, E = 24.09, M = 0.06; // keep nodes a bit beyond so edge features stay whole
const inB = (la, lo) => la >= S && la <= N && lo >= W && lo <= E;
const inWide = (la, lo) => la >= S - M && la <= N + M && lo >= W - M * 1.7 && lo <= E + M * 1.7;
const nodes = new Map(), ways = new Map(), out = [];
const wayWanted = t => t.building || t['building:part'] || t.place === 'square' || t['area:highway'] || t.amenity === 'parking' || t.highway || /^(rail|tram|light_rail)$/.test(t.railway || '') ||
  /^(water|wood|scrub|grassland|wetland|beach|sand|heath)$/.test(t.natural || '') ||
  /^(forest|grass|meadow|cemetery|allotments|farmland|recreation_ground|village_green|orchard|industrial|railway|construction|brownfield|reservoir|basin|residential|commercial|retail)$/.test(t.landuse || '') ||
  /^(park|garden|pitch|playground|stadium|track|golf_course)$/.test(t.leisure || '') || /^(river|stream|canal)$/.test(t.waterway || '') || t.water || /^(bridge|pier)$/.test(t.man_made || '');
const relWanted = t => (t.type === 'multipolygon' || t.type === 'building') && (t.building || t['building:part'] || t.place === 'square' || t.amenity === 'parking' || /^(residential|commercial|retail)$/.test(t.landuse || '') || /^(water|wood|wetland)$/.test(t.natural || '') || /^(forest|grass|meadow|cemetery|industrial)$/.test(t.landuse || '') || t.leisure === 'park' || t.water);
let phase = '', count = 0;
fs.createReadStream(pbf).pipe(parser()).pipe(new Writable({ objectMode: true, write(items, enc, next) {
  for (const it of items) {
    if (it.type !== phase) { phase = it.type; console.log('phase', phase, 'nodes kept', nodes.size, 'ways kept', ways.size); }
    if (it.type === 'node') {
      if (inWide(it.lat, it.lon)) { nodes.set(it.id, [it.lat, it.lon]); if (it.tags && it.tags.natural === 'tree' && inB(it.lat, it.lon)) out.push({ type: 'node', id: it.id, lat: it.lat, lon: it.lon, tags: { natural: 'tree' } }); }
    } else if (it.type === 'way') {
      const geom = []; let any = false;
      for (const r of it.refs) { const p = nodes.get(r); if (p) { geom.push({ lat: p[0], lon: p[1] }); if (!any && inB(p[0], p[1])) any = true; } }
      if (geom.length < 2) continue;
      ways.set(it.id, geom);
      if (any && wayWanted(it.tags || {})) out.push({ type: 'way', id: it.id, tags: it.tags, geometry: geom });
    } else if (it.type === 'relation') {
      const t = it.tags || {}; if (!relWanted(t)) continue;
      const members = []; let any = false;
      for (const m of it.members) { if (m.type !== 'way') continue; const g = ways.get(m.id); if (!g) continue; members.push({ type: 'way', role: m.role, geometry: g }); if (!any && g.some(p => inB(p.lat, p.lon))) any = true; }
      if (any && members.length) out.push({ type: 'relation', id: it.id, tags: t, members });
    }
    if (++count % 2e6 === 0) console.log(count / 1e6 + 'M objects');
  }
  next();
} })).on('finish', () => { fs.writeFileSync(outFile, JSON.stringify({ elements: out })); console.log('wrote', out.length, 'elements'); });
