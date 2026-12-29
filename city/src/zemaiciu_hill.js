// --- The slope between K. Donelaicio g. and Ausros g.: heights every 10 m from the contour lines of the national map (tools/make_zemaiciu.js) ---
const ZM = __ZEMAICIU__; ZM.h = (() => { let p = 0; return Float32Array.from(ZM.d, v => (p += v) / 10); })();
const zmSt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function zmHill(x, z, h) { // the corrected ground; eased into the height model along its rim
  if (x < 2050 || x > 2575 || z < -650 || z > -160) return h; const S = -160 - 62 * zmSt(2424, 2476, x), w = zmSt(2050, 2130, x) * (1 - zmSt(2490, 2575, x)) * zmSt(-650, -600, z) * (1 - zmSt(S - 26, S, z)); if (w <= 0) return h;
  const c = ZM.c, fx = (x - ZM.x) / 10, fz = (z - ZM.z) / 10, i = Math.min(c - 2, fx | 0), j = Math.min(ZM.h.length / c - 2, fz | 0), p = fx - i, q = fz - j, o = j * c + i, T = ZM.h; return h + ((T[o] * (1 - p) + T[o + 1] * p) * (1 - q) + (T[o + c] * (1 - p) + T[o + c + 1] * p) * q - h) * w; }
