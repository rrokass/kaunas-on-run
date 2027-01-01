// --- Phase 4A: trees, bushes, reeds, stones and fallen wood ---
// Every plant is described once (SPECIES), grown procedurally in three detail levels and drawn from shared instance pools:
// a chunk only stores positions, and vegUpdate() sorts the plants around the camera into the pools. Farther away the same
// plant is a camera-facing picture baked at start-up from its own geometry, so no texture files are downloaded.
// Dimensions are fractions of the tree height. prof: crown radius along the crown, ang: branch elevation, up: branch curvature.
const dome = (peak, base) => t => Math.max(.12, t < peak ? base + (1 - base) * Math.sin(t / peak * 1.571) : Math.sqrt(Math.max(0, 1 - ((t - peak) / (1.04 - peak)) ** 2)));
const SPECIES = {
  oak:      { lt: 'ąžuolas', h: [15, 23], r: .030, base: .20, lead: .74, nb: 12, ns: 5, wid: .40, prof: dome(.42, .55), ang: [.15, 1.15], up: .16, card: .118, leaf: 0, bark: 0, col: [.205, .29, .075], fall: [.42, .20, .06], stiff: .55 },
  lime:     { lt: 'mažalapė liepa', h: [9, 15], r: .021, base: .19, lead: .88, nb: 14, ns: 5, wid: .285, prof: dome(.36, .5), ang: [.25, 1.2], up: .10, card: .098, leaf: 1, bark: 1, col: [.225, .345, .085], fall: [.72, .50, .07], stiff: .8 },
  birch:    { lt: 'karpotasis beržas', h: [11, 18], r: .0125, base: .24, lead: .97, nb: 17, ns: 4, wid: .185, prof: dome(.34, .45), ang: [.55, 1.15], up: -.10, droop: .55, card: .088, leaf: 2, bark: 2, col: [.27, .385, .10], fall: [.80, .56, .08], stiff: 1.35 },
  maple:    { lt: 'paprastasis klevas', h: [10, 17], r: .020, base: .20, lead: .80, nb: 12, ns: 5, wid: .335, prof: dome(.45, .6), ang: [.25, 1.15], up: .12, card: .112, leaf: 3, bark: 1, col: [.215, .335, .075], fall: [.80, .36, .05], stiff: .8 },
  pine:     { lt: 'paprastoji pušis', h: [18, 27], r: .0145, base: .60, lead: .955, nb: 13, ns: 5, wid: .155, prof: dome(.38, .55), ang: [.0, .95], up: .10, card: .062, leaf: 9, bark: 3, col: [.16, .25, .125], ever: 1, stiff: .75, stubs: 5 },
  spruce:   { lt: 'paprastoji eglė', h: [13, 24], r: .015, base: .05, lead: .99, nb: 40, ns: 4, wid: .175, prof: t => 1.02 - t, ang: [-.30, .55], up: .10, card: .078, leaf: 10, bark: 1, col: [.135, .225, .112], ever: 1, stiff: .5, flat: 1, hang: 1.1 },
  ash:      { lt: 'paprastasis uosis', h: [14, 21], r: .019, base: .28, lead: .84, nb: 11, ns: 5, wid: .29, prof: dome(.5, .5), ang: [.55, 1.2], up: .18, card: .108, leaf: 4, bark: 0, col: [.215, .325, .095], fall: [.60, .52, .10], stiff: .9 },
  alder:    { lt: 'juodalksnis', h: [9, 16], r: .017, base: .14, lead: .95, nb: 15, ns: 4, wid: .20, prof: dome(.3, .55), ang: [.2, 1.0], up: .06, card: .092, leaf: 5, bark: 0, col: [.155, .255, .065], fall: [.30, .24, .07], stiff: .9 },
  willow:   { lt: 'gluosnis', h: [8, 14], r: .032, base: .17, lead: .62, nb: 12, ns: 6, wid: .42, prof: dome(.5, .75), ang: [.45, 1.2], up: -.12, droop: 1.15, card: .165, leaf: 6, bark: 0, col: [.30, .385, .165], fall: [.66, .56, .13], stiff: 1.7 },
  chestnut: { lt: 'paprastasis kaštonas', h: [11, 17], r: .025, base: .17, lead: .82, nb: 13, ns: 5, wid: .335, prof: dome(.4, .6), ang: [.2, 1.15], up: .16, card: .122, leaf: 7, bark: 1, col: [.185, .295, .065], fall: [.62, .33, .06], stiff: .65 },
  poplar:   { lt: 'tuopa', h: [16, 25], r: .019, base: .13, lead: .95, nb: 19, ns: 4, wid: .155, prof: dome(.3, .6), ang: [.75, 1.3], up: .20, card: .080, leaf: 8, bark: 4, col: [.215, .315, .105], fall: [.76, .58, .10], stiff: 1.15 },
  bush:     { lt: 'krūmas', h: [1.1, 2.9], r: .018, base: .02, lead: .32, nb: 13, ns: 4, wid: .56, prof: dome(.55, .8), ang: [.3, 1.3], up: .12, card: .235, leaf: 5, bark: 1, col: [.20, .30, .085], fall: [.56, .28, .07], stiff: .9, small: 1 },
  reed:     { lt: 'nendrės', h: [1.3, 2.5], leaf: 11, bark: 4, col: [.36, .41, .16], fall: [.62, .50, .24], stiff: 5, small: 1, custom: 'reed' },
  rock:     { lt: 'riedulys', h: [.35, 1.15], leaf: -1, bark: 5, stiff: 0, small: 1, custom: 'rock' },
  log:      { lt: 'nuvirtusi šaka', h: [2, 4.5], leaf: -1, bark: 1, stiff: 0, small: 1, custom: 'log' },
  grove:    { lt: 'medžių grupė', leaf: 0, col: [.2, .3, .08], fall: [.62, .40, .08], group: ['oak', 'maple', 'birch', 'ash', 'lime'] },
  pinery:   { lt: 'pušų grupė', leaf: 9, col: [.16, .25, .12], group: ['pine', 'spruce', 'pine', 'pine', 'birch'] },
  avlime:   { lt: 'karpoma liepa', h: [10, 12], r: .0185, base: .25, lead: .93, nb: 15, ns: 4, wid: .25, prof: dome(.5, .9), ang: [.35, 1.2], up: .10, card: .098, leaf: 1, bark: 1, col: [.225, .345, .085], fall: [.72, .50, .07], stiff: .6, box: [.305, .135] }
};
const KIND = Object.keys(SPECIES), KI = Object.fromEntries(KIND.map((k, i) => [k, i])), VARIANTS = 2, SMALLK = new Set(KIND.filter(k => SPECIES[k].small).map(k => KI[k]));

