// --- St Michael the Archangel church (Soboras), Nepriklausomybės aikštė: a hand-built model ---
const SOB = { x: 2257.3, z: 18.3, a: Math.atan2(2.0, 26.9), towers: [[2271.8, 4.9], [2244.9, 2.9], [2242.6, 31.6], [2269.7, 33.6]] };
let sobGroup = null, sobRing = null;
function normalRect(hc, k) { // height canvas -> normal map, any size, wrapping
  const W = hc.width, Hh = hc.height, src = hc.getContext('2d').getImageData(0, 0, W, Hh).data, c = cv(W, Hh), g = c.getContext('2d'), im = g.createImageData(W, Hh), d = im.data;
  const hv = (x, y) => src[(((y + Hh) % Hh) * W + ((x + W) % W)) * 4] / 255;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const dx = (hv(x + 1, y) - hv(x - 1, y)) * k, dy = (hv(x, y + 1) - hv(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4; d[o] = (-dx / l * 0.5 + 0.5) * 255; d[o + 1] = (dy / l * 0.5 + 0.5) * 255; d[o + 2] = (1 / l * 0.5 + 0.5) * 255; d[o + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
// paints albedo, height and roughness from one drawing in metres (y up); t = [colour, height 0-255, roughness 0-255]
function paintSet(wM, hM, ppm, draw, k = 3) {
  const W = Math.round(wM * ppm), Hh = Math.round(hM * ppm), out = {};
  for (const mode of ['a', 'h', 'r']) {
    const c = cv(W, Hh), g = c.getContext('2d', { willReadFrequently: mode === 'h' }); g.setTransform(ppm, 0, 0, -ppm, 0, Hh);
    const F = t => mode === 'a' ? t[0] : `rgb(${mode === 'h' ? t[1] : t[2]},${mode === 'h' ? t[1] : t[2]},${mode === 'h' ? t[1] : t[2]})`;
    draw(g, F, mode); out[mode] = c;
  }
  const g = out.a.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.18; g.globalCompositeOperation = 'multiply';
  g.drawImage(field(256, (u, v, x, y) => { const n = 200 + fbm(u * 8, v * 8, 8, 4, 41) * 55; return [n, n, n - 4]; }), 0, 0, W, Hh); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  return { a: out.a, n: normalRect(out.h, k), r: out.r, h: out.h };
}
function setTex(s, rx = 1, ry = 1) { const f = (c, srgb) => { const t = tex(c, srgb); t.repeat.set(rx, ry); return t; }; return { map: f(s.a, true), normal: f(s.n, false), rough: f(s.r, false), height: s.h ? f(s.h, false) : null }; }
const PLS = ['#efece4', 150, 205], RAI = ['#f7f5ef', 205, 195], DEEP = ['#d8d3c8', 95, 215], GLS = ['#29323a', 35, 40], FRM = ['#f9f7f2', 220, 185], WOOD = ['#4a3426', 90, 175], LAT = ['#b9b3a7', 80, 225], OPEN = ['#1c2024', 25, 245];
function archP(g, xc, y0, w, h) { g.beginPath(); g.moveTo(xc - w / 2, y0); g.lineTo(xc - w / 2, y0 + h - w / 2); g.arc(xc, y0 + h - w / 2, w / 2, Math.PI, 0, true); g.lineTo(xc + w / 2, y0); g.closePath(); }
function archWin(g, F, xc, y0, w, h, glass = GLS) {
  winRec('arch', xc, y0, w, h);
  archP(g, xc, y0, w + 0.5, h + 0.3); g.fillStyle = F(FRM); g.fill(); archP(g, xc, y0 + 0.15, w, h); g.fillStyle = F(glass); g.fill();
  if (glass === GLS) { g.fillStyle = F(FRM); g.fillRect(xc - 0.03, y0 + 0.15, 0.06, h - w / 2); g.fillRect(xc - w / 2, y0 + h * 0.62, w, 0.06); }
  g.fillStyle = F(RAI); g.fillRect(xc - 0.18, y0 + h + 0.05, 0.36, 0.4); // keystone
}
function lattice(g, F, x, y, w, h) { g.fillStyle = F(RAI); g.fillRect(x - 0.12, y - 0.12, w + 0.24, h + 0.24); g.fillStyle = F(LAT); g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = F(RAI); g.lineWidth = 0.07; for (let t = -h; t < w + h; t += 0.32) { g.beginPath(); g.moveTo(x + t, y); g.lineTo(x + t + h, y + h); g.moveTo(x + t, y + h); g.lineTo(x + t + h, y); g.stroke(); } g.restore(); }
function cornice(g, F, w, y0, y1) { g.fillStyle = F(RAI); g.fillRect(0, y0, w, y1 - y0); g.fillStyle = F(DEEP); for (let x = 0.1; x < w; x += 0.3) g.fillRect(x, y0 - 0.18, 0.15, 0.18); g.fillStyle = F(DEEP); g.fillRect(0, y0 + (y1 - y0) * 0.45, w, 0.06); }
function arcade(g, F, w, y) { g.strokeStyle = F(RAI); g.lineWidth = 0.08; for (let x = 0.25; x < w; x += 0.5) { g.beginPath(); g.arc(x, y, 0.22, Math.PI, 0, true); g.stroke(); } }
function makeSoborasTextures() {
  const S = {};
  S.wall = paintSet(4, 17, 48, (g, F) => { g.fillStyle = F(PLS); g.fillRect(0, 0, 4, 17); g.fillStyle = F(RAI); g.fillRect(0, 0, 0.3, 17); g.fillRect(3.7, 0, 0.3, 17);
    g.fillRect(0, 3.0, 4, 0.35); lattice(g, F, 1.15, 1.0, 1.7, 1.5); archWin(g, F, 2, 4.8, 1.45, 6.6); g.fillStyle = F(RAI); g.fillRect(0, 13.4, 4, 0.3); arcade(g, F, 4, 14.4); cornice(g, F, 4, 15.6, 17); });
  S.front = paintSet(18, 28, 32, (g, F) => { g.fillStyle = F(PLS); g.fillRect(0, 0, 18, 28); g.fillStyle = F(RAI); g.fillRect(0, 0, 0.6, 19); g.fillRect(17.4, 0, 0.6, 19); g.fillRect(0, 3.0, 18, 0.35);
    archP(g, 9, 0, 4.4, 7.6); g.fillStyle = F(RAI); g.fill(); archP(g, 9, 0, 3.2, 6.6); g.fillStyle = F(WOOD); g.fill(); g.fillStyle = F(['#3a281d', 70, 180]); g.fillRect(8.97, 0, 0.06, 5); for (const y of [1.2, 2.8, 4.4]) { g.fillRect(7.6, y, 1.2, 0.05); g.fillRect(9.2, y, 1.2, 0.05); }
    lattice(g, F, 2.0, 1.0, 1.8, 1.5); lattice(g, F, 14.2, 1.0, 1.8, 1.5); archWin(g, F, 9, 9.0, 2.8, 8.0); archWin(g, F, 2.9, 4.8, 1.4, 6.4); archWin(g, F, 15.1, 4.8, 1.4, 6.4);
    g.fillStyle = F(RAI); g.fillRect(0, 13.4, 18, 0.3); cornice(g, F, 18, 17.9, 19.2);
    g.beginPath(); g.arc(9, 19, 8.95, 0, Math.PI, false); g.arc(9, 19, 8.1, Math.PI, 0, true); g.closePath(); g.fillStyle = F(RAI); g.fill();
    g.beginPath(); g.arc(9, 19, 7.7, 0, Math.PI, false); g.arc(9, 19, 7.45, Math.PI, 0, true); g.closePath(); g.fillStyle = F(DEEP); g.fill();
    archWin(g, F, 9, 20.0, 2.4, 5.2); g.fillStyle = F(RAI); for (const x of [4.6, 13.4]) { g.fillRect(x - 0.12, 21.6, 0.24, 1.6); g.fillRect(x - 0.55, 22.55, 1.1, 0.24); } });
  S.drum = paintSet(2 * Math.PI * 9 / 12, 9, 40, (g, F) => { const w = 2 * Math.PI * 9 / 12; g.fillStyle = F(PLS); g.fillRect(0, 0, w, 9); g.fillStyle = F(RAI); g.fillRect(0, 0, w, 0.5); archWin(g, F, w / 2, 1.2, 1.5, 6.2); arcade(g, F, w, 8.1); g.fillRect(0, 8.4, w, 0.6); });
  S.tower = paintSet(2 * Math.PI * 3.6 / 8, 8, 48, (g, F) => { const w = 2 * Math.PI * 3.6 / 8; g.fillStyle = F(PLS); g.fillRect(0, 0, w, 8); g.fillStyle = F(RAI); g.fillRect(0, 0, w, 0.4); archWin(g, F, w / 2, 1.3, 1.2, 5.2, OPEN); g.fillStyle = F(RAI); g.fillRect(0, 7.3, w, 0.7); });
  S.metal = paintSet(2, 2, 128, (g, F) => { g.fillStyle = F(['#596a7b', 128, 100]); g.fillRect(0, 0, 2, 2); for (let i = 0; i < 40; i++) { const x = ih(i, 3, 5) * 2, y = ih(i, 4, 5) * 2, w = 0.02 + ih(i, 5, 5) * 0.05; g.fillStyle = F([ih(i, 6, 5) > 0.5 ? '#61727f' : '#52636f', 128, 85 + ih(i, 7, 5) * 40]); g.fillRect(x, y, w, 0.6); } g.fillStyle = F(['#6b7c8b', 215, 80]); g.fillRect(0, 0, 0.05, 2); g.fillRect(1, 0, 0.05, 2); g.fillStyle = F(['#53636f', 90, 110]); g.fillRect(0, 0.99, 2, 0.03); }, 2.5);
  // Leaded panes in the central drum. Clip the tracery to the round heads.
  for(const [canvas,ink] of [[S.drum.a,'#948d78'],[S.drum.h,'#595959'],[S.drum.r,'#777777']]){
    const g=canvas.getContext('2d'),x=canvas.width/80;
    g.save();g.setTransform(40,0,0,-40,0,canvas.height);
    archP(g,x,1.35,1.5,6.2);g.clip();g.strokeStyle=ink;g.lineWidth=.035;
    for(let i=0;i<8;i++){
      const y=1.6+i*.74;
      g.beginPath();g.arc(x,y,.315,0,Math.PI*2);g.stroke();
      for(const s of [-1,1]){
        g.beginPath();g.moveTo(x,y+.34);g.lineTo(x+s*.65,y);g.lineTo(x,y-.34);g.stroke();
      }
    }
    g.beginPath();g.arc(x,6.79,.57,0,Math.PI*2);g.stroke();g.restore();
  }
  S.drum.n=normalRect(S.drum.h,3);
  // Standing seams and folded zinc lozenges are separate from the barrel roofs.
  S.zinc = paintSet(2, 2, 128, (g,F) => {
    g.fillStyle=F(['#8b9cab',127,131]); g.fillRect(0,0,2,2);
    for(let j=0;j<=4;j++)for(let i=-1;i<=2;i++) {
      const x=i+(j%2)*.5, y=j*.5, p=ih(i===2?0:i,j%4,9);
      g.beginPath(); g.moveTo(x,y+.5); g.lineTo(x+.5,y); g.lineTo(x,y-.5); g.lineTo(x-.5,y); g.closePath();
      g.fillStyle=F([['#8499aa','#94a6b5','#8da2b1','#879baa'][Math.floor(p*4)],125+p*8,105+p*43]);g.fill();
      g.strokeStyle=F(['#425968',82,163]);g.lineWidth=.016;g.stroke();
      g.fillStyle=F(['#b2c2cb',178,98]);g.fillRect(x-.012,y-.447,.024,.024);
    }
  },1.65);
  return S;
}
function worldUV(geo, su, sv) { const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const u = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i); uv.setXY(i, u / su, p.getY(i) / sv); } uv.needsUpdate = true; return geo; }
function crossGeo(h) { const parts = [new THREE.BoxGeometry(0.2, h, 0.2).translate(0, h / 2, 0), new THREE.BoxGeometry(h * 0.48, 0.18, 0.18).translate(0, h * 0.7, 0), new THREE.SphereGeometry(0.28, 12, 8).translate(0, 0, 0)];
  for (const [x, y] of [[0, h], [-h * 0.24, h * 0.7], [h * 0.24, h * 0.7]]) parts.push(new THREE.SphereGeometry(0.11, 8, 6).translate(x, y, 0));
  return mergeGeometries(parts.map(g => g.toNonIndexed())); }
function domeGeo(R, H, seg = 48) { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, R * Math.pow(Math.cos(t), 0.8) * (1 + 0.05 * Math.sin(2 * t))), H * Math.sin(t))); } return [new THREE.LatheGeometry(pts, seg), pts]; }
function buildSoboras() {
  const S = makeSoborasTextures(), grp = new THREE.Group(), add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; };
  const plaster = (set, extra = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ map: set.map, normalMap: set.normal, roughnessMap: set.rough, roughness: 1, metalness: 0, emissive: 0x2b2722, emissiveIntensity: 0.04 + 1.5 * night }, extra)); facadeMats.push(m); if (set.height) pomH(m, set.height, 0.22, 'sob'); return glassInterior(m, { paint: true, hall: true, d: 18 }); };
  const mWall = plaster(setTex(S.wall)), mFront = plaster(setTex(S.front)), mDrum = plaster(setTex(S.drum, 12, 1)), mTower = plaster(setTex(S.tower, 8, 1)), mApse = plaster(setTex(S.wall, 6, 1));
  const mWhite = new THREE.MeshStandardMaterial({ color: 0xf3f0e9, roughness: 0.72, normalMap: T.groundN, normalScale: new THREE.Vector2(0.15, 0.15), emissive: 0x2b2722, emissiveIntensity: 0.04 + 1.5 * night }); facadeMats.push(mWhite);
  const metal = (rx, ry) => { const s = setTex(S.metal, rx, ry); return new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normal, roughnessMap: s.rough, roughness: 1, metalness: 0.62, color: 0xdde6ef }); };
  const mCap = new THREE.MeshStandardMaterial({ color: 0x34383d, metalness: 0.35, roughness: 0.45 });
  const seam = new THREE.MeshStandardMaterial({color:0x455b6a,metalness:.43,roughness:.48});
  const zinc=(rx,ry)=>{
    const s=setTex(S.zinc,rx,ry);
    return new THREE.MeshStandardMaterial({map:s.map,normalMap:s.normal,roughnessMap:s.rough,roughness:1,metalness:.38});
  };
  const mainZinc=zinc(27,7), sideZinc=zinc(13,4);
  // Merge all the repeated ornaments by material once, including the four belfries.
  const trim=new Map();
  function detail(m,g) {
    if(!trim.has(m))trim.set(m,[]);
    trim.get(m).push(g.index ? g.toNonIndexed() : g);
  }
  function arcades(x,z,r,y,n,angle,small=false,apse=false) {
    const a=angle/n, w=2*r*Math.sin(a/2), spring=apse?10.84:small?4.75:6.8;
    const scale=small?.7:1;
    for(let i=0;i<n;i++) {
      const t=(i+.5)*a;
      const radial=(g,h,d=0)=>g.translate(0,y+h,r+d).rotateY(t).translate(x,0,z);
      for(const [radius,thick,d] of [[.45,.12,.02],[.365,.08,.15]]) {
        detail(mWhite,radial(new THREE.TorusGeometry(w*radius,thick*scale,5,20,Math.PI),spring,d));
      }
      for(let j=0;j<11;j++) {
        const q=(j+.5)*Math.PI/11,rr=.405*w;
        const stone=new THREE.BoxGeometry(.115*w,.058*w,.24*scale).translate(0,rr,0).rotateZ(q-Math.PI/2);
        detail(mWhite,radial(stone,spring,.145*scale));
      }
      for(const offset of [-1,1]) {
        const az=i*a+offset*.26*scale/r;
        const col=(g,h)=>g.translate(0,y+h,r+.14*scale).rotateY(az).translate(x,0,z);
        const base=apse?3.38:.64;
        detail(mWhite,col(new THREE.CylinderGeometry(.196*scale,.22*scale,spring-base,9),(spring+base)/2));
        detail(mCap,col(new THREE.CylinderGeometry(.275*scale,.2*scale,.26*scale,9),spring-.25*scale));
        for(const h of [base,base+.24*scale,spring-.44*scale,spring])detail(mWhite,col(new THREE.CylinderGeometry(.284*scale,.28*scale,.115*scale,9),h));
      }
    }
  }
  function cupola(x,y,z,r,h,large) {
    const [shell,points]=domeGeo(r,h,large?72:48);
    detail(large?mainZinc:sideZinc,shell.translate(x,y,z));
    const n=large?32:16;
    for(let i=0;i<n;i++){
      const t=i*Math.PI*2/n;
      const curve=new THREE.CatmullRomCurve3(points.slice(0,23).map(p=>new THREE.Vector3(x+(p.x+.035)*Math.sin(t),y+p.y,z+(p.x+.035)*Math.cos(t))));
      detail(seam,new THREE.TubeGeometry(curve,large?20:12,large?.071:.049,4));
    }
    detail(seam,new THREE.CylinderGeometry(r+.04,r+.13,.32,n*2).translate(x,y,z));
    const k=large?1:.54;
    for(const [a,b,c,d] of [[1.03,1.49,.22,.02],[.47,1.03,.43,.32],[.36,.55,.13,.61],[.135,.36,.48,.9]])
      detail(mCap,new THREE.CylinderGeometry(a*k,b*k,c*k,20).translate(x,y+h+d*k,z));
    const base=y+h+1.17*k;
    detail(mCap,new THREE.SphereGeometry(.24*k,12,8).translate(x,base,z));
    if(large){
      detail(mCap,new THREE.BoxGeometry(.092,3.54,.092).translate(x,base+1.77,z));
      detail(mCap,new THREE.BoxGeometry(1.43,.094,.094).translate(x,base+2.67,z));
      for(const [u,v] of [[-.76,2.67],[.76,2.67],[0,3.58],[0,2.67]])detail(mCap,new THREE.TorusGeometry(.125,.042,6,12).translate(x+u,base+v,z));
    }else detail(mCap,new THREE.CylinderGeometry(.014,.055,1.37,7).translate(x,base+.68,z));
  }
  const mStone = new THREE.MeshStandardMaterial({ color: 0xac8d87, roughness: 0.65, normalMap: T.groundN, normalScale: new THREE.Vector2(0.4, 0.4) });
  // ground under the church
  const cs = Math.cos(SOB.a), sn = Math.sin(SOB.a), toW = (u, v) => [SOB.x + u * cs - v * sn, SOB.z + u * sn + v * cs];
  const plan = [[-24, -11], [-16, -11], [-16, -16], [-11, -16], [-11, -24], [11, -24], [11, -16], [16, -16], [16, -9], [21, -9], [21, -8.5], [29.5, -3], [29.5, 3], [21, 8.5], [21, 9], [16, 9], [16, 16], [11, 16], [11, 24], [-11, 24], [-11, 16], [-16, 16], [-16, 11], [-24, 11]];
  let gmin = 1e9, gmax = -1e9; for (const [u, v] of plan) { const [x, z] = toW(u, v); const h = H(x, z); gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); }
  const top = Math.max(gmax + 0.35, (gmin + gmax) / 2 + 1.0), Pd = top - gmin + 1.5;
  sobRing = []; for (const [u, v] of plan) sobRing.push(...toW(u, v)); sobRing.base = gmin; sobRing.top = top + 52;
  // granite plinth and steps on three sides
  const shp = new THREE.Shape(plan.map(([u, v]) => new THREE.Vector2(u, -v)));
  add(new THREE.ExtrudeGeometry(shp, { depth: Pd, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -Pd, 0), mStone);
  for (let k = 0; k < 4; k++) { const y1 = -(k + 1) * 0.3, d = (k + 1) * 0.42, w = 8 + k * 0.4;
    add(new THREE.BoxGeometry(d, Pd + y1, 2 * w).translate(-24 - d / 2, (y1 - Pd) / 2, 0), mStone, false);
    for (const sg of [-1, 1]) add(new THREE.BoxGeometry(2 * w, Pd + y1, d).translate(0, (y1 - Pd) / 2, sg * (24 + d / 2)), mStone, false); }
  // main volumes: central block and four arms with barrel vaults
  add(worldUV(new THREE.BoxGeometry(30, 17, 30).translate(0, 8.5, 0), 4, 17), mWall);
  add(worldUV(new THREE.BoxGeometry(22, 19, 18).translate(-11, 9.5, 0), 4, 19), mWall);
  add(worldUV(new THREE.BoxGeometry(21, 19, 18).translate(10.5, 9.5, 0), 4, 19), mWall);
  add(worldUV(new THREE.BoxGeometry(18, 19, 44).translate(0, 9.5, 0), 4, 19), mWall);
  const mRoof = metal(14, 6);
  const barrel = L => new THREE.CylinderGeometry(9.3, 9.3, L, 40, 1, true, Math.PI, Math.PI).rotateZ(-Math.PI / 2);
  add(barrel(22.4).translate(-11, 19, 0), mRoof); add(barrel(21.4).translate(10.5, 19, 0), mRoof); add(barrel(44.4).rotateY(Math.PI / 2).translate(0, 19, 0), mRoof);
  add(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2).translate(0, 17.02, 0), mRoof, false);
  // arched end facades (gables)
  const fs = new THREE.Shape(); fs.moveTo(-9, 0); fs.lineTo(9, 0); fs.lineTo(9, 19); fs.absarc(0, 19, 9, 0, Math.PI, false); fs.lineTo(-9, 0);
  const front = () => { const g = new THREE.ShapeGeometry(fs, 32), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 9) / 18, p.getY(i) / 28); return g; };
  add(front().rotateY(-Math.PI / 2).translate(-22.03, 0, 0), mFront); add(front().rotateY(Math.PI / 2).translate(21.03, 0, 0), mFront);
  add(front().rotateY(Math.PI).translate(0, 0, -22.03), mFront); add(front().translate(0, 0, 22.03), mFront);
  // moulded arch rims over each gable
  const rim = new THREE.TorusGeometry(9.05, 0.32, 8, 40, Math.PI);
  for (const [ry, x, z] of [[Math.PI / 2, -22.1, 0], [Math.PI / 2, 21.1, 0], [0, 0, -22.1], [0, 0, 22.1]]) add(rim.clone().rotateY(ry).translate(x, 19, z), mWhite);
  // east apse with half dome
  add(new THREE.CylinderGeometry(7.6, 7.6, 15, 32, 1, true, 0, Math.PI).translate(21, 7.5, 0), mApse);
  add(new THREE.CylinderGeometry(8.0, 8.0, 0.8, 32, 1, false, 0, Math.PI).translate(21, 15.2, 0), mWhite);
  add(new THREE.SphereGeometry(7.9, 32, 10, Math.PI / 2, Math.PI, 0, Math.PI / 2).translate(21, 15.6, 0), metal(10, 3));
  arcades(21,0,7.6,0,6,Math.PI,false,true);
  for(const [h,r] of [[.28,7.83],[3.32,7.82],[14.12,7.84],[15.65,8.05]])
    detail(h===15.65?seam:mWhite,new THREE.CylinderGeometry(r,r-.06,.24,36,1,false,0,Math.PI).translate(21,h,0));
  // Entrance archivolts with recessed coffer strips and bands of projecting stone.
  for(const rot of [-Math.PI/2,0,Math.PI]){
    const port=(g,h,d)=>g.translate(0,h,22.09+d).rotateY(rot);
    for(const [r,t,d] of [[7.92,.17,.1],[7.54,.12,.17],[7.15,.2,.26],[6.62,.12,.2]])
      detail(mWhite,port(new THREE.TorusGeometry(r,t,7,48,Math.PI),19,d));
    for(let i=0;i<33;i++){
      const a=(i+.5)*Math.PI/33-Math.PI/2;
      const block=(w,h,d)=>new THREE.BoxGeometry(w,h,d).translate(0,6.86,0).rotateZ(a);
      detail(mWhite,port(block(.58,.47,.23),19,.1));
      detail(mCap,port(block(.28,.22,.038),19,.23));
    }
    for(const s of [-1,1]){
      for(const h of [13.1,17.92,18.35,18.82])detail(mWhite,port(new THREE.BoxGeometry(5.42,.22,1.3).translate(s*6.16,0,0),h,.18));
      for(let j=0;j<12;j++)detail(mWhite,port(new THREE.BoxGeometry(.21,.32,.5).translate(s*(3.74+j*.44),0,0),17.68,.37));
    }
    for(const r of [1.76,2.1])detail(mWhite,port(new THREE.TorusGeometry(r,.125,6,24,Math.PI),5,.18));
    for(const s of [-1,1])detail(mWhite,port(new THREE.CylinderGeometry(.13,.15,5,10).translate(s*1.93,0,0),2.5,.18));
  }
  // paired columns with dark capitals at the west, north and south entrances
  const colG = mergeGeometries([new THREE.BoxGeometry(1.0, 0.6, 1.0).translate(0, 0.3, 0), new THREE.CylinderGeometry(0.34, 0.38, 10.2, 16).translate(0, 5.7, 0)].map(g => g.toNonIndexed()));
  const capG = new THREE.BoxGeometry(1.05, 0.95, 1.05).translate(0, 11.25, 0), entG = new THREE.BoxGeometry(2.3, 1.3, 1.2).translate(0, 12.35, 0);
  for (const [ux, uz, rot] of [[-22.7, 0, 0], [0, -22.7, 1], [0, 22.7, 1]]) for (const pc of [-8.4, -4.0, 4.0, 8.4]) {
    for (const o of [-0.45, 0.45]) {
      const c = pc + o, x = rot ? c : ux, z = rot ? uz : c;
      detail(mWhite,colG.clone().translate(x,0,z));detail(mCap,capG.clone().translate(x,0,z));
      for(const h of [.64,.86,10.48,10.71,11.74])detail(mWhite,new THREE.CylinderGeometry(.48,.46,.12,12).translate(x,h,z));
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        detail(mStone,new THREE.SphereGeometry(.14,6,4).scale(1,1.8,1).translate(x+.54*Math.sin(a),11.23,z+.54*Math.cos(a)));
      }
    }
    const x = rot ? pc : ux, z = rot ? uz : pc; detail(mWhite,(rot ? entG.clone() : entG.clone().rotateY(Math.PI / 2)).translate(x, 0, z)); }
  // central drum and the great ribbed dome
  add(new THREE.CylinderGeometry(10.2, 10.6, 2.4, 48).translate(0, 25.4, 0), mWhite);
  add(new THREE.CylinderGeometry(9, 9, 9, 48, 1, true).translate(0, 31.1, 0), mDrum);
  arcades(0,0,9,26.6,12,Math.PI*2);
  for(let i=0;i<144;i++)detail(mWhite,new THREE.BoxGeometry(.18,.2,.33).translate(0,35.6,9.43).rotateY(i*Math.PI/72));
  for(const [r,y] of [[10.5,26.62],[9.54,27.04],[9.96,36.55]])detail(seam,new THREE.CylinderGeometry(r,r,.15,64).translate(0,y,0));
  add(new THREE.CylinderGeometry(9.9, 9.4, 1.0, 48).translate(0, 36.1, 0), mWhite);
  cupola(0,36.6,0,9.5,9.6,true);
  // four corner bell towers
  for (const [tx, tz] of SOB.towers) { const dx = tx - SOB.x, dz = tz - SOB.z, u = dx * cs + dz * sn, v = -dx * sn + dz * cs;
    add(worldUV(new THREE.BoxGeometry(7.4, 4.2, 7.4).translate(u, 18.9, v), 4, 17), mWall);
    add(new THREE.CylinderGeometry(4.3, 4.3, 0.7, 24).translate(u, 21.3, v), mWhite);
    add(new THREE.CylinderGeometry(3.6, 3.6, 8, 32, 1, true).translate(u, 25.6, v), mTower);
    arcades(u,v,3.6,21.6,8,Math.PI*2,true);
    add(new THREE.CylinderGeometry(4.15, 3.85, 0.8, 32).translate(u, 30.0, v), mWhite);
    cupola(u,30.4,v,3.9,4.1,false);
  }
  // Circular timber seats in the wider corners of Nepriklausomybės aikštė.
  const timber=new THREE.MeshStandardMaterial({color:0x906147,roughness:.8});
  grp.userData.seats=[];
  for(const a of [-1,1])for(const b of [-1,1])for(const i of [0,1,2]) {
    const u=a*(29+i*3.8),v=b*(34-i*2.7),[x,z]=toW(u,v);
    const y=H(x,z)-top+.12;
    grp.userData.seats.push([x,z]);
    detail(mCap,new THREE.CylinderGeometry(1.11,1.03,.56,24).translate(u,y+.12,v));
    for(let j=0;j<28;j++)detail(timber,new THREE.BoxGeometry(.24,.09,.43).translate(0,0,1.1).rotateY(j*Math.PI/14).translate(u,y+.435,v));
  }
  for(const [m,parts] of trim) add(mergeGeometries(parts),m,m===mWhite||m===mainZinc||m===sideZinc);
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  grp.rotation.y = -SOB.a; grp.position.set(SOB.x, top, SOB.z); grp.userData.top = top;
  return grp;
}
function placeSoboras() {
  if (!sobGroup) sobGroup = buildSoboras();
  TGT.add(sobGroup);
  for(const [x,z] of sobGroup.userData.seats){
    const ring=[];
    for(let j=0;j<12;j++){const a=j*Math.PI/6;ring.push(x+1.31*Math.cos(a),z+1.31*Math.sin(a));}
    const seat={x0:x-1.31,x1:x+1.31,z0:z-1.31,z1:z+1.31,r:[ring],ck:CK.key};
    for(let i=Math.floor((x-1.7)/40);i<=Math.floor((x+1.7)/40);i++)for(let j=Math.floor((z-1.7)/40);j<=Math.floor((z+1.7)/40);j++){
      const k=i+','+j;if(!colGrid.has(k))colGrid.set(k,[]);colGrid.get(k).push(seat);CK.col.add(k);
    }
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < sobRing.length; i += 2) { x0 = Math.min(x0, sobRing[i]); x1 = Math.max(x1, sobRing[i]); z0 = Math.min(z0, sobRing[i + 1]); z1 = Math.max(z1, sobRing[i + 1]); }
  const b = { x0, x1, z0, z1, r: [sobRing], top: sobRing.top, base: sobRing.base, ck: CK.key };
  for (let gx = Math.floor(x0 / 40); gx <= Math.floor(x1 / 40); gx++) for (let gz = Math.floor(z0 / 40); gz <= Math.floor(z1 / 40); gz++) { const k = gx + ',' + gz; if (!colGrid.has(k)) colGrid.set(k, []); colGrid.get(k).push(b); CK.col.add(k); }
}
