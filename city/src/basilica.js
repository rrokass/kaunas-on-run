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
  return basFootprint(u,v,r) || (Math.abs(u-.5)<1.7+r && v>56.7 && v<58+r) ||
    (Math.abs(u-18)<.46+r && [11,23,35,47].some(t=>Math.abs(v-t)<1.3+r));
}
function basFloor(x,z) {
  if(basRoof(x,z))return BAS.base+BAS.roof;
  const [u,v]=basLocal(x,z);
  const d=-4.15-v;
  if(d>=0&&d<=5.4&&Math.abs(u)<5.35-Math.max(0,d-3)*.65)
    return BAS.base+.18+.155*Math.min(11,Math.floor((5.4-d)/.37)+1);
  return BAS.base+.18;
}
function visitBasilica(destination='auto') {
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

function buildBasilica() {
  const root=new THREE.Group();
  root.name='Kauno Kristaus Prisikėlimo bazilika';
  root.position.set(BAS.x,BAS.base,BAS.z);
  root.rotation.y=BAS.angle;
  const bins=new Map(), dummy=new THREE.Object3D();
  const white=0xf5f2e9, trim=0xe6e1d6, granite=0x9b9790, edge=0x625f59,
    glass=0x30414a, bronze=0x40342c, steel=0x747c7e, oak=0x845431;
  function box(x,y,z,w,h,d,c=white,kind='solid',rz=0) {
    if(!bins.has(kind))bins.set(kind,[]);
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
    dummy.rotation.set(kind==='handrail' ? .398:0,0,rz);dummy.updateMatrix();
    bins.get(kind).push([dummy.matrix.clone(),c]);
  }
  const wall=(x,b,t,z,w,d)=>box(x,(b+t)/2,z,w,t-b,d,white,'plaster');
  function cap(x,y,z,w,d) {
    box(x,y-.16,z,w+.16,.24,d+.16,trim);
    box(x,y,z,w+.46,.12,d+.46,edge);
  }
  const sides=[-1,1];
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
  function windowBay(f,u,b,t,w,pitch=false,lattice=false) {
    const h=t-b,y=(b+t)/2;
    f(u,y,.035,w+.15,h+.12,.09,edge);
    f(u,y,.093,w,h,.036,glass,'pane');
    f(u,b-.05,.14,w+.22,.1,.32,granite);
    f(u,y,.132,.044,h,.05,steel);
    const n=Math.max(2,Math.round(h/(lattice ? .67:1.75)));
    for(let i=1;i<n;i++)f(u,b+i*h/n,.134,w,lattice ? .095:.055,.07,lattice?trim:steel);
    if(pitch)for(let i=0;i<8;i++)f(u,t+w*(i+.5)/16,.063,w*(8-i)/8,w/16+.01,.095,glass,'pane');
  }
  function door(f,u,b,w,h) {
    f(u,b+h/2,.13,w+.7,h+.55,.32,trim);
    f(u,b+h/2,.31,w+.24,h+.22,.15,edge);
    f(u,b+h/2,.4,w,h,.12,bronze);
    for(const s of sides) {
      f(u+s*w*.245,b+h*.63,.47,w*.37,h*.52,.06,glass,'pane');
      for(let j=0;j<4;j++)f(u+s*w*.245,b+h*(.4+j*.14),.51,w*.4,.055,.05,bronze);
      f(u+s*.13,b+h*.39,.56,.05,h*.21,.07,0xc0a270);
    }
    f(u,b+h+.29,.35,w+.93,.17,.94,white);
  }

  // Lower aisles, recessed vertical glazing, fluted piers and clerestory.
  wall(.5,-.4,17.55,24,24.8,46);
  box(.5,.91,24,25.15,1.52,46.2,granite);
  cap(.5,17.55,24,24.8,46);
  wall(.5,17.55,26.15,27,13.4,48);
  for(const s of sides) {
    const aisle=face(true,.5+s*12.4,s), high=face(true,.5+s*6.7,s);
    for(let i=0;i<28;i++){
      const v=4.4+i*1.48;
      windowBay(aisle,v,3.15,14.7,.61);
      aisle(v-.74,8.35,.24,.68,13.75,.54,white,'plaster');
    }
    aisle(45.1,8.35,.24,.68,13.75,.54,white,'plaster');
    for(let i=0;i<32;i++)windowBay(high,6.1+i*1.2,18.55,23.5,.44,true);
    high(25,25.38,.13,41,.23,.36,trim);
    // End projections with horizontal rustication and side entries.
    for(const [v,depth] of [[-.85,5],[49.35,6.65]]) {
      const px=.5+s*10, width=v<0?5.4:7;
      wall(px,-.2,19.5,v,width,depth);cap(px,19.5,v,width,depth);
      const f=face(true,px+s*width/2,s);
      for(let i=0;i<8;i++)f(v,1.86+i*.37,.07,depth,.16,.18,trim);
      door(f,v,1.26,1.85,3.18);
      for(let j=0;j<7;j++)box(px+s*(width/2+.24+j*.34),.2+(7-j)*.077,v,.37,(7-j)*.154,3.8,granite);
    }
    const front=face(false,-3.35,-1);
    for(let i=0;i<3;i++)windowBay(front,.5+s*(8.4+i*1.45),4.6,14.6,.6);
  }

  // Main portal, tapering entrance stair and the 70 m tower.
  wall(.5,-.2,28,0,13.4,8.1);cap(.5,28,0,13.4,8.1);
  wall(0,-.3,59.9,0,8.45,8.45);cap(0,59.9,0,8.45,8.45);
  const entry=face(false,-4.225,-1);
  door(entry,0,1.885,3.12,4.1);
  for(let i=0;i<11;i++){
    const d=.33+i*.37,h=(11-i)*.155;
    box(0,.18+h/2,-5.15-d,10.7-Math.max(0,d-2)*1.32,h,.39,granite);
  }
  box(0,1.02,-4.75,10.7,1.73,1.24,granite);
  for(const s of sides){
    for(let i=0;i<8;i++)entry(s*3.23,2.13+i*.38,.1,2.12,.15,.23,trim);
    for(let i=0;i<5;i++)box(s*1.99,2.73-i*.39,-5.44-i*.93,.055,1,.055,steel);
    box(s*1.99,2.46,-7.3,.07,.07,4.22,steel,'handrail');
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
  for(let i=-1;i<=1;i++)windowBay(entry,i*1.07,7,26.1,.55,false,true);
  wall(0,60,63.4,0,5.55,5.55);cap(0,63.4,0,5.55,5.55);
  for(const side of [false,true])for(const s of sides){
    const f=face(side,s*2.775,s);
    for(let i=-1;i<=1;i++)windowBay(f,i*1.33,60.3,62.55,.72,true);
  }
  wall(0,63.45,65,0,3.2,3.2);cap(0,65,0,3.2,3.2);
  cross(0,65,0,5);

  // Rear wings, circular window and the stepped chapel seen from the city.
  wall(.5,-.35,26.15,51.25,13.4,11.1);
  cap(.5,26.15,51.25,13.4,11.1);
  for(const s of sides) {
    const x=.5+s*7.69;
    wall(x,-.3,17.35,55.55,8.52,6.45);
    cap(x,17.35,55.55,8.52,6.45);
    const rear=face(false,58.775,1);
    for(let i=-2;i<=2;i++) {
      windowBay(rear,x+i*1.48,2.1,5.08,.72);
      windowBay(rear,x+i*1.48,6.2,13.84,.72);
    }
    for(let i=-3;i<=2;i++)rear(x+(i+.5)*1.48,7.44,.22,.52,14.62,.49,white,'plaster');
    const flank=face(true,x+s*4.26,s);
    for(let i=0;i<4;i++)windowBay(flank,53.35+1.48*i,2.1,13.84,.62);
  }
  door(face(false,56.8,1),.5,.9,2,2.6);
  for(let i=0;i<5;i++)box(.5,.18+(5-i)*.075,57.6+i*.34,3.8,(5-i)*.15,.36,granite);
  function circle(geo,col,z) {
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:.36}));
    m.position.set(.5,21.5,z);root.add(m);
  }
  circle(new THREE.CircleGeometry(2.16,64),glass,56.84);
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
  for(let i=0;i<3;i++){
    const x=5+i*2.7;
    box(x,5.68,62,.091,11,.091,steel);
    for(let j=0;j<3;j++)box(x+.8,10.83-j*.36,62,1.6,.36,.046,
      i===1?[0xf8bf26,0x116c46,0xb22f33][j]:i===0?0x23447c:0xf2eee6);
  }
  for(const v of [3,20,37,54,66]){
    const [wx,wz]=basWorld(24,v),y=Hraw(wx,wz)-BAS.base;
    box(24,y+1.9,v,.28,4.2,.28,0x64513c);
    for(let i=0;i<3;i++)box(24+Math.sin(i*3)*.74,y+4.4+i*.86,v+Math.cos(i*3)*.55,3.8-i*.44,3.45,3.7-i*.42,[0x475f30,0x56753e,0x72874b][i],'leaf');
  }
  // One draw per material. The warm wash and luminous crosses use the
  // same dusk control as the bridge lights, without extra shadow lights.
  const cube=new THREE.BoxGeometry(),colour=new THREE.Color();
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
    const geo=kind==='leaf'?new THREE.DodecahedronGeometry(.54,1):
      cube;
    const m=new THREE.MeshStandardMaterial({roughness:kind==='pane' ? .23:.82}); if(kind==='pane')glassInterior(m,{hall:true,d:22});
    if(kind==='plaster'||kind==='lit'){
      m.emissive.setHex(kind==='lit'?0xffe6bc:0x665a47);
      if(kind==='plaster')m.emissiveMap=new THREE.CanvasTexture(wash);
      (window.__glow=window.__glow||[]).push(m);
    }
    const mesh=new THREE.InstancedMesh(geo,m,list.length);
    list.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,colour.setHex(col));});
    mesh.receiveShadow=true;mesh.castShadow=kind!=='pane';root.add(mesh);
  }
  scene.add(root);
}
