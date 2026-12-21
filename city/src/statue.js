// --- "Laisvės karys" (Freedom Fighter, 2018): bronze knight on a rearing horse, OSM node 5742700905 ---
const VYT = { x: -78.1, z: -248.4, rot: Math.PI }; // faces west, toward the confluence
let CTEX = null; const castleTex = () => CTEX || (CTEX = makeCastleTextures());
// Planks and trestles follow the same graded deck as walking collision.
function woodBridge(P,hw){
  const [x,y,z]=P[0],[ex,ey,ez]=P[P.length-1],len=Math.hypot(ex-x,ez-z);
  const a=Math.atan2(z-ez,ex-x),grade=(ey-y)/len;
  const group=new THREE.Group(),parts=castleParts(group);
  const t=setTex(castleTex().wood);
  const oak=new THREE.MeshStandardMaterial({map:t.map,normalMap:t.normal,roughness:.93});
  const rail=new THREE.MeshStandardMaterial({color:0xb6a892,roughness:.82});
  const bolts=new THREE.MeshStandardMaterial({color:0x47433c,metalness:.48});
  const beam=(m,u,h,v,l,b,d,tilt=0)=>parts(m,new THREE.BoxGeometry(l,b,d).rotateZ(tilt).translate(u,h+u*grade,v));
  const n=Math.ceil(len/.23);
  for(let i=0;i<n;i++)beam(oak,(i+.5)*len/n,-.09,0,len/n-.008,.18,hw*2+.18,Math.atan(grade));
  const bays=Math.round(len/5.6),span=len/bays;
  for(const s of [-1,1]){
    const v=s*(hw-.08);
    for(const h of [.38,.75,1.12])beam(rail,len/2,h,v,len,.091,.115,Math.atan(grade));
    beam(oak,len/2,-.33,v,len,.32,.24,Math.atan(grade));
    for(let i=0;i<=bays*3;i++){
      const u=i*span/3;
      beam(rail,u,.43,v,.136,1.53,.14);
      beam(bolts,u,.75,v+s*.08,.052,.052,.04);

      parts(rail,new THREE.BoxGeometry(.115,1.52,.115).rotateX(-s*.45).translate(u,.37+u*grade,v+s*.36));
      beam(oak,u,-.2,v+s*.38,.15,.18,.93);
      if(i%3)continue;
      const gx=x+u*Math.cos(a)+v*Math.sin(a),gz=z-u*Math.sin(a)+v*Math.cos(a);
      const h=y+u*grade-H(gx,gz)+.45;
      if(h<.5)continue;
      beam(oak,u,-h/2,v,.29,h,.3);
      if(h>2)for(const dir of [-1,1])beam(oak,u+dir*.72,-1.15,v,2.1,.18,.21,dir*.77);
      if(s===1)beam(oak,u,-.48,0,.32,.28,2*hw+.6);
    }
  }
  parts.finish();
  group.position.set(x,y,z);group.rotation.y=a;scene.add(group);
}
// signed-distance sculpture: blended anatomical shapes, meshed with surface nets
function sdRC(px, py, pz, a, b, r1, r2) { // iq's exact round cone
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const qx = px - a[0], qy = py - a[1], qz = pz - a[2], y = qx * bx + qy * by + qz * bz, z = y - l2;
  const wx = qx * l2 - bx * y, wy = qy * l2 - by * y, wz = qz * l2 - bz * y, x2 = wx * wx + wy * wy + wz * wz, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
function sdEl(px, py, pz, c, r, rz) { let x = px - c[0], y = py - c[1]; const z = pz - c[2]; if (rz) { const cs = Math.cos(rz), sn = Math.sin(rz), t = x * cs + y * sn; y = -x * sn + y * cs; x = t; }
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(...r); }
function sculptPrims() {
  const P = [], A = (a, b, r1, r2, k = 0.06, zs = 1) => P.push({ t: 0, a, b, r1, r2, k, zs, bb: [Math.min(a[0] - r1, b[0] - r2), Math.min(a[1] - r1, b[1] - r2), Math.min(a[2] - r1, b[2] - r2) * zs, Math.max(a[0] + r1, b[0] + r2), Math.max(a[1] + r1, b[1] + r2), Math.max(a[2] + r1, b[2] + r2) * zs] });
  const E = (c, r, rz = 0, k = 0.06) => { const m = Math.max(...r); P.push({ t: 1, c, r, rz, k, bb: [c[0] - m, c[1] - m, c[2] - r[2], c[0] + m, c[1] + m, c[2] + r[2]] }); };
  const chain = (pts, r0, r1, k = 0.05) => { for (let i = 0; i < pts.length - 1; i++) A(pts[i], pts[i + 1], r0 + (r1 - r0) * i / (pts.length - 1), r0 + (r1 - r0) * (i + 1) / (pts.length - 1), k); };
  // --- horse, rearing, facing +x ---
  E([-0.5, 2.0, 0], [0.62, 0.6, 0.52], 0.75, 0.1); A([-0.4, 2.15, 0], [0.5, 2.95, 0], 0.54, 0.56, 0.12); E([0.05, 2.42, 0], [0.62, 0.44, 0.5], 0.75, 0.12);
  E([0.72, 3.0, 0], [0.42, 0.55, 0.44], 0.6, 0.12);
  for (const s of [-1, 1]) { E([0.6, 3.02, 0.3 * s], [0.36, 0.5, 0.18], 0.4, 0.1); E([-0.52, 1.9, 0.3 * s], [0.44, 0.36, 0.15], 0.9, 0.08); }
  A([0.85, 3.3, 0], [1.18, 4.18, 0], 0.4, 0.22, 0.1, 1.35); E([0.9, 3.85, 0], [0.17, 0.46, 0.15], -0.35, 0.1);
  A([1.2, 4.3, 0], [1.8, 3.8, 0], 0.21, 0.14, 0.06); E([1.28, 4.12, 0], [0.25, 0.19, 0.17], 0.6, 0.06); E([1.8, 3.78, 0], [0.15, 0.14, 0.135], 0, 0.04);
  for (const s of [-1, 1]) { E([1.88, 3.84, 0.08 * s], [0.055, 0.055, 0.045], 0, 0.02); A([1.16, 4.46, 0.09 * s], [1.08, 4.78, 0.12 * s], 0.06, 0.014, 0.03); E([1.4, 4.2, 0.15 * s], [0.05, 0.036, 0.028], 0, 0.01); E([1.47, 4.02, 0.155 * s], [0.13, 0.09, 0.03], 0.6, 0.02); }
  for (let i = 0; i < 9; i++) { const t = i / 8, x = 1.1 - 0.3 * t - 0.1, y = 4.35 - 0.9 * t; E([x, y, (i % 2 ? 0.05 : -0.05)], [0.1, 0.17, 0.07], -0.7 + (i % 3) * 0.2, 0.04); }
  E([1.27, 4.42, 0], [0.06, 0.11, 0.05], -0.6, 0.03);
  for (const s of [-1, 1]) { const z = 0.3 * s, dx = s > 0 ? 0.16 : -0.06; // hind legs: thigh, gaskin, hock, cannon, pastern, hoof
    A([-0.55, 1.85, z * 0.9], [-0.28 + dx, 1.32, z], 0.3, 0.17, 0.08); A([-0.28 + dx, 1.32, z], [-0.92 + dx, 0.92, z * 1.08], 0.15, 0.09, 0.04); E([-0.93 + dx, 0.93, z * 1.08], [0.1, 0.11, 0.08], 0.5, 0.02);
    A([-0.92 + dx, 0.92, z * 1.08], [-0.62 + dx, 0.3, z * 1.08], 0.08, 0.068, 0.02); E([-0.62 + dx, 0.3, z * 1.08], [0.085, 0.08, 0.075], 0, 0.015); A([-0.62 + dx, 0.3, z * 1.08], [-0.47 + dx, 0.1, z * 1.08], 0.066, 0.08, 0.015); E([-0.43 + dx, 0.08, z * 1.08], [0.11, 0.065, 0.09], 0.15, 0.015); }
  for (const [s, el, kn, fe, ho] of [[1, [1.03, 2.67], [1.52, 3.13], [2.12, 3.3], [2.31, 3.36]], [-1, [1.02, 2.6], [1.5, 2.88], [1.87, 2.45], [1.92, 2.28]]]) { const z = 0.25 * s; // front legs
    A([0.7, 2.85, z], [el[0], el[1], z], 0.2, 0.13, 0.08); A([el[0], el[1], z], [kn[0], kn[1], z], 0.13, 0.085, 0.04); E([kn[0], kn[1], z], [0.08, 0.08, 0.07], 0, 0.02);
    A([kn[0], kn[1], z], [fe[0], fe[1], z], 0.072, 0.065, 0.02); A([fe[0], fe[1], z], [ho[0], ho[1], z], 0.068, 0.08, 0.02); E([ho[0] + 0.02, ho[1] - 0.02, z], [0.09, 0.07, 0.09], 0.4, 0.02); }
  A([-0.92, 2.42, 0], [-1.12, 2.48, 0], 0.11, 0.1, 0.05); // tail: flowing strands
  for (const [dz, dy, r, w] of [[-0.12, 0.0, 0.13, 0.05], [0, 0.08, 0.16, -0.04], [0.12, -0.04, 0.13, 0.06], [0.06, 0.18, 0.1, -0.06], [-0.07, -0.14, 0.1, 0.05], [0.0, 0.28, 0.08, 0.04], [0.03, -0.24, 0.08, -0.05]]) chain([[-1.08, 2.46, dz * 0.4], [-1.42+w,2.29+dy,dz],[-1.8-w,2.32+dy,dz*1.35],[-2.06,2.55+dy,dz*1.4],[-2.1+w,2.81+dy,dz],[-2.04-w,3.01+dy,dz]],r,.02,.036);
  E([-0.27, 2.98, 0], [0.55, 0.07, 0.6], 0.72, 0.03); // saddle cloth
  E([-0.3, 3.04, 0], [0.32, 0.1, 0.3], 0.72, 0.04); E([-0.05, 3.25, 0], [0.08, 0.14, 0.16], 0.3, 0.03); E([-0.55, 3.0, 0], [0.07, 0.16, 0.22], 0.4, 0.03); // saddle with pommel and cantle
  // --- rider ---
  A([-0.2, 3.2, 0], [0.04, 4.0, 0], 0.26, 0.31, 0.08); E([0.02, 3.8, 0], [0.3, 0.32, 0.33], 0, 0.06); E([-0.15, 3.18, 0], [0.3, 0.26, 0.34], 0, 0.08); E([-0.12, 3.38, 0], [0.29, 0.045, 0.31], 0, 0.02);
  for (const s of [-1, 1]) { E([0.0, 3.06, 0.36 * s], [0.3, 0.22, 0.12], -0.3, 0.05); E([0.11, 3.93, 0.29 * s], [0.15, 0.11, 0.14], 0, 0.04);
    chain([[-0.15, 3.1, 0.22 * s], [0.2, 2.86, 0.6 * s], [0.05, 2.36, 0.6 * s]], 0.14, 0.07, 0.05); A([0.05, 2.36, 0.6 * s], [0.26, 2.3, 0.6 * s], 0.065, 0.05, 0.02); E([0.2, 2.86, 0.6 * s], [0.09, 0.1, 0.08], 0, 0.02); }
  A([0.12, 3.98, 0], [0.16, 4.15, 0], 0.1, 0.09, 0.04); E([0.2, 4.3, 0], [0.15, 0.17, 0.14], 0, 0.04); E([0.19, 4.37, 0], [0.19, 0.2, 0.18], 0, 0.03); E([0.19, 4.27, 0], [0.24, 0.028, 0.23], 0, 0.02); E([0.37, 4.27, 0], [0.025, 0.1, 0.025], 0, 0.01);
  chain([[0.1, 3.95, 0.3], [0.0, 4.35, 0.48], [-0.05, 4.75, 0.38]], 0.1, 0.06, 0.04); E([-0.06, 4.82, 0.36], [0.07, 0.08, 0.07], 0, 0.02); // sword arm
  chain([[0.12, 3.92, -0.3], [-.36, 3.72, -.51], [-.68, 3.76, -.57]], 0.1, 0.065, 0.04); E([-.68, 3.76, -.57], [0.07, 0.065, 0.06], 0, 0.02); // shield arm
  // --- rocky base under the hooves ---
  E([-0.35, 0.0, 0], [1.25, 0.15, 0.85], 0, 0.1); for (const [x, z, r] of [[-0.9, 0.4, 0.22], [0.3, -0.35, 0.25], [-0.2, 0.55, 0.18], [0.45, 0.4, 0.2], [-1.1, -0.3, 0.2]]) E([x, 0.08, z], [r, r * 0.6, r], 0.3, 0.08);
  return P;
}
function sculptMesh(P, x0, y0, z0, nx, ny, nz, h) {
  const V = new Float32Array(nx * ny * nz).fill(1), B = 8, smin = (a, b, k) => { const e = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - e * e * k * 0.25; };
  for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
    const bx0 = x0 + bi * h, by0 = y0 + bj * h, bz0 = z0 + bk * h, bx1 = bx0 + B * h, by1 = by0 + B * h, bz1 = bz0 + B * h, m = 0.15;
    const L = P.filter(p => p.bb[0] - m < bx1 && p.bb[3] + m > bx0 && p.bb[1] - m < by1 && p.bb[4] + m > by0 && Math.min(p.bb[2], p.bb[5]) - m < bz1 && Math.max(p.bb[2], p.bb[5]) + m > bz0); if (!L.length) continue;
    for (let k = bk; k < Math.min(nz, bk + B); k++) for (let j = bj; j < Math.min(ny, bj + B); j++) for (let i = bi; i < Math.min(nx, bi + B); i++) {
      const x = x0 + i * h, y = y0 + j * h, z = z0 + k * h; let d = 1;
      for (const p of L) { const e = p.t ? sdEl(x, y, z, p.c, p.r, p.rz) : sdRC(x, y, p.zs !== 1 ? p.a[2] + (z - p.a[2]) * p.zs : z, p.a, p.b, p.r1, p.r2); d = smin(d, e, p.k); }
      V[(k * ny + j) * nx + i] = d; } }
  const idx = (i, j, k) => (k * ny + j) * nx + i, vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], tris = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(([a, b, c]) => V[idx(i + a, j + b, k + c)]); let neg = 0; for (const q of v) if (q < 0) neg++; if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [e0, e1] of EDG) { const a = v[e0], b = v[e1]; if ((a < 0) === (b < 0)) continue; const t = a / (a - b), p0 = C[e0], p1 = C[e1]; sx += p0[0] + (p1[0] - p0[0]) * t; sy += p0[1] + (p1[1] - p0[1]) * t; sz += p0[2] + (p1[2] - p0[2]) * t; n++; }
    vid[idx(i, j, k)] = pos.length / 3; pos.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h); }
  const quad = (a, b, c, d, axis, outPos) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const pa = a * 3, pb = b * 3, pc = c * 3;
    const ux = pos[pb] - pos[pa], uy = pos[pb + 1] - pos[pa + 1], uz = pos[pb + 2] - pos[pa + 2], vx = pos[pc] - pos[pa], vy = pos[pc + 1] - pos[pa + 1], vz = pos[pc + 2] - pos[pa + 2];
    const nrm = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx][axis]; if ((nrm > 0) === outPos) tris.push(a, b, c, a, c, d); else tris.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v0 = V[idx(i, j, k)], o = v0 < 0;
    if (o !== (V[idx(i + 1, j, k)] < 0)) quad(vid[idx(i, j - 1, k - 1)], vid[idx(i, j, k - 1)], vid[idx(i, j, k)], vid[idx(i, j - 1, k)], 0, o);
    if (o !== (V[idx(i, j + 1, k)] < 0)) quad(vid[idx(i - 1, j, k - 1)], vid[idx(i, j, k - 1)], vid[idx(i, j, k)], vid[idx(i - 1, j, k)], 1, o);
    if (o !== (V[idx(i, j, k + 1)] < 0)) quad(vid[idx(i - 1, j - 1, k)], vid[idx(i, j - 1, k)], vid[idx(i, j, k)], vid[idx(i - 1, j, k)], 2, o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(tris); g.computeVertexNormals();
  // bronze patina: dark brown, greenish-grey where rain and dust settle on top surfaces; planar uvs for the fine surface texture
  const nr = g.attributes.normal, col = new Float32Array(pos.length), uv = new Float32Array(pos.length / 3 * 2);
  for (let i = 0; i < pos.length / 3; i++) { const up = Math.max(0, nr.getY(i)), nse = ih(Math.round(pos[i * 3] * 12), Math.round(pos[i * 3 + 1] * 12 + pos[i * 3 + 2] * 7), 9), p = up * up * (0.45 + 0.35 * nse);
    col[i * 3] = 0.2 + (0.27 - 0.2) * p; col[i * 3 + 1] = 0.14 + (0.29 - 0.14) * p; col[i * 3 + 2] = 0.09 + (0.24 - 0.09) * p; uv[i * 2] = (pos[i * 3] + pos[i * 3 + 2]) * 2.5; uv[i * 2 + 1] = pos[i * 3 + 1] * 2.5; }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function buildStatue() {
  const S = 1.2, geo = sculptMesh(sculptPrims(), -2.4, -0.2, -1.0, 165, 177, 69, 0.03); geo.scale(S, S, S);
  const bronze = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, metalness: 0.59, roughness: 0.42, normalMap: T.groundN, normalScale: new THREE.Vector2(0.18, 0.18) });
  const plain = new THREE.MeshStandardMaterial({ color: 0x3b2d22, metalness: 0.8, roughness: 0.36 }), steel = new THREE.MeshStandardMaterial({ color: 0x5c5148, metalness: 0.85, roughness: 0.3 });
  const grp = new THREE.Group(), m = new THREE.Mesh(geo, bronze); m.castShadow = m.receiveShadow = true; grp.add(m);
  const acc = new THREE.Group(); grp.add(acc); acc.scale.setScalar(S); const add = (g, mat = plain) => { const o = new THREE.Mesh(g, mat); o.castShadow = true; o.receiveShadow = true; acc.add(o); return o; };
  // sword raised overhead, pointing back
  const bl = new THREE.Shape(); bl.moveTo(0, -0.035); bl.lineTo(1.54, -0.043); bl.lineTo(1.76, 0); bl.lineTo(1.54, 0.043); bl.lineTo(0, 0.035); bl.closePath();
  add(new THREE.ExtrudeGeometry(bl, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 1 }).rotateY(Math.PI).translate(-0.12, 4.86, 0.36), steel);
  add(new THREE.BoxGeometry(0.035, 0.04, 0.3).translate(-0.12, 4.86, 0.36)); add(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8).rotateZ(Math.PI / 2).translate(-0.02, 4.86, 0.36)); add(new THREE.SphereGeometry(0.04, 10, 8).translate(0.09, 4.86, 0.36));
  // heater shield with the double cross, on the left forearm
  const sh = new THREE.Shape(); sh.moveTo(-0.27, 0.36); sh.lineTo(0.27, 0.36); sh.lineTo(0.27, 0.0); sh.quadraticCurveTo(0.24, -0.27, 0, -0.43); sh.quadraticCurveTo(-0.24, -0.27, -0.27, 0.0); sh.closePath();
  const shield = new THREE.Group(); acc.add(shield); const sm = add(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 2 })); acc.remove(sm); shield.add(sm);
  for (const [w, hh, y] of [[0.045, 0.54, 0.0], [0.29, 0.045, 0.15], [0.38, 0.045, 0.02]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.03).translate(0, y, -0.02), plain); b.castShadow = true; shield.add(b); }
  shield.position.set(-.705, 3.7, -.63); shield.rotation.set(.16, .69, -.48);
  // reins, bridle and stirrups
  const strap = (pts, r = 0.014) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 5));
  for (const s of [-1, 1]) { strap([[1.64, 3.92, 0.12 * s], [1.3, 3.75, 0.2 * s], [0.95, 3.6, 0.15 * s], [-.68, 3.76, -.57]]); strap([[1.25, 4.38, 0.16 * s], [1.4, 4.1, 0.15 * s], [1.62, 3.93, 0.12 * s]]);
    add(new THREE.TorusGeometry(0.075, 0.014, 6, 14).translate(0.1, 2.3, 0.6 * s)); strap([[-0.2, 2.98, 0.52 * s], [0.0, 2.6, 0.58 * s], [0.1, 2.37, 0.6 * s]], 0.012); }
  add(new THREE.TorusGeometry(0.15, 0.018, 6, 18).rotateY(Math.PI / 2).rotateZ(0.75).translate(1.62, 3.9, 0));
  strap([[0.75, 2.6, -0.42], [0.95, 2.95, -0.34], [1.05, 3.15, 0], [0.95, 2.95, 0.34], [0.75, 2.6, 0.42]], 0.02); // breast collar
  // Chased armour and horse furniture, modelled in the sculpture's local frame.
  const detail=castleParts(acc);
  const relief=new THREE.MeshStandardMaterial({color:0x92745b,roughness:.48,metalness:.62});
  const recess=new THREE.MeshStandardMaterial({color:0x191616,roughness:.64});
  const boss=(mat,x,y,z,w,h,d,a=0)=>detail(mat,new THREE.SphereGeometry(1,14,9).scale(w,h,d).rotateZ(a).translate(x,y,z));
  function line(mat,pts,r){
    detail(mat,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),16,r,7));
  }
  for(const s of [-1,1]){
    boss(recess,1.411,4.217,s*.17,.054,.038,.024,-.3);
    boss(relief,1.416,4.226,s*.192,.016,.014,.009);
    boss(recess,1.875,3.835,s*.118,.051,.033,.015,-.5);
    line(steel,[[1.19,4.45,s*.153],[1.24,4.13,s*.219],[1.51,3.94,s*.182],[1.72,3.81,s*.14]],.025);
    detail(relief,new THREE.TorusGeometry(.062,.014,7,18).translate(1.69,3.83,s*.16));
    line(plain,[[1.71,3.8,s*.14],[1.35,3.62,s*.33],[.93,3.61,s*.37],[-.68,3.76,-.57]],.015);
    line(steel,[[-.99,2.18,s*.28],[-.67,2.28,s*.497],[-.29,2.42,s*.527],[.1,2.61,s*.555]],.052);
    for(let i=0;i<5;i++)boss(relief,-.68+i*.148,2.28+i*.063,s*(.555+i*.013),.032,.032,.016);
    for(let j=0;j<3;j++){
      boss(j===2?steel:plain,.092,3.88+j*.074,s*.328,.207-j*.015,.104,.171-j*.009,.15);
      boss(steel,.23-j*.042,2.84-j*.098,s*.607,.133,.098,.119,-.37);
    }
    boss(plain,.15,2.34,s*.605,.185,.092,.102,-.23);
    line(relief,[[.27,2.42,s*.64],[.25,2.31,s*.703],[.05,2.26,s*.69]],.014);
    for(let i=0;i<11;i++){
      const y=4.46-.085*i,x=1.1-.04*i;
      line(plain,[[x,y,s*.047],[x-.125,y+.012,s*.134],[x-.17,y-.107,s*.16],[x-.218,y-.14,s*.113]],.033);
    }
  }
  for(let i=0;i<14;i++){
    const t=i/13,z=.216*Math.cos(t*6.28),h=.22*Math.sin(t*6.28);
    line(i%4?plain:steel,[[-.95,2.43,z*.45],[-1.42,2.28+h,z],[-1.88,2.38+h,z],[-2.16+h*.55,2.73+h,z*.91],[-2.03+h*.62,3.14+h,z*.7]],.029);
  }
  for(const [x,y,z,angle] of [[2.34,3.35,.25,-1.23],[1.94,2.24,-.25,.4]]){
    detail(plain,new THREE.CylinderGeometry(.085,.124,.166,12).rotateZ(angle).translate(x,y,z));
    boss(steel,x-.062,y+.059,z,.116,.085,.108,angle);
  }
  // Gorget, visored helm, gauntlet and curved quillons.
  for(let i=0;i<3;i++)boss(steel,.127,4.065+i*.055,0,.24-i*.024,.061,.247-i*.025);
  boss(plain,.19,4.39,0,.221,.215,.202);
  boss(recess,.361,4.332,0,.062,.032,.161);
  boss(steel,.35,4.255,0,.088,.08,.157);
  for(let i=-3;i<=3;i++)boss(recess,.441-.003*i*i,4.254,i*.032,.008,.032,.009);
  line(relief,[[.004,4.41,0],[.15,4.611,0],[.31,4.586,0],[.41,4.4,0]],.02);
  for(let j=0;j<4;j++)boss(steel,-.106+.036*j,4.85,.398,.026,.076,.064);
  line(steel,[[-.26,4.64,.36],[-.15,4.72,.36],[-.132,4.86,.36],[-.15,5,.36],[-.26,5.08,.36]],.029);
  line(relief,[[-.16,4.86,.376],[-.79,4.86,.376],[-1.35,4.86,.376]],.009);
  boss(relief,.12,4.86,.36,.065,.066,.062);
  for(const [w,h,y] of [[.046,.55,0],[.32,.048,.15],[.4,.048,.02]])
    lmAdd(shield,new THREE.BoxGeometry(w,h,.031).translate(0,y,-.045),relief);
  const rim=sh.getPoints(20);
  lmAdd(shield,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim.slice(0,-1).map(p=>new THREE.Vector3(p.x,p.y,-.034)),true),80,.018,6,true),steel);
  shield.scale.setScalar(1.26);
  detail.finish();
  acc.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  // round red granite pedestal on a pale paved circle
  const gy = H(VYT.x, VYT.z), granite = new THREE.MeshStandardMaterial({ color: 0x8e5d4f, roughness: 0.32, metalness: 0.05, normalMap: T.groundN, normalScale: new THREE.Vector2(0.1, 0.1) });
  const joints=new THREE.MeshStandardMaterial({color:0xb99781,roughness:.82});
  const paving=castleParts(grp);
  for(let i=0;i<24;i++)paving(joints,new THREE.BoxGeometry(.012,.006,2.87).translate(0,.002,3.155).rotateY(i*Math.PI/12));
  for(const r of [2.97,4.53])paving(joints,new THREE.TorusGeometry(r,.009,5,96).rotateX(Math.PI/2));
  paving.finish();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.75, 1.4, 72).translate(0, -0.7, 0), granite); ped.castShadow = ped.receiveShadow = true; grp.add(ped);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.2, 48).translate(0, 0.1, 0), plain); grp.add(disc);
  const pv = T.tiles.map.clone(); pv.repeat.set(26 / T.tiles.scale, 26 / T.tiles.scale); pv.needsUpdate = true;
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(13, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pv, color: 0xd6d3cc, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  plaza.position.y = -0.48; plaza.receiveShadow = true; grp.add(plaza);
  m.position.y = 0.2; acc.position.y = 0.2; grp.position.set(VYT.x, gy + 0.55, VYT.z); grp.rotation.y = VYT.rot;
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  return grp;
}
let vytGroup = null;
function placeStatue() {
  if (!vytGroup) vytGroup = buildStatue(); TGT.add(vytGroup);
  const ring = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; ring.push(VYT.x + Math.cos(a) * 4.8, VYT.z + Math.sin(a) * 4.8); }
  const b = { x0: VYT.x - 5, x1: VYT.x + 5, z0: VYT.z - 5, z1: VYT.z + 5, r: [ring], top: 10, base: 0, ck: CK.key };
  for (let gx = Math.floor(b.x0 / 40); gx <= Math.floor(b.x1 / 40); gx++) for (let gz = Math.floor(b.z0 / 40); gz <= Math.floor(b.z1 / 40); gz++) { const k = gx + ',' + gz; if (!colGrid.has(k)) colGrid.set(k, []); colGrid.get(k).push(b); CK.col.add(k); }
}