// ---- textures: a leaf atlas (4 x 3 sprays, stem at the bottom centre) and a stack of tiling bark / stone layers ----
function drawSpray(g, S, type, seed) {
  const r = rng(seed), k = S / 512; g.save(); g.scale(k, k); g.lineCap = 'round';
  const twig = (x, y, u, v, w, c = '#6b5138') => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + u) / 2 + (r() - .5) * 14, (y + v) / 2 - 6, u, v); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const tone = (lo = 150) => { const s = lo + r() * (252 - lo); return `rgb(${s * (.9 + r() * .1) | 0},${s | 0},${s * (.78 + r() * .12) | 0})`; };
  const blade = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]); g.fill(); };
  const vein = (L, w = 1.6) => { g.strokeStyle = 'rgba(255,255,205,.75)'; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { g.moveTo(0, -L * i * .19); g.lineTo(s * L * .2, -L * (i * .19 + .17)); } g.globalAlpha = .5; g.stroke(); g.globalAlpha = 1; };
  const simple = (L, W, wide, tip = 0) => { blade([[0, 0], [-W * 1.25, -L * wide * .55], [-W * (.72 - tip), -L * wide - 6], [-W * .3, -L * .86], [0, -L], [W * .3, -L * .86], [W * (.72 - tip), -L * wide - 6], [W * 1.25, -L * wide * .55], [0, 0]], tone()); vein(L * .92); };
  const palm = (n, L, deep) => { const c = tone(); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= n * 2; i++) { const a = -2.25 + 4.5 * i / (n * 2), R = i % 2 ? L * (i === n ? 1 : .93 - .12 * Math.abs(i / n - 1)) : L * deep; g.lineTo(Math.sin(a) * R, -Math.cos(a) * R - L * .12); } g.closePath(); g.fill(); vein(L * .9); };
  const LEAF = [
    () => { const L = 62; g.fillStyle = tone(); g.beginPath(); g.moveTo(0, 0); for (const s of [-1, 1]) for (let i = s < 0 ? 0 : 8; s < 0 ? i <= 8 : i >= 0; i += -s) { const t = i / 8, w = (6 + 19 * Math.sin(t * 2.7)) * (i % 2 ? 1.18 : .58); g.lineTo(s * w, -L * t); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = g.fillStyle; g.stroke(); g.fill(); vein(L * .95); }, // oak: rounded lobes
    () => simple(46, 26, .36), // lime: heart
    () => simple(35, 17, .30, .15), // birch: small triangle
    () => palm(5, 47, .56), // maple
    () => { twig(0, 0, 0, -84, 2, '#9aa05a'); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { g.save(); g.translate(0, -i * 17); g.rotate(s * 1.05); simple(36, 8, .45); g.restore(); } g.save(); g.translate(0, -82); simple(34, 9, .45); g.restore(); }, // ash: feathered
    () => simple(40, 24, .62), // alder: round
    () => simple(70, 6.5, .42), // willow: lance
    () => { for (let i = -3; i <= 3; i++) { g.save(); g.rotate(i * .47); const L = 62 - Math.abs(i) * 7; blade([[0, 0], [-4, -L * .4], [-12, -L * .72], [-7, -L * .92], [0, -L], [7, -L * .92], [12, -L * .72], [4, -L * .4], [0, 0]], tone()); g.strokeStyle = '#ffffcf90'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L); g.stroke(); g.restore(); } }, // chestnut: fingers
    () => simple(38, 24, .30, .05) // poplar
  ];
  if (type < 9) {
    const n = [11, 13, 15, 10, 8, 12, 14, 8, 13][type], per = [5, 6, 8, 4, 3, 5, 9, 3, 6][type], hang = type === 6;
    twig(256, 512, 256, 60, 7);
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, y = 474 - i * (400 / n), reach = (hang ? 60 : 128 + r() * 70) * (1 - i / n * .5), u = 256 + s * reach, v = y - (hang ? 120 : 62) - r() * 52; twig(256, y, u, v, 3);
      for (let j = 1; j <= per; j++) { const t = j / per; g.save(); g.translate(256 + (u - 256) * t, y + (v - y) * t); g.rotate(s * (j % 2 ? 1.75 : .05) + (r() - .5) * .75); const z = .72 + r() * .5; g.scale(z * (.72 + r() * .28), z); LEAF[type](); g.restore(); } }
    g.save(); g.translate(256, 66); LEAF[type](); g.restore();
  } else if (type === 9) { // Scots pine: paired long needles in brushes
    const brush = (x, y, a, n) => { for (let i = 0; i < n; i++) { const b = a + (r() - .5) * 2.5, L = 58 + r() * 50, o = r() * 46, px = x + Math.sin(a) * o, py = y - Math.cos(a) * o; g.strokeStyle = tone(110); g.lineWidth = 2.3; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.sin(b) * L * .5, py - Math.cos(b) * L * .55, px + Math.sin(b) * L, py - Math.cos(b) * L + 7); g.stroke(); } };
    twig(256, 512, 256, 130, 9); for (const [x, y, a] of [[256, 150, 0], [168, 205, -.6], [344, 205, .6], [120, 315, -.9], [392, 315, .9], [205, 285, -.4], [307, 285, .4], [175, 405, -1.1], [337, 405, 1.1], [256, 260, 0], [256, 360, .1]]) { twig(256, Math.min(500, y + 85), x, y, 4); brush(x, y, a, 92); }
  } else if (type === 10) { // spruce: a flat, dense fan of short needles
    twig(256, 512, 256, 34, 8); const row = (x, y, u, v) => { twig(x, y, u, v, 3.5); const L = Math.hypot(u - x, v - y), a = Math.atan2(u - x, -(v - y)); for (let i = 0; i < L; i += 2.6) { const px = x + (u - x) * i / L, py = y + (v - y) * i / L; for (const s of [-1, 1]) { const b = a + s * (.72 + r() * .35), n = 17 + r() * 9; g.strokeStyle = tone(105); g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(b) * n, py - Math.cos(b) * n); g.stroke(); } } };
    row(256, 512, 256, 34); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 480 - i * 47, R = (212 - i * 19) * (.85 + r() * .25); row(256, y, 256 + s * R, y - R * .62); if (i < 6) row(256 + s * R * .45, y - R * .28, 256 + s * R * .78, y - R * .08 - 10); }
  } else { // reeds: stems, long blades and brown plumes
    for (let i = 0; i < 26; i++) { const x = 60 + r() * 392, top = 40 + r() * 190, lean = (r() - .5) * 90; g.strokeStyle = tone(135); g.lineWidth = 3.5 + r() * 2.5; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x, 300, x + lean, top); g.stroke();
      for (let j = 0; j < 4; j++) { const y = 440 - j * 75 - r() * 40, s = r() < .5 ? -1 : 1, q = x + lean * ((512 - y) / 480) ** 2; blade([[q, y], [q + s * 28, y - 62], [q + s * (62 + r() * 35), y - 46 - r() * 45], [q + s * 24, y - 44], [q + s * 2, y + 9]], tone(130)); }
      if (r() < .6) { g.fillStyle = `rgb(${150 + r() * 40 | 0},${112 + r() * 30 | 0},${88 + r() * 20 | 0})`; g.beginPath(); g.ellipse(x + lean, top + 12, 7 + r() * 5, 34 + r() * 14, lean * .004, 0, 7); g.fill(); } }
  }
  g.restore();
}
function leafAtlas() { // straight-alpha pixels whose empty parts carry the leaf colour, so distant mip levels keep clean edges
  const S = [128, 256, 512, 512][quality.treeQ], c = cv(S * 4, S * 3), g = c.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < 12; i++) { g.save(); g.translate((i % 4) * S, Math.floor(i / 4) * S); g.beginPath(); g.rect(3, 3, S - 6, S - 3); g.clip(); drawSpray(g, S, i, 511 + i * 37); g.restore(); }
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 24) { d[i] = 172; d[i + 1] = 182; d[i + 2] = 142; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), c.width, c.height, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, quality.filtering); t.needsUpdate = true; return t;
}
const BARKAVG = [[.115, .088, .064], [.15, .125, .098], [.46, .45, .42], [.235, .145, .092], [.20, .19, .15], [.24, .235, .225]];
function plates(u, v, nx, ny) { // distance to the nearest crack between tall, irregular, seamless bark plates
  const x = u * nx, y = v * ny, ix = Math.floor(x), iy = Math.floor(y); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = ((ix + i) % nx + nx) % nx, cy = ((iy + j) % ny + ny) % ny, d = Math.hypot(ix + i + .15 + .7 * ih(cx, cy, 621) - x, iy + j + .15 + .7 * ih(cx, cy, 622) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
function barkLayers() { // rgb = colour, a = height: oak furrows, smooth ridged, birch, pine plates, poplar, granite
  const S = quality.treeQ < 2 ? 128 : SCAN.pic.bark ? 512 : 256, N = 6, out = new Uint8Array(S * S * 4 * N), srgb = v => Math.round(255 * Math.pow(clamp(v, 0, 1), 1 / 2.2));
  for (let l = SCAN.pic.bark ? 2 : 0; l < N; l++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, o = (l * S * S + y * S + x) * 4; let h, m = 1, c = BARKAVG[l], moss = 0;
    if (l === 0) { const w = fbm(u * 4, v * 4, 4, 3, 5) * .9; h = Math.pow(Math.abs(Math.sin((u * 7 + w) * Math.PI)), .55) * (.62 + .5 * fbm(u * 10, v * 6, 10, 3, 8)); m = .42 + .95 * h; moss = clamp(fbm(u * 5, v * 3, 5, 3, 91) * 2.4 - 1.25, 0, .55); }
    else if (l === 1) { h = .55 + .55 * (fbm(u * 16, v * 3, 16, 3, 15) - .5) + .3 * (fbm(u * 6, v * 6, 6, 4, 19) - .5); m = .55 + .8 * h; moss = clamp(fbm(u * 4, v * 4, 4, 3, 93) * 2.2 - 1.25, 0, .4); }
    else if (l === 2) { const dash = vnoise(u * 5, v * 26, 130, 31) > .73 && vnoise(u * 9, v * 26, 234, 37) > .42, scar = Math.pow(vnoise(u * 3, v * 4, 12, 47), 6) * 2.6; h = dash ? .35 : .7; m = clamp((dash ? .22 : 1.02) + .18 * (fbm(u * 9, v * 9, 9, 3, 44) - .5) - scar, .08, 1.15); }
    else if (l === 3) { const e = plates(u + .035 * (fbm(u * 6, v * 6, 6, 3, 61) - .5), v + .05 * (fbm(u * 6, v * 6, 6, 3, 67) - .5), 16, 9), f = fbm(u * 24, v * 12, 24, 3, 64), e2 = plates(u, v, 31, 22); h = clamp(e * 2.1, 0, 1) * (.62 + .3 * f + .26 * clamp(e2 * 3, 0, 1)); m = .52 + .72 * h + .5 * (f - .5); }
    else if (l === 4) { h = .62 + .4 * (fbm(u * 8, v * 5, 40, 4, 71) - .5); const lent = vnoise(u * 11, v * 13, 143, 73) > .82; if (lent) h -= .3; m = .5 + .85 * h; }
    else { h = fbm(u * 6, v * 6, 6, 5, 81); m = .55 + .75 * h + .35 * (vnoise(u * 60, v * 60, 60, 83) - .5); moss = clamp(fbm(u * 3, v * 3, 3, 3, 97) * 2.6 - 1.45, 0, .5); }
    out[o] = srgb(c[0] * m * (1 - moss) + .10 * moss); out[o + 1] = srgb(c[1] * m * (1 - moss) + .15 * moss); out[o + 2] = srgb(c[2] * m * (1 - moss) + .035 * moss); out[o + 3] = 255 * clamp(h, 0, 1);
  }
  for (const l of [0, 1]) scanLayer('bark', S, out, l * S * S * 4, BARKAVG[l].map(v => v * 1.1), .12);
  const t = new THREE.DataArrayTexture(out, S, S, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, quality.filtering); t.needsUpdate = true; return t;
}

// ---- growing the geometry ----
// aV: sway phase, sway weight, leaf flutter, then for leaves the drop order (0..1, evergreen 2) and for wood the bark layer
class Grown { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.v = []; this.i = []; }
  vert(p, n, u, v, c, a) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.v.push(a[0], a[1], a[2], a[3]); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(this.v, 4)); g.setIndex(this.i); return g; } }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function limb(G0, pts, rad, seg, layer, phase, w0, w1, tint, flare = 0) {
  const ref = V3(0, 0, 0), t = V3(0, 0, 0), a = V3(0, 0, 0), b = V3(0, 0, 0), n = V3(0, 0, 0); let len = 0, prev = -1;
  for (let k = 0; k < pts.length; k++) {
    t.copy(pts[Math.min(k + 1, pts.length - 1)]).sub(pts[Math.max(0, k - 1)]).normalize(); ref.set(Math.abs(t.y) > .9 ? 1 : 0, Math.abs(t.y) > .9 ? 0 : 1, 0); a.crossVectors(ref, t).normalize(); b.crossVectors(t, a);
    if (k) len += pts[k].distanceTo(pts[k - 1]); const w = w0 + (w1 - w0) * k / (pts.length - 1), col = tint(pts[k].y), row = G0.p.length / 3;
    for (let s = 0; s <= seg; s++) { const q = s / seg * 6.2832, R = rad[k] * (1 + (flare && k < 2 ? flare * (k ? .25 : 1) * (.55 + .45 * Math.cos(q * 5 + phase)) : 0)); n.copy(a).multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); G0.vert(pts[k].clone().addScaledVector(n, R), n, s / seg * Math.max(1, Math.round(rad[0] * 60)), len * 9, col, [phase, w, 0, layer]); }
    if (k) for (let s = 0; s < seg; s++) G0.i.push(prev + s, prev + s + 1, row + s, prev + s + 1, row + s + 1, row + s); prev = row;
  }
}
function leafCard(L, S, r, pos, dir, size, phase, weight, mid, crownR) {
  const up = dir.clone().normalize(), side = V3(r() - .5, r() * .5 - .1, r() - .5).cross(up).normalize(), cell = S.leaf, cu = cell % 4, cw = Math.floor(cell / 4), out = V3(0, 0, 0);
  if (S.flat) { side.crossVectors(V3(0, 1, 0), up).normalize(); side.addScaledVector(V3(0, 1, 0), (r() - .5) * 1.7).normalize(); }
  const face = V3(0, 0, 0).crossVectors(side, up).normalize(), id = L.p.length / 3, flip = r() < .5 ? 1 : 0, hang = S.hang ?? S.droop ?? 0, drop = S.ever ? 2 : r(), jit = .86 + r() * .28;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const v = j / 2, x = (i - .5) * size, y = (v - .12) * size, p = pos.clone().addScaledVector(side, x).addScaledVector(up, y).addScaledVector(face, (v - .5) ** 2 * size * -.22); p.y -= hang * v * v * size * .35;
    out.copy(p).sub(mid); const rad = Math.min(1, Math.hypot(out.x, out.z) / crownR), hi = clamp((p.y - mid.y) / .5 + .5, 0, 1); out.y += S.flat ? .6 : .32; out.normalize().multiplyScalar(.8).addScaledVector(face, face.dot(out) < 0 ? -.35 : .35).normalize();
    const shade = (.52 + .36 * rad * rad + .28 * hi) * jit, dry = r() < .02 ? 1.5 : 1;
    L.vert(p, out, (cu + .012 + .976 * (flip ? 1 - i : i)) / 4, (cw + .995 - .985 * v) / 3, [S.col[0] * shade * dry, S.col[1] * shade, S.col[2] * shade], [phase, weight, .25 + v * .75, drop]); }
  L.i.push(id, id + 1, id + 2, id + 1, id + 3, id + 2, id + 2, id + 3, id + 4, id + 3, id + 5, id + 4);
}
function growPlant(name, variant, lod) {
  const S = SPECIES[name], r = rng(KI[name] * 971 + variant * 131 + 7), W = new Grown(), L = new Grown(), q = quality.treeQ, bk = S.bark, up = V3(0, 1, 0);
  if (S.custom === 'rock') { const g = new THREE.IcosahedronGeometry(.62, lod ? 1 : 2), P = g.attributes.position, m = new Map(); g.computeVertexNormals();
    for (let i = 0; i < P.count; i++) { const p = V3(P.getX(i), P.getY(i), P.getZ(i)), k = 1 + .5 * (Math.sin(p.x * 5 + variant * 3) * Math.cos(p.z * 6 + 1) * .5 + Math.sin(p.y * 7 + variant) * .22), n = p.clone().normalize(); p.multiplyScalar(k); p.y = p.y * .62 + .16; const c = 1.05 - .35 * clamp(.2 - p.y, 0, .5); W.i.push(W.vert(p, n, p.x * 1.6 + p.y, p.z * 1.6 + p.y, [c, c, c], [0, 0, 0, bk])); } return [W.geo(), null]; }
  if (S.custom === 'log') { const pts = []; for (let i = 0; i < 6; i++) pts.push(V3(-.5 + i * .2, .035 + .02 * Math.sin(i * 2 + variant), .05 * Math.sin(i * 1.3 + variant * 2))); const tint = () => [.8, .78, .74]; limb(W, pts, pts.map((_, i) => .035 * (1 - i * .15)), 7, bk, 0, 0, 0, tint);
    if (lod < 2) for (const [i, s] of [[2, 1], [3, -1], [4, 1]]) limb(W, [pts[i], pts[i].clone().add(V3(.11, .09, s * .1)), pts[i].clone().add(V3(.2, .11, s * .19))], [.013, .008, .002], 5, bk, 0, 0, 0, tint); return [W.geo(), null]; }
  if (S.custom === 'reed') { const n = [9, 6, 4][lod], mid = V3(0, .1, 0); for (let i = 0; i < n; i++) { const a = i * 2.4 + variant, R = .34 * Math.sqrt((i + .5) / n); const id = L.p.length / 3; leafCard(L, { ...S, droop: 0 }, r, V3(Math.cos(a) * R, .08, Math.sin(a) * R), V3((r() - .5) * .16, 1, (r() - .5) * .16), .92, a, .6, mid, .5); for (let k = id; k < L.p.length / 3; k++) { const v = Math.floor((k - id) / 2) / 2; for (let j = 0; j < 3; j++) L.c[k * 3 + j] = S.col[j] * (.45 + .6 * v); } } return [null, L.geo()]; }
  const seg = [[8, 5, 4], [6, 4, 3], [4, 3, 3]][lod], moss = y => clamp(1 - y * 9, 0, 1);
  const tint = y => name === 'pine' ? (y > .4 ? [1.75, 1.2, .8] : [1 - .25 * moss(y), 1, 1]) : name === 'birch' ? [1 - .65 * moss(y * .8), 1 - .65 * moss(y * .8), 1 - .7 * moss(y * .8)] : [1 - .3 * moss(y), 1 + .12 * moss(y), 1 - .3 * moss(y)];
  const lead = [], lr = [], bend = .018 + r() * .02, ph = r() * 6, n0 = lod ? 6 : 10; // the trunk, slightly crooked
  if (name !== 'bush') { for (let i = 0; i <= n0; i++) { const t = i / n0, y = i ? S.lead * t : -.02; lead.push(V3(bend * Math.sin(t * 4 + ph) * t, i === 1 && !lod ? .03 : y, bend * Math.cos(t * 3.4 + ph) * t)); lr.push(S.r * Math.pow(1 - t * .93, .82)); } limb(W, lead, lr, seg[0], bk, ph, 0, .25, tint, .75); }
  const onTrunk = y => { if (!lead.length) return V3(0, y, 0); const f = clamp(y / S.lead, 0, 1) * n0, i = Math.min(n0 - 1, f | 0); return lead[i].clone().lerp(lead[i + 1], f - i); };
  const mid = V3(0, S.base + (1 - S.base) * .42, 0), lop = r() * 6.28, cards = [], dead = variant ? 3 : -1;
  for (let j = 0; j < S.nb; j++) {
    const t = (j + .5) / S.nb, y = S.base + (S.lead - S.base) * Math.pow(t, .92), az = j * 2.39996 + (r() - .5) * .7, el = S.ang[0] + (S.ang[1] - S.ang[0]) * t + (r() - .5) * .22, len = S.wid * S.prof(t) * (.84 + r() * .3) * (1 + .16 * Math.cos(az - lop)), phase = j * 1.7, from = onTrunk(y);
    const dir = V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), pts = [], rad = [], K = lod ? 3 : 5, r1 = Math.max(.0016, S.r * (.46 - .25 * t));
    for (let i = 0; i <= K; i++) { const s = i / K, p = from.clone().addScaledVector(dir, len * s); p.y += S.up * len * s * s * 1.6; p.x += (r() - .5) * len * .07 * s; p.z += (r() - .5) * len * .07 * s; if (S.box) { p.x = clamp(p.x, -S.box[0] * .9, S.box[0] * .9); p.z = clamp(p.z, -S.box[1] * .85, S.box[1] * .85); p.y = Math.min(p.y, .96); } pts.push(p); rad.push(r1 * (1 - s * .82)); }
    if (lod < 2 || j % 2 === 0) limb(W, pts, rad, seg[1], bk, phase, .05, .55, tint); const at = s => { const f = s * K, i = Math.min(K - 1, f | 0); return pts[i].clone().lerp(pts[i + 1], f - i); };
    if (j === dead) continue; // one bare, dead limb on every second tree
    for (let k = 0; k < S.ns; k++) { const s = .34 + .66 * (k + .6) / S.ns, a2 = az + (k % 2 ? 1 : -1) * (.55 + r() * .5), e2 = el * .55 + (r() - .3) * .7, l2 = len * (.52 - .22 * s) * (.8 + r() * .5), o = at(Math.min(1, s)), d2 = V3(Math.cos(a2) * Math.cos(e2), Math.sin(e2) - (S.droop || 0) * .45, Math.sin(a2) * Math.cos(e2)).normalize(), e = o.clone().addScaledVector(d2, l2);
      if (!lod) limb(W, [o, o.clone().lerp(e, .5).add(V3(0, l2 * .06, 0)), e], [r1 * .38, r1 * .22, r1 * .06], seg[2], bk, phase, .4, .85, tint);
      for (const f of S.flat ? [.25, .7, 1] : [.3, .62, 1]) { const dd = d2.clone().addScaledVector(up, S.flat ? -.1 : .25 - (S.droop || 0) * 1.1).add(V3((r() - .5) * .9, (r() - .5) * .5, (r() - .5) * .9)); cards.push([o.clone().lerp(e, f), S.flat ? d2 : dd, phase + k, .45 + .4 * f]); } }
    cards.push([at(1), dir.clone().add(V3(0, .3 - (S.droop || 0) * .8, 0)), phase, .8], [at(.7), dir.clone().add(V3(0, .5, 0)), phase, .6]);
  }
  if (S.stubs && lod < 2) for (let i = 0; i < S.stubs; i++) { const y = .3 + i * .055, a = i * 2.2 + variant, o = onTrunk(y); limb(W, [o, o.clone().add(V3(Math.cos(a) * .035, .004, Math.sin(a) * .035))], [.0028, .001], 3, bk, 0, 0, 0, tint); }
  if (name !== 'bush') for (let i = 0; i < (S.flat ? 7 : 12); i++) { const a = i * 2.4, R = S.flat ? .012 : S.wid * .30 * Math.sqrt(i / 12), y = S.lead - (S.flat ? i * .012 : .06) + (S.flat ? 0 : (1 - S.lead) * (.75 - i / 20)); cards.push([onTrunk(S.lead).setY(y).add(V3(Math.cos(a) * R, 0, Math.sin(a) * R)), V3(Math.cos(a) * .55, S.flat ? 1.5 : .9, Math.sin(a) * .55), i, .75]); }
  if (!lod && q > 0 && name !== 'bush') for (let i = 0; i < 5; i++) { const a = i * 1.257 + ph; limb(W, [V3(Math.cos(a) * S.r * .7, .012, Math.sin(a) * S.r * .7), V3(Math.cos(a) * S.r * 2, .004, Math.sin(a) * S.r * 2), V3(Math.cos(a + .2) * S.r * 3.4, -.006, Math.sin(a + .2) * S.r * 3.4)], [S.r * .42, S.r * .25, S.r * .08], 5, bk, 0, 0, 0, tint); } // exposed roots
  if (S.box) { cards.length = 0; for (let i = 0; i < 470; i++) { const f = r(), a = (r() * 2 - 1), y = S.base + .02 + (.97 - S.base) * Math.pow(r(), .9), c = V3(a, y, r() * 2 - 1), k = .78 + .22 * Math.sqrt(r()), taper = 1 - .3 * Math.pow(clamp((S.base + .12 - y) / .12, 0, 1), 2) - .1 * Math.pow(clamp((y - .9) / .1, 0, 1), 2); if (f < .5) c.z = Math.sign(c.z) * k; else if (f < .72) c.x = Math.sign(c.x) * k; else if (f < .86) c.y = .9 + .07 * r(); c.x *= S.box[0] * taper; c.z *= S.box[1] * taper; cards.push([c, V3(c.x * 1.4 + (r() - .5) * .5, .55 + (r() - .5) * .6, c.z * 4 + (r() - .5) * .5), r() * 6, .4 + .3 * r()]); } } // clipped like a wall
  const step = [1, 2, 5][lod], grow = [1.3, 1.62, 2.25][lod] * (q ? 1 : 1.15); // fewer, larger sprays with distance
  for (let i = 0; i < cards.length; i += step) { const [p, d, ph2, w] = cards[i]; if (lod === 2) p.lerp(mid, .06); leafCard(L, S, r, p, d, S.card * grow * (.82 + r() * .4), ph2, w, mid, S.wid); }
  return [W.geo(), L.geo()];
}

