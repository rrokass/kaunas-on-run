// Kristaus Prisikėlimo bazilika, Žaliakalnis. Metres from the mapped
// tower centre, local +z follows the nave towards the rooftop chapel.
const BAS = { x:2001.4, z:-615.95, angle:-Math.atan2(.847,.531), base:78.4, roof:26.3 };
const basC=Math.cos(BAS.angle), basS=Math.sin(BAS.angle);
function basWorld(u,v) {return [BAS.x+basC*u+basS*v,BAS.z-basS*u+basC*v];}
function basLocal(x,z) {
  const dx=x-BAS.x,dz=z-BAS.z;
  return [dx*basC-dz*basS,dx*basS+dz*basC];
}
function basSite(x,z,margin=0) {
  if(x<1910||x>2050||z< -670||z> -540)return false;
  const [u,v]=basLocal(x,z);
  return u>=-26-margin&&u<=22+margin&&v>=-12-margin&&v<=70+margin;
}
function basGrade(x,z,b) {
  if(!basSite(x,z,9))return b;
  const [u,v]=basLocal(x,z);
  const a=clamp(Math.min(u+34,30-u,v+21,79-v)/9,0,1);
  return b+(BAS.base-b)*a*a*(3-2*a);
}
// Walkable interior (local u/v): porch, tower vestibule, inner door, hall, presbytery, apse niche.
const BAS_IN=[[-1.5,-5.6,1.5,-3.5],[-3.55,-3.55,3.55,3.55],[-1.5,3.4,1.5,4.45],[-11.12,4.3,12.12,45.95],[-5.45,45.9,6.45,52.05],[-2.65,52,3.65,56.25]];
const BAS_OB=[]; // piers, pews, confessionals, altar: filled by buildBasilica
const BAS_EXT=[]; // outside: stair rails, entrance wings
function basInside(u,v){for(const b of BAS_IN)if(u>=b[0]&&u<=b[2]&&v>=b[1]&&v<=b[3])return true;return false;}
function basFootprint(u,v,r=0) {
  if(v< -4.15-r||v>58.88+r)return false;
  if(v< -3.2-r)return Math.abs(u-.5)<6.85+r;
  if(v>56.85+r)return Math.abs(u-.5)<11.95+r && Math.abs(u-.5)>3.4-r;
  if(v>52.75+r)return Math.abs(u-.5)<11.95+r;
  return Math.abs(u-.5)<(v>45.9-r?13.65:12.45)+r;
}
function basPart(x,z) {
  if(!basSite(x,z))return false;
  return basFootprint(...basLocal(x,z),.4);
}
function basRoof(x,z) {
  if(flying||player.feet<BAS.base+BAS.roof-1||!basSite(x,z))return false;
  const [u,v]=basLocal(x,z);
  return Math.abs(u-.5)<6.8 && v>4 && v<43.4;
}
function basBlocked(x,z,r) {
  if(!basSite(x,z))return false;
  const [u,v]=basLocal(x,z);
  if(r===.32 && basRoof(player.x,player.z)) {
    return Math.abs(u-.5)>6.12-r||v<4.6+r||v>42.85-r||
      [15,30].some(t=>Math.abs(u-.5)<1.5+r&&Math.abs(v-t)<1.25+r);
  }
  const k=r*.7;
  for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[k,k],[-k,k],[k,-k],[-k,-k]])
    if(basFootprint(u+a,v+b,0)&&!basInside(u+a,v+b))return true;
  if(basInside(u,v)){for(const o of BAS_OB)if(u>o[0]-r&&u<o[2]+r&&v>o[1]-r&&v<o[3]+r)return true;return false;}
  for(const o of BAS_EXT)if(u>o[0]-r&&u<o[2]+r&&v>o[1]-r&&v<o[3]+r)return true;
  return (Math.abs(u-.5)<1.7+r && v>56.7 && v<57.35+r) ||
    (Math.abs(u-18)<.46+r && [11,23,35,47].some(t=>Math.abs(v-t)<1.3+r));
}
function basFloor(x,z) {
  if(basRoof(x,z))return BAS.base+BAS.roof;
  const [u,v]=basLocal(x,z);
  if(v>-4.2&&basInside(u,v)){ // the upper church floor and the raised presbytery
    const o=Math.abs(u-.5);let y=1.885;
    if(v>46.2||(o<4.6&&v>45.26))y+=.45;else if(o<4.6&&v>44.83)y+=.3;else if(o<4.6&&v>44.4)y+=.15;
    return BAS.base+y;
  }
  // side entrance stairs (seven steps out from each wing) and the five steps at the rear door
  for(const sd of [-1,1])for(const [v0,width] of [[-.85,5.4],[49.35,7]]){
    const e=sd*(u-.5-sd*10)-width/2;
    if(Math.abs(v-v0)<1.9&&e>=-.05&&e<2.435)return BAS.base+.2+(7-clamp(Math.floor((e-.055)/.34),0,6))*.154;
  }
  if(Math.abs(u-.5)<1.9&&v>57.3&&v<59.3)return BAS.base+.18+(5-clamp(Math.floor((v-57.42)/.34),0,4))*.15;
  const d=-4.15-v;
  if(d>=0&&d<=5.4&&Math.abs(u)<5.35-Math.max(0,d-3)*.65)
    return BAS.base+.18+.155*Math.min(11,Math.floor((5.4-d)/.37)+1);
  return BAS.base+.18;
}
function visitBasilica(destination='auto') {
  if(destination==='basin'){
    if(flying)toggleFly();const [x,z]=basWorld(.5,12.5);travel(x,z);
    player.feet=BAS.base+1.885;player.yaw=Math.PI+BAS.angle;player.pitch=.08;player.ground=true;return;
  }
  const roof=basRoof(player.x,player.z);
  const up=destination==='roof'||(destination==='auto'&&!roof && basSite(player.x,player.z,7));
  const [x,z]=up?basWorld(.5,7):basWorld(0,-16);
  if(flying)toggleFly();
  travel(x,z);
  player.feet=up?BAS.base+BAS.roof:H(x,z);
  player.yaw=Math.PI+BAS.angle;
  player.pitch=up?-.06:.6;
  player.ground=true;
}

