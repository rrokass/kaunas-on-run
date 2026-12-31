// --- road bed carving: every street is level across its width; the ground under and beside it is cut down to the road and eases back up on a slope ---
var CARVE = new Map(), CV_S = 2, CV_N = Math.ceil(CH / CV_S);
function carveAt(x, z) {
  const ix = Math.floor(x / CH), iz = Math.floor(z / CH), a = CARVE.get(ix * 100000 + iz); if (!a) return Infinity;
  const fx = (x - ix * CH) / CV_S - 0.5, fz = (z - iz * CH) / CV_S - 0.5, i = clamp(Math.floor(fx), 0, CV_N - 2), j = clamp(Math.floor(fz), 0, CV_N - 2), dx = clamp(fx - i, 0, 1), dz = clamp(fz - j, 0, 1);
  const o = j * CV_N + i, h00 = a[o], h10 = a[o + 1], h01 = a[o + CV_N], h11 = a[o + CV_N + 1];
  if (h00 < 1e8 && h10 < 1e8 && h01 < 1e8 && h11 < 1e8) return (h00 * (1 - dx) + h10 * dx) * (1 - dz) + (h01 * (1 - dx) + h11 * dx) * dz;
  return Math.min(h00, h10, h01, h11);
}
// road centre height: the uncarved ground on the centre line
const roadCentreY = (x, z) => castleMoat(x,z)>0 ? H0(x,z) : Math.max(H0(x, z), Hraw(x, z) - 0.4);
function carveChunk() {
  if (!D || !D.r) return; const ix = Math.round(G.x0 / CH), iz = Math.round(G.z0 / CH), key = ix * 100000 + iz; if (CARVE.has(key)) return;
  const a = new Float32Array(CV_N * CV_N).fill(1e9), ox = ix * CH, oz = iz * CH;
  for (const [l10, w10, k, , bridge] of D.r) {
    if (bridge || vytApproachSkip(l10)) continue; const w = w10 / 10, hw = (k === 0 || k === 1 ? w + 5.5 : w) / 2, r0 = hw + 0.8, R = r0 + 7, l = linesM(l10);
    for (let p = 0; p < l.length - 2; p += 2) { const ax = l[p], az = l[p + 1], bx = l[p + 2], bz = l[p + 3], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.5));
      if (Math.max(ax, bx) < ox - R || Math.min(ax, bx) > ox + CH + R || Math.max(az, bz) < oz - R || Math.min(az, bz) > oz + CH + R) continue;
      for (let s = 0; s <= n; s++) { const cx = ax + (bx - ax) * s / n, cz = az + (bz - az) * s / n, hc = roadCentreY(cx, cz) - 0.02;
        const i0 = Math.max(0, Math.floor((cx - R - ox) / CV_S)), i1 = Math.min(CV_N - 1, Math.floor((cx + R - ox) / CV_S)), j0 = Math.max(0, Math.floor((cz - R - oz) / CV_S)), j1 = Math.min(CV_N - 1, Math.floor((cz + R - oz) / CV_S));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = ox + (i + 0.5) * CV_S, pz = oz + (j + 0.5) * CV_S, d = Math.hypot(px - cx, pz - cz); if (d > R) continue; const t = hc + Math.max(0, d - r0) * 0.75, o = j * CV_N + i; if (t < a[o]) a[o] = t; } } } }
  CARVE.set(key, a);
  if (CARVE.size > 90) { let far = -1, k0; for (const k of CARVE.keys()) { const kx = Math.round(k / 100000), kz = k - kx * 100000, d = Math.hypot((kx + .5) * CH - player.x, (kz + .5) * CH - player.z); if (d > far) { far = d; k0 = k; } } CARVE.delete(k0); } // drop the farthest: the ground under the player has to match the drawn one
}
// The foot of Savanoriu pr.: the height model has a hump of 4 m there that the town does not have; the ground is capped at the level of the street, on both sides of the place where the avenue's own surface starts
function svFoot(x, z, h) { const dx = x - 950.55, dz = z + 104.9, t = dx * .81 - dz * .586, l = Math.abs(dx * .586 + dz * .81); if (t < -45 || t > 40 || l > 26) return h; const c = 33.38 + (t < 0 ? .02 : .022) * t; return h > c ? h - (h - c) * mpStep(-45, -25, t) * (1 - mpStep(12, 40, t)) * (1 - mpStep(10, 26, l)) : h; }
