let NOISE = null, BIG = [];
const bigNear = () => BIG.filter(b => b.bb[0] < G.x1 && b.bb[2] > G.x0 && b.bb[1] < G.z1 && b.bb[3] > G.z0).map(b => b.e);
function paintAreas(g, rg, areas, gmg) {
  const GREEN = new Set([1, 2, 3, 4, 5, 11, 12]);
  areas = areas.slice().sort((p, q) => ORDER.indexOf(p[1]) - ORDER.indexOf(q[1]));
  for (const [pg, k] of areas) { if (!(k in AREA_COL)) continue; if (k === 18 && PAVED.some(b => inBox(b, pg))) continue;
    const path = new Path2D(); for (const r of ringsM(pg)) { path.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) path.lineTo(r[i], r[i + 1]); path.closePath(); }
    if (gmg && GREEN.has(k)) gmg.fill(path, 'evenodd');
    g.fillStyle = AREA_COL[k]; g.fill(path, 'evenodd'); if (rg) { rg.fillStyle = `rgb(0,${AREA_ROUGH[k] || 245},0)`; rg.fill(path, 'evenodd'); } }
}
function groundMesh(n, mat, yOff = 0) {
  const nz = Math.max(1, Math.round(n * G.d / G.w));
  const count=(nz+1)*(n+1), len=count+(yOff?0:4*n);
  const pos=new Float32Array(len*3),uv=new Float32Array(len*2),uv1=new Float32Array(len*2),idx=[];
  for (let j = 0, p = 0; j <= nz; j++) for (let i = 0; i <= n; i++, p++) { const x = G.x0 + i * G.w / n, z = G.z0 + j * G.d / nz; pos.set([x, H(x, z) + yOff, z], p * 3); uv.set([i / n, 1 - j / nz], p * 2); uv1.set([x / 6, z / 6], p * 2); }
  if(!yOff){
    const grid=io.grids.get(n); for(const i of grid)idx.push(i);
    // Clockwise perimeter with a vertical skirt under each mixed-resolution edge.
    const edge=[];
    for(let i=0;i<n;i++)edge.push(i);
    for(let i=0;i<n;i++)edge.push(i*(n+1)+n);
    for(let i=0;i<n;i++)edge.push(count-1-i);
    for(let i=0;i<n;i++)edge.push((n-i)*(n+1));
    edge.forEach((a,i)=>{
      const j=(i+1)%edge.length,b=edge[j],p=count+i,q=count+j;
      pos.set([pos[3*a],pos[3*a+1]-10,pos[3*a+2]],3*p);
      for(const v of [uv,uv1])v.set([v[a*2],v[a*2+1]],p*2);
      idx.push(a,b,p,p,b,q);
    });
  }else for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c2 = a + n + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  if (!yOff) { // the skirt must not tilt the light on the chunk edge: take edge normals from the terrain itself, equal on both sides of a border
    const N = geo.attributes.normal, e = 4, fix = (p, x, z) => { const nx = H(x - e, z) - H(x + e, z), nz2 = H(x, z - e) - H(x, z + e), l = Math.hypot(nx, 2 * e, nz2); N.setXYZ(p, nx / l, 2 * e / l, nz2 / l); };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= n; i++) if (!i || !j || i === n || j === nz) fix(j * (n + 1) + i, G.x0 + i * G.w / n, G.z0 + j * G.d / nz);
    for (let p = count; p < len; p++) fix(p, pos[p * 3], pos[p * 3 + 2]);
  }
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
}
function buildGround(lite) { // one 500 m chunk of painted, draped terrain
  const PX = [512, 512, 192, 96][CK.level], s = PX / G.w, c = cv(PX), g = c.getContext('2d'), RP = [256,256,64,32][CK.level], rs = RP / G.w, rc = cv(RP), rg = rc.getContext('2d');
  const urban = PAVED.some(b => b[0] < G.x1 && b[2] > G.x0 && b[1] < G.z1 && b[3] > G.z0);
  g.fillStyle = '#6b6f50'; g.fillRect(0, 0, PX, PX); g.fillStyle = '#7d786f'; for (const b of PAVED) g.fillRect((b[0] - G.x0) * s, (b[1] - G.z0) * s, (b[2] - b[0]) * s, (b[3] - b[1]) * s); // paved centre only inside its boxes
  rg.fillStyle = 'rgb(0,225,0)'; rg.fillRect(0, 0, RP, RP);
  g.setTransform(s, 0, 0, s, -G.x0 * s, -G.z0 * s); rg.setTransform(rs, 0, 0, rs, -G.x0 * rs, -G.z0 * rs);
  const gm = cv(Math.round(G.w / 4)), gmg = gm.getContext('2d', { willReadFrequently: true }); gmg.setTransform(0.25, 0, 0, 0.25, -G.x0 / 4, -G.z0 / 4); gmg.fillStyle = '#fff';
  paintAreas(g, rg, D.a.concat(bigNear()), gmg);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.35; g.globalCompositeOperation = 'overlay';
  if (!NOISE) NOISE = field(512, (u, v) => { const n = fbm(u * 10, v * 10, 10, 5, 9) * 255; return [n, n, n]; });
  g.drawImage(NOISE, 0, 0, PX, PX); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const gd = gmg.getImageData(0, 0, gm.width, gm.height).data, gx0 = G.x0, gz0 = G.z0, gw = gm.width;
  greenAt = (x, z) => { const i = Math.floor((x - gx0) / 4), j = Math.floor((z - gz0) / 4); return i >= 0 && j >= 0 && i < gw && j < gw && gd[(j * gw + i) * 4] > 100; };
  if (!T.groundN1) { T.groundN1 = T.groundN.clone(); T.groundN1.channel = 1; T.groundN1.needsUpdate = true; }
  const mat = new THREE.MeshStandardMaterial({ map: tex(c, true, false), roughnessMap: tex(rc, false, false), normalMap: T.groundN1, normalScale: new THREE.Vector2(0.8, 0.8), metalness: 0 });
  const gmask = lite ? null : grassMask(lite); if (gmask) { CK.mask=gmask; grassGround(mat, gmask); } noMirror(mat);
  mat.userData.own = true; TGT.add(groundMesh(lite ? 25 : 60, mat));
}
function buildFarGround(ov, mr) { // whole-city landscape under the streamed chunks, seen from the air
  const PX = 4096, s = PX / G.w, PZ = Math.round(G.d * s), c = cv(PX, PZ), g = c.getContext('2d');
  g.fillStyle = '#6b6f50'; g.fillRect(0, 0, PX, PZ); g.setTransform(s, 0, 0, s, -G.x0 * s, -G.z0 * s);
  paintAreas(g, null, ov.a.concat(BIG.map(b => b.e)));
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#55575a';
  for (const [l, k, w] of mr.roads) { if (k > 3) continue; g.lineWidth = Math.max(w, 6); g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.3; g.globalCompositeOperation = 'overlay'; g.drawImage(field(512, (u, v) => { const n = fbm(u * 10, v * 10, 10, 5, 4) * 255; return [n, n, n]; }), 0, 0, PX, PZ);
  const fm = new THREE.MeshStandardMaterial({ map: tex(c, true, false), roughness: 0.95, metalness: 0 }); noMirror(fm);
  fm.onBeforeCompile = sh => { // coarse 40 m landscape: hidden wherever a detailed chunk is loaded, so it never shows through cuttings and banks
    sh.uniforms.uLoaded = { value: FARMASK.tex };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWXZ; uniform sampler2D uLoaded;').replace('void main() {', 'void main() {\n  if (texture2D(uLoaded, (floor(vWXZ / ' + CH.toFixed(1) + ') + 80.5) / 160.0).r > 0.5) discard;');
  };
  fm.customProgramCacheKey = () => 'farground';
  const m = groundMesh(Math.round(G.w / 40), fm, -1.4); scene.add(m);
  const far = new THREE.Mesh(new THREE.RingGeometry(Math.hypot(G.w, G.d) / 2 - 200, 40000, 64, 1).rotateX(-Math.PI / 2), noMirror(new THREE.MeshStandardMaterial({ color: 0x5d6a45, roughness: 1 })));
  far.position.set((G.x0 + G.x1) / 2, 40, (G.z0 + G.z1) / 2); scene.add(far);
}

const FARMASK = { d: new Uint8Array(160 * 160 * 4), tex: null };
FARMASK.tex = new THREE.DataTexture(FARMASK.d, 160, 160); FARMASK.tex.magFilter = FARMASK.tex.minFilter = THREE.NearestFilter; FARMASK.tex.needsUpdate = true;
function farMask(cx, cz, on) { // is a detailed chunk standing here? The far landscape is cut away under it. Yes or no, never a count: a block that was replaced by a finer one was counted twice, and left a white hole behind for good
  const i = cx + 80, j = cz + 80; if (i < 0 || j < 0 || i > 159 || j > 159) return; FARMASK.d[(j * 160 + i) * 4] = on ? 255 : 0; FARMASK.tex.needsUpdate = true;
}
