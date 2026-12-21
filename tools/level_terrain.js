// Levels the Kaunas heightmap: removes small bumps and raised patches (roofs and tree canopies that the
// SRTM / EU-DEM surface model still carries) while keeping real landforms - the river valleys, the
// escarpments of Žaliakalnis, Aleksotas and Vilijampolė, ravines and the hills of Dainava or Šilainiai.
//
//   node level_terrain.js data/dem/terrain-raw.png ../city/terrain.png
//
// The grid is 20 m per cell, heights in decimetres + 10000 stored as R*256+G (see city boot.js).
// 1. a morphological opening (erosion then dilation over an 80 m disc): roofs and canopies narrower than ~160 m
//    come down (by at most 7 m, so a real knoll keeps most of its height). An opening never raises the ground and
//    leaves any steady slope or shoulder exactly as it was, so pits, stream ravines, quarries and hillsides stay.
// 2. an edge-stopping average (bilateral): each cell takes the mean of the neighbours within 140 m whose
//    height is within ~2 m of its own, five passes. Plateaus and valley floors settle into smooth
//    planes, each at its own level, but a neighbour across an escarpment is metres away in height and has no
//    say, so the slopes stay where they are and nothing is pulled towards a distant district.
//    Repeated passes of such a filter would also sharpen a long gentle slope into a step, so its change is
//    capped at 2.5 m: enough to settle the bumps the median left, too little to reshape a hillside.
// 3. a light final smoothing to remove the 20 m stair-stepping the median leaves on long slopes.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const [, , inp = path.join(__dirname, 'data/dem/terrain-raw.png'), out = path.join(__dirname, '../city/terrain.png')] = process.argv;

function decode(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len); if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (type === 'IDAT') idat.push(d); p += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = ct === 6 ? 4 : 3, stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) { const x = raw[src + i], a = i >= bpp ? px[dst + i - bpp] : 0, b = y ? px[dst - stride + i] : 0, c = (y && i >= bpp) ? px[dst - stride + i - bpp] : 0; let v;
      if (f === 0) v = x; else if (f === 1) v = x + a; else if (f === 2) v = x + b; else if (f === 3) v = x + ((a + b) >> 1); else { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[dst + i] = v & 255; } }
  return { w, h, bpp, px };
}
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function encode(w, h, rgb) {
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const t = decode(fs.readFileSync(inp)), W = t.w, Hh = t.h, N = W * Hh;
let H = new Float32Array(N); for (let i = 0; i < N; i++) H[i] = (t.px[i * t.bpp] * 256 + t.px[i * t.bpp + 1] - 10000) / 10;
const raw = H.slice();

function morph(src, r, f, init) { // min (erosion) or max (dilation) over a disc of radius r cells
  const dst = new Float32Array(N), off = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + r) off.push([a, b]);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { let m = init; for (const [a, b] of off) { const ii = Math.min(W - 1, Math.max(0, i + a)), jj = Math.min(Hh - 1, Math.max(0, j + b)); m = f(m, src[jj * W + ii]); } dst[j * W + i] = m; }
  return dst;
}
function median(src, r) {
  const dst = new Float32Array(N), buf = new Float32Array((2 * r + 1) ** 2);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { let n = 0;
    for (let b = -r; b <= r; b++) { const jj = Math.min(Hh - 1, Math.max(0, j + b)) * W; for (let a = -r; a <= r; a++) buf[n++] = src[jj + Math.min(W - 1, Math.max(0, i + a))]; }
    const s = buf.subarray(0, n).sort(); dst[j * W + i] = s[n >> 1]; }
  return dst;
}
function level(src, r, sigS, sigR) { // edge-stopping average
  const dst = new Float32Array(N), ws = [];
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d2 = (a * a + b * b) * 400; if (d2 <= r * r * 400) ws.push([a, b, Math.exp(-d2 / (2 * sigS * sigS))]); }
  const k = 1 / (2 * sigR * sigR);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const o = j * W + i, h0 = src[o]; let s = 0, sw = 0;
    for (const [a, b, w] of ws) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= Hh) continue; const h = src[jj * W + ii], d = h - h0, ww = w * Math.exp(-d * d * k); s += h * ww; sw += ww; }
    dst[o] = s / sw; }
  return dst;
}
const T0 = Date.now();
{ const O = morph(morph(H, 4, Math.min, 1e9), 4, Math.max, -1e9); for (let i = 0; i < N; i++) H[i] = Math.max(H[i] - 7, O[i]); }
{ let L = H; for (let it = 0; it < 5; it++) L = level(L, 7, 80, 2.2); for (let i = 0; i < N; i++) H[i] += Math.max(-2.5, Math.min(2.5, L[i] - H[i])); }
H = level(H, 2, 25, 4);

// hand-built sites keep the original ground: their own grading (and some absolute levels such as JLEV or BAS.base)
// was fitted to it. [x, z, radius] in city metres; the levelled terrain takes over 60 m beyond each radius.
const KEEP = [[2001, -616, 200], [1171, 403, 380], [-46, -184, 150], [-78, -248, 100], [36, 242, 150], [183, -3, 130], [28, 628, 130],
  [5300, -2395, 180], [-176, -140, 200], [1680, -290, 280], [-14, 36, 90], [8, 107, 90]];
for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const x = -9200 + i * 20, z = -9600 + j * 20; let w = 1;
  for (const [cx, cz, r] of KEEP) { const t = Math.min(1, Math.max(0, (Math.hypot(x - cx, z - cz) - r) / 60)); w = Math.min(w, t * t * (3 - 2 * t)); }
  if (w < 1) { const o = j * W + i; H[o] = raw[o] + (H[o] - raw[o]) * w; } }

let mx = 0, sum = 0; for (let i = 0; i < N; i++) { const d = Math.abs(H[i] - raw[i]); mx = Math.max(mx, d); sum += d; }
console.log(`levelled ${W}x${Hh} in ${((Date.now() - T0) / 1000).toFixed(1)} s; mean change ${(sum / N).toFixed(2)} m, max ${mx.toFixed(1)} m`);
const rgb = Buffer.alloc(N * 3); for (let i = 0; i < N; i++) { const v = Math.round(H[i] * 10) + 10000; rgb[i * 3] = v >> 8; rgb[i * 3 + 1] = v & 255; rgb[i * 3 + 2] = 0; }
fs.writeFileSync(out, encode(W, Hh, rgb)); console.log('wrote', out);