// ---- shaders: placement, wind, cross-fading levels, leaf light. GLSL for WebGL, the same steps in TSL for WebGPU ----
const VEG = { pools: new Map(), group: new THREE.Group(), lists: new Map(), dirty: true, imp: null, stats: { total: 0, visible: 0, lod: [0, 0, 0, 0], tris: 0, draws: 0, ms: 0 }, rows: null, forever: [] };
const lodK = [.55, .8, 1, 1.35][quality.treeQ], LODS = [0, 30 * lodK, 80 * lodK, 180 * lodK, quality.treeDist], WQ = quality.wind;
const bandOf = l => [l ? LODS[l] * .92 : -2, l ? LODS[l] * 1.06 : -1, LODS[l + 1] * .92, LODS[l + 1] * 1.06];
const vegVertGLSL = `attribute vec4 aV,iA,iB;varying vec4 vV;varying vec3 vI;uniform vec3 uEye;${windGLSL}
void vegPlace(vec3 p,vec3 n,out vec3 P,out vec3 N){
  float c=cos(iB.y),s=sin(iB.y),h=iA.w;vec3 q=vec3(p.x*iB.x,p.y,p.z*iB.x)*h;
  q=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c);N=normalize(vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c));
  float g=windGust(iA.xz),k=uWind.z*iB.w,y=clamp(p.y,0.,1.2);
  q.xz+=uWind.xy*k*y*y*(h*.012+.10)*(g*1.25+.30*sin(uTime*(2.1-.045*min(h,24.))+iB.z*20.));
  ${WQ > 0 ? 'float b=aV.y*k*(.03+h*.0075)*(.35+g);q+=vec3(uWind.x,.55,uWind.y)*b*sin(uTime*2.4+aV.x+iB.z*9.);' : ''}
  ${WQ > 1 ? 'q+=N*aV.z*uWind.z*.055*(.25+g)*sin(uTime*7.3+aV.x*5.+dot(p,vec3(31.,17.,23.)))*step(.001,aV.z);' : ''}
  P=iA.xyz+q;
}`;
const IGN = 'fract(52.9829189*fract(dot(gl_FragCoord.xy+uSpin,vec2(.06711056,.00583715))))';
const vegFragGLSL = (l, wood) => { const b = bandOf(l).map(v => v.toFixed(2)); return `varying vec4 vV;varying vec3 vI;uniform vec4 uSeason;uniform float uSpin;${wood ? 'uniform mediump sampler2DArray uBark;' : 'uniform sampler2D uLeaf;'}
float vegKeep(){float ign=${IGN},a=smoothstep(${b[0]},${b[1]},vI.x),o=smoothstep(${b[2]},${b[3]},vI.x);return step(ign,a)*step(o,ign+.0005);}
vec3 vegSeason(vec3 c,float drop,float tint){float l=dot(c,vec3(.4,.8,.2));vec3 a=mix(vec3(1.9,1.15,.18),vec3(1.7,.55,.12),fract(tint*7.3+drop*.35))*l;return drop<1.5?mix(c,a,uSeason.x*smoothstep(0.,.5,uSeason.x*1.15-fract(tint*3.1+drop*.25)*.55)):c;}`; };
const LEAFGAIN = [0, .55, 1, 1.25][quality.leafTrans];
function vegPatch(m, l, wood, tex0) { // MeshStandardMaterial and its depth twin
  const T1 = tex0.image, depth = m.isMeshDepthMaterial;
  m.onBeforeCompile = sh => { windUniforms(sh); sh.uniforms.uEye = EU.eye; sh.uniforms.uSpin = EU.spin; sh.uniforms.uSeason = EU.season; sh.uniforms[wood ? 'uBark' : 'uLeaf'] = { value: tex0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + (depth ? 'varying vec2 vUv2;' : 'varying vec2 vUv2;') + vegVertGLSL);
    const place = 'vec3 vP,vN;vegPlace(position,normal,vP,vN);vV=aV;vUv2=uv;vI=vec3(distance(uEye,iA.xyz),iB.z,0.);';
    sh.vertexShader = depth ? sh.vertexShader.replace('#include <begin_vertex>', place + 'vec3 transformed=vP;') : sh.vertexShader.replace('#include <beginnormal_vertex>', place + 'vec3 objectNormal=vN;').replace('#include <begin_vertex>', 'vec3 transformed=vP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv2;' + vegFragGLSL(l, wood));
    const leaf = `vec4 tx=texture2D(uLeaf,vUv2);{vec2 dx=dFdx(vUv2)*${T1.width}.,dy=dFdy(vUv2)*${T1.width}.;tx.a*=1.+.2*max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));}if(vV.w<1.5&&vV.w>uSeason.y)discard;`;
    if (depth) { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', wood ? '' : leaf + 'if(tx.a<.45)discard;'); return; }
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', (l === 0 ? `if(vI.x>${bandOf(0)[2].toFixed(1)}&&vegKeep()<.5)discard;` : 'if(vegKeep()<.5)discard;') + (wood ? 'vec4 bk=texture(uBark,vec3(vUv2,vV.w));diffuseColor.rgb=bk.rgb*(.82+.36*vI.y);' : leaf + 'diffuseColor.rgb=tx.rgb*(1.02+.62*vI.y);diffuseColor.a=tx.a;'))
      .replace('#include <color_fragment>', wood ? '#include <color_fragment>' : '#include <color_fragment>\ndiffuseColor.rgb=vegSeason(diffuseColor.rgb,vV.w,vI.y);');
    if (wood) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', l > 1 ? '' : `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);normal=normalize(abs(det)*normal-sign(det)*.022*(dFdx(bk.a)*r1+dFdy(bk.a)*r2));}`);
    else sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=gl_FrontFacing?1.:-1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + (LEAFGAIN ? `#if NUM_DIR_LIGHTS>0
      {vec3 vd=normalize(vViewPosition);float bk=pow(max(dot(-directLight.direction,vd),0.),3.)*.9+.22*max(0.,-dot(normal,directLight.direction))+.10;reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.15,1.25,.55)*bk*${(LEAFGAIN * .42).toFixed(3)};}
      #endif` : '')); };
  m.customProgramCacheKey = () => `veg${wood ? 'w' : 'l'}${l}${depth ? 'd' : ''}`;
}
const wgVegPlace = () => { // returns world position and normal nodes
  const T = TX, aV = T.attribute('aV', 'vec4'), iA = T.attribute('iA', 'vec4'), iB = T.attribute('iB', 'vec4'), p = T.attribute('position', 'vec3'), n = T.attribute('normal', 'vec3'), W = EU.wind, t = EU.time;
  const c = T.cos(iB.y), s = T.sin(iB.y), h = iA.w, rot = v => T.vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s)));
  const N = T.normalize(rot(n)), g = wgGust(iA.xz), k = W.z.mul(iB.w), y = T.clamp(p.y, 0, 1.2);
  let q = rot(T.vec3(p.x.mul(iB.x), p.y, p.z.mul(iB.x)).mul(h));
  const sway = k.mul(y).mul(y).mul(h.mul(.012).add(.10)).mul(g.mul(1.25).add(T.sin(t.mul(T.float(2.1).sub(T.min(h, 24).mul(.045))).add(iB.z.mul(20))).mul(.3)));
  q = q.add(T.vec3(W.x.mul(sway), 0, W.y.mul(sway)));
  if (WQ > 0) q = q.add(T.vec3(W.x, .55, W.y).mul(aV.y.mul(k).mul(h.mul(.0075).add(.03)).mul(g.add(.35)).mul(T.sin(t.mul(2.4).add(aV.x).add(iB.z.mul(9))))));
  if (WQ > 1) q = q.add(N.mul(aV.z.mul(W.z).mul(.055).mul(g.add(.25)).mul(T.sin(t.mul(7.3).add(aV.x.mul(5)).add(T.dot(p, T.vec3(31, 17, 23)))))));
  return { P: iA.xyz.add(q), N, aV: T.varying(aV), dist: T.varying(EU.eye.distance(iA.xyz)), tint: T.varying(iB.z), rnd: T.varying(iA.xyz) };
};
const wgIgn = () => TX.fract(TX.fract(TX.dot(TX.screenCoordinate.xy.add(EU.spin), TX.vec2(.06711056, .00583715))).mul(52.9829189));
const wgBand = (d, l) => { const T = TX, b = bandOf(l), ign = wgIgn(); return T.step(ign, l ? T.smoothstep(b[0], b[1], d) : T.float(1)).mul(T.step(T.smoothstep(b[2], b[3], d), ign.add(.0005))); };
const wgSeason = (c, drop, tint) => { const T = TX, S = EU.season, l = T.dot(c, T.vec3(.4, .8, .2)), a = T.mix(T.vec3(1.9, 1.15, .18), T.vec3(1.7, .55, .12), T.fract(tint.mul(7.3).add(drop.mul(.35)))).mul(l);
  return T.select(drop.lessThan(1.5), T.mix(c, a, S.x.mul(T.smoothstep(0, .5, S.x.mul(1.15).sub(T.fract(tint.mul(3.1).add(drop.mul(.25))).mul(.55))))), c); };
