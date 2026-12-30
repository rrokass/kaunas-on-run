// ---- finished work kept on disk, and painting done beside the game ----
// Building the body of a detailed car takes about a third of a second of arithmetic. The result is the same every time, so it is written to the browser's own store
// (Cache API) by a worker and read back from there the next time. The store carries the fingerprint of the car sources: other sources, another store.
const WORKID = '__WORKID__', DISK = { w: null, wait: new Map(), n: 0, hits: 0, misses: 0, saved: 0, bytes: 0 };
function diskMain() { // runs in the worker
  let store = null, base = ''; const open = new Map(), TA = { Float32Array, Uint16Array, Uint32Array, Int16Array, Uint8Array, Int8Array, Int32Array };
  onmessage = async ({ data: m }) => {
    if (m.op === 'open') { base = m.base; store = (async () => { const c = await caches.open(m.name); for (const k of await caches.keys()) if (k.startsWith('kaunas-work-') && k !== m.name) await caches.delete(k); return c; })().catch(() => null); return; }
    const c = await store;
    if (m.op === 'get') { try { const r = c && await c.match(base + m.key); if (!r) return postMessage({ id: m.id, list: null }); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const tr = []; for (const e of H) for (const a of e.a) { const v = new TA[a.t](b.slice(o, o + a.b)); o += a.b; a.v = v; tr.push(v.buffer); } postMessage({ id: m.id, list: H, bytes: b.byteLength }, tr); } catch { postMessage({ id: m.id, list: null }); } }
    else if (m.op === 'add') { if (!open.has(m.key)) open.set(m.key, []); open.get(m.key).push(m.e); }
    else if (m.op === 'end') { const L = open.get(m.key); open.delete(m.key); if (!L || !c) return; try { const parts = [], H = L.map(e => ({ ...e, a: e.a.map(({ v, ...a }) => { parts.push(v); return { ...a, t: v.constructor.name, b: v.byteLength }; }) })), h = new TextEncoder().encode(JSON.stringify(H)), z = new Response(new Blob([new Uint32Array([h.length]), h, ...parts]).stream().pipeThrough(new CompressionStream('gzip'))), b = await z.arrayBuffer(); await c.put(base + m.key, new Response(b)); postMessage({ saved: b.byteLength }); } catch { postMessage({ saved: 0 }); } }
  };
}
try {
  if (location.protocol !== 'file:' && globalThis.caches && globalThis.DecompressionStream && envQuery.get('disk') !== '0') {
    const u = URL.createObjectURL(new Blob(['(' + diskMain + ')()'], { type: 'text/javascript' })); DISK.w = new Worker(u); URL.revokeObjectURL(u);
    DISK.w.onerror = () => { DISK.w = null; for (const f of DISK.wait.values()) f(null); DISK.wait.clear(); };
    DISK.w.onmessage = ({ data: m }) => { if (m.saved !== undefined) { DISK.saved++; DISK.bytes += m.saved; return; } const f = DISK.wait.get(m.id); DISK.wait.delete(m.id); f?.(m.list); };
    DISK.w.postMessage({ op: 'open', name: 'kaunas-work-' + WORKID, base: location.origin + '/work/' });
  }
} catch { DISK.w = null; }
if (window.__W) window.__disk = () => DISK;
const diskKey = k => k + '-' + (quality.arch > 0 ? 1 : 0);
// -> null, or { group: { name: geometry } }
function diskAsk(key) {
  if (!DISK.w) return Promise.resolve(null);
  return new Promise(ok => { const id = ++DISK.n, end = v => { clearTimeout(t); DISK.wait.delete(id); if (v) DISK.hits++; else DISK.misses++; ok(v && diskGeos(v)); }, t = setTimeout(end, 4000, null); DISK.wait.set(id, end); DISK.w.postMessage({ op: 'get', id, key: diskKey(key) }); });
}
function diskGeos(L) {
  const R = {}; for (const e of L) { if (e.m !== undefined) { (R[e.g] ||= {})[e.k] = e.m; continue; } const g = new THREE.BufferGeometry(); for (const a of e.a) { const q = new THREE.BufferAttribute(a.v, a.s, !!a.z); if (a.n) g.setAttribute(a.n, q); else g.setIndex(q); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(e.c[0], e.c[1], e.c[2]), e.c[3]); g.userData.keep = true; (R[e.g] ||= {})[e.k] = g; } return R;
}
function* diskGet(key) { let r; diskAsk(key).then(v => r = v || null, () => r = null); while (r === undefined) yield 'wait'; return r; }
function diskAdd(key, g, k, q) { // copies: the originals go to the graphics card and may be dropped at any time
  if (!DISK.w) return q; if (!q.boundingSphere) q.computeBoundingSphere(); const s = q.boundingSphere, a = Object.entries(q.attributes).map(([n, t]) => ({ n, s: t.itemSize, z: t.normalized ? 1 : 0, v: t.array.slice() })); if (q.index) a.push({ n: '', s: 1, z: 0, v: q.index.array.slice() });
  DISK.w.postMessage({ op: 'add', key: diskKey(key), e: { g, k, c: [s.center.x, s.center.y, s.center.z, s.radius], a } }, a.map(e => e.v.buffer)); return q;
}
const diskNote = (key, g, k, m) => DISK.w?.postMessage({ op: 'add', key: diskKey(key), e: { g, k, m, a: [] } });
const diskEnd = key => DISK.w?.postMessage({ op: 'end', key: diskKey(key) });

