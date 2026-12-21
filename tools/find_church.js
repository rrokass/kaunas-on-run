const fs = require('fs'), parser = require('osm-pbf-parser'), { Writable } = require('stream');
const MX = 111320 * Math.cos(54.8972 * Math.PI / 180), loc = (la, lo) => [(lo - 23.8861) * MX, -(la - 54.8972) * 110574];
const near = (la, lo) => { const [x, z] = loc(la, lo); return x > 60 && x < 260 && z > -120 && z < 80; };
const nodes = new Map(), out = [];
fs.createReadStream(process.argv[2]).pipe(parser()).pipe(new Writable({ objectMode: true, write(items, _, cb) {
  for (const it of items) {
    if (it.type === 'node') { if (near(it.lat, it.lon)) nodes.set(it.id, [it.lat, it.lon]); }
    else if (it.type === 'way') { const t = it.tags || {}; const pts = it.refs.map(r => nodes.get(r)).filter(Boolean); if (pts.length < 2) continue;
      if (t.building || t.amenity === 'place_of_worship' || t.barrier || t.highway || t['building:part'] || t.man_made || t.natural === 'cliff' || t.leisure)
        out.push(['way', it.id, JSON.stringify(t).slice(0, 220), pts.map(p => loc(...p).map(v => v.toFixed(1)).join(',')).join(' ')]); }
    else if (it.type === 'relation') { const t = it.tags || {}; if (/Vytaut|Ėmimo/.test(t.name || '')) out.push(['rel', it.id, JSON.stringify(t).slice(0, 300), it.members.map(m => m.type[0] + m.id + ':' + m.role).join(' ')]); }
  } cb(); } })).on('finish', () => { for (const o of out) console.log(o.join(' | ')); });