function wgVeg(l, wood, tex0) {
  const T = TX, K = wgVegPlace(), m = wood ? new T.MeshStandardNodeMaterial({ roughness: .95, metalness: 0 }) : LEAFGAIN ? new T.MeshSSSNodeMaterial({ roughness: .62, metalness: 0, side: T.DoubleSide }) : new T.MeshStandardNodeMaterial({ roughness: .62, metalness: 0, side: T.DoubleSide });
  m.positionNode = K.P; const vN = T.varying(T.cameraViewMatrix.mul(T.vec4(K.N, 0)).xyz), uv = T.uv(), vc = T.attribute('color', 'vec3'), keep = wgBand(K.dist, l);
  if (wood) {
    const bk = T.texture(tex0, uv).depth(T.int(K.aV.w.add(.5))); m.colorNode = T.Fn(() => { T.If(keep.lessThan(.5), () => { T.Discard(); }); return T.vec4(bk.rgb.mul(vc).mul(K.tint.mul(.36).add(.82)), 1); })();
    const N = T.normalize(vN); m.normalNode = l > 1 ? N : T.Fn(() => { const pv = T.positionView, sx = T.dFdx(pv), sy = T.dFdy(pv), n = N.toVar(), r1 = T.cross(sy, n), r2 = T.cross(n, sx), det = T.dot(sx, r1); return T.normalize(T.abs(det).mul(n).sub(T.sign(det).mul(.022).mul(T.dFdx(bk.a).mul(r1).add(T.dFdy(bk.a).mul(r2))))); })();
  } else {
    const tx = T.texture(tex0, uv), W = tex0.image.width, dx = T.dFdx(uv).mul(W), dy = T.dFdy(uv).mul(W), mip = T.max(0, T.log2(T.max(T.max(T.dot(dx, dx), T.dot(dy, dy)), 1e-6)).mul(.5));
    const on = T.select(K.aV.w.lessThan(1.5).and(K.aV.w.greaterThan(EU.season.y)), T.float(0), T.float(1)), raw = tx.a.mul(mip.mul(.2).add(1)), a = quality.aa ? T.clamp(raw.sub(.45).div(T.max(T.fwidth(raw), .0001)).add(.5), 0, 1) : raw;
    const col = wgSeason(tx.rgb.mul(vc).mul(K.tint.mul(.62).add(1.02)), K.aV.w, K.tint); m.colorNode = T.vec4(col, a.mul(on).mul(keep)); m.alphaTest = quality.aa ? .03 : .45; m.alphaToCoverage = !!quality.aa;
    m.normalNode = T.normalize(vN); if (LEAFGAIN) { m.thicknessColorNode = col.mul(T.vec3(1.15, 1.25, .55)); m.thicknessDistortionNode = T.float(.25); m.thicknessAmbientNode = T.float(.16); m.thicknessAttenuationNode = T.float(LEAFGAIN * .42); m.thicknessPowerNode = T.float(3); m.thicknessScaleNode = T.float(.9); m.specularIntensity = .5; }
    m.mrtNode = T.mrt({ plants: T.vec4(1) });
  }
  return m;
}
function vegMaterial(l, wood) { return mat(`veg${l}${wood}`, () => { const t0 = wood ? VEG.bark : VEG.leaf; if (WEBGPU) { const g = wgVeg(l, wood, t0); g.customProgramCacheKey = () => `veg${wood ? 'w' : 'l'}${l}`; return g; }
  const m = new THREE.MeshStandardMaterial({ roughness: wood ? .95 : .62, metalness: 0, vertexColors: true, side: wood ? THREE.FrontSide : THREE.DoubleSide, alphaTest: wood ? 0 : .45, alphaToCoverage: !wood && !!quality.aa }); vegPatch(m, l, wood, t0);
  m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); vegPatch(m.userData.depth, l, wood, t0); return m; }); }

