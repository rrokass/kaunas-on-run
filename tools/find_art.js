// Lists tagged nodes/ways near Kaunas Castle that look like statues, memorials or bridges.
const fs = require('fs'), parser = require('osm-pbf-parser'), { Writable } = require('stream');
const MX = 111320 * Math.cos(54.8972 * Math.PI / 180), loc = (la, lo) => [(lo - 23.8861) * MX, -(la - 54.8972) * 110574];
const near = (la, lo) => { const [x, z] = loc(la, lo); return Math.hypot(x + 46, z + 184) < 320 ? [x, z] : null; };
const nodes = new Map(), out = [];
fs.createReadStream(process.argv[2]).pipe(parser()).pipe(new Writable({ objectMode: true, write(items, _, cb) {
  for (const it of items) {
    if (it.type === 'node') { if (near(it.lat, it.lon)) nodes.set(it.id, [it.lat, it.lon]); const t = it.tags || {}; if ((t.tourism === 'artwork' || t.historic || t.memorial || t.man_made) && near(it.lat, it.lon)) out.push(['node', it.id, near(it.lat, it.lon).map(v => v.toFixed(1)), JSON.stringify(t)]); }
    else if (it.type === 'way') { const t = it.tags || {}; if (!(t.tourism === 'artwork' || t.historic || t.memorial || t.bridge || t.man_made === 'bridge')) continue; const pts = it.refs.map(r => nodes.get(r)).filter(Boolean); if (!pts.length) continue; out.push(['way', it.id, pts.map(p => loc(...p).map(v => v.toFixed(1)).join(',')).join(' '), JSON.stringify(t).slice(0, 300)]); }
  } cb(); } })).on('finish', () => { for (const o of out) console.log(o.join(' | ')); });
