// Builds city-wide map road data (maproads.json) from the streamed packs: [flat metres ints, kind, width m, nameIndex]
const fs = require('fs'), path = require('path');
const src = process.argv[2], out = process.argv[3];
const seen = new Set(), roads = [], names = [];
const simp = (a, tol) => { const o = [a[0], a[1]]; for (let i = 2; i < a.length - 2; i += 2) { const dx = a[i] - o[o.length - 2], dz = a[i + 1] - o[o.length - 1]; if (dx * dx + dz * dz > tol * tol) o.push(a[i], a[i + 1]); } o.push(a[a.length - 2], a[a.length - 1]); return o; };
for (const f of fs.readdirSync(path.join(src, 'packs'))) for (const c of Object.values(JSON.parse(fs.readFileSync(path.join(src, 'packs', f), 'utf8')))) for (const r of c.r) {
  if (r[2] > 3 && r[2] !== 7) continue; const k = r[0].slice(0, 4).join(',') + r[0].length; if (seen.has(k)) continue; seen.add(k);
  let ni = -1; if (r[3] && r[2] <= 1) { ni = names.indexOf(r[3]); if (ni < 0) { names.push(r[3]); ni = names.length - 1; } }
  roads.push([simp(r[0], 30).map(v => Math.round(v / 10)), r[2], Math.round(r[1] / 10), ni]);
}
fs.writeFileSync(out, JSON.stringify({ names, roads }));
console.log(roads.length, 'roads', names.length, 'names', (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