// ---- distant pictures: 8 headings x 3 elevations of every plant, baked from the level-1 geometry ----
const IMPE = [0, .55, 1.15];
function bakeImpostors() {
  const cell = [64, 96, 128, 160][quality.treeQ], rows = KIND.length * VARIANTS, sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 24, 0, -rows, .1, 20), M = new THREE.Matrix4(), Q = new THREE.Matrix4(), O = V3(0, 0, 0), kill = [], S0 = EU.season.value; cam.position.z = 10;
  const lm = new THREE.MeshBasicMaterial({ map: VEG.leaf, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, fog: false, toneMapped: false }), wm = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }); lm.color.setScalar(2.4); wm.color.setScalar(2.4); kill.push(lm, wm);
  VEG.rows ||= [];
  const prep = (geo, wood) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, geo.attributes[k]); const c = geo.attributes.color.array.slice(), v = geo.attributes.aV.array; let ix = geo.index.array;
    for (let i = 0; i < c.length / 3; i++) for (let j = 0; j < 3; j++) { if (wood) c[i * 3 + j] *= BARKAVG[v[i * 4 + 3] | 0][j]; else if (v[i * 4 + 3] < 1.5 && S0.x > .4) { const l = c[i * 3] * .4 + c[i * 3 + 1] * .8 + c[i * 3 + 2] * .2; c[i * 3 + j] += (l * [1.8, .95, .16][j] - c[i * 3 + j]) * S0.x * .8; } }
    if (!wood) ix = ix.filter((_, i) => { const d = v[geo.index.array[i] * 4 + 3]; return d > 1.5 || d <= S0.y; }); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(Array.from(ix)); kill.push(g); return g; };
  KIND.forEach((name, ki) => { for (let v = 0; v < VARIANTS; v++) { const row = ki * VARIANTS + v, S = SPECIES[name], parts = S.group ? S.group.map((n, i) => { const a = i * 2.51 + v, R = .52 * Math.sqrt(i / S.group.length); return [n, (v + i) % VARIANTS, Math.cos(a) * R, Math.sin(a) * R, .82 + .18 * ((i * 7 + v * 3) % 5) / 4]; }) : [[name, v, 0, 0, 1]];
      let ext = 1.04; for (const [n, vv, x, z, k] of parts) for (const g of vegGeo(n, vv, S.group ? 2 : 1)) if (g) { g.computeBoundingBox(); const b = g.boundingBox; ext = Math.max(ext, 2.04 * (Math.max(Math.abs(b.min.x), b.max.x, Math.abs(b.min.z), b.max.z) * k + Math.hypot(x, z)), 2.04 * Math.abs(b.max.y - .5)); }
      VEG.rows[row] = ext; if (S.custom === 'rock' || S.custom === 'log') continue;
      for (const [n, vv, x, z, k] of parts) vegGeo(n, vv, S.group ? 2 : 1).forEach((g, w) => { if (!g || !g.index) return; const im = new THREE.InstancedMesh(prep(g, !w), w ? lm : wm, 24); im.frustumCulled = false;
        for (let c = 0; c < 24; c++) { M.makeTranslation(c + .5, -row - .5, 0).multiply(Q.makeScale(1 / ext, 1 / ext, 1 / ext)).multiply(Q.makeRotationX(IMPE[c >> 3])).multiply(Q.makeRotationY(-(c & 7) * Math.PI / 4)).multiply(Q.makeTranslation(x, -.5, z)).multiply(Q.makeScale(k, k, k)); im.setMatrixAt(c, M); } sc.add(im); kill.push(im); }); } });
  if (!VEG.imp) { VEG.imp = new (WEBGPU ? THREE.RenderTarget : THREE.WebGLRenderTarget)(24 * cell, rows * cell, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: 0 }); }
  const col = new THREE.Color(), al = renderer.getClearAlpha(), tm = renderer.toneMapping, rt = renderer.getRenderTarget(), sm = renderer.shadowMap.enabled; renderer.getClearColor(col); renderer.setClearColor(0x000000, 0); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(VEG.imp); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(rt); renderer.setClearColor(col, al); renderer.toneMapping = tm; renderer.shadowMap.enabled = sm; for (const k of kill) k.dispose();
}
function impostorPool() {
  const rows = KIND.length * VARIANTS, base = new THREE.PlaneGeometry(1, 1), T2 = VEG.imp.texture; let m;
  if (WEBGPU) {
    const T = TX, iA = T.attribute('iA', 'vec4'), iB = T.attribute('iB', 'vec4'), p = T.attribute('position', 'vec3'), V = T.normalize(EU.eye.sub(iA.xyz)), R = T.normalize(T.vec3(V.z, 1e-5, V.x.negate())), U = T.cross(V, R);
    m = new T.MeshStandardNodeMaterial({ roughness: .9, metalness: 0, side: T.DoubleSide });
    m.positionNode = iA.xyz.add(R.mul(p.x.mul(iB.x)).add(U.mul(p.y)).mul(iA.w));
    const el = T.asin(T.clamp(V.y, -1, 1)), e = T.select(el.lessThan(.27), T.float(0), T.select(el.lessThan(.85), T.float(1), T.float(2))), az = wgModP(T.floor(T.atan(V.x, V.z).sub(iB.y).div(Math.PI / 4).add(.5)), T.float(8));
    const uv = T.varying(T.vec2(az.add(e.mul(8)).add(p.x.add(.5).mul(.98).add(.01)).div(24), iB.w.add(T.float(.5).sub(p.y).mul(.98).add(.01)).div(rows))), vN = T.varying(T.cameraViewMatrix.mul(T.vec4(R.mul(p.x.mul(1.5)).add(U.mul(p.y.mul(.9).add(.45))).add(V.mul(.75)), 0)).xyz), d = T.varying(EU.eye.distance(iA.xyz)), tint = T.varying(iB.z), sh = T.varying(p.y.mul(.35).add(.92));
    const tx = T.texture(T2, uv), raw = tx.a, a = quality.aa ? T.clamp(raw.sub(.36).div(T.max(T.fwidth(raw), .0001)).add(.5), 0, 1) : raw;
    m.colorNode = T.vec4(tx.rgb.div(T.max(raw, .08)).div(2.4).mul(tint.mul(.62).add(1.04)).mul(sh), a.mul(wgBand(d, 3))); m.normalNode = T.normalize(vN); m.alphaTest = quality.aa ? .03 : .36; m.alphaToCoverage = !!quality.aa; m.mrtNode = T.mrt({ plants: T.vec4(1) });
  } else {
    const b = bandOf(3).map(v => v.toFixed(1)); m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, side: THREE.DoubleSide, alphaTest: .36, alphaToCoverage: !!quality.aa });
    m.onBeforeCompile = sh => { sh.uniforms.uEye = EU.eye; sh.uniforms.uSpin = EU.spin; sh.uniforms.uImp = { value: T2 };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA,iB;uniform vec3 uEye;varying vec2 vUv2;varying vec3 vI;')
        .replace('#include <beginnormal_vertex>', `vec3 vd=normalize(uEye-iA.xyz),vr=normalize(vec3(vd.z,1e-5,-vd.x)),vu=cross(vd,vr);vec3 objectNormal=vr*position.x*1.5+vu*(position.y*.9+.45)+vd*.75;
          float el=asin(clamp(vd.y,-1.,1.)),e=el<.27?0.:el<.85?1.:2.,az=mod(floor((atan(vd.x,vd.z)-iB.y)/.7853982+.5),8.);
          vUv2=vec2((az+e*8.+(position.x+.5)*.98+.01)/24.,1.-(iB.w+(.5-position.y)*.98+.01)/${rows}.);vI=vec3(distance(uEye,iA.xyz),iB.z,position.y*.35+.92);`)
        .replace('#include <begin_vertex>', 'vec3 transformed=iA.xyz+(vr*position.x*iB.x+vu*position.y)*iA.w;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv2;varying vec3 vI;uniform sampler2D uImp;uniform float uSpin;')
        .replace('#include <map_fragment>', `{float ign=${IGN},ia=smoothstep(${b[0]},${b[1]},vI.x),io=smoothstep(${b[2]},${b[3]},vI.x);if(ia<ign||io>ign+.0005)discard;}vec4 tx=texture2D(uImp,vUv2);diffuseColor=vec4(tx.rgb/max(tx.a,.08)/2.4*(1.04+.62*vI.y)*vI.z,tx.a);`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
    m.customProgramCacheKey = () => 'vegimp';
  }
  return { geo: base, mat: m };
}
function vegGeo(name, v, l) { return mat(`grown${name}${v}${l}`, () => growPlant(name, v, l).map(g => { if (g) { if (!g.index.array.length) return null; g.userData.keep = true; } return g; })); }

