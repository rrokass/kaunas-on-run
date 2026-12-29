// --- streets as level ribbons: each road is flat across its width; where roads overlap, the minor one takes the major one's height,
//     and pavements, footways and edge lines stop where another carriageway crosses them ---
let RIDX = new Map();
const roadPri = (k, w10, ri) => k * 1e6 - w10 * 100 + ri * 1e-3; // lower wins: main roads, then wider, then first listed
const isLink = (k, w10, name) => k === 0 && !name && w10 <= 70; // unnamed slip roads: no pavements of their own
function indexRoads() { // carriageway segments of this chunk's roads in a 10 m grid
  RIDX = new Map(); const X0 = Math.floor((G.x0 - 30) / 10), X1 = Math.floor((G.x1 + 30) / 10), Z0 = Math.floor((G.z0 - 30) / 10), Z1 = Math.floor((G.z1 + 30) / 10);
  const put = sg => { const x0 = Math.max(X0, Math.floor((Math.min(sg.ax, sg.bx) - sg.hw) / 10)), x1 = Math.min(X1, Math.floor((Math.max(sg.ax, sg.bx) + sg.hw) / 10)), z0 = Math.max(Z0, Math.floor((Math.min(sg.az, sg.bz) - sg.hw) / 10)), z1 = Math.min(Z1, Math.floor((Math.max(sg.az, sg.bz) + sg.hw) / 10));
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const key = i * 100000 + j; let c = RIDX.get(key); if (!c) RIDX.set(key, c = []); c.push(sg); } };
  D.r.forEach(([l10, w10, k, , bridge], ri) => {
    if (bridge || k > 3 || vytApproachSkip(l10)) return; const l = linesM(l10), hw = w10 / 20, pri = roadPri(k, w10, ri);
    for (let p = 0; p < l.length - 2; p += 2) put({ ax: l[p], az: l[p + 1], bx: l[p + 2], bz: l[p + 3], hw, pri, ri });
  });
}
function segHit(sg, x, z) { // distance from (x,z) to the segment and the projection point
  const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, L2 = dx * dx + dz * dz || 1, t = clamp(((x - sg.ax) * dx + (z - sg.az) * dz) / L2, 0, 1), px = sg.ax + dx * t, pz = sg.az + dz * t;
  return [Math.hypot(x - px, z - pz), px, pz];
}
function roadY(x, z) { // surface height of the most important carriageway over (x,z), or null
  const c = RIDX.get(Math.floor(x / 10) * 100000 + Math.floor(z / 10)); if (!c) return null; let best = null, bx = 0, bz = 0;
  for (const sg of c) { if (sg.noY || (best && sg.pri >= best.pri)) continue; const [d, px, pz] = segHit(sg, x, z); if (d <= sg.hw + 0.05) { best = sg; bx = px; bz = pz; } }
  return best ? roadCentreY(bx, bz) : null;
}
function onMajor(x, z, pri) { // is (x,z) on a carriageway more important than pri?
  const c = RIDX.get(Math.floor(x / 10) * 100000 + Math.floor(z / 10)); if (c) for (const sg of c) if (!sg.noY && sg.pri < pri && segHit(sg, x, z)[0] <= sg.hw + .05) return true; return false;
}
function covered(x, z, self, pri) { // is (x,z) on another road's carriageway (one more important than pri, if given)?
  // Trim only the north pavement and junction markings. A circular
  // exclusion around the bridge also erased the opposite pavement.
  if (vytMouth(x, z)) return true;
  const c = RIDX.get(Math.floor(x / 10) * 100000 + Math.floor(z / 10)); if (!c) return false;
  for (const sg of c) { if (sg.ri === self || (pri != null && sg.pri >= pri)) continue; if (segHit(sg, x, z)[0] < sg.hw - 0.15) return true; }
  return false;
}
class Strip { constructor() { this.p = []; this.u = []; this.i = []; }
  // o: ri (own road), o0/o1 (lateral band, default the full width), step (sampling), cut: 1 = drop pieces on any other carriageway, 2 = only on more important ones
  add(l, width, yOff, along, scale, o = {}) {
    const nearLanding = o.cut &&
      l.some((x, i) => i % 2 === 0 && Math.abs(x - 83) < 20 && Math.abs(l[i + 1] - 520) < 12);
    const step = nearLanding ? 0.4 : o.step || 4;
    const hw = width / 2, o0 = o.o0 ?? -hw, o1 = o.o1 ?? hw, ri = o.ri ?? -1;
    const pts = []; for (let i = 0; i < l.length; i += 2) pts.push([l[i], l[i + 1]]);
    const res = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / step)); for (let k = 0; k < n; k++) res.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
    res.push(pts[pts.length - 1]); if (res.length < 2) return;
    // where a side street leaves a more important carriageway it gets a section exactly at the edge: it lies level on that carriageway and climbs only behind it
    if (o.edge != null) for (let i = res.length - 1; i > 0; i--) {
      const A = res[i - 1], B = res[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .3) continue; const nx = -(B[1] - A[1]) / L * hw, nz = (B[0] - A[0]) / L * hw, P = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      const on = (t, s) => { const [x, z] = P(t); return onMajor(x + nx * s, z + nz * s, o.edge); }, cut = [];
      for (const s of [-1, 1]) { const a = on(0, s); if (a === on(1, s)) continue; let u = 0, v = 1; for (let k = 0; k < 7; k++) { const m = (u + v) / 2; if (on(m, s) === a) u = m; else v = m; } cut.push(a ? u : v); }
      cut.sort((a, b) => a - b); res.splice(i, 0, ...cut.filter((t, k) => t > .02 && t < .98 && (!k || t - cut[0] > .02)).map(P));
    }
    const ext = (a, b) => { const dx = a[0] - b[0], dz = a[1] - b[1], L = Math.hypot(dx, dz) || 1; return [a[0] + dx / L * width * 0.45, a[1] + dz / L * width * 0.45]; };
    res.unshift(ext(res[0], res[1])); res.push(ext(res[res.length - 1], res[res.length - 2]));
    let dist = 0, prev = null;
    for (let i = 0; i < res.length; i++) {
      const a = res[Math.max(0, i - 1)], b = res[Math.min(res.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      if (i) dist += Math.hypot(res[i][0] - res[i - 1][0], res[i][1] - res[i - 1][1]);
      const cx = res[i][0], cz = res[i][1], own = roadCentreY(cx, cz), cur = [];
      for (const lat of [o0, o1]) { const x = cx - dz * lat, z = cz + dx * lat, ry = roadY(x, z); cur.push(x, z); this.p.push(x, (ry == null ? own : ry) + yOff, z); if (along) this.u.push((lat + hw) / scale, dist / scale); else this.u.push(x / scale, z / scale); }
      if (prev) { const mx = (prev[0] + prev[2] + cur[0] + cur[2]) / 4, mz = (prev[1] + prev[3] + cur[1] + cur[3]) / 4;
        if (!(o.skip && o.skip(mx, mz)) && !(o.cut && covered(mx, mz, ri, o.cut === 2 ? o.pri : null))) { const q = this.p.length / 3 - 4; this.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      prev = cur;
    }
  }
  mesh(mat) { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; }
}
const pbr = (set, extra = {}, off = -1) => new THREE.MeshStandardMaterial(Object.assign({ map: set.map, roughnessMap: set.rough, normalMap: set.normal, metalness: 0, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off * 2 }, extra));
let roadHash = new Map(); // 20 m grid -> [x,z,nameIndex,kind]
const names = [];
function buildStreets() {
  indexRoads();
  const field = new Strip(), sidewalk = new Strip(), asphalt = new Strip(), cobble = new Strip(), foot = new Strip(), gravel = new Strip(), track = new Strip(), rails = new Strip(), marks = new Strip(), edge = new Strip();
  D.r.forEach(([l10, w10, k, name, bridge], ri) => {
    // Replace the narrow trail under the span and the old stair centreline.
    if(k===4&&l10[0]===843&&l10[1]===4583) return;
    if(k===5&&l10.at(-2)===960&&l10.at(-1)===4569){
      const east=l10[0]===2011,x=east?145:30;
      l10=[...l10.slice(0,east?-2:-4),x*10,quayZ(x)*10];
    }
    if (bridge || vytApproachSkip(l10) || (k===4 && ((l10[0]===352 && l10[1]===6205)||(l10[0]===387 && l10[1]===6313)))) return; const w = w10 / 10, pri = roadPri(k, w10, ri), hw = w / 2; for (const l of clipRuns(linesM(l10))) {
    if(!LITE&&heritageWays.has(name)&&[2,3,4,6].includes(k))cobble.add(l,w,.145,true,T.cobble.scale,{ri,step:1.5,cut:k>=4?1:0});
    else if (FIELD_ST.has(name) && !LITE) field.add(l, w + 1.5, 0.14, true, fieldTex().scale, { ri });
    else if ((k === 0 || k === 1) && !LITE) {
      if (!isLink(k, w10, name)) for (const sd of [-1, 1]) sidewalk.add(l, w + 5.5, 0.1, true, T.tiles.scale, { ri, o0: sd < 0 ? -hw - 2.75 : hw - 0.3, o1: sd < 0 ? -hw + 0.3 : hw + 2.75, step: 1.5, cut: 1, skip: avWalkSkip });
      asphalt.add(l, w, 0.16, false, T.asphalt.scale, { ri, edge: pri });
    }
    else if (k === 2) asphalt.add(l, w, 0.15, false, T.asphalt.scale, { ri, edge: pri });
    else if (k === 3) cobble.add(l, w, 0.13, true, T.cobble.scale, { ri, edge: pri });
    else if ((k === 4 || k === 6) && !LITE) foot.add(l, w, 0.12, true, T.tiles.scale, { ri, step: 2, cut: 1, edge: pri });
    else if (k === 5) gravel.add(l, w, 0.11, false, 6, { ri, step: 2, cut: 1, edge: pri });
    else if (k === 7) { if (LITE) gravel.add(l, 4, .11, false, 6, { ri, step: 2, cut: 1 }); else { track.add(l, 4, .11, true, 4, { ri, step: 2, cut: 1, skip: rwTrack }); for (const e of [-.76, .76]) rails.add(l, .1, .2, true, 1, { ri, step: 2, cut: 1, skip: rwTrack, o0: e - .036, o1: e + .036 }); } }
    if (!LITE && k === 0 && w >= 8) dashes(marks, l, 0.14, 3, 6, 0, { ri, cut: 2, pri }); if (!LITE && k === 0 && w >= 10) { dashes(edge, l, 0.12, 1e6, 0, w / 2 - 0.5, { ri, cut: 1, step: 2, skip: avEdgeSkip }); dashes(edge, l, 0.12, 1e6, 0, -(w / 2 - 0.5), { ri, cut: 1, step: 2, skip: avEdgeSkip }); }
    if (k === 5 && !LITE) (CK.gravel ||= []).push([l, w]); // unpaved tracks, for the dust behind the wheels
    // street-name lookup grid
    if (k <= 4) { let ni = -1; if (name) { ni = names.indexOf(name); if (ni < 0) { names.push(name); ni = names.length - 1; } }
      for (let i = 0; i < l.length - 2; i += 2) { const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]), n = Math.ceil(L / 6); for (let s = 0; s <= n; s++) { const x = l[i] + (l[i + 2] - l[i]) * s / n, z = l[i + 1] + (l[i + 3] - l[i + 1]) * s / n, key = Math.floor(x / 20) + ',' + Math.floor(z / 20); if (!roadHash.has(key)) roadHash.set(key, []); roadHash.get(key).push(x, z, ni, k, w); CK.cells.add(key); } } }
  } });
  const { tilesMat, asphaltMat, cobbleMat, footMat, gravelMat, markMat, trackMat, railMat } = mat('streets', () => { const tilesMat = pbr(T.tiles, { roughness: 1 }, -1), asphaltMat = pbr(T.asphalt, { roughness: 1 }, -3), cobbleMat = pbr(T.cobble, { roughness: 1 }, -2), footMat = pbr(T.tiles, { roughness: 1, color: 0xe4e0d8 }, -2);
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x8c8274, roughness: 1, normalMap: T.groundN, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const markMat = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const tt = setTex(rwBallast(true)), trackMat = pbr(tt, { roughness: 1 }, -1), railMat = new THREE.MeshStandardMaterial({ color: 0xa3a6a6, roughness: .35, metalness: .8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  return { tilesMat, asphaltMat, cobbleMat, footMat, gravelMat, markMat, trackMat, railMat }; });
  for (const [s, m] of [[field, pbr(fieldTex(), { roughness: 1 }, -2)], [sidewalk, tilesMat], [asphalt, asphaltMat], [cobble, cobbleMat], [foot, footMat], [gravel, gravelMat], [track, trackMat], [rails, railMat], [marks, markMat], [edge, markMat]]) { const mesh = s.mesh(m); if (mesh) TGT.add(mesh); }
}
function dashes(strip, l, width, dash, gap, offset, o = {}) { // lane markings as short strips
  let acc = 0, on = true, seg = [];
  const flush = () => { if (seg.length >= 4) strip.add(seg, width, 0.19, false, 1, o); seg = []; };
  for (let i = 0; i < l.length - 2; i += 2) {
    let ax = l[i], az = l[i + 1]; const bx = l[i + 2], bz = l[i + 3], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue; const dx = (bx - ax) / L, dz = (bz - az) / L, ox = -dz * offset, oz = dx * offset; let t = 0;
    while (t < L) { const lim = on ? dash : gap, take = Math.min(lim - acc, L - t); if (on) { if (!seg.length) seg.push(ax + dx * t + ox, az + dz * t + oz); seg.push(ax + dx * (t + take) + ox, az + dz * (t + take) + oz); } t += take; acc += take; if (acc >= lim - 1e-6) { acc = 0; if (on) flush(); on = !on; } }
  }
  if (on) flush();
}
