// --- Town Hall Square: the "White Swan" Town Hall and St Francis Xavier church with the Jesuit college wings ---
const LM = { th: { x: -14.0, z: 36.4, a: -0.392 }, ch: { x: 7.6, z: 107.1, a: -0.496 } };
const LSKIP = [[-5.0, 39.8], [-9.5, 38.6], [-1.9, 40.8], [3.8, 44.2], [3.6, 44.2], [4.2, 44.2], [4.4, 44.2], [-2.5, 106.4], [-8.3, 140.4], [14.3, 115.5], [7.0, 107.6], [-30.7, 140.6], [32.3, 129.0], [-1.8, 107.6], [13.2, 114.8], [1.7, 142.7], [18.9, 236.0], [151.1, -2.7], [183.8, 0.2], [200.7, -9.6], [145.9, -5.0], [195.7, 14.1]];
const landmarkSkip = (x, z) => LSKIP.some(p => Math.hypot(p[0] - x, p[1] - z) < 5) || mgSkip(x, z) || inCathedral(x, z) || inReda(x, z);
const WINGS = [[-49.7, 180.6, -34.9, 149.2, -32.6, 150.2, -31.1, 147.0, -33.3, 146.0, -15.2, 107.6, -7.7, 110.7, -4.1, 103.0, -20.0, 96.0, -59.1, 176.1],
  [49.5, 141.0, 55.2, 129.3, 18.4, 113.0, 14.9, 120.8, 13.3, 124.2, 18.0, 126.3, 39.5, 136.4]];