// ---- instance pools ----
class Pool { constructor(parts, shadow) { this.parts = parts; this.shadow = shadow; this.cap = 0; this.n = 0; this.meshes = []; }
  room(n) { if (n <= this.cap) return; this.drop(); const cap = this.cap = Math.max(64, Math.ceil(n * 1.4)); this.A = new Float32Array(cap * 4); this.B = new Float32Array(cap * 4);
    this.a = new THREE.InstancedBufferAttribute(this.A, 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(this.B, 4).setUsage(THREE.DynamicDrawUsage);
    this.meshes = this.parts.map(([geo, m]) => { const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = 0; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = this.shadow; if (m.userData.depth) o.customDepthMaterial = m.userData.depth; if (this.refl) o.layers.enable(2); VEG.group.add(o); return o; }); }
  drop() { for (const o of this.meshes) { VEG.group.remove(o); const g = o.geometry; for (const k of ['position', 'normal', 'uv', 'color', 'aV']) g.deleteAttribute(k); g.setIndex(null); g.dispose(); } this.meshes = []; }
  flush() { const on = this.n > 0; for (const o of this.meshes) { o.visible = on; o.geometry.instanceCount = this.n; } if (on) for (const t of [this.a, this.b]) { t.clearUpdateRanges(); t.addUpdateRange(0, this.n * 4); t.needsUpdate = true; } } }
function vegPool(k, v, l) { const key = (k * VARIANTS + v) * 4 + l; let p = VEG.pools.get(key); if (!p) { const [w, f] = vegGeo(KIND[k], v, l), parts = []; if (w) parts.push([w, vegMaterial(l, true)]); if (f) parts.push([f, vegMaterial(l, false)]); VEG.pools.set(key, p = new Pool(parts, quality.vegShadow > (l > 1 ? 1 : 0) && LODS[l] < 95)); p.tris = parts.reduce((s, [g]) => s + g.index.count / 3, 0); } return p; }
function vegInit() { VEG.leaf = leafAtlas(); VEG.bark = barkLayers(); scene.add(VEG.group); bakeImpostors(); const I = impostorPool(); VEG.far = new Pool([[I.geo, I.mat]], false); VEG.far.tris = 2; VEG.far.refl = true; }
const _fr = new THREE.Vector3(), _need = new Map();
function vegUpdate() { // sort the plants around the camera into the pools whenever it has moved or turned enough
  if (!VEG.leaf) return; const p = camera.position, S = VEG.stats, now = performance.now(); camera.getWorldDirection(_fr); const yaw = Math.atan2(_fr.x, _fr.z);
  let turn = Math.abs(yaw - VEG.yaw) % 6.2832; if (turn > 3.1416) turn = 6.2832 - turn;
  const moved = VEG.at ? VEG.at.distanceTo(p) : 1e9; if (!(moved > 2.2 || turn > .10 || VEG.dirty && now - VEG.last > 120)) return;
  (VEG.at ||= new THREE.Vector3()).copy(p); VEG.yaw = yaw; VEG.dirty = false; VEG.last = now;
  const fx = _fr.x, fz = _fr.z, fl = Math.hypot(fx, fz), wide = Math.abs(_fr.y) > .8 || fl < .3, cosA = Math.cos(Math.min(1.5, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) / Math.max(.45, fl) + .24)), max = LODS[4] * 1.04 * (typeof viewScale === 'number' ? viewScale : 1), near2 = 135 * 135;
  for (const q of VEG.pools.values()) q.n = 0; VEG.far.n = 0; S.lod = [0, 0, 0, 0]; S.visible = 0; S.total = 0; const out = [];
  for (const [list, n, bx, bz] of VEG.lists.values()) { S.total += n; const ex = Math.max(0, Math.abs(bx - p.x) - CH / 2), ez = Math.max(0, Math.abs(bz - p.z) - CH / 2); if (ex * ex + ez * ez > max * max) continue;
    for (let i = 0, o = 0; i < n; i++, o += 8) { const dx = list[o] - p.x, dy = list[o + 1] - p.y, dz = list[o + 2] - p.z, h2 = dx * dx + dz * dz, d = Math.sqrt(h2 + dy * dy), k = list[o + 7] | 0, small = SMALLK.has(k); if (d > (small ? 230 : max)) continue;
      if (!wide && h2 > near2 && (dx * fx + dz * fz) < Math.sqrt(h2) * fl * cosA) continue; if (small && h2 > 900 && !wide && dx * fx + dz * fz < 0) continue;
      S.visible++; const v = list[o + 6] < 0 ? 1 : 0; for (let l = 0; l < 4; l++) { if (d < LODS[l] * .92 - 3 || d > LODS[l + 1] * 1.06 + 3) continue; if (KIND[k] === 'grove' || KIND[k] === 'pinery' ? l < 3 : l === 3 && !SPECIES[KIND[k]].col) continue; out.push(list, o, k, v, l); S.lod[l]++; } } }
  _need.clear(); for (let i = 0; i < out.length; i += 5) { const q = out[i + 4] === 3 ? VEG.far : vegPool(out[i + 2], out[i + 3], out[i + 4]); _need.set(q, (_need.get(q) || 0) + 1); } for (const [q, n] of _need) q.room(n);
  for (let i = 0; i < out.length; i += 5) { const list = out[i], o = out[i + 1], k = out[i + 2], v = out[i + 3], l = out[i + 4], far = l === 3, q = far ? VEG.far : vegPool(k, v, l), a = q.n++ * 4, h = list[o + 3], row = k * VARIANTS + v;
    q.A[a] = list[o]; q.A[a + 1] = list[o + 1] + (far ? h * .5 : 0); q.A[a + 2] = list[o + 2]; q.A[a + 3] = far ? h * VEG.rows[row] : h; q.B[a] = list[o + 4]; q.B[a + 1] = list[o + 5]; q.B[a + 2] = Math.abs(list[o + 6]); q.B[a + 3] = far ? row : SPECIES[KIND[k]].stiff; }
  S.tris = 0; S.draws = 0; for (const q of [...VEG.pools.values(), VEG.far]) { if (q.meshes.length) q.flush(); if (q.n) { S.draws += q.parts.length; S.tris += q.tris * q.n; } } S.ms = performance.now() - now;
}