// Surfaces (paintSet) are drawn from thousands of small shapes and then turned into a relief, 20 to 75 ms for each. Here the game only notes the shapes;
// a worker draws them and works out the relief. What it cannot do (text in the fonts of the page, pictures in pictures) is still drawn the old way.
const PW = { w: null, wait: new Map(), n: 0, sets: 0, own: 0, ms: 0 };
const PW_M = ['save', 'restore', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect', 'translate', 'rotate', 'scale', 'transform'];
const PW_P = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'globalAlpha', 'globalCompositeOperation', 'lineDashOffset'];
class PaintShade { constructor(a) { this.a = a; this.c = []; } addColorStop(p, c) { this.c.push([p, c]); } }
class PaintNote { // stands in for the 2D context
  constructor() { this.N = []; this.S = []; this.I = new Map(); this.G = []; Object.preventExtensions(this); }
  str(s) { let i = this.I.get(s); if (i === undefined) { this.I.set(s, i = this.S.length); this.S.push(s); } return i; }
  createLinearGradient(...a) { return new PaintShade(a); }
  createRadialGradient(...a) { return new PaintShade(a); }
  setLineDash(a) { this.N.push(98, a.length, ...a); }
}
PW_M.forEach((m, i) => { PaintNote.prototype[m] = function (...a) { const N = this.N, n = a.length; N.push(i, n); for (let k = 0; k < n; k++) { const v = a[k]; if (typeof v === 'number') N.push(v); else if (typeof v === 'boolean') N.push(v ? 1 : 0); else if (v === 'evenodd') N.push(-7e77); else if (m === 'roundRect' && Array.isArray(v) && v.length === 4 && v.every(q => typeof q === 'number')) { N[N.length - k - 1] = 8; N.push(...v); } else throw new Error('paint: ' + m); } }; });
PW_P.forEach((p, i) => Object.defineProperty(PaintNote.prototype, p, { set(v) { if (typeof v === 'number') this.N.push(50 + i, 1, v); else if (typeof v === 'string') this.N.push(70 + i, 1, this.str(v)); else if (v instanceof PaintShade) { this.N.push(90 + i, 1, this.G.length); this.G.push({ a: v.a, c: v.c.slice() }); } else throw new Error('paint: ' + p); }, get() { throw new Error('paint: reads ' + p); } }));
function paintMain(M, P) { // runs in the worker
  let dirt = null; const shade = (g, q) => { const s = q.a.length === 4 ? g.createLinearGradient(...q.a) : g.createRadialGradient(...q.a); for (const [p, c] of q.c) s.addColorStop(p, c); return s; }, run = (g, N, S, G) => { const n = N.length; for (let i = 0; i < n;) { const o = N[i], c = N[i + 1], a = i + 2; i = a + c; if (o < 50) { if (M[o] === 'roundRect' && c === 8) g.roundRect(N[a], N[a + 1], N[a + 2], N[a + 3], [N[a + 4], N[a + 5], N[a + 6], N[a + 7]]); else if (c === 0) g[M[o]](); else if (N[a + c - 1] === -7e77) g[M[o]]('evenodd'); else switch (c) { case 1: g[M[o]](N[a]); break; case 2: g[M[o]](N[a], N[a + 1]); break; case 4: g[M[o]](N[a], N[a + 1], N[a + 2], N[a + 3]); break; default: g[M[o]](...N.subarray(a, a + c)); } } else if (o < 70) g[P[o - 50]] = N[a]; else if (o < 90) g[P[o - 70]] = S[N[a]]; else if (o < 92) g[P[o - 90]] = shade(g, G[N[a]]); else g.setLineDash([...N.subarray(a, a + c)]); } };
  const relief = (hc, k) => { const W = hc.width, Hh = hc.height, src = hc.getContext('2d').getImageData(0, 0, W, Hh).data, c = new OffscreenCanvas(W, Hh), g = c.getContext('2d'), im = g.createImageData(W, Hh), d = im.data, q = k / 255;
    for (let y = 0, o = 0; y < Hh; y++) { const r = y * W, u = (y ? y - 1 : Hh - 1) * W, b = (y < Hh - 1 ? y + 1 : 0) * W; for (let x = 0; x < W; x++, o += 4) { const dx = (src[(r + (x < W - 1 ? x + 1 : 0)) * 4] - src[(r + (x ? x - 1 : W - 1)) * 4]) * q, dy = (src[(b + x) * 4] - src[(u + x) * 4]) * q, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1); d[o] = 127.5 - dx * l; d[o + 1] = 127.5 + dy * l; d[o + 2] = 127.5 + l; d[o + 3] = 255; } }
    g.putImageData(im, 0, 0); return c; };
  onmessage = ({ data: m }) => {
    if (m.dirt) { dirt = new OffscreenCanvas(m.dirt.width, m.dirt.height); dirt.getContext('2d').putImageData(m.dirt, 0, 0); return; }
    try { const out = {}; for (const k of ['a', 'h', 'r']) { const c = out[k] = new OffscreenCanvas(m.W, m.H), g = c.getContext('2d', { willReadFrequently: k === 'h' }); g.setTransform(m.ppm, 0, 0, -m.ppm, 0, m.H); run(g, m[k].N, m[k].S, m[k].G); }
      { const g = out.a.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .18; g.globalCompositeOperation = 'multiply'; g.drawImage(dirt, 0, 0, m.W, m.H); }
      const n = relief(out.h, m.k), B = { a: out.a.transferToImageBitmap(), n: n.transferToImageBitmap(), r: out.r.transferToImageBitmap(), h: out.h.transferToImageBitmap() }; postMessage({ id: m.id, B }, Object.values(B)); } catch (e) { postMessage({ id: m.id, error: String(e) }); }
  };
}
try {
  if (globalThis.OffscreenCanvas && envQuery.get('paint') !== '0') { const u = URL.createObjectURL(new Blob(['(' + paintMain + ')(' + JSON.stringify(PW_M) + ',' + JSON.stringify(PW_P) + ')'], { type: 'text/javascript' })); PW.w = new Worker(u); URL.revokeObjectURL(u);
    PW.w.onerror = () => { PW.w = null; for (const f of PW.wait.values()) f(null); PW.wait.clear(); }; PW.w.onmessage = ({ data: m }) => { const f = PW.wait.get(m.id); PW.wait.delete(m.id); f?.(m.B || null); }; }
} catch { PW.w = null; }
if (window.__W) window.__pw = () => PW;
// jobs: the old way, for what cannot be noted. Every entry of PAINT.q is one small step; a step with ready() waits for the worker while others go on
function paintAway(out, n, W, H, ppm, draw, k, jobs) {
  const X = {}, st = { B: undefined, bad: false }, id = ++PW.n, own = () => { PW.own++; const left = done.filter(f => PAINT.q.includes(f)), at = left.length ? PAINT.q.indexOf(left[0]) : -1; if (at >= 0) PAINT.q.splice(at, left.length); for (const j of jobs) j.slice = done[0].slice; jobs[0].ready = () => PAINT.q.findIndex(f => f.ready) === PAINT.q.indexOf(jobs[0]); PAINT.q.splice(at < 0 ? PAINT.q.length : at, 0, ...jobs); for (let i = 1; i < jobs.length; i++) jobs[i].ready = () => !PAINT.q.includes(jobs[i - 1]); };
  const notes = ['a', 'h', 'r'].map(mode => () => { if (st.bad) return; if (!PW.w) { st.bad = true; return own(); } const F = mode === 'a' ? t => t[0] : mode === 'h' ? t => greyOf(t[1]) : t => greyOf(t[2]), R = new PaintNote(); try { draw(R, F, mode); } catch (e) { st.bad = true; if (window.__W) (PW.why ||= []).push(String(e.message || e)); return own(); }
    X[mode] = { N: Float64Array.from(R.N), S: R.S, G: R.G }; if (mode !== 'r') return;
    if (!PW.dirt) { PW.dirt = 1; const D = paintDirtOf(); PW.w.postMessage({ dirt: D.getContext('2d').getImageData(0, 0, D.width, D.height) }); }
    const t = setTimeout(() => { PW.wait.delete(id); st.B = null; }, 6000); PW.wait.set(id, B => { clearTimeout(t); st.B = B; }); PW.w.postMessage({ id, W, H, ppm, k, ...X }, ['a', 'h', 'r'].map(q => X[q].N.buffer)); });
  const canv = { a: out.a, n, r: out.r, h: out.h }, done = ['a', 'n', 'r', 'h'].map(q => () => { if (st.bad) return; if (!st.B) { st.bad = true; return own(); } canv[q].getContext('2d').drawImage(st.B[q], 0, 0); st.B[q].close(); for (const t of canv[q].paints || []) t.needsUpdate = true; if (q === 'h') PW.sets++; });
  for (const f of done) f.ready = () => st.B !== undefined || st.bad; PAINT.q.push(...notes, ...done);
}
function paintStep(which) { const i = PAINT.q.findIndex(f => (!which || which(f)) && (!f.ready || f.ready())); if (i < 0) return false; PAINT.q.splice(i, 1)[0](); return true; }
