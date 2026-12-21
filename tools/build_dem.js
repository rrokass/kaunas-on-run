// Builds a terrain heightmap for Kaunas from Terrarium PNG tiles (z13).
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[2], out = process.argv[3];
const Z = 13, N = 2 ** Z;
function decode(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = ct === 6 ? 4 : 3, stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[src + i], a = i >= bpp ? px[dst + i - bpp] : 0, b = y ? px[dst - stride + i] : 0, c = (y && i >= bpp) ? px[dst - stride + i - bpp] : 0;
      let v;
      if (f === 0) v = x; else if (f === 1) v = x + a; else if (f === 2) v = x + b; else if (f === 3) v = x + ((a + b) >> 1);
      else { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[dst + i] = v & 255;
    }
  }
  return { w, h, bpp, px };
}
const tiles = {};
for (const f of fs.readdirSync(dir)) { const m = f.match(/13_(\d+)_(\d+)\.png/); if (m) tiles[m[1] + '_' + m[2]] = decode(fs.readFileSync(path.join(dir, f))); }
function elev(lat, lon) {
  const fx = (lon + 180) / 360 * N, r = lat * Math.PI / 180, fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * N;
  const sample = (gx, gy) => { const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256), t = tiles[tx + '_' + ty]; if (!t) return 30; const i = ((gy - ty * 256) * 256 + (gx - tx * 256)) * t.bpp; return t.px[i] * 256 + t.px[i + 1] + t.px[i + 2] / 256 - 32768; };
  const px = fx * 256 - 0.5, py = fy * 256 - 0.5, x0 = Math.floor(px), y0 = Math.floor(py), dx = px - x0, dy = py - y0;
  return sample(x0, y0) * (1 - dx) * (1 - dy) + sample(x0 + 1, y0) * dx * (1 - dy) + sample(x0, y0 + 1) * (1 - dx) * dy + sample(x0 + 1, y0 + 1) * dx * dy;
}
// Grid in local metres around the origin (Town Hall square)
const LAT0 = 54.8972, LON0 = 23.8861, MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MZ = 110574;
const STEP = 20, X0 = -9200, X1 = 13200, Z0 = -9600, Z1 = 8400; // z = south positive
const cols = Math.round((X1 - X0) / STEP) + 1, rows = Math.round((Z1 - Z0) / STEP) + 1;
const hdr = Buffer.alloc(16); hdr.writeInt32LE(cols, 0); hdr.writeInt32LE(rows, 4); hdr.writeInt32LE(X0, 8); hdr.writeInt32LE(Z0, 12);
const data = Buffer.alloc(cols * rows * 2); let mn = 1e9, mx = -1e9;
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  const x = X0 + i * STEP, z = Z0 + j * STEP, lat = LAT0 - z / MZ, lon = LON0 + x / MX;
  const e = elev(lat, lon); mn = Math.min(mn, e); mx = Math.max(mx, e);
  data.writeInt16LE(Math.round(e * 10), (j * cols + i) * 2);
}
fs.writeFileSync(out, Buffer.concat([hdr, data]));
console.log('grid', cols, rows, 'elev', mn.toFixed(1), mx.toFixed(1), 'Rotuse', elev(54.8972, 23.8861).toFixed(1), 'Zaliakalnis(Prisikėlimo)', elev(54.9010, 23.9285).toFixed(1));