// ---- where plants stand ----
class PlantList { constructor() { this.d = []; }
  add(x, z, name, scale = 1) { const S = SPECIES[name], ix = Math.round(x * 3), iz = Math.round(z * 3), q = ih(ix, iz, 7), hr = S.h || [15, 21], h = (hr[0] + (hr[1] - hr[0]) * q) * scale, sink = S.custom === 'rock' ? h * .14 : 0;
    this.d.push(x, H(x, z) - sink, z, h, .86 + .30 * ih(ix, iz, 21), 6.283 * ih(ix, iz, 29), (.02 + .98 * clamp(.5 + (ih(ix, iz, 55) - .5) * (.6 + ENV.s.leafColorVariation * 1.4), 0, 1)) * (ih(ix, iz, 77) < .5 ? -1 : 1), KI[name]); } }
function plantList(P, key, x, z) { if (!P.d.length) return; VEG.lists.set(key, [new Float32Array(P.d), P.d.length / 8, x, z]); VEG.dirty = true; }
function plantTrees(pts) { // free-standing groups planted by landmarks: clipped limes and maples that keep clear of the walls
  const P = new PlantList(); for (let i = 0; i < pts.length; i += 2) P.add(pts[i], pts[i + 1], ih(Math.round(pts[i]), Math.round(pts[i + 1]), 5) < .7 ? 'lime' : 'maple', .9);
  if (P.d.length) plantList(P, 'fixed' + VEG.lists.size, pts[0], pts[1]);
}
const SOVIET = new Set(['Dainava', 'Šilainiai', 'Eiguliai', 'Gričiupis', 'Petrašiūnai']);
const pickOf = (q, list) => { for (let i = 0; i < list.length; i += 2) if ((q -= list[i + 1]) <= 0) return list[i]; return list[0]; };
// OpenStreetMap gives the position but not the species, so species follow the described habitat of each district.
function speciesAt(x, z, kind, district, wet) {
  const q = ih(Math.round(x * 2), Math.round(z * 2), 131), stand = vnoise(x / 90, z / 90, 512, 137);
  if (wet) return pickOf(q, ['willow', .46, 'alder', .34, 'ash', .20]);
  if (x > 3250 && x < 4750 && z > -1050 && z < 520 && (kind === 1 || kind === 4)) return pickOf(q, ['oak', .84, 'lime', .07, 'maple', .06, 'birch', .03]); // Ąžuolynas
  if (kind === 1) { if (x > 3700 && z > 1300 && z < 5700 && x < 7000) return pickOf(q, ['pine', .86, 'spruce', .06, 'birch', .08]); // Panemunės šilas
    return stand > .62 ? pickOf(q, ['pine', .66, 'spruce', .20, 'birch', .14]) : stand > .40 ? pickOf(q, ['birch', .34, 'spruce', .22, 'maple', .16, 'oak', .14, 'ash', .14]) : pickOf(q, ['oak', .30, 'maple', .22, 'lime', .20, 'ash', .16, 'alder', .12]); }
  if (kind === 3) return 'lime';
  if (kind === 4 || kind === 5) return pickOf(q, ['maple', .26, 'lime', .24, 'chestnut', .13, 'ash', .11, 'oak', .10, 'birch', .08, 'spruce', .08]);
  if (SOVIET.has(district)) return pickOf(q, ['birch', .36, 'poplar', .22, 'lime', .17, 'maple', .17, 'pine', .08]);
  return pickOf(q, ['lime', .34, 'maple', .22, 'chestnut', .20, 'birch', .12, 'ash', .08, 'spruce', .04]);
}
function plantMask() { // 2 m raster of the chunk: which ground is free, from the mapped areas, streets and houses (same at every level)
  const n = Math.round(G.w / 2), c = cv(n), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.setTransform(.5, 0, 0, .5, -G.x0 / 2, -G.z0 / 2);
  const ring = pg => { g.beginPath(); for (const r of ringsM(pg)) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); } };
  for (const [pg, k] of D.a.concat(bigNear()).sort((p, q) => ORDER.indexOf(p[1]) - ORDER.indexOf(q[1]))) { if (!(k in AREA_COL)) continue; ring(pg); g.fillStyle = `rgb(${[1, 2, 3, 4, 5, 6, 7, 11, 18].includes(k) ? k * 10 + 10 : 5},0,0)`; g.fill('evenodd'); }
  g.fillStyle = '#000'; for (const b of PAVED) { g.globalCompositeOperation = 'source-over'; } g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round';
  for (const [l10, w10, k] of D.r) { const l = linesM(l10); g.lineWidth = w10 / 10 + (k <= 1 ? 7.5 : k === 7 ? 6 : 3.2); g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); }
  g.lineWidth = 6; for (const [pg] of housesHere()) { ring(pg); g.stroke(); } g.fillStyle = '#0f0'; for (const [pg] of housesHere()) { ring(pg); g.fill('evenodd'); } const d = g.getImageData(0, 0, n, n).data;
  const at = (x, z) => { const i = Math.floor((x - G.x0) / 2), j = Math.floor((z - G.z0) / 2); if (i < 0 || j < 0 || i >= n || j >= n) return -1; const v = d[(j * n + i) * 4]; return v % 10 ? -1 : v ? v / 10 - 1 : -2; };
  at.house = (x, z) => { const i = Math.floor((x - G.x0) / 2), j = Math.floor((z - G.z0) / 2); return i >= 0 && j >= 0 && i < n && j < n && d[(j * n + i) * 4 + 1] > 200; }; return at;
}
const treeClear = (x, z) => !(aleksotasClear(x, z) || msSite(x, z, 6) || msClear(x, z) || basSite(x, z) || Math.hypot(x - SOB.x, z - SOB.z) < 50 || nearCastle(x, z) || Math.hypot(x - VYT.x, z - VYT.z) < 16 || inVytTerrace(x, z) || inReda(x, z) || inCathedral(x, z) || inGeorge(x, z, 8) || jSkip(x, z) || kTreeSkip(x, z) || vTreeSkip(x, z) || pdTreeSkip(x, z) || mpTreeSkip(x, z) || inAmph(x, z, 4) || inKaro(x, z) || inVienybe(x, z));
const inPaved = (x, z) => PAVED.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
function buildTrees(level = 0) {
  const P = new PlantList(), at = plantMask(), dn = districtAt(G.x0 + G.w / 2, G.z0 + G.d / 2), far = level > 2, seen = new Set(), dens = quality.density * ENV.s.vegetationDensity;
  const wetAt = (x, z) => water(x + 22, z) > .5 || water(x - 22, z) > .5 || water(x, z + 22) > .5 || water(x, z - 22) > .5;
  const put = (x, z, name, k, room = 2.2) => { if (ih(Math.round(x), Math.round(z), 17) * 100 >= dens || !treeClear(x, z)) return; if (room) { const c = Math.round(x / room) + ',' + Math.round(z / room); if (seen.has(c)) return; seen.add(c); } P.add(x, z, name, k); };
  if (!far) { // the mapped trees and rows keep their places
    for (let i = 0; i < D.t.length; i += 2) { const x = D.t[i] / 10, z = D.t[i + 1] / 10; if (water(x, z) < .3 && !at.house(x, z)) put(x, z, speciesAt(x, z, Math.max(0, at(x, z)), dn, wetAt(x, z)), inPaved(x, z) ? .82 : 1); }
    for (const [l10, w10, k] of D.r) { if (k !== 3 || w10 < 60) continue; for (const l of clipRuns(linesM(l10))) for (let i = 0; i < l.length - 2; i += 2) { const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); for (let s = 5; s < L; s += 11) put(l[i] + (l[i + 2] - l[i]) * s / L, l[i + 1] + (l[i + 3] - l[i + 1]) * s / L, 'lime', .82); } }
    const al = []; plantAleksotas(al); for (let i = 0; i < al.length; i += 2) P.add(al[i], al[i + 1], ih(Math.round(al[i]), Math.round(al[i + 1]), 9) < .5 ? 'maple' : 'lime', .62);
  }
  const SP = far ? { 1: 17, 4: 26, 5: 24 } : { 1: 7, 4: 11, 5: 9, 2: 10, 6: 13, 18: 17, 11: 14 }, r = rng(99 + Math.round(G.x0 * 7 + G.z0 * 13)); // parks and forests filled at their existing spacing, yards sparsely
  for (const k in SP) { const sp = SP[k], kind = +k; for (let x = G.x0 + sp / 2; x < G.x1; x += sp) for (let z = G.z0 + sp / 2; z < G.z1; z += sp) { const px = x + (r() - .5) * sp * .95, pz = z + (r() - .5) * sp * .95, q = r(), glade = vnoise(px / 47, pz / 47, 512, 149); if (at(px, pz) !== kind || water(px, pz) > .12) continue;
      if (far) { const pi = speciesAt(px, pz, kind, dn, false); put(px, pz, pi === 'pine' || pi === 'spruce' ? 'pinery' : 'grove', 1, 0); continue; }
      if (kind === 18 ? q > .30 || inPaved(px, pz) : kind === 11 || kind === 6 ? q > .3 : kind === 4 ? glade < .26 : kind === 1 && glade < .12) continue;
      const wet = kind !== 1 && wetAt(px, pz); put(px, pz, kind === 6 ? 'bush' : speciesAt(px, pz, kind, dn, wet), kind === 6 ? 1.4 : kind === 18 ? .72 : 1);
      if (!level || level === 1) if (kind === 1 && q < .34 && !krAt(px + 2.6, pz + 1.7)) P.add(px + 2.6, pz + 1.7, q < .29 ? 'bush' : q < .315 ? 'log' : 'rock', q < .29 ? .8 : 1); } }
  if (level < 2) { // shrubs in yards and along the water, reeds, boulders and driftwood on the natural banks
    for (let x = G.x0; x < G.x1; x += 2) for (let z = G.z0; z < G.z1; z += 2) { const w = water(x, z); const q = ih(x, z, 211); if (w > .02 && w < .62) { if (at(x, z) === -1 && w < .2 || inVytBridge(x, z) || mpWall(x, z) || !treeClear(x, z) || Math.abs(x - 83) < 60 && z > 440 && z < 480) continue; const patch = vnoise(x / 34, z / 34, 512, 157), px = x + (q - .5) * 1.7, pz = z + (ih(x, z, 212) - .5) * 1.7, urban = inPaved(x, z);
          if (w > .26 && patch > .50 && !urban && q < .62) P.add(px, pz, 'reed', .8 + .35 * patch); else if (w > .16 && w < .42 && q > (urban ? .55 : .84)) P.add(px, pz, 'rock', urban ? .7 : .9); else if (w < .2 && q < .022 && !urban) P.add(px, pz, 'log'); else if (w < .16 && !urban && q > .05 && q < .13 && patch > .3) P.add(px, pz, 'bush', 1.15); }
        else if (q < .0045 && at(x, z) === 18 && !inPaved(x, z) && treeClear(x, z)) P.add(x, z, 'bush', .8); } }
  mpTrees(P); plantList(P, CK.key, G.x0 + G.w / 2, G.z0 + G.d / 2);
}
