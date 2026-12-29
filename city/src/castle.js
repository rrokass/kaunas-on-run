// --- Kaunas Castle: round tower, horseshoe bastion, north wing, curtain wall, moat and footbridge ---
const CAS = { x: -46.3, z: -184.0, r: 8.0, wall: [[-53.8, -185.4], [-130.5, -195.8]], bridgeAng: 15 };
let casGroup = null;
// Dry moat centre line in city metres. The 20 m DEM supplies the rim.
// The east crossing is anchored to the mapped timber bridge (-40.3 to 10.1).
const moatLine=[[-130,-169],[-109,-161],[-80,-155],[-56,-152],[-42,-152],
  [-31,-155],[-22,-162],[-16,-171],[-14,-183],[-16,-196],[-20,-207],
  [-20,-219],[-17,-229.32],[-15,-242]];
function castleMoat(x,z){
  if(x < -151 || x>6 || z < -251 || z > -131)return 0;
  let d2=Infinity;
  for(let i=1;i<moatLine.length;i++){
    const [a,b]=moatLine[i-1],[u,v]=moatLine[i],dx=u-a,dz=v-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    d2=Math.min(d2,(x-a-t*dx)**2+(z-b-t*dz)**2);
  }
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  const east=ease((-z-182)/39), west=ease((-x-56)/35);
  const width=15+4*east+3*west;
  const bank=ease((width-Math.sqrt(d2))/(width-3.4));
  return bank*(7.6-1.6*east)*ease((x+149)/42)*ease((z+250)/19);
}
function castleGrade(x,z,h){
  if(x < -100 || x > -56 || z < -270 || z > -226)return h;
  const t=clamp((19-Math.hypot(x-VYT.x,z-VYT.z))/6,0,1);
  return t? h+(Hbase(VYT.x,VYT.z)-h)*t*t*(3-2*t):h;
}
function visitCastle(target){
  const air=target==='castle-air', rider=target==='rider';
  if(flying!==air)toggleFly();
  const [x,z,tx,tz,pitch]=air?[13,-111,-64,-194,-.51]:
    rider?[-82,-259,-78.1,-248.4,.155]:[5,-229,-41,-192,.12];
  travel(x,z);
  player.feet=air?Hraw(x,z)+51:Math.max(groundAt(x,z),deckAt(x,z));
  player.ground=!air;
  player.yaw=Math.atan2(x-tx,z-tz);
  player.pitch=pitch;
}
function makeCastleTextures() {
  const S = {}, pick = (r, a) => a[(r() * a.length) | 0];
  S.brick = paintSet(2, 2, [128,192,256,512][quality.arch], (g, F) => { const r = rng(7), bh = 2 / 26, bw = 0.25; g.fillStyle = F(['#9b9387', 70, 235]); g.fillRect(0, 0, 2, 2);
    for (let row = 0; row < 26; row++) { const off = (row % 2) * bw / 2, dark = row % 13 === 4; for (let x = -off; x < 2; x += bw) { const col = dark ? pick(r, ['#6e3626', '#5e2e22', '#74402c']) : pick(r, ['#a4513a', '#9a4733', '#b25d41', '#8d432f', '#a95a3f', '#94503a', '#b86a4b']); g.fillStyle = F([col, 150 + r() * 70, 185 + r() * 45]); g.fillRect(x + 0.007, row * bh + 0.007, bw - 0.014, bh - 0.014); } } }, 2.2);
  S.stone = paintSet(2, 2, 128, (g, F) => { const r = rng(11); g.fillStyle = F(['#8a8378', 45, 240]); g.fillRect(0, 0, 2, 2);
    for (let i = 0; i < 85; i++) { const x = r() * 2, y = r() * 2, rx = 0.1 + r() * 0.17, ry = rx * (0.7 + r() * 0.3), col = pick(r, ['#7d7a74', '#8f8a80', '#6d6860', '#9a8f7f', '#7a6f62', '#a39a8c', '#5f5c58', '#8b7a68']), rot = r() * 3;
      for (const ox of [-2, 0, 2]) for (const oy of [-2, 0, 2]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, rot, 0, 7); g.fillStyle = F([col, 140, 205]); g.fill(); g.beginPath(); g.ellipse(x + ox - rx * 0.12, y + oy + ry * 0.12, rx * 0.65, ry * 0.6, rot, 0, 7); g.fillStyle = F([col, 210, 190]); g.fill(); } } }, 3.2);
  S.tiles = paintSet(2, 2, 128, (g, F) => { const r = rng(13), th = 0.2, tw = 0.2; g.fillStyle = F(['#6b2e1c', 40, 230]); g.fillRect(0, 0, 2, 2);
    for (let row = 9; row >= 0; row--) { const y = row * th, off = (row % 2) * tw / 2; for (let x = -off; x < 2; x += tw) { const col = pick(r, ['#b4532f', '#a84a2a', '#c05f37', '#9c4426', '#b8603a', '#a9512f']);
      g.beginPath(); g.moveTo(x + 0.01, y + th + 0.03); g.lineTo(x + 0.01, y + tw / 2); g.arc(x + tw / 2, y + tw / 2, tw / 2 - 0.01, Math.PI, 0, false); g.lineTo(x + tw - 0.01, y + th + 0.03); g.closePath(); g.fillStyle = F([col, 150, 175 + r() * 50]); g.fill();
      g.fillStyle = F(['rgba(60,20,10,.25)', 95, 200]); g.fillRect(x + 0.01, y + th * 0.82, tw - 0.02, th * 0.2); } } }, 2.6);
  S.wood = paintSet(2, 2, 128, (g, F) => { const r = rng(17); g.fillStyle = F(['#2c2119', 40, 240]); g.fillRect(0, 0, 2, 2);
    for (let x = 0; x < 2; x += 0.2) { const col = pick(r, ['#5d4331', '#6a4c37', '#523a2b', '#644837']); g.fillStyle = F([col, 160, 215]); g.fillRect(x + 0.012, 0, 0.176, 2); for (let k = 0; k < 6; k++) { g.fillStyle = F(['rgba(30,20,12,.35)', 130, 225]); g.fillRect(x + 0.02 + r() * 0.15, r() * 2, 0.008, 0.3 + r() * 0.5); } } }, 1.6);
  return S;
}
function hipRoofGeo(L, W, h, o, gable = false) { // hip roof over a W (x) by L (z) rectangle, eaves at y = 0
  const hw = W / 2 + o, hl = L / 2 + o, rl = gable ? hl : Math.max(0.01, L / 2 - W / 2), sl = Math.hypot(h, hw), el = Math.hypot(h, hl - rl), pos = [], uv = [];
  const tri = (a, b, c, ua, ub, uc) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); };
  for (const s of [-1, 1]) { // long sides
    const A = [s * hw, 0, -hl], B = [s * hw, 0, hl], C = [0, h, rl], D = [0, h, -rl], ua = [-hl / 2, 0], ub = [hl / 2, 0], uc = [rl / 2, sl / 2], ud = [-rl / 2, sl / 2];
    if (s > 0) { tri(A, D, C, ua, ud, uc); tri(A, C, B, ua, uc, ub); } else { tri(A, B, C, ua, ub, uc); tri(A, C, D, ua, uc, ud); } }
  if (!gable) for (const s of [-1, 1]) { const A = [-hw, 0, s * hl], B = [hw, 0, s * hl], C = [0, h, s * rl]; if (s > 0) tri(A, B, C, [-hw / 2, 0], [hw / 2, 0], [0, el / 2]); else tri(B, A, C, [hw / 2, 0], [-hw / 2, 0], [0, el / 2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
// Batch fixed detail by material to limit draw calls in the Old Town.
function castleParts(group){
  const bins=new Map();
  function part(m,g){
    if(!bins.has(m))bins.set(m,[]);
    bins.get(m).push(g.index?g.toNonIndexed():g);
  }
  part.finish=()=>{
    for(const [m,gs] of bins){
      const mesh=lmAdd(group,mergeGeometries(gs),m);
      mesh.geometry.userData.keep=true;
      gs.forEach(g=>g.dispose());
    }
  };
  return part;
}
function buildCastle() {
  const S = castleTex(), grp = new THREE.Group();
  const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; };
  const M = (set, rx, ry, extra = {}) => { const t = setTex(set, rx, ry); const m = new THREE.MeshStandardMaterial(Object.assign({ map: t.map, normalMap: t.normal, roughnessMap: t.rough, roughness: 1, metalness: 0 }, extra)); if (t.height) pomH(m, t.height, 0.12, 'cas'); return m; };
  const brick = M(S.brick, 1, 1), stone = M(S.stone, 1, 1), wood = M(S.wood, 1, 1), tilesW = M(S.tiles, 1, 1, { side: THREE.DoubleSide });
  const ringMat = (set, circ, h, extra) => M(set, Math.max(1, Math.round(circ / 2)), h / 2, extra);
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1916, roughness: 0.9 }), iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.45 });
  const pale = new THREE.MeshStandardMaterial({ color: 0xd8d2c5, roughness: 0.85, normalMap: S.wood && setTex(S.wood).normal });
  const part=castleParts(grp),tau=2*Math.PI;
  const terracotta=new THREE.MeshStandardMaterial({color:0xb75c3c,roughness:.82});
  const seam=new THREE.MeshStandardMaterial({color:0x743c2e,roughness:.68});
  const X = CAS.x, Z = CAS.z, R = CAS.r;
  const polar=(m,g,a,r,y)=>part(m,g.rotateY(Math.PI/2-a).translate(X+r*Math.cos(a),y,Z+r*Math.sin(a)));
  const block=(m,a,r,y,w,h,d)=>polar(m,new THREE.BoxGeometry(w,h,d),a,r,y);
  const towerPane=glassInterior(new THREE.MeshStandardMaterial({color:0x242f32,roughness:.2}),{w:3,d:4});
  function opening(a,r,y,w,h){
    const sh=new THREE.Shape(winOutline('arch',0,0,w,h).getPoints(10));
    polar(towerPane,new THREE.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:false}),a,r,y);
    for(let i=0;i<11;i++){
      const p=(i+.5)*Math.PI/11;
      polar(i%3?terracotta:seam,new THREE.BoxGeometry((w+.15)*.136,.16,.15)
        .rotateZ(p-Math.PI/2).translate((w/2+.08)*Math.cos(p),h-w/2+(w/2+.08)*Math.sin(p),0),a,r+.04,y);
    }
    block(stone,a,r+.07,y,w+.23,.12,.32);
    for(let j=-1;j<=1;j++)polar(iron,new THREE.BoxGeometry(.034,h-.14,.035).translate(j*w*.24,0,0),a,r+.1,y+h*.47);
  }
  // ---- round tower: fieldstone base, brick body, conical tile roof ----
  let g0 = 1e9; for (let a = 0; a < 6.28; a += 0.4) g0 = Math.min(g0, H(X + Math.cos(a) * R, Z + Math.sin(a) * R));
  const circ = 2 * Math.PI * R, yb = g0 - 1.5, ys = g0 + 4.5, yt = g0 + 15.5;
  add(new THREE.CylinderGeometry(R + 0.15, R + 0.35, ys - yb, 56, 1, true).translate(X, (yb + ys) / 2, Z), ringMat(S.stone, circ, ys - yb));
  add(new THREE.CylinderGeometry(R, R + 0.12, yt - ys, 56, 1, true).translate(X, (ys + yt) / 2, Z), ringMat(S.brick, circ, yt - ys));
  add(new THREE.CylinderGeometry(R + 0.3, R + 0.15, 0.5, 56, 1, true).translate(X, yt - 0.25, Z), ringMat(S.brick, circ, 0.5));
  for(let i=0;i<9;i++){
    const a=i*tau/9+.16;
    opening(a,R+.12,g0+4.85,.78,1.69);
    block(towerPane,a+.31,R+.16,g0+10.53,.79,2.54,.18);
    for(const side of [-1,1])block(iron,a+.31+side*.021,R+.27,g0+10.53,.048,2.54,.061);
    block(dark,a+.19,R+.31,g0+2.55,.18,1.21,.1);
  }
  // Rounded fieldstones projecting from the mortar at the base.
  const rockRand=rng(1361);
  const granite=[0x675c51,0x897b6d,0x584e45,0xa18b76,0x857a70].map(color=>new THREE.MeshStandardMaterial({color,roughness:.96,normalMap:rockNormal(),normalScale:new THREE.Vector2(1.1,1.1)}));
  for(let j=0;j<10;j++)for(let i=0;i<83;i++){
    const a=tau*(i+.48*(j%2)+rockRand()*.14)/83;
    const g=new THREE.DodecahedronGeometry(1,0).rotateY(rockRand()*3).scale(.25+rockRand()*.12,.17+rockRand()*.13,.145).rotateZ(rockRand()*.6-.3);
    polar(granite[Math.floor(rockRand()*5)],g,a,8.28-j*.015,g0+.19+j*.435+rockRand()*.085);
  }
  // Alternating recessed header courses around the restored upper drum.
  for(let j=0;j<6;j++){
    const y=yt-1-j*.71;
    part(terracotta,new THREE.CylinderGeometry(R+.124,R+.124,.46,100,1,true).translate(X,y,Z));
    for(let i=0;i<154;i++)block(seam,(i+.5*(j%2))*tau/154,R+.075,y-.355,.15,.222,.103);
  }
  const prof=[[R+1.02,-.16],[R+.93,.2],[R+.11,1.53],[6.62,4.59],[1.49,15.46],[.045,18.48]];
  const cone = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 56);
  add(cone.translate(X,yt,Z),M(S.tiles,26,10,{side:THREE.DoubleSide}));
  part(iron,new THREE.CylinderGeometry(.065,1.55,3.14,40).translate(X,yt+16.97,Z));
  part(iron,new THREE.CylinderGeometry(.046,.068,2.05,8).translate(X,yt+19.36,Z));
  part(iron,new THREE.SphereGeometry(.15,12,8).translate(X,yt+18.74,Z));
  const vane=new THREE.Shape([[-.65,0],[.6,.24],[1.09,.18],[.78,-.03],[1,-.28],[.4,-.17]].map(p=>new THREE.Vector2(...p)));
  part(iron,new THREE.ExtrudeGeometry(vane,{depth:.04,bevelEnabled:false}).translate(X,yt+19.94,Z));
  // ---- horseshoe bastion with a ring roof ----
  const th0 = THREE.MathUtils.degToRad(90 - 168), thL = THREE.MathUtils.degToRad(235);
  const ob=g0-9,ot=g0+3.26,it=ot+.84;
  add(new THREE.CylinderGeometry(22.6, 22.9, ot - ob, 72, 1, true, th0, thL).translate(X, (ob + ot) / 2, Z), ringMat(S.brick, 2 * Math.PI * 22.6 * 235 / 360, ot - ob));
  add(new THREE.CylinderGeometry(18.6, 18.6, it - ob, 72, 1, true, th0, thL).translate(X, (ob + it) / 2, Z), ringMat(S.brick, 2 * Math.PI * 18.6 * 235 / 360, it - ob, { side: THREE.DoubleSide }));
  const metal=new THREE.MeshStandardMaterial({color:0xb95537,roughness:.65,metalness:.18,side:THREE.DoubleSide});
  part(metal,new THREE.CylinderGeometry(18.05,23.23,1.26,144,1,true,th0,thL).translate(X,ot+1.14,Z));
  for(let i=0;i<=150;i++){
    const a=(-67+235*i/150)*Math.PI/180;
    polar(seam,new THREE.BoxGeometry(.044,.064,5.35).rotateX(.239),a,20.64,ot+1.166);
    if(i%5===0){
      block(iron,a,22.58,ot+.02,.14,1.31,.38);
      block(wood,a,18.56,it+.36,.15,1.06,.22);
    }
    if(i%19===9){
      const h=H(X+23.4*Math.cos(a),Z+23.4*Math.sin(a));
      if(h<ot-1.6)opening(a,22.82,h+.13,1.35,1.03);
    }
  }
  for(const [r,y] of [[23.22,ot+.5],[18.06,it+.92]])
    part(seam,new THREE.CylinderGeometry(r,r,.155,100,1,true,th0,thL).translate(X,y-.07,Z));
  for (const p of [-67, 168]) { const a = THREE.MathUtils.degToRad(p), cx = X + Math.cos(a) * 20.6, cz = Z + Math.sin(a) * 20.6; add(worldUV(new THREE.BoxGeometry(4.6, ot - ob, 0.6).translate(0, (ot - ob) / 2, 0), 2, 2).rotateY(-a).translate(cx, ob, cz), brick); }
  // ---- north wing: brick with fieldstone base, timber gallery storey, hip roof ----
  { const cx = -47.3, cz = -201.9, L = 20.0, W = 5.4, al = -0.045; let gw = 1e9; for (const [x, z] of [[-44.5, -211.8], [-47.4, -212], [-45.4, -191.9], [-50.3, -190.9]]) gw = Math.min(gw, H(x, z));
    const box = (w, h, l, y0, mat, su = 2) => add(worldUV(new THREE.BoxGeometry(w, h, l).translate(0, y0 + h / 2, 0), su, 2).rotateY(al).translate(cx, gw, cz), mat);
    box(W + 0.3, 3.0, L + 0.3, -1.2, stone); box(W, 7.0, L, 1.8, brick); 
    const wing=(m,x,y,z,w,h,d,angle=0)=>part(m,new THREE.BoxGeometry(w,h,d).rotateX(angle).translate(x,y,z).rotateY(al).translate(cx,gw,cz));
    wing(brick,2.52,10.36,0,.54,3.18,L);
    for(let i=0;i<6;i++)for(let k=0;k<57;k++)
      wing(seam,2.805,9.01+i*.53,-9.82+k*.35,.055,.17,.145);
    wing(wood,0,8.94,0,5.8,.31,20.1);
    for(let k=0;k<9;k++){
      const z=-9.92+k*2.48;
      wing(wood,-2.61,10.54,z,.23,3.31,.21);
      if(k<8){
        for(const sign of [-1,1])wing(wood,-2.62,9.71,z+1.24,.13,.115,2.61,sign*.36);
        wing(wood,-2.62,10.23,z+1.24,.22,.14,2.5);
      }
    }
    add(hipRoofGeo(L+.7,W+.7,1.64,.6).rotateY(al).translate(cx,gw+12.02,cz),tilesW);
    for(let i=0;i<33;i++){
      const y=(i+1)*.243,z=-10.24-(32-i)*.408;
      wing(stone,0,y/2-.55,z,3.6,y+1.1,.42);
      wing(pale,0,y,z,3.74,.104,.43);
      for(const side of [-1,1]){
        wing(iron,side*1.73,y+.51,z,.054,1.04,.054);
        wing(iron,side*1.73,y+1.04,z,.075,.078,.52,-.537);
      }
    }
    wing(stone,0,4,-10.04,3.8,8.1,.77);
    wing(dark,2.72,2.19,5.66,.08,4.4,2.64);
    for(let k=0;k<9;k++)wing(wood,2.78,1.95,4.47+k*.296,.12,3.91,.272);
    for(let j=0;j<3;j++)wing(iron,2.86,.68+j*1.32,5.66,.07,.092,2.62);
  }
  // ---- curtain wall to the west with a covered timber walkway on top ----
  { const [P0, P1] = CAS.wall, dx = P1[0] - P0[0], dz = P1[1] - P0[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, al = Math.atan2(-uz, ux), n = 7, sl = len / n;
    for (let i = 0; i < n; i++) { const mx = P0[0] + ux * sl * (i + 0.5), mz = P0[1] + uz * sl * (i + 0.5); let lo = 1e9; for (let t = -0.5; t <= 0.5; t += 0.25) lo = Math.min(lo, H(mx + ux * sl * t, mz + uz * sl * t));
      const hgt = 4.65, yb2 = lo - 1.2, top = lo + hgt - 1.2 + 0.0;
      add(worldUV(new THREE.BoxGeometry(sl + 0.05, hgt, 2.4).translate(0, hgt / 2, 0), 2, 2).rotateY(al).translate(mx, yb2, mz), stone);
      const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute([-sl / 2 - 0.02, 0.7, -1.9, sl / 2 + 0.02, 0.7, -1.9, sl / 2 + 0.02, 2.6, 1.6, -sl / 2 - 0.02, 0.7, -1.9, sl / 2 + 0.02, 2.6, 1.6, -sl / 2 - 0.02, 2.6, 1.6], 3));
      roof.setAttribute('uv', new THREE.Float32BufferAttribute([-sl / 4, 0, sl / 4, 0, sl / 4, 2, -sl / 4, 0, sl / 4, 2, -sl / 4, 2], 2)); roof.computeVertexNormals();
      add(roof.rotateY(al).translate(mx, yb2 + hgt, mz), tilesW);
      add(new THREE.BoxGeometry(sl, 1.1, 0.08).translate(0, hgt + 0.55, 1.15).rotateY(al).translate(mx, yb2, mz), wood);
      for (let k = 0; k < sl; k += 2.4) add(new THREE.BoxGeometry(0.18, 2.6, 0.18).translate(-sl / 2 + k + 0.3, hgt + 1.3, 1.15).rotateY(al).translate(mx, yb2, mz), wood); }
    // small brick corner house where the wall ends
    const hx = -138, hz = -199; let gh = 1e9; for (const [ox, oz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) gh = Math.min(gh, H(hx + ox, hz + oz));
    add(worldUV(new THREE.BoxGeometry(11, 7.5, 12).translate(0, 3.75, 0), 2, 2).rotateY(al).translate(hx, gh - 1.2, hz), brick);
    add(hipRoofGeo(12, 11, 3.6, 0.5).rotateY(al).translate(hx, gh + 6.3, hz), tilesW); }
  // ---- flag ----
  { const fx = -94.1, fz = -208.6, gf = H(fx, fz); add(new THREE.CylinderGeometry(0.09, 0.14, 17, 10).translate(fx, gf + 8.5, fz), new THREE.MeshStandardMaterial({ color: 0xe8e8e4, metalness: 0.4, roughness: 0.35 }));
    const scale=2.45,mid=gf+15.1;
    part(iron,new THREE.SphereGeometry(.142,14,10).translate(fx,gf+17,fz));
    for(const sign of [-1,1])part(iron,new THREE.CylinderGeometry(.139,.139,.085,14).translate(fx,mid+sign*.66*scale,fz));
    flyingFlag(grp,true,fx,mid,fz,scale,1.71);
  }
  part.finish();
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  insStatic(grp); return grp;
}
function placeCastle() { if (!casGroup) casGroup = buildCastle(); TGT.add(casGroup); placeStatue(); }
const nearCastle = (x, z) => Math.hypot(x - CAS.x, z - CAS.z) < 58 || (x < -50 && x > -150 && Math.abs(z - (-185.4 + (x + 53.8) * (-10.4 / -76.7))) < 12);