// Aisle stained glass after the real windows: leaded strips on frosted white, light-blue
// stalks under red and amber diamonds, purple and magenta chevrons in the top lights.
function basStainedArt(){
  const W=128,H=2048,c=cv(W,H),g=c.getContext('2d'),rand=rng(91),n=7,sh=H/n,lead='#2a2a2f';
  g.fillStyle='#eef1ef';g.fillRect(0,0,W,H);
  for(let i=0;i<500;i++){const v=215+rand()*35|0;g.fillStyle='rgba('+v+','+(v+6)+','+(v+8)+',.5)';g.fillRect(rand()*W,rand()*H,8+rand()*24,12+rand()*50);}
  g.strokeStyle=lead;g.lineJoin='round';
  const dia=(x,y,r,col)=>{g.beginPath();g.moveTo(x,y-r*1.35);g.lineTo(x+r,y);g.lineTo(x,y+r*1.35);g.lineTo(x-r,y);g.closePath();g.fillStyle=col;g.fill();g.lineWidth=2;g.stroke();};
  const blues=['#86cfe2','#55a9d2','#a9dfe8','#3f8fc4'];
  for(let k=0;k<n;k++){
    const y0=k*sh;g.lineWidth=2;
    for(const x of [20,42,64,86,108]){g.beginPath();g.moveTo(x,y0);g.lineTo(x,y0+sh);g.stroke();}
    g.beginPath();g.moveTo(0,y0+sh*.62);g.lineTo(64,y0+sh*.86);g.lineTo(128,y0+sh*.62);g.stroke();
    if(k<2){
      for(let m=0;m<4;m++){const y=y0+34+m*62;g.lineWidth=11;g.strokeStyle=m%2?'#c2479a':'#7a3d9f';g.beginPath();g.moveTo(14,y);g.lineTo(64,y+42);g.lineTo(114,y);g.stroke();g.lineWidth=2;g.strokeStyle=lead;g.stroke();}
      for(const x of [24,64,104])dia(x,y0+sh*.9,6,'#e2452f');
      dia(64,y0+20,7,'#f3c542');
    } else {
      for(let j=0;j<6;j++){const x=22+j*15,top=y0+sh*(.22+.07*Math.abs(j-2.5)),bot=y0+sh*.95;
        g.fillStyle=blues[(j+k)%4];g.fillRect(x,top,9,bot-top);g.lineWidth=2;g.strokeRect(x,top,9,bot-top);dia(x+4.5,top-12,6,j%2?'#e2452f':'#f08a2a');}
      dia(64,y0+sh*.1,9,'#f3c542');for(const x of [16,112])dia(x,y0+sh*.42,6,'#e2452f');dia(64,y0+sh*.3,6,'#f3c542');
    }
    g.fillStyle='#1f1f24';g.fillRect(0,y0,W,7);
  }
  g.fillStyle='#f7f6f1';g.fillRect(16,H-96,96,54);g.strokeStyle=lead;g.lineWidth=3;g.strokeRect(16,H-96,96,54);
  g.fillStyle='#55555c';g.fillRect(30,H-80,68,5);g.fillRect(24,H-64,80,7);
  g.fillStyle='#1f1f24';g.fillRect(0,0,5,H);g.fillRect(W-5,0,5,H);g.fillRect(0,H-7,W,7);
  const map=tex(c,true);
  return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.6,transparent:true,opacity:.92,depthWrite:false,roughness:.3,side:THREE.DoubleSide});
}
function basTileTex(){
  const c=cv(256,256),g=c.getContext('2d');g.fillStyle='#aeb2b3';g.fillRect(0,0,256,256);
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){const v=222+((i*7+j*13)%11);g.fillStyle='rgb('+v+','+(v+2)+','+(v+3)+')';g.fillRect(i*16+1,j*16+1,14,14);}
  return tex(c,true);
}
function buildBasilica() {
  const root=new THREE.Group();
  root.name='Kauno Kristaus Prisikėlimo bazilika';
  root.position.set(BAS.x,BAS.base,BAS.z);
  root.rotation.y=BAS.angle;
  const bins=new Map(), dummy=new THREE.Object3D();
  const white=0xf5f2e9, trim=0xe6e1d6, granite=0x9b9790, edge=0x625f59,
    glass=0x30414a, bronze=0x40342c, steel=0x747c7e, oak=0x845431;
  BAS_OB.length=0;BAS_EXT.length=0;
  const FL=1.885, IN='inside', oakC=0x8a5530, darkOak=0x5b3a22, stoneC=0xdedbd4;
  const clearM=new THREE.MeshStandardMaterial({color:0xd8e6ec,transparent:true,opacity:.13,roughness:.04,metalness:.35,depthWrite:false});
  const nickelM=new THREE.MeshStandardMaterial({color:0xdcdfe2,metalness:1,roughness:.13});
  const glowIn=(m,c=0xa89c88)=>{m.emissive=new THREE.Color(c);if(m.map)m.emissiveMap=m.map;m.emissiveIntensity=.24+.7*night;SOB_GLOW.push(m);return m;};
  function box(x,y,z,w,h,d,c=white,kind='solid',rz=0,ry=0) {
    if(!bins.has(kind))bins.set(kind,[]);
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
    dummy.rotation.set(kind==='handrail' ? .398:0,ry,rz);dummy.updateMatrix();
    bins.get(kind).push([dummy.matrix.clone(),c]);
  }
  const wall=(x,b,t,z,w,d)=>box(x,(b+t)/2,z,w,t-b,d,white,'plaster');
  function cap(x,y,z,w,d) {
    box(x,y-.16,z,w+.16,.24,d+.16,trim);
    box(x,y,z,w+.46,.12,d+.46,edge);
  }
  const sides=[-1,1];
  // A wall with rectangular openings, split into boxes; alongV: runs along v at u in [t0,t1], else along u at v in [t0,t1].
  function slab(alongV,t0,t1,a0,a1,b,t,holes,kind='plaster',c=white){
    const put=(p0,p1,y0,y1)=>{if(p1-p0<.005||y1-y0<.005)return;const m=(t0+t1)/2,cc=(p0+p1)/2;
      if(alongV)box(m,(y0+y1)/2,cc,t1-t0,y1-y0,p1-p0,c,kind);else box(cc,(y0+y1)/2,m,p1-p0,y1-y0,t1-t0,c,kind);};
    let p=a0;
    for(const [cc,w,yb,yt] of holes.filter(h=>h[0]+h[1]/2>a0&&h[0]-h[1]/2<a1).sort((x,y)=>x[0]-y[0])){
      const l=Math.max(a0,cc-w/2),r=Math.min(a1,cc+w/2);put(p,l,b,t);put(l,r,b,Math.max(b,yb));put(l,r,Math.min(t,yt),t);p=r;}
    put(p,a1,b,t);
  }
  const U=(s,o0,o1)=>s<0?[.5-o1,.5-o0]:[.5+o0,.5+o1];
  const obU=(s,o0,o1,v0,v1)=>{const [a,b]=U(s,o0,o1);BAS_OB.push([a,v0,b,v1]);};
  // Polished nickel tube rails: corners are eased so the bends read as bent tube.
  const dense=pts=>{const o=[pts[0]];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.6));for(let j=1;j<=n;j++)o.push(a.map((x,k)=>x+(b[k]-x)*j/n));}return o;};
  function rounded(pts,k=.13){const out=[pts[0]];for(let i=1;i<pts.length-1;i++){const p=pts[i];for(const q of [pts[i-1],pts[i+1]]){const d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),t=Math.min(k/d,.45);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]);}}out.push(pts[pts.length-1]);return out;}
  function tube(pts,r=.025){const c=new THREE.CatmullRomCurve3(rounded(dense(pts)).map(p=>new THREE.Vector3(...p)),false,'centripetal');
    const m=new THREE.Mesh(new THREE.TubeGeometry(c,Math.max(64,pts.length*48),r,10,false),nickelM);m.castShadow=true;root.add(m);}
  const post=(x,y0,y1,z)=>box(x,(y0+y1)/2,z,.045,y1-y0,.045,0xffffff,'nickel');
  // A door leaf hinged at (hu,hv), swung by theta towards +v; P places a part in leaf coordinates.
  function leaf(hu,hv,s,theta,w,h,col,parts){
    const du=-s*Math.cos(theta),dv=Math.sin(theta),phi=Math.atan2(-dv,du),cp=Math.cos(phi),sp=Math.sin(phi);
    const P=(lx,ly,lz,W,H,D,c,kind='solid')=>box(hu+lx*cp+lz*sp,FL+ly,hv-lx*sp+lz*cp,W,H,D,c,kind,0,phi);
    P(w/2,h/2,0,w,h,.07,col);parts(P,s,w,h);
    const e=[hu,hv,hu+du*w,hv+dv*w];BAS_OB.push([Math.min(e[0],e[2])-.05,Math.min(e[1],e[3])-.05,Math.max(e[0],e[2])+.05,Math.max(e[1],e[3])+.05]);
  }
  function cross(x,y,z,h) {
    box(x,y+h/2,z,.24,h,.23,0xfff5dc,'lit');
    box(x,y+h*.68,z,h*.57,.23,.23,0xfff5dc,'lit');
  }
  // Place strips on any of the four elevations, projecting outwards.
  function face(side,plane,dir) {
    return (u,y,off,w,h,d,col,kind)=>side?
      box(plane+dir*off,y,u,d,h,w,col,kind):
      box(u,y,plane+dir*off,w,h,d,col,kind);
  }
  function windowBay(f,u,b,t,w,pitch=false,lattice=false,kind='pane') {
    const h=t-b,y=(b+t)/2;
    if(kind==='pane')f(u,y,.035,w+.15,h+.12,.09,edge);
    else{for(const k of sides)f(u+k*(w/2+.0375),y,.035,.075,h+.12,.09,edge);f(u,t+.03,.035,w+.15,.06,.09,edge);f(u,b-.03,.035,w+.15,.06,.09,edge);}
    f(u,y,.093,w,h,.036,kind==='pane'?glass:0xffffff,kind);
    f(u,b-.05,.14,w+.22,.1,.32,granite);
    f(u,y,.132,.044,h,.05,steel);
    const n=Math.max(2,Math.round(h/(lattice ? .67:1.75)));
    for(let i=1;i<n;i++)f(u,b+i*h/n,.134,w,lattice ? .095:.055,.07,lattice?trim:steel);
    if(pitch)for(let i=0;i<8;i++)f(u,t+w*(i+.5)/16,.063,w*(8-i)/8,w/16+.01,.095,glass,'pane');
  }
  function door(f,u,b,w,h,hollow=false) {
    for(const k of sides){f(u+k*(w/2+.175),b+h/2,.13,.35,h+.55,.32,trim);f(u+k*(w/2+.06),b+h/2,.31,.12,h+.22,.15,edge);}
    f(u,b+h+.1375,.13,w,.275,.32,trim);f(u,b-.1375,.13,w,.275,.32,trim);f(u,b+h+.055,.31,w,.11,.15,edge);f(u,b-.055,.31,w,.11,.15,edge);
    f(u,b+h*.185,.4,w,h*.37,.12,bronze);f(u,b+h*.945,.4,w,h*.11,.12,bronze);f(u,b+h*.63,.4,w*.12,h*.52,.12,bronze);
    if(!hollow)f(u,b+h/2,.2,w,h,.04,0x22272a);
    for(const s of sides) {
      f(u+s*w*.465,b+h*.63,.4,w*.07,h*.52,.12,bronze);
      f(u+s*w*.245,b+h*.63,.4,w*.37,h*.52,.02,0xffffff,'clear');
      for(let j=0;j<4;j++)f(u+s*w*.245,b+h*(.4+j*.14),.4,w*.37,.05,.1,bronze);
      f(u+s*.13,b+h*.5,.5,.04,h*.24,.04,0xffffff,'nickel');
      for(const y of [b+h*.4,b+h*.6])f(u+s*.13,y,.47,.025,.025,.06,0xffffff,'nickel');
    }
    f(u,b+h+.29,.35,w+.93,.17,.94,white);
  }

  // Lower aisles, recessed vertical glazing, fluted piers and clerestory.
  // The walls are hollow: outer plaster and an inner white lining, both pierced by the windows.
  box(.5,.91,24,25.15,1.52,46.2,granite);
  const aisleWin=[],highWin=[];
  for(let i=0;i<28;i++)aisleWin.push([4.4+i*1.48,.61,3.15,14.7]);
  for(let i=0;i<32;i++)highWin.push([6.1+i*1.2,.44,18.55,23.5]);
  for(const s of sides) {
    slab(true,...U(s,12.1,12.4),1,47,-.4,17.55,aisleWin);
    slab(true,...U(s,11.9,12.1),4.05,46.03,FL,17.05,aisleWin,IN);
    slab(true,...U(s,6.4,6.7),3,51,17.55,26.15,highWin);
    slab(true,...U(s,6.2,6.4),4.05,45.7,17.55,25.6,highWin,IN);
    cap(.5+s*9.55,17.55,24,5.7,46);
    box(.5+s*9.55,17.3,24,5.7,.5,46,white,'ceil');
    const aisle=face(true,.5+s*12.4,s), high=face(true,.5+s*6.7,s);
    for(let i=0;i<28;i++){
      const v=4.4+i*1.48;
      // one aisle has the leaded art glass of the real church, the other clear panes
      windowBay(aisle,v,3.15,14.7,.61,false,false,'clear');
      if(s<0&&i>=25)box(.5+s*12,8.925,v,.61,11.55,1,0xffffff,'art',0,Math.PI/2);
      aisle(v-.74,8.35,.24,.68,13.75,.54,white,'plaster');
    }
    aisle(45.1,8.35,.24,.68,13.75,.54,white,'plaster');
    for(let i=0;i<32;i++)windowBay(high,6.1+i*1.2,18.55,23.5,.44,true,false,'clear');
    high(25,25.38,.13,41,.23,.36,trim);
    // End projections with horizontal rustication and side entries.
    for(const [v,depth] of [[-.85,5],[49.35,6.65]]) {
      const px=.5+s*10, width=v<0?5.4:7;
      const fx=px+s*width/2,ix=fx-s*2.2,dl=1.0;
      box((px-s*width/2+ix)/2,9.65,v,width-2.2,19.7,depth,white,'plaster');
      for(const k of sides)box(fx-s*1.1,9.65,v+k*(dl+depth/2)/2,2.2,19.7,depth/2-dl,white,'plaster');
      box(fx-s*1.1,.53,v,2.2,1.46,2*dl,white,'plaster');box(fx-s*1.1,12.02,v,2.2,14.96,2*dl,white,'plaster');
      box(fx-s*1.1,1.265,v,2.2,.012,2*dl,stoneC,'stone');box(ix+s*.04,2.56,v,.06,2.6,1.3,darkOak,'oak');box(ix+s*.08,2.5,v+.5,.04,.3,.04,0xffffff,'nickel');
      box(fx-s*1.1,4.48,v,.5,.06,.5,0xfff1d6,'lit');
      cap(px,19.5,v,width,depth);
      const f=face(true,fx,s);
      for(let i=0;i<8;i++)for(const k of sides)f(v+k*(depth/2+1.275)/2,1.86+i*.37,.07,depth/2-1.275,.16,.18,trim);
      door(f,v,1.26,1.85,3.18,true);
      BAS_EXT.push([Math.min(px-s*width/2,fx+s*.5),v-depth/2,Math.max(px-s*width/2,fx+s*.5),v+depth/2]);
      for(let j=0;j<7;j++)box(px+s*(width/2+.24+j*.34),.2+(7-j)*.077,v,.37,(7-j)*.154,3.8,granite);
      for(const k of sides){const z=v+k*1.75,X=e=>px+s*(width/2+e),yl=e=>1.278-(e-.425)*.4529;
        tube([[X(.2),1.278,z],[X(.2),2.228,z],[X(.425),2.228,z],[X(2.6),yl(2.6)+.95,z],[X(2.6),.18,z]]);
        tube([[X(.2),1.758,z],[X(.425),1.758,z],[X(2.6),yl(2.6)+.48,z]],.02);
        BAS_EXT.push([Math.min(X(.15),X(2.65)),z-.04,Math.max(X(.15),X(2.65)),z+.04]);}
    }
    const front=face(false,-3.35,-1);
    for(let i=0;i<3;i++)windowBay(front,.5+s*(8.4+i*1.45),4.6,14.6,.6);
  }

  // Main portal, tapering entrance stair and the 70 m tower.
  wall(-5.2125,-.2,28,0,1.975,8.1);wall(5.7125,-.2,28,0,2.975,8.1);cap(.5,28,0,13.4,8.1);
  wall(0,26.15,59.9,0,8.45,8.45);cap(0,59.9,0,8.45,8.45);
  // The tower is hollow up to the hall roof: a vestibule below, the choir-loft shaft above.
  const towerDoor=[[0,3.12,FL,FL+4.1]],lat=[-1,0,1].map(i=>[i*1.07,.55,7,26.1]);
  for(const s of sides){box(s*4.025,12.925,0,.4,26.45,8.45,white,'plaster');box(s*3.725,(FL+26.15)/2,0,.2,26.15-FL,7.25,white,IN);}
  slab(false,-4.225,-3.825,-3.825,3.825,-.3,FL+4.1,towerDoor);slab(false,-4.225,-3.825,-3.825,3.825,FL+4.1,26.15,lat);
  slab(false,-3.825,-3.625,-3.625,3.625,FL,FL+4.1,towerDoor,IN);slab(false,-3.825,-3.625,-3.625,3.625,FL+4.1,26.15,lat,IN);
  slab(false,3.625,4.225,-3.825,3.825,-.3,FL+4.1,towerDoor,IN);slab(false,3.625,4.225,-3.825,3.825,FL+4.1,26.15,[[0,4.4,8.4,22]],IN);
  box(0,8.2,0,7.25,.4,7.25,white,'ceil');
  box(-5.2125,(FL+25.6)/2,4.1,1.975,25.6-FL,.1,white,IN);box(5.7125,(FL+25.6)/2,4.1,2.975,25.6-FL,.1,white,IN);
  const entry=face(false,-4.225,-1);
  { // portal surround kept from the old door, the opening itself left free
    const w=3.12,h=4.1,b=FL;
    for(const k of sides){entry(k*(w/2+.175),b+h/2+.1375,.13,.35,h+.275,.32,trim);entry(k*(w/2+.06),b+h/2+.055,.31,.12,h+.11,.15,edge);}
    entry(0,b+h+.1375,.13,w+.7,.275,.32,trim);entry(0,b+h+.055,.31,w+.24,.11,.15,edge);entry(0,b+h+.29,.35,w+.93,.17,.94,white);
  }
  // Outer doors: dark red-brown, two columns of five raised panels, vertical nickel pulls; open into the vestibule.
  for(const s of sides)leaf(s*1.56,-3.66,s,1.32,1.56,4.1,0x431a17,(P,s,w,h)=>{
    for(const side of [1,-1])for(let r=0;r<5;r++)for(const c of [.27,.73]){
      P(w*c,.75+r*.72,side*s*.045,.54,.64,.02,0x2c110f);P(w*c,.75+r*.72,side*s*.06,.43,.53,.04,0x5a2420);}
    for(const side of [1,-1]){P(w-.13,1.9,side*s*.12,.034,.62,.034,0xffffff,'nickel');for(const y of [1.65,2.15])P(w-.13,y,side*s*.08,.022,.022,.08,0xffffff,'nickel');}
  });
  // Inner doors to the nave: oak with two columns of four small dark lights, open towards the altar.
  for(const s of sides)leaf(s*1.56,4.2,s,1.35,1.56,4.1,0x5e3822,(P,s,w,h)=>{
    for(let r=0;r<4;r++)for(const c of [.3,.7])P(w*c,1.25+r*.62,0,.2,.44,.09,0x1b1f22);
    P(w-.12,2.0,s*.09,.03,.5,.03,0xffffff,'nickel');P(w-.12,2.0,-s*.09,.03,.5,.03,0xffffff,'nickel');
  });
  for(const s of sides)box(s*1.75,FL+2.2,4.3,.3,4.4,.16,stoneC,'stone');box(0,FL+4.25,4.3,3.8,.3,.16,stoneC,'stone');
  for(let i=0;i<11;i++){
    const d=.33+i*.37,h=(11-i)*.155;
    box(0,.18+h/2,-5.15-d,10.7-Math.max(0,d-2)*1.32,h,.39,granite);
  }
  box(0,1.02,-4.75,10.7,1.73,1.24,granite);
  for(const s of sides){
    for(let i=0;i<8;i++)entry(s*3.23,2.13+i*.38,.1,2.12,.15,.23,trim);
    { // polished nickel double rails down the entrance stair, as on the photographs
      const x=s*1.99,nose=v=>1.885+(v+5.665)*.4189,tread=v=>.18+.155*(11-clamp(Math.round((-5.15-v-.33)/.37),0,10));
      tube([[x,.18,-9.85],[x,nose(-9.85)+.95,-9.85],[x,1.885+.95,-5.665],[x,1.885+.95,-4.75],[x,1.885,-4.75]]);
      tube([[x,nose(-9.85)+.48,-9.85],[x,1.885+.48,-5.665],[x,1.885+.48,-4.75]],.02);
      for(const v of [-8.6,-7.35,-6.1])post(x,tread(v),nose(v)+.95,v);
      BAS_EXT.push([x-.04,-9.9,x+.04,-4.7]);
    }
    for(let i=0;i<3;i++)windowBay(entry,s*(2.25+i*.66),6.95,25.7,.36,false,true);
  }
  for(const side of [true,false])for(const s of sides) {
    const f=face(side,s*4.225,s);
    for(let i=-2;i<=2;i++) {
      const top=56.62-Math.abs(i)*1.12;
      windowBay(f,i*1.13,29.3,52.4,.62,false,true);
      windowBay(f,i*1.13,53.05,top,.62,true,true);
    }
    for(let i=-3;i<=2;i++)f((i+.5)*1.13,40.46,.21,.34,25.65,.45,white,'plaster');
    for(const k of sides)f(k*3.68,40.45,.16,.44,25.95,.36,trim);
  }
  for(let i=-1;i<=1;i++)windowBay(entry,i*1.07,7,26.1,.55,false,true,'clear');
  wall(0,60,63.4,0,5.55,5.55);cap(0,63.4,0,5.55,5.55);
  for(const side of [false,true])for(const s of sides){
    const f=face(side,s*2.775,s);
    for(let i=-1;i<=1;i++)windowBay(f,i*1.33,60.3,62.55,.72,true);
  }
  wall(0,63.45,65,0,3.2,3.2);cap(0,65,0,3.2,3.2);
  cross(0,65,0,5);

  // Rear wings, circular window and the stepped chapel seen from the city.
  // Rear wing: the presbytery behind a stepped arch, with a deeper niche at the round window.
  for(const s of sides){
    box(.5+s*6.45,12.9,51.25,.5,26.5,11.1,white,'plaster');
    box(.5+s*4.8,12.9,54.55,2.8,26.5,4.5,white,'plaster');
    box(.5+s*6.1,(FL+25.6)/2,49.2,.2,25.6-FL,6.2,white,IN);
    box(.5+s*4.7,(FL+25.6)/2,52.2,2.6,25.6-FL,.2,white,IN);
    box(.5+s*3.3,(FL+25.6)/2,54.2,.2,25.6-FL,4.2,white,IN);
  }
  box(.5,25.875,51.25,13.4,.55,11.1,white,'ceil');
  { const sh=new THREE.Shape([new THREE.Vector2(-3.4,-.35),new THREE.Vector2(3.4,-.35),new THREE.Vector2(3.4,26.15),new THREE.Vector2(-3.4,26.15)]);
    const hole=new THREE.Path();hole.absarc(0,21.5,2.16,0,Math.PI*2,true);sh.holes.push(hole);
    sh.holes.push(new THREE.Path([new THREE.Vector2(-1.15,.9),new THREE.Vector2(-1.15,3.62),new THREE.Vector2(1.15,3.62),new THREE.Vector2(1.15,.9)])); // rear door lobby
    const back=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false,curveSegments:48}),new THREE.MeshStandardMaterial({color:0xf6f4ee,roughness:.85,emissive:0xf2eee6,emissiveIntensity:.55}));
    back.position.set(.5,0,56.3);back.castShadow=back.receiveShadow=true;root.add(back);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(2.18,.12,8,64),new THREE.MeshStandardMaterial({color:trim,roughness:.6}));ring.position.set(.5,21.5,56.26);root.add(ring); }
  cap(.5,26.15,51.25,13.4,11.1);
  for(const s of sides) {
    const x=.5+s*7.69,lo=[],hi=[],fl=[];
    for(let i=-2;i<=2;i++){lo.push([x+i*1.48,.72,2.1,5.08]);hi.push([x+i*1.48,.72,6.2,13.84]);}
    for(let i=0;i<4;i++)fl.push([53.35+1.48*i,.62,2.1,13.84]);
    // Sacristy wings: walls with real openings around a lit, tall room, so the glass reads through.
    box(x,.3,55.55,8.52,1.2,6.45,white,'plaster');box(x,17.175,55.55,8.52,.35,6.45,white,'plaster');
    for(const [b,t,h] of [[.9,5.64,lo],[5.64,17,hi]]){slab(false,58.425,58.775,...U(s,3.43,11.95),b,t,h);slab(false,58.405,58.425,...U(s,3.78,11.6),b,t,h,IN);}
    slab(true,...U(s,11.6,11.95),52.325,58.775,.9,17,fl);slab(true,...U(s,11.58,11.6),52.675,58.425,.9,17,fl,IN);
    box(.5+s*9.325,8.95,52.5,5.25,16.1,.35,white,'plaster');box(.5+s*9.15,8.95,52.685,4.9,16.1,.02,white,IN);
    box(.5+s*3.605,8.95,57.7875,.35,16.1,1.975,white,'plaster');box(.5+s*3.79,8.95,57.6125,.02,16.1,1.625,white,IN);
    box(.5+s*6.71,8.95,54.7375,.02,16.1,4.125,white,IN);box(.5+s*5.24,8.95,56.81,2.92,16.1,.02,white,IN);
    for(const [cu,cv,w,d] of [[7.69,57.6125,7.82,1.625],[9.15,54.7375,4.9,4.125]]){box(.5+s*cu,.906,cv,w,.012,d,stoneC,'stone');box(.5+s*cu,16.99,cv,w,.02,d,white,'ceil');}
    box(.5+s*9.15,1.9,52.98,4.2,2.0,.6,darkOak,'oak');box(.5+s*9.15,2.92,52.99,4.3,.05,.66,oakC,'oak');
    for(let i=0;i<4;i++)box(.5+s*(7.6+i*1.03),1.9,53.29,.02,1.7,.02,0xffffff,'nickel');
    box(.5+s*9.1,1.75,55.3,2.2,.07,1.0,oakC,'oak');for(const a of sides)for(const b of sides)box(.5+s*9.1+a*1,1.32,55.3+b*.42,.07,.8,.07,darkOak,'oak');
    for(const [lu,lv] of [[9.1,55.3],[5.2,57.6]]){box(.5+s*lu,13.75,lv,.02,6.5,.02,edge);box(.5+s*lu,10.45,lv,.7,.1,.7,0xfff1d6,'lit');}
    cap(x,17.35,55.55,8.52,6.45);
    const rear=face(false,58.775,1);
    for(let i=-2;i<=2;i++) {
      windowBay(rear,x+i*1.48,2.1,5.08,.72,false,false,'clear');
      windowBay(rear,x+i*1.48,6.2,13.84,.72,false,false,'clear');
    }
    for(let i=-3;i<=2;i++)rear(x+(i+.5)*1.48,7.44,.22,.52,14.62,.49,white,'plaster');
    const flank=face(true,x+s*4.26,s);
    for(let i=0;i<4;i++)windowBay(flank,53.35+1.48*i,2.1,13.84,.62,false,false,'clear');
  }
  // Rear door: a shallow lit lobby in the wall thickness, with an oak inner door, so the glass reads through.
  door(face(false,56.8,1),.5,.9,2,2.6,true);
  box(.5,.906,56.72,2.3,.012,.84,stoneC,'stone');box(.5,3.61,56.72,2.3,.02,.84,white,'ceil');for(const k of sides)box(.5+k*1.14,2.26,56.72,.02,2.7,.84,white,IN);
  box(.5,2.26,56.33,2.3,2.72,.04,white,IN);box(.5,2.07,56.35,1.5,2.3,.04,oakC,'oak');for(const k of sides)box(.5+k*.4,2.5,56.375,.5,1.1,.02,0xffffff,'clear');box(.5,2.07,56.375,.03,2.3,.02,darkOak,'oak');for(const k of sides)box(.5+k*.18,2.1,56.38,.035,.5,.035,0xffffff,'nickel');
  box(.5,3.56,56.72,.4,.04,.3,0xfff1d6,'lit');box(.5,2.98,56.29,2.32,1.36,.02,white,IN);
  for(let i=0;i<5;i++)box(.5,.18+(5-i)*.075,57.6+i*.34,3.8,(5-i)*.15,.36,granite);
  function circle(geo,col,z) {
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:.36}));
    m.position.set(.5,21.5,z);root.add(m);
  }
  { const g=new THREE.Mesh(new THREE.CircleGeometry(2.16,64),clearM.clone());g.material.side=THREE.DoubleSide;g.material.opacity=.08;g.material.metalness=.15;g.position.set(.5,21.5,56.84);root.add(g); }
  circle(new THREE.TorusGeometry(2.18,.13,8,64),trim,56.92);
  for(const i of [-1,0,1]) {
    box(.5+i*.42,21.5,56.94,.075,4.19,.07,steel);
    box(.5,21.5+i*.42,56.94,4.19,.075,.07,steel);
  }
  for(const [b,t,w] of [[26.2,30.9,12],[30.9,32.95,10.15],[32.95,34.9,7.96]]){
    wall(.5,b,t,47.55,w,8.62);
    if(t>34)cap(.5,t,47.55,w,8.62);
    else for(const s of sides)cap(.5+s*(w/2-.49),t,47.55,1.05,8.62);
  }
  for(const s of sides){
    const f=face(false,47.55+s*4.31,s);
    for(let i=-3;i<=3;i++){
      const b=s<0&&Math.abs(i)<=1?29.12:26.52;
      windowBay(f,.5+i*1.24,b,31.54-.68*Math.abs(i),.72,true);
    }
    if(s<0)door(f,.5,26.31,2.14,2.35);
  }
  box(.5,35.12,47.55,2.5,.4,2.35,edge);
  box(.5,35.55,47.55,1.52,.46,1.43,edge);
  cross(.5,35.78,47.55,3.7);

  // ---- Interior: square piers carry dentilled beams, coffered ceilings, light rails, pews ----
  const pierV=[];for(let j=3;j<28;j+=3)pierV.push(3.66+j*1.48);
  for(const s of sides){
    const X=o=>.5+s*o;
    box(X(9.55),8.575,2.525,5.7,17.95,3.05,white,IN);
    box(X(9.3),(FL+17.05)/2,45.99,5.2,17.05-FL,.08,white,IN);
    for(let j=0;j<=28;j++){
      const v=3.66+j*1.48; if(v<4.1||v>45.95)continue;
      if(j%3===0){
        box(X(11.65),(FL+17.05)/2,v,.5,17.05-FL,.7,white,IN);obU(s,11.35,11.9,v-.35,v+.35);
        box(X(6.35),(FL+15.9)/2,v,.9,15.9-FL,.9,white,IN);box(X(6.35),FL+.15,v,1.0,.3,1.0,stoneC,'stone');box(X(6.35),15.75,v,1.04,.3,1.04,white,'ceil');
        box(X(5.85),FL+5.6,v,.1,.3,.2,0xc3c6c8,IN);box(X(11.35),FL+6.2,v,.1,.3,.2,0xc3c6c8,IN);
        box(X(9.45),16.75,v,4.9,.6,.45,white,'ceil');obU(s,5.85,6.85,v-.5,v+.5);
      } else {
        box(X(11.79),9.025,v,.22,11.75,.2,white,IN);box(X(9.45),16.9,v,4.9,.3,.2,white,'ceil');
      }
    }
    for(let i=0;i<28;i++)box(X(11.87),(FL+3.15)/2,4.4+i*1.48,.06,3.15-FL,1.48,0xffffff,'tile');
    box(X(11.87),(FL+3.15)/2,45.53,.06,3.15-FL,.86,0xffffff,'tile');
    // beam on the piers: dentil band, cornice and a railed walkway under the clerestory
    box(X(6.35),16.725,25,1.3,1.65,41.9,white,'ceil');box(X(5.66),16.06,25,.12,.18,41.9,white,'ceil');box(X(5.62),17.4,25,.2,.26,41.9,white,'ceil');
    for(let v=4.3;v<45.8;v+=.32)box(X(5.66),16.98,v,.1,.16,.15,white,'ceil');
    for(let v=4.6;v<45.6;v+=1.2)post(X(5.78),17.55,18.55,v);
    box(X(5.78),18.56,25,.045,.045,41.4,0xffffff,'nickel');box(X(5.78),18.08,25,.03,.03,41.4,0xffffff,'nickel');
    box(X(9.45),16.9,25,.22,.3,41.9,white,'ceil');
    // light rail in front of the aisle windows, lamps beneath
    box(X(10.95),11.2,25,.32,.42,40.8,white,'ceil');
    for(const v of pierV)box(X(11.25),11.2,v,.3,.16,.14,white,IN);
    for(let i=0;i<28;i+=2)box(X(10.95),10.95,5.14+i*1.48,.2,.1,.34,0xfff1d6,'lit');
    // confessionals between the pilasters, light benches under the windows
    for(const vc of [19.2,32.52]){
      box(X(11.33),FL+1.275,vc,1.14,2.55,3.0,darkOak,'oak');box(X(11.3),FL+2.62,vc,1.24,.14,3.12,darkOak,'oak');
      for(const k of [-1,0,1]){box(X(10.74),FL+1.1,vc+k*.98,.04,2.0,.84,0x4a2c18,'oak');
        box(X(10.71),FL+(k?1.5:1.6),vc+k*.98,.03,k?.8:.6,k?.46:.5,0x1d2225);box(X(10.68),FL+1.05,vc+k*.98+.3,.05,.05,.05,0xffffff,'nickel');}
      box(X(11.3),FL+2.95,vc+.8,.5,.45,.5,0x4f7034,'leaf');obU(s,10.65,11.9,vc-1.55,vc+1.55);
    }
    for(const [vc,L] of [[5.9,2.6],[10.32,2.8],[14.76,2.8],[23.64,2.8],[28.08,2.8],[36.96,2.8],[41.4,2.8],[44.9,1.7]]){
      box(X(11.62),FL+.44,vc,.4,.05,L,0xc48b55,'oak');box(X(11.84),FL+.72,vc,.04,.5,L,0xc48b55,'oak');
      for(const k of [-1,1])box(X(11.62),FL+.21,vc+k*(L/2-.1),.36,.42,.05,0xa8743f,'oak');
      obU(s,11.4,11.9,vc-L/2,vc+L/2);
    }
    // pews: chunky oak ends, seat, back and kneeler, facing the altar
    for(let r=0;r<25;r++){const v=11+r*1.25;
      for(const o of [1.6,5.5])box(X(o),FL+.5,v,.09,1.0,.86,oakC,'oak');
      box(X(3.55),FL+.44,v+.06,3.82,.05,.44,oakC,'oak');box(X(3.55),FL+.73,v-.3,3.82,.56,.05,oakC,'oak');
      box(X(3.55),FL+1.0,v-.34,3.94,.05,.16,oakC,'oak');box(X(3.55),FL+.14,v+.5,3.82,.06,.2,0x6e4225,'oak');}
    box(X(3.55),FL+.5,41.52,4.0,1.0,.06,oakC,'oak');obU(s,1.5,5.6,10.5,41.6);
  }
  // nave ceiling: deep beams over the piers, ribs between them, three rows of coffers
  box(.5,25.925,25,13.4,.65,44,white,'ceil');
  for(let j=0;j<=28;j++){const v=3.66+j*1.48;if(v<4.3||v>45.6)continue;box(.5,j%3?25.42:25.25,v,12.4,j%3?.36:.7,j%3?.22:.45,white,'ceil');}
  for(const s of sides){box(.5+s*2.07,25.42,24.875,.22,.36,41.65,white,'ceil');box(.5+s*6.05,25.35,24.875,.3,.5,41.65,white,'ceil');}
  for(let j=0;j<28;j++){const v=4.4+j*1.48;if(v<4.6||v>45.4)continue;for(const k of [-1,0,1])box(.5+k*4.13,25.57,v,2.2,.06,.8,white,'ceil');}
  // choir loft over the entrance with a bowed centre, round columns and a white balustrade
  box(.5,8.2,6.55,12.7,.4,5.0,white,'ceil');box(.5,7.75,8.95,12.7,.5,.2,white,'ceil');box(.5,8.2,9.45,6.0,.4,.8,white,'ceil');box(.5,7.8,9.75,6.0,.4,.2,white,'ceil');
  function balustrade(u0,v0,u1,v1){
    const L=Math.hypot(u1-u0,v1-v0),cu=(u0+u1)/2,cv=(v0+v1)/2,a=Math.abs(u1-u0)>Math.abs(v1-v0);
    box(cu,8.47,cv,a?L:.26,.14,a?.26:L,white,IN);box(cu,9.36,cv,a?L+.1:.24,.12,a?.24:L+.1,white,IN);
    const n=Math.round(L/.17);for(let i=0;i<=n;i++){const t=i/n;box(u0+(u1-u0)*t,8.92,v0+(v1-v0)*t,.07,.78,.07,white,IN);}
  }
  for(const s of sides){balustrade(.5+s*3,9.05,.5+s*6.35,9.05);balustrade(.5+s*3,9.05,.5+s*3,9.85);
    const x=.5+s*3;box(x,(FL+7.55)/2,9.5,.46,7.55-FL,.46,white,'round');box(x,FL+.15,9.5,.62,.3,.62,stoneC,'stone');box(x,7.45,9.5,.62,.22,.62,white,IN);BAS_OB.push([x-.35,9.15,x+.35,9.85]);
    // organ grilles either side of the lattice window above the loft
    box(s*3.2,15.6,4.33,1.2,7.0,.2,darkOak,'oak');for(let k=0;k<15;k++)box(s*3.2,12.35+k*.47,4.45,1.24,.06,.06,0x3a2414,'oak');
    for(const k of [-1,0,1])box(s*3.2+k*.4,15.6,4.45,.06,7.0,.06,0x3a2414,'oak');}
  balustrade(-2.5,9.85,3.5,9.85);
  // lectern in the aisle, dark inlays in the terrazzo
  box(.5,FL+.55,10.2,.5,1.1,.4,darkOak,'oak');box(.5,FL+1.15,10.25,.62,.06,.5,darkOak,'oak',0);BAS_OB.push([.15,9.9,.85,10.5]);
  for(const v of [6.6,13.4,19.8,26.2,32.6,39,44])for(const k of sides)box(.5+k*.6,FL+.0045,v,1.14,.006,1.7,0x3b4043,'inlay');
  for(const v of [16.6,23,29.4,35.8,42])for(const k of [-1,0,1])box(.5+k*1.0,FL+.0045,v,k?.32:.9,.006,.42,0x3b4043,'inlay');
  // stepped arch to the presbytery in the grey end wall
  const AW=0xd3d0ca;
  for(const s of sides){box(.5+s*5.05,(FL+25.6)/2,45.95,3.3,25.6-FL,.5,AW,IN);box(.5+s*3.15,15.3,45.95,.5,.6,.5,AW,IN);box(.5+s*2.9,15.9,45.95,1.0,.6,.5,AW,IN);}
  box(.5,20.9,45.95,6.8,9.4,.5,AW,IN);
  // seen through the round window: a darker panel behind the arch, ceiling beams and a ring lamp give the niche depth
  box(.5,20.9,46.215,6.3,9.3,.03,0x8d8880,IN);box(.5,25.585,51.225,6.6,.03,10.05,0x7a766f,IN);for(let i=0;i<5;i++)box(.5,25.45,46.6+i*2.3,6.6,.26,.22,white,'ceil');for(const k of [-1.1,1.1])box(.5+k,25.45,51.225,.22,.26,10.05,white,'ceil');
  for(const a of sides){box(.5+a*1.1,22.9,53.6,.02,5.3,.02,edge);}box(.5,20.25,53.6,2.6,.08,.08,0xfff1d6,'lit');box(.5,20.25,53.6,.08,.08,1.6,0xfff1d6,'lit');
  BAS_OB.push([-6.25,45.65,-2.9,46.25],[3.9,45.65,7.25,46.25]);
  // presbytery: three steps, platform, altar, chairs, ambo, plants, the bronze Christ and a tiered pendant lamp
  box(.5,FL+.075,45.3,9.2,.15,1.8,stoneC,'stone');box(.5,FL+.225,45.515,9.2,.15,1.37,stoneC,'stone');box(.5,FL+.375,45.73,9.2,.15,.94,stoneC,'stone');
  box(.5,FL+.225,51.25,12.0,.45,10.1,stoneC,'stone');
  const PF=FL+.45,bronzeC=0x4d3c2b;
  box(.5,PF+.5,49.6,2.4,1.0,1.0,stoneC,'stone');box(.5,PF+1.035,49.6,2.7,.07,1.2,0xeeeae2,'stone');
  for(const k of [-1,0,1])box(.5+k*.85,PF+.5,55.3,.62,1.0,.6,darkOak,'oak');
  box(.5-4.3,PF+.62,47.3,.7,1.24,.5,darkOak,'oak');
  for(const k of sides)box(.5+k*4.9,PF+.55,46.8,.9,1.1,.9,0x4f7034,'leaf');
  BAS_OB.push([-.85,49,1.85,50.2],[-.6,54.9,1.6,55.7],[-4.15,47,-3.45,47.6]);
  box(.5,PF+9.4,56.18,.36,2.1,.2,bronzeC);box(.5,PF+10.75,56.18,.26,.32,.22,bronzeC);box(.5,PF+8.1,56.18,.22,.7,.16,bronzeC);
  for(const k of sides)box(.5+k*.78,PF+10.25,56.18,1.4,.24,.16,bronzeC,'solid',k*.22);
  box(.5,20.3,44.8,.02,10.6,.02,steel);for(let k=0;k<4;k++)box(.5,14.75+k*.3,44.8,.55-k*.1,.3,.55-k*.1,0xfff1d6,'lit');
  // terrazzo floor: 1.2 m slabs of grey speckled stone, polished
  { const fc=cv(512,512),fg=fc.getContext('2d'),fr=rng(512);fg.fillStyle='#cbc9c4';fg.fillRect(0,0,512,512);
    for(let i=0;i<9000;i++){const v=fr();fg.fillStyle=v<.5?'rgba(92,90,88,.5)':v<.8?'rgba(242,240,234,.6)':'rgba(150,130,115,.45)';fg.fillRect(fr()*512,fr()*512,1+fr()*2.2,1+fr()*2.2);}
    fg.strokeStyle='rgba(118,116,112,.6)';fg.lineWidth=2;fg.strokeRect(1,1,510,510);
    const fmap=tex(fc,true);fmap.wrapS=fmap.wrapT=THREE.RepeatWrapping;
    const floorM=glowIn(new THREE.MeshStandardMaterial({map:fmap,roughness:.2}));
    for(const [x0,z0,x1,z1] of [[-11.4,4.05,12.4,46.2],[-3.625,-3.625,3.625,4.05]]){
      const w=x1-x0,d=z1-z0,g=new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/1.2,uv.getY(i)*d/1.2);
      const m=new THREE.Mesh(g,floorM);m.position.set((x0+x1)/2,FL+.003,(z0+z1)/2);m.receiveShadow=true;root.add(m);}
  }

  // The roof is pedestrian space. Paving bands frame two timber planters.
  function paving(x,y,z,w,d,scale) {
    const geo=new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/scale,uv.getY(i)*d/scale);
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:T.tiles.map,normalMap:T.tiles.normal,roughness:.9,color:0xeee6d9}));
    m.position.set(x,y,z);m.receiveShadow=true;root.add(m);
  }
  paving(.5,26.3,25.5,13.4,43,4);
  for(const s of sides){
    const x=.5+s*6.49;
    box(x,26.69,25.43,.43,.8,42.7,white);
    box(x,27.1,25.43,.52,.085,42.7,granite);
    box(x,27.42,25.43,.075,.08,42.7,steel);
    for(let i=0;i<12;i++)box(x,26.96,4.55+i*3.79,.65,1.35,.67,trim);
    for(let i=0;i<82;i++)box(x-s*.22,26.63,4.6+i*.51,.026,.55,.055,granite);
    box(.5+s*3.5,26.308,23.5,.55,.014,38.5,granite);
  }
  for(let i=0;i<7;i++)box(.5,26.31,5+i*6,7.5,.012,.39,granite);
  function planter(x,y,z) {
    box(x,y+.28,z,1.67,.54,1.42,granite);
    for(let j=0;j<14;j++)box(x,y+.56,z-1.17+j*.18,3,.105,.168,oak);
    box(x,y+.74,z,1.34,.32,1.08,bronze);
    for(let j=0;j<24;j++)box(x+(j%6-2.5)*.2,y+.92+ih(j,3,7)*.09,z+(Math.floor(j/6)-1.5)*.22,.19,.15,.2,[0xcc5721,0xe89b22,0x597036][j%3]);
  }
  for(const z of [15,30])planter(.5,26.3,z);

  // Granite square, paired lights, flags, benches and the grass verge.
  paving(-2,.18,29,48,82,3.6);
  for(const x of [-26,-22,-17.35,15,20.8])box(x,.184,29,.16,.012,81.9,granite);
  for(let i=0;i<10;i++){
    const z=5.2+i*5.45;
    for(const s of sides){
      box(.5+s*12.98,.202,z,.42,.045,.58,edge);
      box(.5+s*12.98,.23,z,.24,.02,.4,0xffe6c1,'lit');
    }
  }
  for(const s of sides) {
    for(let i=0;i<6;i++) {
      const z=4+i*11,x=s<0?-16.93:16;
      box(x,3.68,z,.095,7,.095,steel);
      box(x,7.17,z,.62,.12,.48,edge);
      box(x,7.08,z,.51,.07,.39,0xffdb9c,'lit');
    }
  }
  for(const z of [11,23,35,47]) {
    for(const k of sides)box(18,.45,z+k*.89,.56,.52,.1,edge);
    for(let i=0;i<4;i++)box(17.75+i*.15,.74,z,.135,.11,2.55,oak);
    box(18.31,1.07,z,.1,.49,2.55,oak);
  }
  root.userData.flagSite={x:BAS.x,z:BAS.z};
  for(let i=0;i<3;i++){
    const x=5+i*2.7,c=cv(240,160),g=c.getContext('2d');
    box(x,5.68,62,.091,11,.091,steel);box(x,11.22,62,.16,.08,.16,0xffffff,'nickel');
    if(i===0){g.fillStyle='#1f3f8f';g.fillRect(0,0,240,160);g.fillStyle='#ffcc00';
      for(let k=0;k<12;k++){const a=k*Math.PI/6,cx=120+52*Math.cos(a),cy=80+52*Math.sin(a);g.beginPath();for(let q=0;q<10;q++){const r=q%2?3.2:8,b=-Math.PI/2+q*Math.PI/5;g.lineTo(cx+r*Math.cos(b),cy+r*Math.sin(b));}g.fill();}}
    else if(i===1)['#fdb913','#006a44','#c1272d'].forEach((col,k)=>{g.fillStyle=col;g.fillRect(0,k*160/3,240,160/3+1);});
    else{g.fillStyle='#f4f2ec';g.fillRect(0,0,240,160);}
    const geo=new THREE.PlaneGeometry(1,1,32,12);
    geo.attributes.position.setUsage(THREE.DynamicDrawUsage);geo.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(.74,-.45,-.75),2.65);
    const map=tex(c,true,false),flag=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.92,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.16}));
    flag.position.set(x+.05,10.47,62);flag.scale.setScalar(.82);flag.castShadow=true;root.add(flag);
    townFlags.push({geo,grp:root,width:1.95,phase:1.3*i});
  }
  waveTownFlags(0);
  { const pts=[];for(const v of [3,20,37,54,66])pts.push(...basWorld(24,v));const prev=TGT;TGT=scene;plantTrees(pts);TGT=prev; }
  // One draw per material. The warm wash and luminous crosses use the
  // same dusk control as the bridge lights, without extra shadow lights.
  const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(.5,.5,1,16),sheet=new THREE.PlaneGeometry(),colour=new THREE.Color();
  // Soft pools of reflected light on each bay, strongest at the base.
  const wash=cv(128,128),ctx=wash.getContext('2d');
  ctx.fillStyle='#414141';ctx.fillRect(0,0,128,128);
  for(let i=0;i<4;i++) {
    const x=16+i*32;
    const light=ctx.createRadialGradient(x,117,1,x,117,62);
    light.addColorStop(0,'rgba(255,244,222,.83)');
    light.addColorStop(1,'rgba(252,237,209,0)');
    ctx.fillStyle=light;ctx.fillRect(0,0,128,128);
  }
  for(const [kind,list] of bins) {
    const geo=kind==='leaf'?new THREE.DodecahedronGeometry(.54,1):kind==='round'||kind==='nickel'?cyl:kind==='art'?sheet:cube;
    const m=kind==='stained'?basilicaArtGlass():kind==='art'?basStainedArt():kind==='clear'?clearM:kind==='nickel'?nickelM:
      kind==='tile'?new THREE.MeshStandardMaterial({map:basTileTex(),roughness:.35}):
      new THREE.MeshStandardMaterial({roughness:kind==='pane'?.23:kind==='oak'?.5:kind==='stone'?.32:kind==='inlay'?.18:.82});
    if(kind==='pane')glassInterior(m,{hall:true,d:22});
    if(kind==='inside'||kind==='round'||kind==='stone'||kind==='tile')glowIn(m);if(kind==='ceil'){m.emissive.setHex(0xe8e4dc);m.emissiveIntensity=.5;}
    if(kind==='oak')glowIn(m,0x3a2818);
    if(kind==='plaster'||kind==='lit'){
      m.emissive.setHex(kind==='lit'?0xffe6bc:0x665a47);
      if(kind==='plaster')m.emissiveMap=new THREE.CanvasTexture(wash);
      (window.__glow=window.__glow||[]).push(m);
    }
    const mesh=new THREE.InstancedMesh(geo,m,list.length);
    list.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,colour.setHex(col));});
    mesh.receiveShadow=true;mesh.castShadow=!['pane','stained','art','clear','inlay'].includes(kind);root.add(mesh);
    if(kind==='pane'){const skin=new THREE.InstancedMesh(geo,paneFinish(true),list.length);skin.instanceMatrix=mesh.instanceMatrix;root.add(skin);}
  }
  scene.add(root);
}