const LB = 2; // every facade texture starts this far below the ground line
const TW = ['#f1eee6', 160, 205], TT = ['#fbfaf5', 215, 190], TD = ['#d6d0c3', 110, 215], PINK = ['#e3a892', 160, 205], YEL = ['#e4cf8f', 160, 210], DOOR = ['#4b3324', 70, 170], CLK = ['#f4f1e6', 200, 120], INK = ['#1d1d1d', 60, 120];
// --- painting helpers (metres, y up) ---
function lmRect(g, F, c, x, y, w, h) { g.fillStyle = F(c); g.fillRect(x, y, w, h); }
function lmWin(g, F, xc, y0, w, h, ped, glass = GLS) {
  winRec('rect', xc, y0, w, h);
  lmRect(g, F, TT, xc - w / 2 - 0.2, y0 - 0.2, w + 0.4, h + 0.4); lmRect(g, F, TD, xc - w / 2 - 0.2, y0 - 0.2, w + 0.4, 0.05);
  lmRect(g, F, glass, xc - w / 2, y0, w, h);
  if (glass === GLS) { lmRect(g, F, FRM, xc - 0.03, y0, 0.06, h); for (const t of [0.36, 0.7]) lmRect(g, F, FRM, xc - w / 2, y0 + h * t, w, 0.05); }
  lmRect(g, F, TT, xc - w / 2 - 0.35, y0 - 0.42, w + 0.7, 0.2);
  if (ped === 'tri') { g.beginPath(); g.moveTo(xc - w / 2 - 0.45, y0 + h + 0.3); g.lineTo(xc, y0 + h + 1.0); g.lineTo(xc + w / 2 + 0.45, y0 + h + 0.3); g.closePath(); g.fillStyle = F(TT); g.fill(); lmRect(g, F, TD, xc - w / 2 - 0.45, y0 + h + 0.28, w + 0.9, 0.06); }
  else if (ped === 'seg') { g.beginPath(); g.moveTo(xc - w / 2 - 0.45, y0 + h + 0.3); g.quadraticCurveTo(xc, y0 + h + 1.15, xc + w / 2 + 0.45, y0 + h + 0.3); g.closePath(); g.fillStyle = F(TT); g.fill(); lmRect(g, F, TD, xc - w / 2 - 0.45, y0 + h + 0.28, w + 0.9, 0.06); }
  else if (ped === 'cap') lmRect(g, F, TT, xc - w / 2 - 0.4, y0 + h + 0.28, w + 0.8, 0.26);
}
function lmPil(g, F, x, w, y0, y1, col = TT) { lmRect(g, F, col, x - w / 2, y0, w, y1 - y0); lmRect(g, F, TD, x - w / 2, y0, 0.05, y1 - y0); lmRect(g, F, TD, x + w / 2 - 0.05, y0, 0.05, y1 - y0); lmRect(g, F, col, x - w / 2 - 0.12, y1 - 0.35, w + 0.24, 0.35); lmRect(g, F, col, x - w / 2 - 0.1, y0, w + 0.2, 0.3); }
function lmBand(g, F, W, y, h, col = TT) { lmRect(g, F, col, 0, y, W, h); lmRect(g, F, TD, 0, y, W, 0.06); lmRect(g, F, TD, 0, y + h - 0.04, W, 0.04); }
function lmBase(g, F, W, Hh, wall, plinth = 0.9) { g.translate(0, LB); lmRect(g, F, wall, 0, -LB, W, Hh + LB); lmRect(g, F, TD, 0, -LB, W, LB + plinth); for (let y = -LB + 0.45; y < plinth; y += 0.45) lmRect(g, F, ['#bdb6a8', 90, 225], 0, y, W, 0.04); lmRect(g, F, TT, 0, plinth - 0.15, W, 0.15); }
function lmOval(g, F, xc, yc, rx, ry) { g.beginPath(); g.ellipse(xc, yc, rx + 0.18, ry + 0.18, 0, 0, 7); g.fillStyle = F(TT); g.fill(); g.beginPath(); g.ellipse(xc, yc, rx, ry, 0, 0, 7); g.fillStyle = F(GLS); g.fill(); }
function lmClock(g, F, xc, yc, r) {
  g.beginPath(); g.arc(xc, yc, r + 0.12, 0, 7); g.fillStyle = F(TT); g.fill(); g.beginPath(); g.arc(xc, yc, r, 0, 7); g.fillStyle = F(CLK); g.fill();
  g.strokeStyle = F(INK); g.lineWidth = 0.05; g.beginPath(); g.arc(xc, yc, r * 0.93, 0, 7); g.stroke();
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.lineWidth = k % 3 ? 0.04 : 0.08; g.beginPath(); g.moveTo(xc + Math.sin(a) * r * 0.72, yc + Math.cos(a) * r * 0.72); g.lineTo(xc + Math.sin(a) * r * 0.86, yc + Math.cos(a) * r * 0.86); g.stroke(); }
  g.lineWidth = 0.07; g.beginPath(); g.moveTo(xc, yc); g.lineTo(xc + r * 0.38, yc + r * 0.22); g.moveTo(xc, yc); g.lineTo(xc - r * 0.1, yc + r * 0.62); g.stroke();
}
// --- geometry helpers ---
function lmMat(set, extra = {}, glow = true) { const t = setTex(set); const m = new THREE.MeshStandardMaterial(Object.assign({ map: t.map, normalMap: t.normal, roughnessMap: t.rough, roughness: 1, metalness: 0, emissive: glow ? 0x2b2722 : 0 }, extra)); if (glow) facadeMats.push(m); if (t.height) pomH(m, t.height, 0.32, 'lm'); return m; }
function lmFaceMat(w, h, draw, ppm = 22) { WREC = []; const m = lmMat(paintSet(w, h + LB, ppm, draw, 3)); m.userData.wins = winTake(); m.userData.tw = w; glassInterior(m, { paint: true }); return m; }
function lmAdd(grp, geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; }
function lmFace(grp, mat, w, h, cx, y0, cz, rot) { const fg = winFrames(mat, w); if (fg) lmAdd(grp, fg.rotateY(rot).translate(cx, y0, cz), frameMat()); return lmAdd(grp, new THREE.PlaneGeometry(w, h + LB).translate(0, (h + LB) / 2 - LB, 0).rotateY(rot).translate(cx, y0, cz), mat); }
// block with a material per side: +x, -x, +z, -z (null = no face)
function lmBlock(grp, x0, x1, z0, z1, y0, h, m, cap) {
  const w = x1 - x0, d = z1 - z0;
  if (m[0]) lmFace(grp, m[0], d, h, x1, y0, (z0 + z1) / 2, Math.PI / 2); if (m[1]) lmFace(grp, m[1], d, h, x0, y0, (z0 + z1) / 2, -Math.PI / 2);
  if (m[2]) lmFace(grp, m[2], w, h, (x0 + x1) / 2, y0, z1, 0); if (m[3]) lmFace(grp, m[3], w, h, (x0 + x1) / 2, y0, z0, Math.PI);
  if (cap) lmAdd(grp, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y0 + h, (z0 + z1) / 2), cap, false);
}
function lmCornice(grp, x0, x1, z0, z1, y, h, o, mat) { lmAdd(grp, new THREE.BoxGeometry(x1 - x0 + 2 * o, h, z1 - z0 + 2 * o).translate((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2), mat); lmAdd(grp, new THREE.BoxGeometry(x1 - x0 + o, h * 0.5, z1 - z0 + o).translate((x0 + x1) / 2, y - h * 0.25, (z0 + z1) / 2), mat, false); }
let BALUSTER = null;
function lmBalustrade(segs, y, mat, h = 0.95) { // stone balustrade along [[x0,z0,x1,z1],...]
  if (!BALUSTER) BALUSTER = new THREE.LatheGeometry([[0.09, 0], [0.07, 0.08], [0.12, 0.3], [0.06, 0.52], [0.05, 0.6], [0.08, 0.66], [0.001, 0.7]].map(([r, yy]) => new THREE.Vector2(r, yy)), 8);
  const parts = [];
  for (const [x0, z0, x1, z1] of segs) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    parts.push(new THREE.BoxGeometry(L, 0.14, 0.34).rotateY(a).translate(cx, y + 0.07, cz), new THREE.BoxGeometry(L + 0.1, 0.13, 0.36).rotateY(a).translate(cx, y + h - 0.065, cz));
    const n = Math.max(2, Math.floor(L / 0.3)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; parts.push(BALUSTER.clone().scale(1, (h - 0.27) / 0.7, 1).translate(x0 + (x1 - x0) * t, y + 0.14, z0 + (z1 - z0) * t)); }
    for (const [px, pz] of [[x0, z0], [x1, z1]]) parts.push(new THREE.BoxGeometry(0.36, h, 0.36).translate(px, y + h / 2, pz)); }
  return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g).map(g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
}
function lmIronRail(pts, y, closed = true, h = 1.0) { // thin wrought-iron railing along a polyline
  const parts = [], n = pts.length, last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % n], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0);
    parts.push(new THREE.BoxGeometry(L, 0.05, 0.05).rotateY(a).translate((x0 + x1) / 2, y + h, (z0 + z1) / 2), new THREE.BoxGeometry(L, 0.04, 0.04).rotateY(a).translate((x0 + x1) / 2, y + 0.12, (z0 + z1) / 2), new THREE.BoxGeometry(L, 0.03, 0.03).rotateY(a).translate((x0 + x1) / 2, y + h * 0.8, (z0 + z1) / 2));
    const k = Math.max(1, Math.floor(L / 0.14)); for (let j = 0; j < k; j++) { const t = j / k; parts.push(new THREE.BoxGeometry(0.022, h, 0.022).translate(x0 + (x1 - x0) * t, y + h / 2, z0 + (z1 - z0) * t)); } }
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
}
const lmCircle = (r, n, cx = 0, cz = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * Math.PI * 2) * r, cz + Math.sin(i / n * Math.PI * 2) * r]);
const lmSquare = (cx, cz, s) => [[cx - s, cz - s], [cx + s, cz - s], [cx + s, cz + s], [cx - s, cz + s]];
function lmGround(cx, cz, a, pts) { let g = 1e9; const c = Math.cos(a), s = Math.sin(a); for (const [x, z] of pts) g = Math.min(g, H(cx + x * c + z * s, cz - x * s + z * c)); return g; }
const townFlags=[];
function townFlag(grp,city,iron,brass){
  // Looking west at the entrance, local +Z is on the viewer's left.
  const z=city ? -2.46 : 2.46, x=24.44, y=7.15;
  const pole=new THREE.CylinderGeometry(.024,.037,3.28,12).translate(x,y+1.64,z);
  lmAdd(grp,pole,iron);
  lmAdd(grp,new THREE.SphereGeometry(.079,16,10).scale(1,1.58,1).translate(x,y+3.33,z),brass);
  lmAdd(grp,new THREE.BoxGeometry(1.08,.079,.087).translate(x-.51,y,z),iron);
  lmAdd(grp,new THREE.TorusGeometry(.164,.026,8,32).translate(x-.195,y+.178,z),iron);
  for(const h of [1.81,3.12])lmAdd(grp,new THREE.CylinderGeometry(.051,.051,.07,12).translate(x,y+h,z),brass);
  flyingFlag(grp,city,x,y+2.46,z,1,city ? .43 : 0,null,{wall:true});
}
function flyingFlag(grp,city,x,y,z,scale,phase,canvas,{wall=false,mount=null}={}){ // wall: a pole on a facade keeps its cloth on the open side; mount: frame of a slanting pole
  let map;
  if(canvas)map=tex(canvas,true,false);
  else if(city){
    const c=cv(1200,800),g=c.getContext('2d'),image=new Image();
    map=tex(c,true,false);
    image.onload=()=>{g.drawImage(image,0,0);map.needsUpdate=true;};
    image.src='__KAUNAS_FLAG__';
  }else{
    const c=cv(600,360),g=c.getContext('2d');
    ['#fdb913','#006a44','#c1272d'].forEach((col,i)=>{g.fillStyle=col;g.fillRect(0,i*120,600,120);});
    map=tex(c,true,false);
  }
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const geo=new THREE.PlaneGeometry(1,1,32,12);
  geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
  geo.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(.74,-.45,-.75),2.65);
  const m=new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.92,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.16});m.userData.noNoise=true;
  const flag=lmAdd(grp,geo,m);
  flag.position.set(x,y,z);
  flag.scale.setScalar(scale);
  if(mount){flag.rotation.y=Math.PI;flag.applyMatrix4(mount);}
  townFlags.push({geo,flag,width:city?1.98:2.2,phase,wall:wall||!!mount});
  waveTownFlags(0);
  return flag;
}
let flagTick=0;
const FLAG_FAR=1600, FLAG_LEAD=Math.PI/2-.62; // the cloth is built along (sin .62, -cos .62)
function flagShown(o){for(;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true;}return false;}
function waveTownFlags(t){ // every flag asks for the wind where it stands, the same field that moves trees and grass
  flagTick++;
  for(let k=0;k<townFlags.length;k++){
    const F=townFlags[k],{geo,flag,width,phase,wall}=F;
    if(!t&&F.set)continue;
    let gust=.6;
    if(t){
      if(!flagShown(flag))continue;
      const e=flag.matrixWorld.elements,far=Math.hypot(camera.position.x-e[12],camera.position.y-e[13],camera.position.z-e[14]);
      if(far>FLAG_FAR||!flagSeen(e,far,width)||far>260&&(flagTick+k)%(far>700?4:2))continue; // far cloth moves on every second or fourth frame
      const W=EU.wind.value;
      gust=clamp(.38+.55*windAt(e[12],e[14])+.35*(W.z-.35)+.1*Math.sin(t*1.14+phase)+.07*Math.sin(t*2.39+phase*2),.16,1);
      if(!wall){ // turn the cloth down the wind; the pole's group may itself be turned
        const p=flag.parent.matrixWorld.elements,x=W.x*p[0]+W.y*p[2],z=W.x*p[8]+W.y*p[10];
        flag.rotation.y=Math.atan2(-z,x)-FLAG_LEAD+.16*Math.sin(t*.31+phase)+.07*Math.sin(t*.83+phase*1.7);
        flag.updateMatrix();
      }
    }
    F.set=true;
    const pos=geo.attributes.position;
    // Integrate equal-length cloth strips from the fixed hoist to the free edge.
    for(let j=0;j<=12;j++){
      const v=j/12;
      let x=0,y=(.5-v)*1.32,z=0;
      pos.setXYZ(j*33,x,y,z);
      for(let i=1;i<=32;i++){
        const u=i/32,w=9.4*u-4.6*t+phase+v*.85;
        const angle=.62+.37*Math.sin(w)+.17*Math.sin(2.2*w+v)+.15*Math.sin(t+phase);
        const drop=.95-.81*gust+.16*Math.cos(w)+.11*u*Math.sin(15*u-6*t+phase+v*2);
        const span=width/32*Math.cos(drop);
        x+=span*Math.sin(angle);z-=span*Math.cos(angle);y-=width/32*Math.sin(drop);
        pos.setXYZ(j*33+i,x,y,z);
      }
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  }
}
// --- Town Hall ---
// Rotušė. Local +X faces the square, with the hall extending to the west.
let rotuseDial;
function updateRotuseClock(h){
  if(!rotuseDial)return;
  const g=rotuseDial.image.getContext('2d');
  g.save();g.translate(256,256);
  g.fillStyle='#336862';g.fillRect(-256,-256,512,512);
  for(const r of [157,225,242]){
    g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle='#d5bc7e';g.lineWidth=5;g.stroke();
  }
  g.font='bold 46px Georgia';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#fff0c1';
  for(const n of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
    g.fillText(n,0,-191);g.rotate(Math.PI/6);
  }
  for(let i=0;i<60;i++){g.fillRect(-2,-239,4,10);g.rotate(Math.PI/30);}
  for(const [angle,len,w] of [[h*Math.PI/6,134,11],[h*Math.PI*2,213,7]]){
    g.save();g.rotate(angle);g.fillStyle='#ffdb81';g.strokeStyle='#2d291e';g.lineWidth=4;
    g.beginPath();g.moveTo(-w,39);g.lineTo(-w,-len*.76);g.lineTo(-w*2,-len*.76);
    g.lineTo(0,-len);g.lineTo(w*2,-len*.76);g.lineTo(w,-len*.76);g.lineTo(w,39);
    g.closePath();g.stroke();g.fill();g.restore();
  }
  g.beginPath();g.arc(0,0,16,0,Math.PI*2);g.fill();g.restore();
  rotuseDial.needsUpdate=true;
}
function buildTownHall(){
  const grp=new THREE.Group(),batch=new Map(),pi=Math.PI,S=[-1,1],tx=19.65;
  const gy=lmGround(LM.th.x,LM.th.z,LM.th.a,[[-17.55,-10.75],[-17.55,10.75],[17.55,-10.75],[17.55,10.75],[23.4,0]]);
  const mat=(color,roughness=.8,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
  const plaster=setTex(paintSet(3,3,200,(g,F)=>{
    const r=rng(621);
    lmRect(g,F,['#fffefb',152,213],0,0,3,3);
    for(let i=0;i<25000;i++){
      const n=r(),d=.003+r()*.018;
      lmRect(g,F,[n<.3?'#e4ded5':'#f6f2ec',139+n*26,180+63*n],3*r(),3*r(),d,d*.6);
    }
  },1.2));
  function lime(color){
    const m=mat(color,1,0,{map:plaster.map,normalMap:plaster.normal,roughnessMap:plaster.rough,
      normalScale:new THREE.Vector2(.36,.36),emissive:0x302a23,emissiveIntensity:.05+night});
    facadeMats.push(m);return m;
  }
  const wall=lime(0xf5f0e5),trim=lime(0xfffdf7),shadow=lime(0xc5bdb0),stone=lime(0xa59585);
  const iron=mat(0x28282a,.5,.5),copper=mat(0x5e4435,.59,.4),brass=mat(0xd7ae5d,.39,.57),
    slate=mat(0x303338,.48,.43),wood=mat(0x47291b),black=mat(0x130f10),
    glass=glassInterior(mat(0x263039,.22,.18,{emissive:0x844423,emissiveIntensity:.04+night}),{w:4.6,d:6}),
    lamp=mat(0xffedc5,.32,0,{emissive:0xff9d42,emissiveIntensity:.09+night});
  facadeMats.push(glass,lamp);
  function add(m,g){
    if(m.map===plaster.map){
      const {position:p,normal:n,uv}=g.attributes;
      for(let i=0;i<p.count;i++){
        const side=Math.abs(n.getX(i))>.65,top=Math.abs(n.getY(i))>.65;
        uv.setXY(i,(side?p.getZ(i):p.getX(i))/3,(top?p.getZ(i):p.getY(i))/3);
      }
    }
    if(!batch.has(m))batch.set(m,[]);
    batch.get(m).push(g.index?g.toNonIndexed():g);
  }
  const face=(x,z,a=0)=>g=>g.rotateY(a).translate(x,0,z);
  const world=face(0,0),front=face(23.4,0,pi/2),east=face(17.55,0,pi/2);
  const box=(f,m,x,y,d,w,h,b,a=0)=>add(m,f(new THREE.BoxGeometry(w,h,b).rotateZ(a).translate(x,y,d)));
  const ring=(f,m,x,y,d,r,t)=>add(m,f(new THREE.TorusGeometry(r,t,6,32).translate(x,y,d)));
  function arch(f,m,x,y,d,w,h,depth,t=0){
    const path=k=>winOutline('arch',x,y+k,w-2*k,h-2*k);
    const sh=new THREE.Shape(path(0).getPoints(18));
    if(t)sh.holes.push(path(t));
    add(m,f(new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false}).translate(0,0,d)));
  }
  function pier(f,x,lo,hi,w){
    box(f,trim,x,(lo+hi)/2,.084,w,hi-lo,.21);
    for(const [y,b,r,m] of [[lo+.12,.24,1.3,trim],[lo+.31,.09,1.17,shadow],[hi-.51,.09,1.18,shadow],[hi-.32,.23,1.25,trim],[hi-.13,.12,1.47,trim]])
      box(f,m,x,y,.164,w*r,b,.31);
    for(const s of S)ring(f,trim,x+s*w*.49,hi-.34,.335,.106,.039);
  }
  function pediment(f,x,y,w){
    const h=w*.25;
    for(const [dy,b,m] of [[-.24,.13,trim],[-.12,.08,shadow],[0,.16,trim]])
      box(f,m,x,y+dy,.2,w,b,.44);
    const sh=new THREE.Shape();
    sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(0,h);sh.closePath();
    add(wall,f(new THREE.ExtrudeGeometry(sh,{depth:.19,bevelEnabled:false}).translate(x,y,.04)));
    for(const s of S){
      for(const [dy,b,m] of [[0,.21,trim],[.13,.052,stone]])
        box(f,m,x+s*w/4,y+h/2+dy,.25,w*.59,b,.51,-s*Math.atan(.5));
    }
  }
  function windowBay(f,x,y,w,h,cap=false){
    box(f,shadow,x,y+h/2,.034,w+.49,h+.41,.09);
    box(f,glass,x,y+h/2,.089,w,h,.066);
    for(const s of S){
      box(f,trim,x+s*(w/2+.102),y+h/2,.14,.19,h+.3,.23);
      box(f,iron,x+s*w*.48,y+h/2,.138,.074,h,.069);
      box(f,trim,x,y+h/2+s*(h/2+.08),.15,w+.49,.162,.26);
    }
    for(let i=-1;i<=1;i++)box(f,wood,x+i*w*.236,y+h/2,.149,i===0 ? .074 : .031,h,.059);
    const rows=Math.max(2,Math.round(h/.47));
    for(let i=1;i<rows;i++)box(f,wood,x,y+i*h/rows,.151,w,i===rows-2 ? .079 : .036,.066);
    box(f,stone,x,y-.088,.19,w+.61,.09,.41);
    if(cap)pediment(f,x,y+h+.55,w+1.05);
  }
  function courses(f,width){
    for(let i=0;i<7;i++)box(f,shadow,0,.49+i*.73,.009,width,.047,.03);
    for(const [y,h,out,m] of [[.14,.36,.13,stone],[5.16,.13,.11,shadow],[5.38,.26,.23,trim],[5.55,.085,.29,stone],[12.68,.16,.28,shadow],[12.88,.18,.36,trim],[13.17,.39,.32,wall],[13.44,.19,.46,trim],[13.59,.094,.53,copper]])
      box(f,m,0,y,out/2,width+out*2,h,out);
  }
  box(world,wall,0,5.75,0,35.1,15.5,21.5);
  for(const s of S){
    const f=face(0,s*10.75,s===1?0:pi);
    courses(f,35.1);
    for(let j=-4;j<=4;j++){
      const x=j*3.76;
      windowBay(f,x,1.16,1.17,2.14);
      windowBay(f,x,6.51,1.39,3.31,true);
      box(f,trim,x,6.02,.08,1.67,.51,.19);
    }
    for(const x of [-16.98,-9.4,0+9.4,16.98])pier(f,x,5.62,12.67,.74);
    for(const x of [-5.64,5.64])box(f,copper,x,6.36,.29,.097,12.72,.11);
  }
  const rear=face(-17.55,0,-pi/2);
  courses(rear,21.5);courses(east,21.5);
  for(let j=-2;j<=2;j++){
    windowBay(rear,4*j,1.16,1.17,2.14);
    windowBay(rear,4*j,6.51,1.39,3.31,true);
  }
  // Two pitches of dark fired tile, low vents and capped chimney stacks.
  const tile=setTex(castleTex().tiles);
  const roof=mat(0x86594d,1,0,{map:tile.map,normalMap:tile.normal,roughnessMap:tile.rough,side:THREE.DoubleSide});
  add(roof,hipRoofGeo(35.1,21.5,8.35,.49).rotateY(pi/2).translate(0,13.58,0));
  add(roof,hipRoofGeo(29.48,15.88,6.47,.36).rotateY(pi/2).translate(0,15.76,0));
  box(world,copper,0,22.26,0,13.75,.15,.22);
  for(const s of S){
    const f=face(0,s*9.85,s===1?0:pi);
    for(const x of [-10.6,0,10.6]){
      box(f,black,x,14.79,0,1.88,.45,.6);
      box(f,copper,x,15.07,-.19,2.17,.12,1.18);
    }
  }
  for(const x of [-8,1.5,9]){
    box(world,wall,x,21.65,.45,1.09,3.58,.85);
    box(world,trim,x,23.38,.45,1.32,.27,1.08);
    box(world,copper,x,23.59,.45,1.43,.15,1.19);
  }

  // Projecting entrance, angled returns and the stone terrace.
  box(world,wall,tx,5.75,0,7.5,15.5,7.5);
  courses(front,7.5);
  windowBay(front,0,5.94,1.66,3.07,true);
  windowBay(front,0,10.64,1.53,1.07);
  for(const s of S){
    const flank=face(20.475,s*3.75,s===1?0:pi);
    courses(flank,5.85);
    windowBay(flank,0,5.94,1.39,3.07,true);
    windowBay(flank,0,10.64,1.33,1.07);
    for(const j of S)pier(flank,j*2.39,5.64,12.67,.67);
    for(const u of [2.41,3.26])pier(front,s*u,5.64,12.67,.69);
    windowBay(east,s*7.04,6.12,1.43,2.96,true);
    for(const u of [4.67,9.52,10.29])pier(east,s*u,5.64,12.67,.65);
    box(east,trim,s*7.04,11.38,.123,2.16,1.17,.23);
    box(east,wall,s*7.04,11.38,.25,1.95,.96,.06);
    const wing=face(19.72,s*6.79,pi/2-s*.58);
    box(wing,wall,0,1.78,-1.62,6.06,7.44,3.24);
    for(let i=0;i<7;i++)box(wing,shadow,0,.49+i*.73,.01,6.06,.049,.03);
    windowBay(wing,0,1.12,1.19,2.51);
    box(wing,trim,0,5.42,.02,6.44,.27,.54);
    box(wing,copper,0,5.6,.01,6.53,.1,.57);
    add(iron,wing(lmIronRail([[-3,0],[3,0]],5.64,false,.92)));
    for(const x of [-3,0,3])box(wing,trim,x,6.09,0,.44,.98,.44);
    add(trim,lmBalustrade([[15,s*10.79,17.56,s*10.79],[17.56,s*10.79,17.56,s*7.83]],13.61,trim,1.24));
    // Stepped shoulders joining the roof to the square tower.
    const scroll=new THREE.Shape();
    scroll.moveTo(s*3.63,13.43);scroll.lineTo(s*8,13.43);scroll.lineTo(s*8,15.26);
    scroll.bezierCurveTo(s*8,16.56,s*5.4,15.72,s*5.4,18.42);scroll.lineTo(s*3.63,18.42);scroll.closePath();
    add(wall,east(new THREE.ExtrudeGeometry(scroll,{depth:2.41,bevelEnabled:false}).translate(0,0,-2.36)));
    box(east,trim,s*4.52,18.44,-1.19,2.12,.31,2.88);
    add(trim,lmBalustrade([[17.55,s*3.59,17.55,s*5.42],[17.55,s*5.42,15.12,s*5.42]],18.57,trim,1.13));
  }
  // Arched oak portal, carved stone surround and two lanterns.
  arch(front,stone,0,-.32,.29,3.58,4.83,.21,.36);
  arch(front,black,0,-.34,.04,2.91,4.55,.09);
  for(let i=-6;i<=6;i++){
    const a=i*pi/14;
    box(front,i===0?trim:shadow,1.615*Math.sin(a),2.72+1.615*Math.cos(a),.517,.329,i===0 ? .54 : .343,.14,-a);
  }
  for(const s of S){
    for(let j=0;j<6;j++)box(front,shadow,1.62*s,.234+j*.449,.515,.363,.43,.13);
    const x=s*2.27;
    box(front,iron,x,3.62,.27,.095,.85,.58);
    box(front,lamp,x,3.69,.67,.29,.49,.3);
    for(const u of S)box(front,iron,x+u*.16,3.69,.83,.038,.54,.04);
    box(front,iron,x,3.41,.67,.42,.09,.43);
    add(iron,front(new THREE.ConeGeometry(.39,.34,4).rotateY(pi/4).translate(x,4.09,.67)));
    box(front,wood,s*1.216,1.42,.393,.21,2.91,.73);
    box(front,brass,s*1.118,1.39,.65,.063,.17,.086);
    box(front,stone,x+s*.49,2.06,.107,.63,1.07,.23);
    for(let i=0;i<6;i++)box(front,iron,x+s*.49,2.34-.099*i,.233,.43,.023,.024);
  }
  const sign=cv(1024,128),ink=sign.getContext('2d');
  ink.font='bold 76px Georgia';ink.fillStyle='#48372c';ink.textAlign='center';
  ink.fillText('KAUNO ROTUŠĖ',512,95);
  add(mat(0xffffff,.82,0,{map:tex(sign,true,false),alphaTest:.4}),front(new THREE.PlaneGeometry(4.39,.54).translate(0,4.92,.1)));
  box(front,trim,0,5.46,.63,7.91,.29,1.39);
  box(front,copper,0,5.64,.63,7.97,.09,1.47);
  add(iron,front(lmIronRail([[-3.8,0],[-3.8,1.24],[3.8,1.24],[3.8,0]],5.65,false,1)));
  for(const x of [-3.66,-1.34,1.34,3.66]){
    box(front,trim,x,6.13,1.23,.56,1.03,.54);
    box(front,stone,x,6.69,1.23,.69,.12,.69);
    box(front,copper,x,6.79,1.23,.75,.08,.75);
  }
  for(let i=-7;i<=7;i++)ring(front,iron,i*.47,6.12,1.29,.19,.021);
  townFlag(grp,false,iron,brass);
  townFlag(grp,true,iron,brass);
  // Square pedestal with blind arches and a curved hood over each niche.
  box(world,wall,tx,17.91,0,7.48,8.94,7.48);
  for(let i=0;i<4;i++){
    const a=i*pi/2,f=face(tx+3.74*Math.sin(a),3.74*Math.cos(a),a);
    for(const s of S)for(const u of [2.62,3.31])pier(f,s*u,13.65,21.56,.54);
    arch(f,shadow,0,14.4,.01,2.04,4.43,.05);
    arch(f,trim,0,14.29,.02,2.47,4.78,.27,.22);
    box(f,stone,0,14.37,.19,2.57,.14,.46);
    const path=new THREE.CatmullRomCurve3([[-1.59,19.4],[-1.19,19.43],[0,20.07],[1.19,19.43],[1.59,19.4]].map(([x,y])=>new THREE.Vector3(x,y,.23)));
    add(trim,f(new THREE.TubeGeometry(path,30,.156,8)));
    for(const s of S)ring(f,trim,s*1.52,19.32,.24,.21,.08);
    add(iron,f(lmIronRail([[-2.65,.03],[2.65,.03]],22.57,false,1.07)));
    for(const s of S){
      box(f,trim,s*3.17,23.09,0,1.07,1.15,.84);
      box(f,copper,s*3.17,23.73,0,1.22,.13,1.06);
    }
  }
  for(const [y,w,h,m] of [[21.58,7.97,.22,shadow],[21.86,8.23,.32,trim],[22.19,8.57,.34,trim],[22.46,8.84,.18,copper]])
    box(world,m,tx,y,0,w,h,w);

  // Octagonal gallery, four clock faces and the smaller open lantern.
  rotuseDial=tex(cv(512),true,false);
  updateRotuseClock(+$('hour').value);
  const dial=mat(0xffffff,.36,.19,{map:rotuseDial,emissiveMap:rotuseDial,emissive:0xffe7b0,emissiveIntensity:.065});
  (window.__glow||=[]).push(dial);
  function oct(m,r,y,h,top=r){
    add(m,new THREE.CylinderGeometry(top,r,h,8,1,false,pi/8).translate(tx,y+h/2,0));
  }
  for(const [tier,lo,hi,r] of [[0,22.53,30.46,3.39],[1,30.46,37.14,3.12],[2,37.14,42.57,2.1]]){
    const R=r*Math.cos(pi/8),w=2*r*Math.sin(pi/8);
    if(tier<2)oct(wall,r,lo,hi-lo-.36);
    else oct(slate,3.45,lo,.74,2.12);
    for(let i=0;i<8;i++){
      const a=i*pi/4,f=face(tx+R*Math.sin(a),R*Math.cos(a),a);
      const full=i%2===0;
      if(tier===2){
        const shape=new THREE.Shape();
        shape.moveTo(-w/2,0);shape.lineTo(-w/2,4.41);shape.lineTo(w/2,4.41);shape.lineTo(w/2,0);shape.closePath();
        if(full)shape.holes.push(winOutline('arch',0,.52,.86,2.89));
        add(trim,f(new THREE.ExtrudeGeometry(shape,{depth:.28,bevelEnabled:false}).translate(0,lo+.69,-.27)));
        if(full)arch(f,trim,0,lo+1.12,.01,1.12,3.11,.16,.13);
        for(const s of S)pier(f,s*.682,lo+.82,hi-.41,.24);
      }else{
        for(const s of S)pier(f,s*(w/2-.23),lo+.12,hi-.55,.37);
        if(full){
          arch(f,shadow,0,lo+.46,.015,1.04,3.12,.047);
          arch(f,trim,0,lo+.37,.05,1.32,3.39,.19,.143);
          box(f,iron,0,lo+1.22,.093,.88,1.58,.11);
          for(let j=0;j<8;j++)box(f,slate,0,lo+.55+j*.18,.169,.79,.07,.07);
          if(tier===1){
            add(dial,f(new THREE.CircleGeometry(.723,64).translate(0,hi-1.82,.15)));
            ring(f,brass,0,hi-1.82,.152,.737,.049);
            if(quality.arch>1)ring(f,brass,0,hi-1.82,.16,.683,.009);
            ring(f,trim,0,hi-1.82,.1,.837,.085);
          }else{
            box(f,trim,0,hi-2.67,.07,1.41,1.71,.17);
            box(f,wall,0,hi-2.67,.17,1.18,1.47,.05);
          }
        }else if(tier===1)box(f,black,0,hi-1.41,.03,.44,.49,.08);
      }
    }
    oct(shadow,r+.11,hi-.64,.14);
    oct(trim,r+.17,hi-.5,.37,r+.44);
    oct(copper,r+.48,hi-.13,.14);
  }
  add(iron,lmIronRail(lmCircle(3.69,8,tx),30.47,true,1.18));
  for(let i=0;i<8;i++){
    const a=pi*(i+.5)/4,f=face(tx+3.41*Math.sin(a),3.41*Math.cos(a),a);
    for(let j=-2;j<=2;j++)ring(f,iron,j*.525,31.02,.03,.221,.024);
  }
  // Bell, seamed metal spire and gilded weather vane.
  const turn=(m,points,n)=>add(m,new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),n).translate(tx,0,0));
  turn(brass,[[.83,39.16],[.73,39.31],[.49,39.6],[.39,40.34],[.11,40.51],[.08,42.12]],24);
  oct(slate,2.52,42.57,.47,1.87);
  oct(slate,1.87,43.04,2.54,.72);
  for(let i=0;i<8;i++){
    const a=(i+.5)*pi/4;
    add(copper,face(tx,0,a)(new THREE.BoxGeometry(.055,2.82,.058).rotateX(-.425).translate(0,44.31,1.295)));
  }
  turn(slate,[[.75,45.55],[.75,45.76],[.41,45.91],[.69,46.21],[.72,46.49],[.55,46.87],[.31,47.02],[.31,47.32],[.56,47.56],[.62,48],[.39,48.67],[.17,49.19],[.04,50.51]],32);
  oct(brass,.049,50.4,2.63);
  const vane=face(tx,0,pi/2);
  box(vane,brass,0,51.57,0,2.12,.074,.081);
  box(vane,brass,-.7,51.81,0,.62,.358,.051);
  for(const s of S)box(vane,brass,.89,51.57+.119*s,0,.41,.054,.062,-s*.66);
  ring(vane,brass,0,52.4,0,.187,.041);
  for(const [m,parts] of batch)lmAdd(grp,mergeGeometries(parts),m,m!==glass&&m!==dial);
  grp.position.set(LM.th.x,gy,LM.th.z);grp.rotation.y=LM.th.a;
  grp.traverse(o=>{if(o.geometry)o.geometry.userData.keep=true;});
  return grp;
}
// --- St Francis Xavier church and the Jesuit college ---
// St Francis Xavier, looking south from Rotušės aikštė. Local -Z is
// the square. A repeatable 2 m surface keeps fine grain sharp at street level.
function xavierFront(grp,tc,width) {
  const finishes=new Map(), sides=[-1,1];
  const finish=(color,roughness=.76,metalness=0,emissive=0)=>{
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:.04+night*1.5});
    if(emissive)facadeMats.push(m);
    return m;
  };
  const lime=paintSet(2,2,256,(g,F)=>{
    const r=rng(774);
    g.fillStyle=F(['#fffdf9',143,207]);g.fillRect(0,0,2,2);
    for(let i=0;i<22000;i++){
      const v=r(),d=.002+r()*.009;
      g.fillStyle=F([v<.35?'#dcd7ce':'#f3efe8',128+v*31,175+v*65]);
      g.fillRect(2*r(),2*r(),d,d*.8);
    }
  },.8);
  const surface=setTex(lime);
  function stucco(col){
    const m=finish(col,.98,0,0x382e27);
    m.map=surface.map;m.normalMap=surface.normal;m.roughnessMap=surface.rough;
    m.normalScale.set(.38,.38);
    return m;
  }
  const peach=stucco(0xf1b49c),ivory=stucco(0xfff9ee),rose=stucco(0xb86758),
    shade=stucco(0xc48e79),stone=stucco(0xafa599);
  const zinc=finish(0x505054,.51,.38),iron=finish(0x292a2b,.49,.5),
    brass=finish(0xbf9550,.39,.56),oak=finish(0x503329,.72),
    dark=finish(0x221917),glass=glassHall(glassInterior(finish(0x273440,.22,.21,0x704223)),16);
  const add=(m,geo)=>{
    if(!finishes.has(m))finishes.set(m,[]);
    if(m.normalMap===surface.normal){
      const {position:p,normal:n,uv}=geo.attributes;
      for(let i=0;i<p.count;i++){
        const side=Math.abs(n.getX(i))>.65,top=Math.abs(n.getY(i))>.65;
        uv.setXY(i,(side?p.getZ(i):p.getX(i))*.5,(top?p.getZ(i):p.getY(i))*.5);
      }
    }
    finishes.get(m).push(geo.index?geo.toNonIndexed():geo);
  };
  const box=(m,x,y,z,w,h,d,angle=0)=>add(m,new THREE.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z));
  const bead=(m,x,y,z,r,sy=r,sz=r)=>add(m,new THREE.SphereGeometry(1,12,8).scale(r,sy,sz).translate(x,y,z));
  const ring=(m,x,y,z,r,t)=>add(m,new THREE.TorusGeometry(r,t,8,36).translate(x,y,z));
  // Face coordinates: positive depth projects out of the wall.
  const face=(x,z,a=0)=>(geo)=>geo.rotateY(a).translate(x,0,z);
  const front=face(0,0);
  const rect=(f,m,x,y,d,w,h,b,angle=0)=>add(m,f(new THREE.BoxGeometry(w,h,b).rotateZ(angle).translate(x,y,-d)));
  function arch(f,m,x,y,d,w,h,depth,t=0) {
    const path=(p)=>winOutline('arch',x,y+p,w-2*p,h-2*p);
    const sh=new THREE.Shape(path(0).getPoints(18));
    if(t)sh.holes.push(path(t));
    add(m,f(new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:18}).translate(0,0,-d-depth)));
  }
  function roundel(f,x,y,r,d,glazed=true){
    add(glazed?glass:ivory,f(new THREE.CylinderGeometry(r,r,.1,40).rotateX(Math.PI/2).translate(x,y,-d)));
    for(const [s,t,m] of [[1,.071,ivory],[1.17,.036,stone]])add(m,f(new THREE.TorusGeometry(s*r,t,7,32).translate(x,y,-d-.07)));
    for(const a of [0,Math.PI/2])rect(f,ivory,x,y,d+.079,2*r,.045,.045,a);
    if(glazed)for(const a of [-1,1]){
      rect(f,ivory,x+a*r*.5,y,d+.077,.036,r*1.67,.04);
      rect(f,ivory,x,y+a*r*.5,d+.077,r*1.67,.036,.04);
    }
  }
  function opening(f,x,y,w,h,bells=false){
    arch(f,shade,x,y-.16,0,w+.57,h+.48,.09,.16);
    arch(f,ivory,x,y-.11,0,w+.35,h+.32,.23,.17);
    arch(f,bells?dark:glass,x,y,.005,w+.016,h,.046);
    const stem=h-w/2;
    if(bells){
      for(let i=.18;i<stem;i+=.254) add(oak,f(new THREE.BoxGeometry(w-.04,.15,.13).rotateX(.39).translate(x,y+i,-.097)));
    } else {
      for(let i=-1;i<=1;i++)rect(f,ivory,x+i*w*.25,y+stem/2,.095,i===0 ? .077:.039,stem,.067);
      for(let i=1;i<=7;i++)rect(f,ivory,x,y+stem*i/7,.098,w,i===4 ? .09:.039,.063);
      for(let i=1;i<6;i++){
        const a=i*Math.PI/6;
        rect(f,ivory,x+Math.cos(a)*w*.24,y+stem+Math.sin(a)*w*.24,.094,w*.49,.04,.05,a);
      }
    }
    rect(f,zinc,x,y-.095,.16,w+.59,.087,.43);
    rect(f,ivory,x,y+h+.13,.197,.26,.38,.16);
  }
  function pier(f,x,lo,hi,w){
    rect(f,ivory,x,(lo+hi)/2,.144,w,hi-lo,.36);
    for(const [h,scale,thick,m] of [[lo+.12,1.3,.24,stone],[lo+.33,1.21,.17,ivory],
        [hi-.61,1.11,.1,brass],[hi-.39,1.18,.24,ivory],[hi-.17,1.4,.15,ivory]]){
      rect(f,m,x,h,.24,w*scale,thick,.44);
    }
    for(const s of sides)add(ivory,f(new THREE.TorusGeometry(.117,.044,6,16).translate(x+s*w*.45,hi-.38,-.46)));
  }
  // Three storeys of peach lime render with a recessed central panel.
  box(peach,0,11.3,4.95,width,26.6,9.9);
  box(ivory,0,12.42,-.012,8.48,8.1,.053);
  box(stone,0,-.52,4.95,width+.13,2.52,10.06);
  for(const y of [8.14,16.55,24.5]){
    for(const [dy,h,out,m] of [[-.31,.14,.25,shade],[-.15,.18,.38,ivory],[.016,.14,.51,ivory],[.13,.089,.59,zinc]])
      box(m,0,y+dy,4.95,width+out*2,h,9.9+out*2);
  }
  for(const s of sides){
    const x=s*tc;
    for(const [lo,hi] of [[.42,7.88],[8.31,16.22],[16.76,24.1]]){
      for(const u of [4.68,5.55,10.83,11.76])pier(front,s*u,lo,hi,.77);
      if(lo>8)pier(front,s*3.47,lo,hi,.78);
    }
    opening(front,x,9.57,1.52,5.09);
    opening(front,x,17.42,1.78,4.4);
    roundel(front,x,23.01,.5,.113,false);
    const flank=face(s*width/2,4.95,-s*Math.PI/2);
    for(const u of [-4.25,4.25])pier(flank,u,16.76,24.15,1);
    opening(flank,0,17.43,1.65,4.4);
  }
  // Panelled doors, handles, projecting pediments and granite steps.
  for(const x of [-tc,0,tc]){
    const main=x===0,w=main?2.36:1.47,h=main?3.69:2.79;
    box(dark,x,h/2+.24,-.11,w+.15,h+.32,.23);
    for(const side of sides){
      const u=x+side*w*.247;
      box(oak,u,h/2+.25,-.234,w*.484,h,.08);
      for(const v of [.25,.72]){
        box(dark,u,h*v+.25,-.29,w*.38,h*.38,.048);
        box(oak,u,h*v+.25,-.32,w*.32,h*.33,.049);
      }
      box(brass,x+side*.1,1.58,-.38,.05,.38,.09);
      pier(front,x+side*(w*.5+.43),.22,h+.57,main ? .63:.45);
    }
    box(ivory,x,h+.56,-.27,w+1.79,.43,.58);
    box(zinc,x,h+.84,-.32,w+1.98,.12,.76);
    for(let i=0;i<3;i++)box(stone,x,.04-i*.087,-.45-i*.29,w+1.3+i*.19,.39,.42);
    if(!main){
      box(ivory,x,5.63,-.08,1.42,1.37,.19);
      box(glass,x,5.63,-.19,1.15,1.08,.068);
      for(const i of [-1,0,1])box(ivory,x+.29*i,5.63,-.245,.04,1.08,.042);
      box(ivory,x,5.63,-.245,1.16,.045,.042);
    }
  }
  roundel(front,0,6.42,.79,.19);
  ring(brass,0,6.42,-.29,.34,.026);
  for(const s of sides) {
    const a=s<0?Math.PI*.57:0;
    for(const [r,t,m] of [[1.82,.18,ivory],[2.04,.065,zinc]])
      add(m,new THREE.TorusGeometry(r,t,8,30,Math.PI*.43).rotateZ(a).translate(0,4.56,-.32));
    box(rose,s*1.84,11.58,-.19,.47,6.38,.44);
    box(brass,s*1.84,11.58,-.423,.055,6.2,.048);
    box(ivory,s*1.84,14.82,-.24,.77,.3,.56);
  }
  // Central multi-light window and the gilded inscription.
  box(glass,0,12.21,-.104,3.04,3.44,.162);
  for(let i=-4;i<=4;i++)box(ivory,i*.375,12.21,-.225,i%3===0 ? .087:.046,3.5,.095);
  for(let i=-4;i<=4;i++)box(ivory,0,12.21+i*.425,-.23,3.1,i===0 ? .094:.047,.095);
  box(ivory,0,14.8,-.25,3.47,1.32,.42);
  const tablet=cv(1024,256),ink=tablet.getContext('2d');
  ink.fillStyle='#efe2c9';ink.fillRect(0,0,1024,256);
  ink.strokeStyle='#a27c48';ink.lineWidth=7;ink.strokeRect(10,10,1004,236);
  ink.fillStyle='#765635';ink.textAlign='center';ink.font='bold 146px Georgia, serif';
  ink.fillText('D. O. M.',512,177);
  const plaque=new THREE.MeshStandardMaterial({map:tex(tablet,true,false),roughness:.72});
  lmAdd(grp,new THREE.PlaneGeometry(3.21,.8).rotateY(Math.PI).translate(0,14.86,-.47),plaque,false);

  arch(front,shade,0,18.1,.02,2.95,5.04,.055);
  arch(front,ivory,0,18,.07,3.21,5.32,.29,.2);
  box(stone,0,18.35,-.52,1.87,.32,.94);
  add(ivory,new THREE.CylinderGeometry(.31,.65,2.57,18).translate(0,19.82,-.52));
  bead(ivory,0,21.13,-.52,.47,.44,.32);
  bead(ivory,0,21.74,-.55,.29,.39,.27);
  ring(brass,0,21.84,-.32,.5,.047);
  for(const s of sides){
    box(rose,.25*s,20.22,-.92,.1,2.16,.11,.08*s);
    bead(ivory,s*.43,20.75,-.67,.17,.58,.21);
  }
  const ped=new THREE.Shape();
  ped.moveTo(-4.14,24.58);ped.lineTo(0,26.89);ped.lineTo(4.14,24.58);ped.closePath();
  add(peach,new THREE.ExtrudeGeometry(ped,{depth:9.94,bevelEnabled:false}).translate(0,0,-.05));
  for(const s of sides){
    box(ivory,2.05*s,25.76,-.22,4.91,.28,.59,-s*.51);
    box(zinc,2.05*s,25.94,4.66,5.11,.12,10.6,-s*.51);
  }
  roundel(front,0,25.51,.45,.16,false);
  function finial(x,y,z,k){
    box(iron,x,y+1.6*k,z,.083*k,3.22*k,.084*k);
    box(iron,x,y+2.18*k,z,1.6*k,.079*k,.085*k);
    bead(brass,x,y+.18*k,z,.215*k);
    for(const [u,v] of [[0,1.13],[0,2.18],[0,3.18],[-.79,2.18],[.79,2.18]])
      ring(iron,x+u*k,y+v*k,z,.144*k,.032*k);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(brass,x+.34*k*Math.cos(a),y+(2.18+.34*Math.sin(a))*k,z,.37*k,.03*k,.04*k,a);
    }
  }
  finial(0,27,0,.68);
  for(const s of sides){
    const cx=s*tc,cz=4.2;
    box(zinc,cx,24.74,cz,8.35,.2,8.4);
    box(peach,cx,29.9,cz,5.58,10.3,5.58);
    box(peach,cx,36.98,cz,4.29,4.25,4.29);
    for(const [y,w,h,m] of [[25,6.12,.33,ivory],[34.72,6.07,.23,ivory],[34.94,6.38,.21,zinc],[35.16,4.93,.27,ivory],[39,4.8,.33,ivory],[39.22,5,.13,zinc]])
      box(m,cx,y,cz,w,h,w);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,wall=r=>face(cx-r*Math.sin(a),cz-r*Math.cos(a),a);
      const f=wall(2.79),u=wall(2.145);
      opening(f,0,25.34,1.76,7.01,true);
      roundel(f,0,33.56,.54,.12);
      for(const j of sides){
        pier(f,j*2.35,25.14,34.72,.87);
        pier(u,j*1.83,35.27,38.94,.57);
      }
      arch(u,ivory,0,35.46,.01,1.78,2.98,.09);
      arch(u,shade,0,35.45,.07,1.94,3.12,.11,.11);
      for(const [y,m,r] of [[33.11,ivory,.18],[33.32,zinc,.083]])
        add(m,f(new THREE.TorusGeometry(2,r,6,24,1.58).rotateZ(.78).translate(0,y,-.44)));
    }
    const profile=[[2.45,39.27],[1.68,39.57],[1.51,39.8],[1.94,40.18],[2,40.65],[1.87,41.02],[1.46,41.41],[.92,41.62],[.84,42.01],[1.04,42.15],[.93,42.38],[.43,42.66],[.12,43.04],[0,43.04]];
    add(iron,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),48).translate(cx,0,cz));
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const path=profile.map(([r,y])=>new THREE.Vector3(cx+r*Math.sin(a),y,cz+r*Math.cos(a)));
      add(zinc,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),32,.031,4,false));
    }
    finial(cx,43,cz,1);
  }
  for(const [m,parts] of finishes)lmAdd(grp,mergeGeometries(parts),m,m!==glass);
}
function buildXavier() {
  const grp = new THREE.Group(), tw = 8.4, cw = 7.9, Wf = 2 * tw + cw, x0 = -Wf / 2, tc = cw / 2 + tw / 2;
  const gy = lmGround(LM.ch.x, LM.ch.z, LM.ch.a, [[x0, 0], [-x0, 0], [0, 0], [x0, 9.9], [-x0, 9.9]]);
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.75, emissive: 0x2b2722 }), pinkM = new THREE.MeshStandardMaterial({ color: 0xe3a892, roughness: 0.85, emissive: 0x2b2722 }); facadeMats.push(white, pinkM);
  xavierFront(grp,tc,Wf);
  const ironM=new THREE.MeshStandardMaterial({color:0x28272a,metalness:.65,roughness:.43}),cap=new THREE.MeshStandardMaterial({color:0x5c5140,metalness:.56,roughness:.46});
  // nave and apse behind the front
  const nv = (len, h, wy = 5.5) => lmFaceMat(len, h, (g, F) => { lmBase(g, F, len, h, PINK, 0.8); lmRect(g, F, TT, 0, h - 0.8, len, 0.8); const n = Math.round(len / 4.6); for (let i = 0; i <= n; i++) lmPil(g, F, i * len / n, 0.7, 0.8, h - 0.8); for (let i = 0; i < n; i++) archWin(g, F, (i + 0.5) * len / n, wy, 1.5, 6.0); });
  const nl = 28, nw = 11.5, nh = 19; const endW = lmFaceMat(2 * nw, nh, (g, F) => { lmBase(g, F, 2 * nw, nh, PINK, 0.8); lmRect(g, F, TT, 0, nh - 0.8, 2 * nw, 0.8); for (const x of [0.4, 2 * nw - 0.4]) lmPil(g, F, x, 0.7, 0.8, nh - 0.8); });
  glassHall(endW, 20); const nvA = glassHall(nv(nl, nh, 10.8), 20), nvB = glassHall(nv(nl, nh), 20);
  lmBlock(grp, -nw, nw, 9.9, 9.9 + nl, 0, nh, [nvA, nvB, endW, endW]);
  const seam = (() => { const c = cv(64, 64), g = c.getContext('2d'); g.fillStyle = '#cfd2d3'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e9ebeb'; g.fillRect(0, 0, 4, 64); g.fillStyle = '#8f9496'; g.fillRect(4, 0, 2, 64); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,95,98,${0.04 + Math.random() * 0.05})`; g.fillRect(6 + Math.random() * 56, Math.random() * 64, 2 + Math.random() * 8, 1 + Math.random() * 6); } const t = tex(c, true); t.repeat.set(4, 1); return t; })();
  const roofM = new THREE.MeshStandardMaterial({ map: seam, color: 0xffffff, metalness: 0.55, roughness: 0.38, side: THREE.DoubleSide });
  lmAdd(grp, hipRoofGeo(nl, 2 * nw, 8, 0.4, true).translate(0, nh, 9.9 + nl / 2), roofM);
  const ga = new THREE.Shape(); ga.moveTo(-nw - 0.4, 0); ga.lineTo(0, 8); ga.lineTo(nw + 0.4, 0); ga.closePath(); lmAdd(grp, new THREE.ExtrudeGeometry(ga, { depth: 0.5, bevelEnabled: false }).translate(0, nh, 9.9 + nl - 0.1), pinkM); lmAdd(grp, new THREE.ExtrudeGeometry(ga, { depth: 0.5, bevelEnabled: false }).translate(0, nh, 9.6), pinkM);
  // apse (from the back-yard photo): full-height half drum, white pilasters, deep blind arched niches, tall arched windows, flat cornice, low dome behind a railing
  const AR = 8.5, AL = Math.PI * AR, AZ = 9.9 + nl, NI = ['#c98d78', 150, 205], NS = ['#b97f6c', 150, 205];
  const niche = (g, F, xc, y0, w, h) => { archP(g, xc, y0 - 0.1, w + 0.3, h + 0.2); g.fillStyle = F(TT); g.fill(); archP(g, xc, y0, w, h); g.fillStyle = F(NI); g.fill(); archP(g, xc + 0.12, y0 + 0.1, w - 0.4, h - 0.35); g.fillStyle = F(NS); g.fill(); lmRect(g, F, TD, xc - w / 2 - 0.1, y0 - 0.25, w + 0.2, 0.18); };
  const apseM = lmFaceMat(AL, nh, (g, F) => { lmBase(g, F, AL, nh, PINK, 0.8); lmRect(g, F, TT, 0, nh - 1.6, AL, 1.6); lmRect(g, F, TD, 0, nh - 1.65, AL, 0.08); lmRect(g, F, TT, 0, 9.6, AL, 0.45);
    const n = 4; for (let i = 0; i <= n; i++) lmPil(g, F, i * AL / n, 1.2, 0.7, nh - 1.6);
    for (let i = 0; i < n; i++) { const xc = (i + 0.5) * AL / n; niche(g, F, xc, 11.0, 3.2, 5.8);
      if (i === 1 || i === 2) { archP(g, xc, 2.9, 3.0, 6.0); g.fillStyle = F(TT); g.fill(); archWin(g, F, xc, 3.1, 2.6, 5.7); } else niche(g, F, xc, 2.2, 2.8, 6.6); } });
  lmAdd(grp, new THREE.CylinderGeometry(AR, AR, nh + LB, 40, 1, true, -Math.PI / 2, Math.PI).translate(0, (nh - LB) / 2, AZ), apseM);
  lmAdd(grp, new THREE.CylinderGeometry(AR + 0.45, AR + 0.3, 0.7, 40, 1, false, -Math.PI / 2, Math.PI).translate(0, nh - 0.05, AZ), white); // cornice
  lmAdd(grp, new THREE.CylinderGeometry(AR + 0.2, AR + 0.2, 0.35, 40, 1, false, -Math.PI / 2, Math.PI).translate(0, nh - 1.1, AZ), white);
  lmAdd(grp, new THREE.CylinderGeometry(AR + 0.12, AR + 0.12, 0.3, 40, 1, false, -Math.PI / 2, Math.PI).translate(0, 9.6 + 0.2, AZ), white); // string course
  lmAdd(grp, new THREE.LatheGeometry([[AR + 0.2, 0], [AR - 0.6, 0.9], [AR - 2.5, 1.9], [4, 2.5], [1, 2.75], [0, 2.8]].map(([a, b]) => new THREE.Vector2(a, b)), 40, -Math.PI / 2, Math.PI).translate(0, nh + 0.3, AZ), roofM);
  { const pts = []; for (let k = 0; k <= 24; k++) { const a = -Math.PI / 2 + k * Math.PI / 24; pts.push([Math.sin(a) * (AR + 0.25), AZ + Math.cos(a) * (AR + 0.25)]); } lmAdd(grp, lmIronRail(pts, nh + 0.3, false, 0.9), ironM); }
  lmAdd(grp, new THREE.CylinderGeometry(0.45, 0.5, 0.9, 12).translate(0, nh + 3.5, AZ + 1.2), white); lmAdd(grp, new THREE.SphereGeometry(0.42, 12, 8).translate(0, nh + 4.05, AZ + 1.2), cap); lmAdd(grp, crossGeo(1.5).translate(0, nh + 5.1, AZ + 1.2), ironM);
  // single-storey sacristy annex along the +x side of the nave, grey hipped tin roof, row of small windows
  const AH = 5.2, AW = 6.5, A0 = 13.5, A1 = AZ + 1.5;
  const anM = (len) => lmFaceMat(len, AH, (g, F) => { lmBase(g, F, len, AH, PINK, 0.5); lmRect(g, F, TT, 0, AH - 0.55, len, 0.55); const n = Math.max(1, Math.round(len / 3.2)); for (let i = 0; i < n; i++) lmWin(g, F, (i + 0.5) * len / n, 1.6, 1.0, 1.5); for (const x of [0.25, len - 0.25]) lmPil(g, F, x, 0.5, 0.5, AH - 0.55); });
  lmBlock(grp, nw, nw + AW, A0, A1, 0, AH, [anM(A1 - A0), anM(A1 - A0), anM(AW), anM(AW)]);
  const tinM = new THREE.MeshStandardMaterial({ map: seam, color: 0xa9aeb2, metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide });
  lmAdd(grp, hipRoofGeo(A1 - A0, AW, 2.0, 0.35).translate(nw + AW / 2, AH, (A0 + A1) / 2), tinM);
  // second, set-back storey stepping up against the nave (the cascade in the photo)
  const UH = 9.8, UW = 3.6, U0 = A0 + 1.2, U1 = AZ - 0.8;
  const upM = (len) => lmFaceMat(len, UH - AH, (g, F) => { const h = UH - AH; g.translate(0, LB); lmRect(g, F, PINK, 0, -LB, len, h + LB); lmRect(g, F, TT, 0, h - 0.5, len, 0.5); const n = Math.max(1, Math.round(len / 3.6)); for (let i = 0; i < n; i++) lmWin(g, F, (i + 0.5) * len / n, 1.0, 1.1, 1.7); for (const x of [0.25, len - 0.25]) lmPil(g, F, x, 0.5, 0, h - 0.5); });
  lmBlock(grp, nw, nw + UW, U0, U1, AH, UH - AH, [upM(U1 - U0), null, upM(UW), upM(UW)]);
  lmAdd(grp, hipRoofGeo(U1 - U0, UW, 1.3, 0.3).translate(nw + UW / 2, UH, (U0 + U1) / 2), tinM);
  // small fountain basin in front
  const stoneM = new THREE.MeshStandardMaterial({ color: 0x8b7c6e, roughness: 0.55 }), waterM = new THREE.MeshStandardMaterial({ color: 0x3d5866, roughness: 0.08, metalness: 0.3 });
  lmAdd(grp, new THREE.BoxGeometry(5.4, 0.7, 3.2).translate(0, 0.35, -10), stoneM); lmAdd(grp, new THREE.BoxGeometry(4.9, 0.1, 2.7).translate(0, 0.66, -10), waterM, false);
  grp.position.set(LM.ch.x, gy, LM.ch.z); grp.rotation.y = LM.ch.a;
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  return grp;
}
// hipped roof over any footprint: the roof surface is the distance to the nearest eave times the pitch (the straight skeleton), capped at a ridge
function hipRoofPoly(r, y0, pitch, cap, o = 0.45) {
  const n = r.length / 2, E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; E.push([r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1]]); }
  const dist = (x, z) => { let d = 1e9; for (const [ax, az, bx, bz] of E) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; };
  let ax = 0, az = 0; for (const [x0, z0, x1, z1] of E) { const L = Math.hypot(x1 - x0, z1 - z0); if (L > Math.hypot(ax, az)) { ax = x1 - x0; az = z1 - z0; } } const al = Math.hypot(ax, az); ax /= al; az /= al; // tiles run along the longest eave
  const sh = new THREE.Shape(); for (let i = 0; i < n; i++) (i ? sh.lineTo : sh.moveTo).call(sh, r[i * 2], r[i * 2 + 1]);
  const base = new THREE.ShapeGeometry(sh).toNonIndexed().attributes.position.array, pos = [], uv = [];
  const vtx = (x, z) => { const y = y0 + Math.min(dist(x, z), cap / pitch) * pitch; pos.push(x, y, z); uv.push((x * ax + z * az) / 2, (-x * az + z * ax) / 2); };
  const split = (A, B, C, k) => { const l = [Math.hypot(A[0] - B[0], A[1] - B[1]), Math.hypot(B[0] - C[0], B[1] - C[1]), Math.hypot(C[0] - A[0], C[1] - A[1])], m = Math.max(...l);
    if (m < 0.9 || k > 14) { vtx(...A); vtx(...B); vtx(...C); return; }
    if (m === l[0]) { const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; split(A, M, C, k + 1); split(M, B, C, k + 1); } else if (m === l[1]) { const M = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2]; split(A, B, M, k + 1); split(A, M, C, k + 1); } else { const M = [(C[0] + A[0]) / 2, (C[1] + A[1]) / 2]; split(A, B, M, k + 1); split(M, B, C, k + 1); } };
  for (let i = 0; i < base.length; i += 9) split([base[i], base[i + 1]], [base[i + 3], base[i + 4]], [base[i + 6], base[i + 7]], 0);
  // eaves overhang: a sloped skirt pushed out from each wall
  for (const [x0, z0, x1, z1] of E) { const L = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / L, nz = -(x1 - x0) / L, s = Math.sign(signedArea(r)) || 1, ox = -nx * o * s, oz = -nz * o * s, yd = y0 - o * pitch;
    pos.push(x0, y0, z0, x1, y0, z1, x1 + ox, yd, z1 + oz, x0, y0, z0, x1 + ox, yd, z1 + oz, x0 + ox, yd, z0 + oz); for (let k = 0; k < 6; k++) uv.push(0, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.userData.roofY = (x, z) => y0 + Math.min(dist(x, z), cap / pitch) * pitch; g.userData.dist = dist; return g;
}
function buildCollegeWings() { // the yellow Jesuit college wings, extruded from their OSM outlines
  const grp = new THREE.Group(), Hh = 16.68, top = .75, bay = 4.2, st = (Hh - top) / 4;
  const wallS = paintSet(bay, st*4, 88, (g,F)=>{
    lmRect(g,F,YEL,0,0,bay,st*4);
    for(const x of [0,bay-.24])lmRect(g,F,TT,x,0,.24,st*4);
    lmRect(g,F,TT,0,st*2,bay,.24);
    lmRect(g,F,TD,0,st*2+.24,bay,.08);
    for(let i=0;i<4;i++){
      const y=st*i+.91;
      if(i<2)lmWin(g,F,bay/2,y,1.14,2.03);
      else for(const s of [-1,1])lmWin(g,F,bay/2+s*.68,y,1.02,2.05);
    }
  },2);
  const bandS = paintSet(4, top, 40, (g, F) => { lmRect(g, F, TT, 0, 0, 4, top); lmRect(g, F, TD, 0, 0.45, 4, 0.06); for (let x = 0.1; x < 4; x += 0.3) lmRect(g, F, TD, x, 0.6, 0.15, 0.16); lmRect(g, F, TD, 0, top - 0.1, 4, 0.05); }, 3);
  const wallM = glassInterior(lmMat(wallS, { side: THREE.DoubleSide }), { paint: true, w: 4.2, d: 6 }), bandM = lmMat(bandS, { side: THREE.DoubleSide }), roofM = new THREE.MeshStandardMaterial({ color: 0x8a8e92, metalness: 0.45, roughness: 0.55 });
  for (const r of WINGS) { let gy = 1e9; for (let i = 0; i < r.length; i += 2) gy = Math.min(gy, H(r[i], r[i + 1]));
    const pos = [], uv = [], bp = [], bu = [], n = r.length / 2; let acc = 0;
    for (let i = 0; i < n; i++) { const ax = r[i * 2], az = r[i * 2 + 1], bx = r[((i + 1) % n) * 2], bz = r[((i + 1) % n) * 2 + 1], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / bay)) / L;
      const y0 = gy - LB, y1 = gy + Hh - top, y2 = gy + Hh, v0 = -LB / (4*st), v1 = 1;
      pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az); uv.push(0, v0, L * k, v0, L * k, v1, 0, v0, L * k, v1, 0, v1);
      bp.push(ax, y1, az, bx, y1, bz, bx, y2, bz, ax, y1, az, bx, y2, bz, ax, y2, az); bu.push(acc / 4, 0, (acc + L) / 4, 0, (acc + L) / 4, 1, acc / 4, 0, (acc + L) / 4, 1, acc / 4, 1); acc += L; }
    const mk = (p, u, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); lmAdd(grp, g, m); };
    mk(pos, uv, wallM); mk(bp, bu, bandM);
    if (r === WINGS[0]) { const tl = setTex(castleTex().tiles); lmAdd(grp, hipRoofPoly(r, gy + Hh, 0.82, 5.2), new THREE.MeshStandardMaterial({ map: tl.map, normalMap: tl.normal, roughnessMap: tl.rough, roughness: 1, color: 0xf0a088, side: THREE.DoubleSide }));
      const rg = grp.children[grp.children.length - 1].geometry, brk = new THREE.MeshStandardMaterial({ color: 0xa0523e, roughness: 0.9 }), capM = new THREE.MeshStandardMaterial({ color: 0x55504a, roughness: 0.8 });
      // chimneys stand on the ridge: sample the footprint, keep the highest points, spread three of them along the wing
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
      const top = []; for (let x = x0; x <= x1; x += 1) for (let z = z0; z <= z1; z += 1) if (inRings([r], x, z) && rg.userData.dist(x, z) > 4.2) top.push([x, z]);
      top.sort((a, b) => (a[0] * 0.43 - a[1] * 0.9) - (b[0] * 0.43 - b[1] * 0.9));
      for (const f of [0.08, 0.5, 0.9]) { const p = top[Math.floor(f * (top.length - 1))]; if (!p) continue; const ry = rg.userData.roofY(p[0], p[1]);
        lmAdd(grp, new THREE.BoxGeometry(0.9, 3.0, 0.9).translate(p[0], ry + 0.2, p[1]), brk); lmAdd(grp, new THREE.BoxGeometry(1.1, 0.18, 1.1).translate(p[0], ry + 1.78, p[1]), capM); }
      continue; }
    const sh = new THREE.Shape(); for (let i = 0; i < n; i++) (i ? sh.lineTo : sh.moveTo).call(sh, r[i * 2], -r[i * 2 + 1]); lmAdd(grp, new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, gy + Hh, 0), roofM, false); }
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  return grp;
}
let thGroup = null, chGroup = null;
function placeLandmarks() {
  if (LM.th.x >= G.x0 && LM.th.x < G.x1 && LM.th.z >= G.z0 && LM.th.z < G.z1) { if (!thGroup) thGroup = buildTownHall(); TGT.add(thGroup); }
  if (LM.ch.x >= G.x0 && LM.ch.x < G.x1 && LM.ch.z >= G.z0 && LM.ch.z < G.z1) { if (!chGroup) { chGroup = new THREE.Group(); chGroup.add(buildXavier(), buildCollegeWings()); } TGT.add(chGroup); }
}
