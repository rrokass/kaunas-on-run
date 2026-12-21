// Downloads OSM features for the Kaunas city bbox in small tiles, with retries. Output: osm/tiles/*.json
const fs = require('fs'), path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const S = 54.82, N = 54.98, W = 23.74, E = 24.09, STEP = 0.03;
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const body = bb => `[out:json][timeout:180];(
way["building"](${bb});rel["building"](${bb});
way["highway"](${bb});way["railway"~"^(rail|tram|light_rail)$"](${bb});
way["natural"~"^(water|wood|scrub|grassland|wetland|beach|sand|heath)$"](${bb});rel["natural"~"^(water|wood|wetland)$"](${bb});
way["landuse"~"^(forest|grass|meadow|cemetery|allotments|farmland|recreation_ground|village_green|orchard|industrial|railway|construction|brownfield)$"](${bb});
rel["landuse"~"^(forest|grass|meadow|cemetery|industrial)$"](${bb});
way["leisure"~"^(park|garden|pitch|playground|stadium|track|golf_course)$"](${bb});rel["leisure"="park"](${bb});
way["waterway"~"^(river|stream|canal)$"](${bb});way["water"](${bb});rel["water"](${bb});
node["natural"="tree"](${bb});
way["man_made"~"^(bridge|pier)$"](${bb});
);out geom qt;`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const jobs = [];
  for (let la = S; la < N - 1e-9; la += STEP) for (let lo = W; lo < E - 1e-9; lo += STEP) jobs.push([la, lo, Math.min(la + STEP, N), Math.min(lo + STEP, E)].map(v => +v.toFixed(4)));
  for (const [i, j] of jobs.entries()) {
    const f = path.join(out, `t${i}.json`);
    if (fs.existsSync(f)) continue;
    for (let attempt = 0, wait = 5000; attempt < 10; attempt++, wait *= 1.6) {
      const srv = SERVERS[attempt % SERVERS.length];
      try {
        const r = await fetch(srv, { method: 'POST', headers: { 'User-Agent': 'city-viewer-build/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(body(j.join(','))) });
        const t = await r.text();
        if (r.ok && t.trimStart().startsWith('{') && !t.includes('"remark": "runtime error')) { fs.writeFileSync(f, t); console.log(`tile ${i + 1}/${jobs.length} ${(t.length / 1e6).toFixed(1)}MB`); break; }
        console.log(`tile ${i} retry (${r.status}) ${srv}`);
      } catch (e) { console.log(`tile ${i} err ${e.message}`); }
      await sleep(wait);
    }
    await sleep(1500);
  }
  console.log('done');
})();
