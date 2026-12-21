let D = { b: [], a: [], r: [], t: [], w: [] }; // data of the chunk being built
const CH = [192,256,384,500,512].find(n=>n===Number(new URLSearchParams(location.search).get("chunk")))||256; // streaming chunk size, metres
let TR = null, BX0 = -9000, BZ0 = -9400, BX1 = 13000, BZ1 = 8200; // terrain grid and walkable bounds
const LAT0 = 54.8972, LON0 = 23.8861, MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MZ = 110574;
const clamp = THREE.MathUtils.clamp;
function Hraw(x, z) {
  const fx = clamp((x - TR.x0) / 20, 0, TR.c - 1.001), fz = clamp((z - TR.z0) / 20, 0, TR.r - 1.001);
  const i = fx | 0, j = fz | 0, dx = fx - i, dz = fz - j, c = TR.c, h = TR.h, o = j * c + i;
  return ((h[o] * (1 - dx) + h[o + 1] * dx) * (1 - dz) + (h[o + c] * (1 - dx) + h[o + c + 1] * dx) * dz) / 10;
}
let G = {}; // bounds of the area being built
const setG = (x0, z0, x1, z1) => { G = { x0, z0, x1, z1, w: x1 - x0, d: z1 - z0 }; };
const ringsM = pg => pg.map(r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(r[i] / 10, r[i + 1] / 10); const n = a.length; if (n > 4 && a[0] === a[n - 2] && a[1] === a[n - 1]) a.length = n - 2; return a; });
const linesM = l => l.map(v => v / 10);
const bbox = pg => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const r = pg[0]; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); } return [x0 / 10, z0 / 10, x1 / 10, z1 / 10]; };
// city-wide water mask (rivers, lakes), 5 m per pixel
const WM = { s: 5 };
function buildWaterMask(polys) {
  WM.w = Math.ceil((BX1 - BX0) / WM.s); WM.h = Math.ceil((BZ1 - BZ0) / WM.s);
  const c = document.createElement('canvas'); c.width = WM.w; c.height = WM.h; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, WM.w, WM.h); g.setTransform(1 / WM.s, 0, 0, 1 / WM.s, -BX0 / WM.s, -BZ0 / WM.s); g.fillStyle = '#fff';
  for (const pg of polys) { g.beginPath(); for (const r of ringsM(pg)) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); } g.fill('evenodd'); }
  const b = document.createElement('canvas'); b.width = WM.w; b.height = WM.h; const bg = b.getContext('2d', { willReadFrequently: true }); bg.filter = 'blur(1px)'; bg.drawImage(c, 0, 0);
  const px = bg.getImageData(0, 0, WM.w, WM.h).data; WM.d = new Uint8Array(WM.w * WM.h); for (let i = 0; i < WM.d.length; i++) WM.d[i] = px[i * 4];
}
function water(x, z) {
  const fx = clamp((x - BX0) / WM.s - 0.5, 0, WM.w - 1.001), fz = clamp((z - BZ0) / WM.s - 0.5, 0, WM.h - 1.001), i = fx | 0, j = fz | 0, dx = fx - i, dz = fz - j, w = WM.w, d = WM.d, o = j * w + i;
  return ((d[o] * (1 - dx) + d[o + 1] * dx) * (1 - dz) + (d[o + w] * (1 - dx) + d[o + w + 1] * dx) * dz) / 255;
}
const H = (x, z) => Hraw(x, z) - 3.4 * water(x, z) - castleMoat(x, z);
// segments of a polyline whose midpoint lies in the area being built, as continuous runs
function clipRuns(l) {
  const runs = []; let cur = null;
  for (let i = 0; i < l.length - 2; i += 2) {
    const mx = (l[i] + l[i + 2]) / 2, mz = (l[i + 1] + l[i + 3]) / 2;
    if (mx >= G.x0 && mx < G.x1 && mz >= G.z0 && mz < G.z1 && !(typeof jRoadSkip === 'function' && jRoadSkip(mx, mz))) { if (!cur) { cur = [l[i], l[i + 1]]; runs.push(cur); } cur.push(l[i + 2], l[i + 3]); } else cur = null;
  }
  return runs;
}
