// --- Vytautas' church (Church of the Assumption of the Blessed Virgin Mary) on its walled terrace by the Nemunas ---
const VYC = { x: 36, z: 242.5, a: -0.288, ter: 27.8 };
const VCOS = Math.cos(VYC.a), VSIN = Math.sin(VYC.a);
const vWorld = (u, w) => [VYC.x + u * VCOS + w * VSIN, VYC.z - u * VSIN + w * VCOS];
const vLocal = (x, z) => { const dx = x - VYC.x, dz = z - VYC.z; return [dx * VCOS - dz * VSIN, dx * VSIN + dz * VCOS]; };
const VTER = [[-22.8, -16], [-22.8, 14.0], [-14, 16.5], [16, 16.2], [23.5, 9], [26.5, 0], [24.5, -16]];
const VCH = [[-21.8, -2.3], [-19.4, -4.7], [-15.7, -4.7], [-15.7, -8.6], [-0.5, -8.6], [-0.5, -13.8], [8.4, -13.8], [8.5, -12.4], [15.7, -12.4], [15.4, -6.5], [19.4, -4.1], [19.4, 1.9], [15.9, 4.3], [7.8, 4.7], [7.8, 12.7], [-1.6, 12.7], [-1.6, 6.9], [-21, 6.9], [-21.8, 0.8]];
const FIELD_ST = new Set(['Prieplaukos krant.', 'Aleksoto g.']);
function inPoly2(P, u, w) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > w) !== (zj > w) && u < (xj - xi) * (w - zi) / (zj - zi) + xi) c = !c; } return c; }
const inVytTerrace = (x, z) => { const [u, w] = vLocal(x, z); return inPoly2(VTER, u, w); };
const vytDeck = (x, z) => inVytTerrace(x, z) && H(x, z) < VYC.ter + 0.05 ? VYC.ter + 0.02 : -1e9;
function vytWall(x, z, r) { // the terrace walls stop you when you are below the terrace top
  if (player.feet > VYC.ter - 1.2) return false;
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (inVytTerrace(x + dx, z + dz) && H(x + dx, z + dz) < VYC.ter - 1.2) return true; return false;
}
// --- textures ---
let VTEX = null;
function vytTex() {
  if (VTEX) return VTEX; const pick = (r, a) => a[(r() * a.length) | 0], T2 = {};
  T2.ashlar = paintSet(4, 4, 128, (g, F) => { const r = rng(31); g.fillStyle = F(['#b8b2a6', 70, 235]); g.fillRect(0, 0, 4, 4); let y = 0;
    while (y < 4) { const rh = Math.min(4 - y, 0.42 + r() * 0.3); let x = -r() * 0.6; while (x < 4) { const w = 0.5 + r() * 0.65, col = pick(r, ['#8d8780', '#9c948a', '#7f7972', '#ae9788', '#895e50', '#998274', '#697272', '#a89d90', '#8e8272']);
        g.fillStyle = F([col, 150 + r() * 50, 200 + r() * 40]); g.beginPath(); g.roundRect(x + 0.02, y + 0.02, w - 0.04, rh - 0.04, 0.06); g.fill();
        g.fillStyle = F(['rgba(255,255,255,0.08)', 220, 200]); g.fillRect(x + 0.05, y + rh * 0.55, w - 0.12, rh * 0.35); x += w; } y += rh; } }, 3.5);
  T2.field = paintSet(2, 2, 160, (g, F) => { const r = rng(37); g.fillStyle = F(['#2e2b27', 25, 250]); g.fillRect(0, 0, 2, 2);
    for (let i = 0; i < 900; i++) { const x = r() * 2, y = r() * 2, rx = 0.035 + r() * 0.04, ry = rx * (0.65 + r() * 0.4), rot = r() * 3, col = pick(r, ['#6f6b65', '#7a746c', '#625e58', '#7d7064', '#6e6158', '#585552', '#857e75', '#746b61', '#8a8072', '#665a52', '#5f5f5c']);
      for (const ox of [-2, 0, 2]) for (const oy of [-2, 0, 2]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, rot, 0, 7); g.fillStyle = F([col, 150, 175]); g.fill(); g.beginPath(); g.ellipse(x + ox - rx * 0.12, y + oy + ry * 0.12, rx * 0.55, ry * 0.5, rot, 0, 7); g.fillStyle = F(['rgba(255,255,255,0.07)', 215, 160]); g.fill(); } } }, 4);
  // Two metre repeats, headers alternating with longer fired clay stretchers.
  T2.brick = paintSet(2,2,320,(g,F)=>{
    const r=rng(411), h=2/22;
    g.fillStyle=F(['#b19b86',58,222]); g.fillRect(0,0,2,2);
    for(let j=0;j<22;j++)for(let i=0;i<5;i++){
      const left=.4*i+(j%2 ? .2:0);
      for(const [x,w] of [[left,.265],[left+.265,.135]]){
        const col=pick(r,['#a3573e','#bb694a','#a8553d','#954831','#b86549','#b45d40','#944934','#c37454']);
        const shade=F([col,155+45*r(),190+50*r()]);
        for(const dx of x+w>2?[0,-2]:[0]){
          g.fillStyle=shade;g.beginPath();g.roundRect(x+dx+.005,j*h+.005,w-.009,h-.01,.007);g.fill();
          g.fillStyle=F(['rgba(255,209,171,.2)',202,195]);
          g.fillRect(x+dx+.01,j*h+h-.013,w-.021,.006);
        }
      }
    }
    for(let k=0;k<9500;k++){
      g.fillStyle=F([r()<.5?'rgba(75,35,19,.17)':'rgba(242,211,172,.15)',130+r()*60,202]);
      g.fillRect(2*r(),2*r(),.003+.013*r(),.003+.005*r());
    }
  },1.3);
  T2.clay=paintSet(2,2,256,(g,F)=>{
    const r=rng(48);
    g.fillStyle=F(['#6a3020',58,200]);g.fillRect(0,0,2,2);
    for(let j=9;j>=0;j--)for(let i=0;i<12;i++){
      const x=i/6,y=j/5;
      g.fillStyle=F([pick(r,['#b3462a','#bc502e','#b15333','#c95d38','#a5452c']),148+r()*20,190]);
      g.fillRect(x+.004,y+.01,.161,.192);
      g.fillStyle=F(['#d57a52',212,165]);g.fillRect(x+.009,y+.011,.024,.191);
      g.fillStyle=F(['#8d3825',110,205]);g.fillRect(x+.034,y+.013,.012,.188);
    }
  },1.65);
  T2.masonry=setTex(T2.brick);
  return (VTEX = T2);
}
function fieldTex() { if (T.field) return T.field; const s = setTex(vytTex().field); return (T.field = Object.assign(s, { scale: 2 })); }
// brick wall with painted decoration: transparent where bare brick shows, plaster bands / blind arches / glass where painted
function vFaceMat(W, Hh, draw, ppm = 56) {
  const c = cv(Math.max(4, Math.round(W * ppm)), Math.max(4, Math.round(Hh * ppm))), g = c.getContext('2d'); g.setTransform(ppm, 0, 0, -ppm, 0, c.height); WREC = []; draw(g); const wins = winTake();
  // Share the image sources. Only the UV transforms vary between walls.
  const src=vytTex().masonry, bt={...src,normal:src.normal.clone(),rough:src.rough.clone()};
  for(const t of [bt.normal,bt.rough])t.repeat.set(W/2,Hh/2);
  const dec = tex(c, true, false);
  const m = new THREE.MeshStandardMaterial({ map: dec, normalMap: bt.normal, roughnessMap: bt.rough, roughness: 1, emissive: 0x2b2722, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { sh.uniforms.bMap = { value: bt.map }; sh.uniforms.bRep = { value: new THREE.Vector2(W / 2, Hh / 2) };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D bMap; uniform vec2 bRep;')
      .replace('#include <map_fragment>', 'vec4 dec = texture2D(map, vMapUv); vec3 brk = texture2D(bMap, vMapUv * bRep).rgb * vec3(0.92, 0.86, 0.84); diffuseColor.rgb *= mix(brk, dec.rgb, dec.a);'); };
  m.customProgramCacheKey = () => 'brickdecor'; facadeMats.push(m); m.userData.wins = wins; m.userData.tw = W;
  if (bt.height) pom(m, { depth: 0.28, ns: [W / 2, Hh / 2], uniforms: { bH: { value: bt.height } }, decl: 'uniform sampler2D bH;', key: 'bd',
    hFn: 'vec4 d = textureGrad(map, u, tx, ty); float b = textureGrad(bH, u * bRep, tx * bRep, ty * bRep).r; float dh = mix(0.12, 0.92, step(0.55, dot(d.rgb, vec3(0.333)))); return mix(0.5 + 0.35 * b, dh, d.a);' });
  return m;
}
const VW = '#f1ece2', VG = '#1d2328', VGR = '#8f8a83';
function vLancet(g, x, y0, w, h) { const ys = y0 + h - w * 0.85; g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x - w / 2, ys); g.quadraticCurveTo(x - w / 2, ys + w * 0.6, x, y0 + h); g.quadraticCurveTo(x + w / 2, ys + w * 0.6, x + w / 2, ys); g.lineTo(x + w / 2, y0); g.closePath(); }
function vWin(g, x, y0, w, h) { winRec('lancet', x, y0, w, h); vLancet(g, x, y0 - 0.15, w + 0.4, h + 0.35); g.fillStyle = '#713c30'; g.fill(); vLancet(g, x, y0, w, h); g.fillStyle = VG; g.fill();
  g.fillStyle = '#5b5f61'; g.fillRect(x - 0.025, y0, 0.05, h - w * 0.5); for (let y = y0 + 0.6; y < y0 + h - w * 0.6; y += 0.55) g.fillRect(x - w / 2, y, w, 0.025); }
function vBlind(g, x, y0, w, h) { vLancet(g, x, y0, w, h); g.fillStyle = VW; g.fill(); }
function vBand(g, W, y, h) { g.fillStyle = VW; g.fillRect(0, y, W, h); }
function vFrieze(g, W, y) { g.strokeStyle = VW; g.lineWidth = 0.06; for (let x = 0.25; x < W; x += 0.5) { g.beginPath(); g.moveTo(x - 0.22, y); g.lineTo(x - 0.22, y + 0.15); g.quadraticCurveTo(x - 0.22, y + 0.32, x, y + 0.36); g.quadraticCurveTo(x + 0.22, y + 0.32, x + 0.22, y + 0.15); g.lineTo(x + 0.22, y); g.stroke(); } }
function vPlinth(g, W) { g.fillStyle = VGR; g.fillRect(0, -1.6, W, 2.3); g.fillStyle = '#a7a29b'; g.fillRect(0, 0.62, W, 0.1); }
// --- church ---
function buildVytautas() {
  const grp = new THREE.Group(), LB = 1.6, add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; };
  const face = (mat,w,h,cx,cz,rot,y0=0) => {
    if(mat.userData.wins.length) wallDetail(mat,w,planeAt(cx,cz,rot),h);
    return add(new THREE.PlaneGeometry(w,h+LB).translate(0,(h-LB)/2,0).rotateY(rot).translate(cx,y0,cz),mat);
  };
  const faceAB = (mat, a, b, h, y0 = 0) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[1] - a[1], -(b[0] - a[0])) + Math.PI; // outward normal on the right of a->b
    return face(mat, w, h, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]) - Math.PI / 2 + Math.PI, y0); };
  const plainBrick = (() => { const t = vytTex().masonry; return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughnessMap: t.rough, roughness: 1, color: 0xebdcd6 }); })();
  const tl = setTex(vytTex().clay), roofM = new THREE.MeshStandardMaterial({ map: tl.map, normalMap: tl.normal, roughnessMap: tl.rough, roughness: 1, color: 0xfff0e2, side: THREE.DoubleSide });
  const slate = new THREE.MeshStandardMaterial({ color: 0x3a4141, metalness: 0.4, roughness: 0.5, flatShading: true }), zinc = new THREE.MeshStandardMaterial({ color: 0x8b9192, metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide });
  const ironM = new THREE.MeshStandardMaterial({ color: 0x2a2b2d, metalness: 0.75, roughness: 0.4 }), white = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.8, emissive: 0x2b2722 }); facadeMats.push(white);
  // Static details share one mesh per finish. All coordinates are local metres.
  const detailBins=new Map();
  function detail(m,g){
    if(!detailBins.has(m))detailBins.set(m,[]);
    detailBins.get(m).push(g.index?g.toNonIndexed():g);
  }
  const enamel=new THREE.MeshStandardMaterial({color:0x36434a,metalness:.27,roughness:.48});
  const reveal=new THREE.MeshStandardMaterial({color:0x723824,roughness:.88});
  const terracotta=new THREE.MeshStandardMaterial({color:0xb65d40,roughness:.88});
  const lead=new THREE.MeshStandardMaterial({color:0x545450,metalness:.38,roughness:.54});
  const oak=new THREE.MeshStandardMaterial({color:0x472718,roughness:.82});
  const glass=glassInterior(new THREE.MeshStandardMaterial({color:0x273b42,emissive:0x643a18,roughness:.24,metalness:.27}),{hall:true,d:12});
  glass.emissiveIntensity=.04+1.5*night;facadeMats.push(glass);
  const relief=(mat,x,y,z,w,h,d)=>detail(mat,new THREE.BoxGeometry(w,h,d).translate(x,y,z));
  // Local facade planes face +Z before being turned into place.
  const planeAt=(x,z,a)=>geo=>geo.rotateY(a).translate(x,0,z);
  const panel=(on,m,x,y,z,w,h,d)=>detail(m,on(new THREE.BoxGeometry(w,h,d).translate(x,y,z)));
  const heraldry=leadedArt("heraldry");
  function lancet(on,x,y,w,h,blind=false,art=false){
    const outline=(pad)=>winOutline('lancet',x,y-pad,w+2*pad,h+2*pad);
    const layer=(inside,outside,depth,mat)=>{
      const shape=new THREE.Shape(outline(outside).getPoints(10));
      if(inside!=null)shape.holes.push(outline(inside));
      detail(mat,on(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:10}).translate(0,0,.012)));
    };
    layer(null,0,.02,blind?white:glass);
    layer(0,.085,.092,reveal);
    layer(.085,.193,.162,terracotta);
    panel(on,lead,x,y-.105,.11,w+.49,.084,.32);
    if(blind)return;
    if(art)detail(heraldry,on(lancetPane(x,y,w,h,.036)));
    const rise=h-w*.85;
    for(const s of [-1,0,1]){
      const len=h-(s===0 ? .045:w*.39);
      panel(on,lead,x+s*w*.25,y+len/2,.055,.035,len,.039);
    }
    for(let q=.55;q<rise+.02;q+=.55)panel(on,lead,x,y+q,.058,w,.034,.045);
    if(w>1){
      detail(lead,on(new THREE.TorusGeometry(w*.196,.027,5,20).translate(x,y+rise+.25*w,.065)));
      for(const s of [-1,1])detail(lead,on(new THREE.TorusGeometry(w*.226,.026,5,16,Math.PI).translate(x+s*w*.238,y+rise-.19*w,.066)));
    }
  }
  function courses(on,w,y){
    panel(on,reveal,0,y-.27,.07,w,.075,.16);
    panel(on,white,0,y,.077,w,.32,.172);
    panel(on,terracotta,0,y+.23,.127,w+.05,.127,.255);
    panel(on,lead,0,y+.32,.14,w+.07,.045,.305);
  }
  function wallDetail(mat,w,on,h){
    const ratio=w/mat.userData.tw;
    for(const [,u,y,b,t] of mat.userData.wins)lancet(on,u*ratio-w/2,y,b*ratio,t,false,!!mat.userData.heraldry);
    courses(on,w,h-1.28);
    panel(on,terracotta,0,.67,.085,w,.14,.21);
  }

  const wallDecor = (W, Hh, bays, opts = {}) => vFaceMat(W, Hh + LB, g => { g.translate(0, LB); vPlinth(g, W); vBand(g, W, Hh - 1.5, 0.45); vFrieze(g, W, Hh - 1.05);
    const bw = W / bays; for (let i = 0; i < bays; i++) { const x = bw * (i + 0.5); if (opts.blindOnly) { vBlind(g, x, 1.5, 0.9, Hh - 4); continue; }
      vWin(g, x, 2.0, Math.min(1.6, bw * 0.36), Hh - 4.6); vBlind(g, x - bw * 0.36, 2.6, 0.38, Hh - 6.2); vBlind(g, x + bw * 0.36, 2.6, 0.38, Hh - 6.2); } });
  // nave
  const NV = { x0: -15.7, x1: 8.0, z0: -8.6, z1: 6.9, h: 11 }, NL = NV.x1 - NV.x0, NW = NV.z1 - NV.z0, ncz = (NV.z0 + NV.z1) / 2;
  const navS = wallDecor(NL, NV.h, 5); face(navS, NL, NV.h, (NV.x0 + NV.x1) / 2, NV.z1, 0); face(navS, NL, NV.h, (NV.x0 + NV.x1) / 2, NV.z0, Math.PI);
  const navE = wallDecor(NW, NV.h, 3, { blindOnly: true }); face(navE, NW, NV.h, NV.x1, ncz, Math.PI / 2); face(navE, NW, NV.h, NV.x0, ncz, -Math.PI / 2);
  add(hipRoofGeo(NL, NW, 8.5, 0.5, true).rotateY(Math.PI / 2).translate((NV.x0 + NV.x1) / 2, NV.h, ncz), roofM);
  for (const [s, zz] of [[1, NV.z1], [-1, NV.z0]]) for (let i = 0; i < 5; i++) { const x = NV.x0 + NL / 5 * i; if (i && x < -1.6) { add(worldUV(new THREE.BoxGeometry(0.8, 6.55, 0.9),2,2).translate(x, 3.275, zz + s * 0.45), plainBrick); add(new THREE.BoxGeometry(0.82, 0.12, 1.3).rotateX(s * 0.7).translate(x, 6.55, zz + s * 0.5), zinc); } }
  for (const s of [-1, 1]) for (const x of [-11, -4.5, 2]) { const d = 2.8, y = NV.h + 8.5 * d / (NW / 2 + 0.5), zz = ncz + s * (NW / 2 + 0.5 - d);
    add(new THREE.BoxGeometry(1.0, 0.8, 1.4).translate(x, y + 0.15, zz), plainBrick); add(new THREE.PlaneGeometry(0.6, 0.45).rotateY(s > 0 ? 0 : Math.PI).translate(x, y + 0.2, zz + s * 0.71), new THREE.MeshStandardMaterial({ color: 0x1d2328, roughness: 0.3 }), false);
    add(new THREE.ConeGeometry(0.85, 0.6, 4, 1).rotateY(Math.PI / 4).scale(0.85, 1, 1.2).translate(x, y + 0.85, zz), roofM); }
  // stepped gables
  const stepped = (w, h, steps) => { const s = new THREE.Shape(), sw = w / 2 / steps, sh = h / steps; s.moveTo(-w / 2, 0); let x = -w / 2, y = 0;
    for (let i = 0; i < steps; i++) { y += sh * (i ? 1 : 0.6); s.lineTo(x, y + sh * 0.4); x += sw * (i === steps - 1 ? 0.35 : 1); s.lineTo(x, y + sh * 0.4); }
    const top = y + sh * 0.4 + 0.8; s.lineTo(x, top); s.lineTo(-x, top);
    for (let i = steps - 1; i >= 0; i--) { s.lineTo(-x, y + sh * 0.4); x -= sw * (i === steps - 1 ? 0.35 : 1); s.lineTo(-x, y + sh * 0.4); y -= sh * (i ? 1 : 0.6); }
    s.lineTo(w / 2, 0); s.closePath(); return [s, top]; };
  const gableMat = (w,top) => {const m=vFaceMat(w,top,()=>{});
    m.map.repeat.set(1 / w, 1 / top); m.map.offset.set(0.5, 0); m.normalMap.repeat.set(0.5, 0.5); m.roughnessMap.repeat.set(0.5, 0.5); return m; };
  const gable = (w, h, steps, blinds, cx, cz, rotY, y0) => { const [s, top] = stepped(w, h, steps); const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3);
    add(g.rotateY(rotY).translate(cx, y0, cz), gableMat(w, top, blinds)); };
  gable(NW + 0.4, 8.6, 5, 7, NV.x1, ncz, Math.PI / 2, NV.h);
  gable(NW+.4,8.6,5,7,NV.x0,ncz,-Math.PI/2,NV.h);
  // south chapel with a stepped gable to the river
  const SC = { x0: -1.6, x1: 7.8, z0: 6.9, z1: 12.7, h: 10 }, scx = (SC.x0 + SC.x1) / 2, scw = SC.x1 - SC.x0;
  face(vFaceMat(scw, SC.h + LB, g => { g.translate(0, LB); vPlinth(g, scw); vWin(g, scw / 2, 2.2, 1.8, 6.4); vBlind(g, scw / 2 - 2.6, 2.6, 0.7, 5.0); vBlind(g, scw / 2 + 2.6, 2.6, 0.7, 5.0); vBand(g, scw, SC.h - 1.2, 0.4); vFrieze(g, scw, SC.h - 0.8); }), scw, SC.h, scx, SC.z1, 0);
  const scSide = wallDecor(SC.z1 - SC.z0, SC.h, 1); face(scSide, SC.z1 - SC.z0, SC.h, SC.x1, (SC.z0 + SC.z1) / 2, Math.PI / 2); face(scSide, SC.z1 - SC.z0, SC.h, SC.x0, (SC.z0 + SC.z1) / 2, -Math.PI / 2);
  add(hipRoofGeo(8, scw, 6.2, 0.3, true).translate(scx, SC.h, SC.z1 - 4), roofM); gable(scw + 0.4, 6.3, 5, 5, scx, SC.z1, 0, SC.h);
  // north chapel
  const NC = { x0: -0.5, x1: 8.4, z0: -13.8, z1: -8.6, h: 9.5 }, ncx = (NC.x0 + NC.x1) / 2, ncw = NC.x1 - NC.x0;
  face(wallDecor(ncw, NC.h, 1), ncw, NC.h, ncx, NC.z0, Math.PI); const ncSide = wallDecor(NC.z1 - NC.z0, NC.h, 1, { blindOnly: true }); face(ncSide, NC.z1 - NC.z0, NC.h, NC.x0, (NC.z0 + NC.z1) / 2, -Math.PI / 2); face(ncSide, NC.z1 - NC.z0, NC.h, NC.x1, (NC.z0 + NC.z1) / 2, Math.PI / 2);
  add(hipRoofGeo(7.5, ncw, 6, 0.3, true).translate(ncx, NC.h, NC.z0 + 3.75), roofM); gable(ncw + 0.4, 6.1, 5, 5, ncx, NC.z0, Math.PI, NC.h);
  // chancel with a three-sided apse
  const CH = { x0: 8.0, x1: 15.6, z0: -6.5, z1: 4.3, h: 9.5 }, chz = (CH.z0 + CH.z1) / 2, chl = CH.x1 - CH.x0;
  const chS = wallDecor(chl, CH.h, 2); face(chS, chl, CH.h, (CH.x0 + CH.x1) / 2, CH.z1, 0); face(chS, chl, CH.h, (CH.x0 + CH.x1) / 2, CH.z0, Math.PI);
  add(hipRoofGeo(chl, CH.z1 - CH.z0, 5.6, 0.4, true).rotateY(Math.PI / 2).translate((CH.x0 + CH.x1) / 2 - 0.2, CH.h, chz), roofM);
  const AP = [[15.6, -6.5], [19.4, -4.1], [19.4, 1.9], [15.6, 4.3]], apW = wallDecor(4.5, CH.h, 1);
  for (let i=0;i<3;i++) {
    const [ax,az]=AP[i],[bx,bz]=AP[i+1],w=Math.hypot(bx-ax,bz-az);
    const a=Math.atan2(bz-az,ax-bx);
    apW.userData.heraldry=i!==1;
    face(apW,w,CH.h,(ax+bx)/2,(az+bz)/2,a);
  }
  for(const [x,z] of AP){
    const a=Math.atan2(x-15.6,z-chz),on=planeAt(x,z,a);
    detail(plainBrick,on(worldUV(new THREE.BoxGeometry(.78,6.45,.88),2,2).translate(0,3.225,.25)));
    panel(on,terracotta,0,1.08,.29,.94,2.1,1.02);
    detail(zinc,on(new THREE.BoxGeometry(.94,.1,1.12).rotateX(.55).translate(0,6.44,.27)));
  }
  { const A = [15.6, CH.h + 5.6, chz], o = 0.45, E = AP.map(([x, z]) => { const dx = x - 15.6, dz = z - chz, L = Math.hypot(dx, dz) || 1; return [x + dx / L * o, CH.h, z + dz / L * o]; }), p = [], uv = [];
    for (let i = 0; i < 3; i++) { p.push(...A, ...E[i + 1], ...E[i]); uv.push(0, 3, 2, 0, -2, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); add(g, roofM); }
  // sacristy with a lean-to roof
  const SA = { x0: 8.5, x1: 15.7, z0: -12.4, z1: -6.5, h: 6.5 }; const saF = wallDecor(SA.x1 - SA.x0, SA.h, 2, { blindOnly: true });
  face(saF, SA.x1 - SA.x0, SA.h, (SA.x0 + SA.x1) / 2, SA.z0, Math.PI); face(wallDecor(SA.z1 - SA.z0, SA.h, 1, { blindOnly: true }), SA.z1 - SA.z0, SA.h, SA.x1, (SA.z0 + SA.z1) / 2, Math.PI / 2);
  { const g = new THREE.PlaneGeometry(SA.x1 - SA.x0 + 0.6, Math.hypot(6.3, 2.4), 1, 1).rotateX(-Math.PI / 2 - Math.atan2(2.4, 6.3)).translate((SA.x0 + SA.x1) / 2, SA.h + 1.2, (SA.z0 + SA.z1) / 2); add(g, roofM); }
  { // brick gable closing the side of the lean-to roof (it rises 2.4 m from the front eave to the chancel wall)
    const rise = z => 2.4 * (z - (SA.z0 + SA.z1) / 2 + 3.15) / 6.3, sh = new THREE.Shape([new THREE.Vector2(SA.z0, 0), new THREE.Vector2(SA.z1, 0), new THREE.Vector2(SA.z1, rise(SA.z1) - 0.02), new THREE.Vector2(SA.z0, rise(SA.z0) - 0.02)]);
    add(worldUV(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }).translate(0, 0, -0.25).rotateY(-Math.PI / 2).translate(SA.x1 - 0.25, SA.h, 0), 2, 2), plainBrick); }
  // small brick bell turret on the ridge where nave meets chancel
  add(new THREE.BoxGeometry(1.4, 2.6, 1.4).translate(NV.x1 - 0.6, NV.h + 8.5 + 0.6, ncz), plainBrick); add(new THREE.ConeGeometry(1.15, 1.6, 4).rotateY(Math.PI / 4).translate(NV.x1 - 0.6, NV.h + 8.5 + 2.7, ncz), zinc); add(crossGeo(1.4).translate(NV.x1 - 0.6, NV.h + 8.5 + 3.4, ncz), ironM);
  // west porch
  const PO = { x0: -21.2, x1: -15.7, z0: 2.6, z1: 6.9, h: 4.4 };
  const poF = vFaceMat(PO.z1 - PO.z0, PO.h + LB, g => { g.translate(0, LB); vPlinth(g, PO.z1 - PO.z0); const W = PO.z1 - PO.z0; g.beginPath(); g.moveTo(W / 2 - 0.75, 0.7); g.lineTo(W / 2 - 0.75, 2.4); g.arc(W / 2, 2.4, 0.75, Math.PI, 0, true); g.lineTo(W / 2 + 0.75, 0.7); g.closePath(); g.fillStyle = VG; g.fill(); vBand(g, W, PO.h - 0.5, 0.25); });
  face(poF, PO.z1 - PO.z0, PO.h, PO.x0, (PO.z0 + PO.z1) / 2, -Math.PI / 2); const poS = vFaceMat(PO.x1 - PO.x0, PO.h + LB, g => { g.translate(0, LB); vPlinth(g, PO.x1 - PO.x0); vBlind(g, 1.6, 1.2, 0.7, 2.2); vBlind(g, 3.8, 1.2, 0.7, 2.2); vBand(g, PO.x1 - PO.x0, PO.h - 0.5, 0.25); });
  face(poS, PO.x1 - PO.x0, PO.h, (PO.x0 + PO.x1) / 2, PO.z1, 0); add(hipRoofGeo(PO.z1 - PO.z0, PO.x1 - PO.x0, 1.3, 0.3).translate((PO.x0 + PO.x1) / 2, PO.h, (PO.z0 + PO.z1) / 2), zinc);
  // west tower: octagonal brick shaft with white bands and lancets, slate spire with lucarnes, ball and cross
  const TX = -18.6, TZ = -1.0, TR = 3.95, TH = 25, side = 2 * TR * Math.sin(Math.PI / 8);
  const towerFace=vFaceMat(side,TH+LB,g=>{
    g.translate(0,LB);vPlinth(g,side);
    for(const y of [6.25,11.65,16.75,24.45])vBand(g,side,y-.16,.32);
  },64);
  const oct=(r,y,h,m)=>detail(m,new THREE.CylinderGeometry(r,r,h,8,1,false,Math.PI/8).translate(TX,y,TZ));
  const ringR=TR*Math.cos(Math.PI/8);
  const shaft=[];
  for(let k=0;k<8;k++){
    const a=k*Math.PI/4,on=planeAt(TX+Math.sin(a)*ringR,TZ+Math.cos(a)*ringR,a);
    shaft.push(on(new THREE.PlaneGeometry(side,TH+LB).translate(0,(TH-LB)/2,0)));
    lancet(on,0,1.35,.92,3.54,true);
    lancet(on,0,6.83,.82,4.14,k%2===1);
    lancet(on,0,12.18,.92,3.94);
    // Tall paired bell openings separated by radial brick piers.
    for(const s of [-1,1]){
      lancet(on,s*.637,17.42,.57,6.46);
      panel(on,terracotta,s*1.285,20.78,.086,.21,6.85,.19);
      panel(on,white,s*1.1,15.95,.069,.29,.34,.15);
      for(let j=0;j<15;j++)panel(on,enamel,s*.637,17.73+j*.36,.085,.54,.072,.077);
    }
    for(let i=0;i<8;i++)panel(on,terracotta,(i-3.5)*.371,24.08,.132,.205,.27,.25);
  }
  add(mergeGeometries(shaft),towerFace);
  for(const y of [6.25,11.65,16.75,24.45]){
    oct(TR+.074,y,.34,white);oct(TR+.136,y+.216,.105,terracotta);oct(TR+.185,y+.29,.054,lead);
  }
  oct(TR+.22,24.96,.29,terracotta);oct(TR+.33,25.18,.14,enamel);
  const profile=[[TR+.55,0],[TR+.2,.7],[TR-.3,1.6],[.25,18.2],[.02,18.6]];
  add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),8,Math.PI/8).translate(TX,TH+.25,TZ),slate);
  function seam(a,b,r,m){
    const vector=b.clone().sub(a);
    const geo=new THREE.CylinderGeometry(r,r,vector.length(),6);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),vector.normalize()));
    const mid=a.clone().lerp(b,.5);
    detail(m,geo.translate(mid.x,mid.y,mid.z));
  }
  const spirePoint=(a,r,y)=>new THREE.Vector3(TX+r*Math.sin(a),TH+.25+y,TZ+r*Math.cos(a));
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4;
    for(let j=1;j<profile.length;j++)seam(spirePoint(a,...profile[j-1]),spirePoint(a,...profile[j]),.041,enamel);
    const ang=i*Math.PI/4;
    for(const y of [4,8.35,12.36]){
      const r=(TR-.3-(y-1.6)*3.4/16.6)*Math.cos(Math.PI/8);
      const on=planeAt(TX+r*Math.sin(ang),TZ+r*Math.cos(ang),ang);
      const size=y>10 ? .36:.52;
      panel(on,slate,0,TH+.25+y,0,size,.69,.34);
      panel(on,ironM,0,TH+.25+y,.177,size*.62,.49,.032);
      detail(enamel,on(new THREE.ConeGeometry(size*.88,.55,4).rotateY(Math.PI/4).translate(0,TH+.85+y,0)));
    }
  }
  for(const y of [2.4,5.95,9.75,13.8,16.2]){
    const r=TR-.3-(y-1.6)*3.4/16.6;
    oct(r+.029,TH+.25+y,.046,enamel);
  }
  oct(.18,TH+18.47,.35,lead);
  detail(lead,new THREE.SphereGeometry(.19,12,8).translate(TX,TH+18.82,TZ));
  relief(ironM,TX,TH+19.81,TZ,.084,2.1,.084);
  relief(ironM,TX,TH+20.19,TZ,1.02,.08,.08);

  // --- walled terrace: ashlar retaining wall, coping, granite posts with iron railings, fieldstone paving on top ---
  const ash = setTex(vytTex().ashlar), ashM = new THREE.MeshStandardMaterial({ map: ash.map, normalMap: ash.normal, roughnessMap: ash.rough, roughness: 1 });
  const ft = fieldTex(), pave = new THREE.MeshStandardMaterial({ map: ft.map.clone(), normalMap: ft.normal.clone(), roughnessMap: ft.rough.clone(), roughness: 1 });
  for (const t of [pave.map, pave.normalMap, pave.roughnessMap]) { t.repeat.set(0.5, 0.5); t.needsUpdate = true; }
  { const s = new THREE.Shape(VTER.map(([u, w]) => new THREE.Vector2(u, -w))); add(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, 0.02, 0), pave, false); }
  const p = [], uv = [], cope = [], posts = [], rails = [];
  for (let i = 0; i < VTER.length; i++) { const a = VTER[i], b = VTER[(i + 1) % VTER.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 2), north = i === VTER.length - 1;
    let acc = 0; const pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n, u = a[0] + (b[0] - a[0]) * t, w = a[1] + (b[1] - a[1]) * t, [x, z] = vWorld(u, w); pts.push([u, w, Math.min(0, H(x, z) - VYC.ter) - 1.2]); }
    for (let k = 0; k < n; k++) { const [u0, w0, y0] = pts[k], [u1, w1, y1] = pts[k + 1], d = L / n, top = 0.35;
      p.push(u0, y0, w0, u1, y1, w1, u1, top, w1, u0, y0, w0, u1, top, w1, u0, top, w0); uv.push(acc / 4, y0 / 4, (acc + d) / 4, y1 / 4, (acc + d) / 4, top / 4, acc / 4, y0 / 4, (acc + d) / 4, top / 4, acc / 4, top / 4); acc += d; }
    const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); cope.push(new THREE.BoxGeometry(L + 0.6, 0.16, 0.62).rotateY(ang).translate((a[0] + b[0]) / 2, 0.43, (a[1] + b[1]) / 2));
    if (!north) { const m = Math.max(1, Math.round(L / 3)); let prev = null; for (let k = 0; k <= m; k++) { const t = k / m, u = a[0] + (b[0] - a[0]) * t, w = a[1] + (b[1] - a[1]) * t; posts.push(new THREE.BoxGeometry(0.42, 1.15, 0.42).translate(u, 1.08, w), new THREE.ConeGeometry(0.32, 0.22, 4).rotateY(Math.PI / 4).translate(u, 1.76, w)); if (prev) rails.push(lmIronRail([prev, [u, w]], 0.55, false, 0.85)); prev = [u, w]; } } }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); add(g, new THREE.MeshStandardMaterial({ map: ash.map, normalMap: ash.normal, roughnessMap: ash.rough, roughness: 1, side: THREE.DoubleSide })); }
  const graniteM = new THREE.MeshStandardMaterial({ color: 0x9d968c, roughness: 0.7, normalMap: ash.normal });
  add(mergeGeometries(cope.map(g => g.toNonIndexed())), graniteM); add(mergeGeometries(posts.map(g => g.toNonIndexed())), graniteM); add(mergeGeometries(rails), ironM, false);
  // Stepped brick parapets with recessed fields and capped vertical fins.
  function steppedTrim(w,h,x,z,a,base) {
    const on=planeAt(x,z,a),pitch=w/10;
    for(let i=-4;i<=4;i++){
      const u=i*pitch, height=h*(5-Math.abs(i))/5;
      if(height>1.8) {
        const recess=winOutline('lancet',u,base+.43,pitch*.45,height-1.08);
        detail(reveal,on(new THREE.ShapeGeometry(new THREE.Shape(recess.getPoints(12))).translate(0,0,.316)));
        panel(on,terracotta,u,base+.42,.36,pitch*.62,.12,.17);
      }
      for(const s of [-1,1]){
        if(s<0&&i!==-4)continue;
        const top=base+h*(5-Math.floor(Math.abs(i+s*.5)))/5;
        panel(on,terracotta,u+s*pitch*.5,(base+top)/2,.387,.18,top-base,.21);
      }
    }
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const width=i===4?pitch*.35:pitch;
      const u=s*(w/2-i*pitch-width/2),y=base+h*(i+1)/5;
      panel(on,lead,u,y+.04,0,width+.055,.087,.83);
    }
    panel(on,lead,0,base+h+.84,0,pitch*1.3+.16,.085,.86);
    panel(on,terracotta,0,base+.12,.33,w,.2,.39);
  }
  steppedTrim(scw+.4,6.3,scx,SC.z1,0,SC.h);
  steppedTrim(ncw+.4,6.1,ncx,NC.z0,Math.PI,NC.h);
  steppedTrim(NW+.4,8.6,NV.x1,ncz,Math.PI/2,NV.h);
  steppedTrim(NW+.4,8.6,NV.x0,ncz,-Math.PI/2,NV.h);
  // Cover tiles along the ridges. Gutters follow each overhanging eave.
  for(let i=0;i<58;i++)detail(terracotta,new THREE.CylinderGeometry(.145,.169,.45,8)
    .rotateZ(Math.PI/2).translate(-15.87+i*.414,19.5,ncz));
  for(const s of [-1,1]){
    const z=ncz+s*(NW/2+.49);
    relief(lead,-8.7,10.96,z,14.7,.145,.154);
    detail(lead,new THREE.CylinderGeometry(.082,.082,10.7,10).translate(-15.44,5.49,z));
    for(let j=0;j<5;j++)relief(ironM,-15.44,1.66+j*1.98,z-s*.18,.2,.058,.54);
    const on=planeAt(0,s===1?NV.z1:NV.z0,s===1?0:Math.PI);
    for(let i=0;i<15;i++)detail(white,on(new THREE.CylinderGeometry(.13,.13,.075,14)
      .rotateX(Math.PI/2).translate(s*(-15+i*.9),8.98,.058)));
  }
  // Pointed oak porch doorway, stepped jambs, strap hinges and threshold.
  const west=planeAt(PO.x0,(PO.z0+PO.z1)/2,-Math.PI/2);
  for(const [w,h,d,m] of [[2.48,3.54,.065,terracotta],[2.16,3.31,.102,reveal],[1.84,3.1,.135,oak]]){
    const sh=new THREE.Shape(winOutline('lancet',0,.52,w,h).getPoints(14));
    detail(m,west(new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false})));
  }
  for(let j=-4;j<=4;j++)panel(west,ironM,j*.185,1.5,.143,.017,1.96,.016);
  for(const s of [-1,1]){
    for(const y of [1,2.1])panel(west,ironM,s*.57,y,.167,.65,.061,.042);
    detail(lead,west(new THREE.TorusGeometry(.09,.016,5,16).translate(s*.13,1.51,.19)));
  }
  for(let i=0;i<3;i++)panel(west,graniteM,0,.09*(3-i),.26+i*.28,2.65+.18*i,.18*(3-i),.32);
  // The roof over the sanctuary ends at a slender iron cross.
  relief(ironM,15.6,15.86,chz,.06,1.8,.06);
  relief(ironM,15.6,16.31,chz,.073,.064,.83);
  for(const [m,parts] of detailBins)add(mergeGeometries(parts),m,m!==glass);
  grp.position.set(VYC.x, VYC.ter, VYC.z); grp.rotation.y = VYC.a;
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; });
  insStatic(grp); return grp;
}
let vytGroupC = null;
function placeVytautas() {
  if (!(VYC.x >= G.x0 && VYC.x < G.x1 && VYC.z >= G.z0 && VYC.z < G.z1)) return;
  if (!vytGroupC) vytGroupC = buildVytautas(); TGT.add(vytGroupC);
  const ring = []; for (const [u, w] of VCH) ring.push(...vWorld(u, w)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < ring.length; i += 2) { x0 = Math.min(x0, ring[i]); x1 = Math.max(x1, ring[i]); z0 = Math.min(z0, ring[i + 1]); z1 = Math.max(z1, ring[i + 1]); }
  const b = { x0, x1, z0, z1, r: [ring], top: VYC.ter + 46, base: VYC.ter, ck: CK.key };
  for (let gx = Math.floor(x0 / 40); gx <= Math.floor(x1 / 40); gx++) for (let gz = Math.floor(z0 / 40); gz <= Math.floor(z1 / 40); gz++) { const k = gx + ',' + gz; if (!colGrid.has(k)) colGrid.set(k, []); colGrid.get(k).push(b); CK.col.add(k); }
}
