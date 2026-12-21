// Near-field scenery. Local x runs along a facade or road, positive depth
// points outwards. All procedural choices use world coordinates as seeds.
const ESTATES = {
  'Dainava': [[0xe5dfce,0xcac8b9,0xdecdbb],0x835044,0x496669],
  'Šilainiai': [[0xe8e4da,0xcbd3d4,0xe3ddd6],0x526c86,0x8c5141],
  'Eiguliai': [[0xd7d1bd,0xead8b4,0xd1d2c8],0x596852,0xa47246],
  'Centras': [[0xf1dfc4,0xe4ddca,0xd9d3c9],0x50524e,0x665040]
};
const panelPalette = (x,z) => ESTATES[districtAt(x,z)]?.[0] || PAL.panel;
const detailInk = 0x30383c, detailStone = 0xb9b6aa, detailGlass = 0x49636e;
const inChunk = (x,z) => x >= G.x0 && x < G.x1 && z >= G.z0 && z < G.z1;
const detailSeed = (x,z,i=0) => ih(Math.round(x*10),Math.round(z*10),i);

class StreetBatch {
  constructor() {
    this.bins = new Map();
    this.tmp = new THREE.Object3D();
    this.labels = [];
  }
  put(kind,colour) {
    const key=this.cell ? kind+':'+this.cell : kind;
    if (!this.bins.has(key)) this.bins.set(key,[]);
    this.tmp.updateMatrix();
    this.bins.get(key).push([this.tmp.matrix.clone(),colour]);
  }
  box(x,y,z,w,h,d,angle,colour,kind='box') {
    this.tmp.position.set(x,y,z);
    this.tmp.rotation.set(0,angle,0);
    this.tmp.scale.set(w,h,d);
    this.put(kind,colour);
  }
  beam(a,b,size,colour) {
    const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    if (v.lengthSq() < 0.0001) return;
    this.tmp.position.set(...a).addScaledVector(v,0.5);
    this.tmp.scale.set(size,v.length(),size);
    this.tmp.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
    this.put('box',colour);
  }
  finish() {
    CK.facadeGroups=[];
    for (const [key,list] of this.bins) {
      const [kind,cell]=key.split(':');
      const geo = mat('scenery-geo-'+kind,()=>{
        const g = kind==='wheel' ? new THREE.CylinderGeometry(.5,.5,1,12).rotateX(Math.PI/2) : new THREE.BoxGeometry();
        if (kind==='cab') {
          const p=g.attributes.position;
          for(let i=0;i<p.count;i++) if(p.getY(i)>0) {
            p.setX(i,p.getX(i)*.67-.035); p.setZ(i,p.getZ(i)*.84);
          }
          g.computeVertexNormals();
        }
        g.userData.keep=true;
        return g;
      });
      const paint = mat('scenery-paint-'+kind,()=>new THREE.MeshStandardMaterial({
        roughness:kind==='cab' ? .24 : .74,metalness:kind==='cab' ? .38 : .08
      }));
      const mesh=new THREE.InstancedMesh(geo,paint,list.length), c=new THREE.Color();
      list.forEach(([m,col],i)=>{ mesh.setMatrixAt(i,m); mesh.setColorAt(i,c.setHex(col)); });
      mesh.castShadow=kind!=='paint'; mesh.receiveShadow=true;
      if(cell) {
        mesh.computeBoundingSphere();
        CK.facadeGroups.push(mesh);
      }
      TGT.add(mesh);
    }
    if(this.labels.length) streetLabels(this.labels);
  }
}

// Keep street-level objects and their collision shapes loaded together.
// Only decorative upper-storey details switch off at a distance.
function updateStreetDetail(eye) {
  for(const chunk of chunks.values()) if(chunk.facadeGroups) {
    for(const mesh of chunk.facadeGroups) {
      const {center,radius}=mesh.boundingSphere;
      const range=radius+(mesh.visible ? 245 : 220);
      mesh.visible=center.distanceToSquared(eye)<range*range;
    }
  }
}

function detailFrame(x,y,z,tx,tz,nx=-tz,nz=tx) {
  const pos=(u,h,v)=>[x+tx*u+nx*v,y+h,z+tz*u+nz*v];
  const box=(u,h,v,w,b,d,col,kind)=>CK.detail.box(...pos(u,h,v),w,b,d,Math.atan2(-tz,tx),col,kind);
  return {pos,box};
}

function panelDetails(o,rings,cx,cz,g,top,pitched,uOff) {
  const floors=Math.floor((top-g+.25)/3.1);
  if(floors<3) return;
  const estate=ESTATES[districtAt(cx,cz)];
  const accent=estate ? estate[1+(detailSeed(cx,cz)>.65?1:0)] : 0x766359;
  const sign=Math.sign(signedArea(o)), walls=[];
  let run=uOff*12.8;
  for(let i=0;i<o.length;i+=2) {
    const j=(i+2)%o.length, x=o[i],z=o[i+1],dx=o[j]-x,dz=o[j+1]-z,L=Math.hypot(dx,dz);
    if(L>=9) walls.push({x,z,L,tx:dx/L,tz:dz/L,nx:sign*dz/L,nz:-sign*dx/L,run});
    run+=L;
  }
  walls.sort((a,b)=>b.L-a.L);
  // Align balcony stacks to the 3.2 m window bays of the existing UVs.
  for(const [index,w] of walls.slice(0,4).entries()) {
    const {x,z,L,tx,tz,nx,nz,run}=w, {box,pos}=detailFrame(x,g,z,tx,tz,nx,nz);
    const clear=(u,v)=>{const [a,,b]=pos(u,0,v);return !inRings(rings,a,b)&&roadY(a,b)==null;};
    if(index===0 || (index===1 && nearRoad(x+tx*L/2+nx*5,z+tz*L/2+nz*5,12))) {
      for(let u=L/(2*Math.ceil(L/30));u<L;u+=L/Math.ceil(L/30)) {
        if(!clear(u,2))continue;
        const [px,,pz]=pos(u,0,1),h=H(px,pz)-g;
        box(u,h+1.25,.12,2.25,2.6,.32,accent);
        box(u,h+1.12,.31,1.56,2.25,.09,detailInk);
        box(u,h+1.52,.37,1.22,1.05,.05,detailGlass);
        box(u,h+1.13,.42,.055,2.2,.06,detailStone);
        box(u,h+2.6,.87,3.15,.22,1.85,detailStone);
        box(u,h+.03,.87,2.8,.22,1.85,0x878782);
        box(u+.98,h+1.32,.32,.16,.29,.12,0xc5c4ba);
      }
    }
    CK.detail.cell=Math.floor(cx/125)+','+Math.floor(cz/125);
    const first=1.6+Math.ceil((run+.15)/3.2)*3.2-run;
    for(let u=first;u<L-1.6;u+=9.6) {
      if(!clear(u,1.35))continue;
      for(let f=1;f<floors;f++) {
        const h=f*3.1, r=detailSeed(x+tx*u,z+tz*u,f);
        if(h+2.6>top-g || H(x+tx*u,z+tz*u)>g+h-.5)continue;
        box(u,h,.6,3,.16,1.32,detailStone);
        box(u,h+.58,1.19,2.94,1,.11,r<.65?accent:0xbdb9ad);
        for(const side of [-1,1])box(u+side*1.43,h+.58,.6,.09,1,1.2,detailStone);
        if(r<.55) {
          box(u,h+1.98,1.15,2.91,1.83,.08,detailGlass);
          for(const k of [-1.4,-.47,.47,1.4])box(u+k,h+1.98,1.22,.056,1.85,.07,0xd7d8d1);
          box(u,h+2.9,.62,3,.1,1.3,detailStone);
        } else box(u,h+1.13,1.2,3,.065,.13,detailInk);
        if(r>.82 && u+2.3<L) {
          box(u+1.93,h+.53,.24,.8,.54,.42,0xd7d7cc);
          box(u+1.86,h+.53,.46,.39,.39,.04,0x5c6463,'wheel');
        }
      }
    }
    if(!pitched && index===0) {
      const u=L*.35,h=top-g,[px,,pz]=pos(u,0,-1.7);
      if(inRings(rings,px,pz)){
        box(u,h+.4,-1.7,1.4,.8,1.2,0x8a8882);
        box(u,h+1.95,-1.7,.065,3.8,.065,detailInk);
        for(let i=0;i<3;i++)box(u,h+3+i*.32,-1.7,1.6-i*.3,.04,.04,detailInk);
      }
    }
    CK.detail.cell=null;
  }
}

function paintShopWindow(day,light,x,i) {
  for(const g of [day,light]){
    g.save();
    g.translate(x,0);
    g.fillStyle=g===day?'#282d30':'#100f0e';
    g.fillRect(18,96,220,4);
    g.fillRect(186,98,5,138);
    g.fillRect(20,208,104,28);
    g.fillRect(132,208,52,28);
    g.fillRect(196,145,3,33);
    for(let n=0;n<3;n++) {
      const u=42+n*54;
      g.fillRect(u,100,2,14);
      g.beginPath();g.ellipse(u+1,116,11,6,0,Math.PI,2*Math.PI);g.fill();
    }
    // Product displays are dark silhouettes against the interior at dusk.
    for(let n=0;n<8;n++){
      const h=10+Math.floor(ih(i,n,5)*24);
      g.fillStyle=g===day?['#705644','#ae8962','#47574c'][n%3]:'#241b12';
      g.fillRect(23+n*12,208-h,10,h);
    }
    if(g===day) {
      g.fillStyle='rgba(215,237,245,.13)';
      g.beginPath();g.moveTo(18,74);g.lineTo(83,74);g.lineTo(18,196);g.fill();
    }
    g.restore();
  }
}

function shopDetails(x,z,tx,tz,nx,nz,L,y) {
  const u=L/2,px=x+tx*u,pz=z+tz*u;
  if(detailSeed(px,pz,4)>(districtAt(px,pz)==='Centras' ? .75 : .22) || roadY(px+nx*1.4,pz+nz*1.4)!=null)return;
  const {box}=detailFrame(x,y,z,tx,tz,nx,nz),w=Math.min(L-1,5.8);
  const shade=detailSeed(px,pz,2)<.5?0x355d50:0x893f35;
  box(u,2.68,.7,w,.13,1.35,shade);
  for(let i=0;i<13;i++)box(u-w/2+w*(i+.5)/13,2.53,1.34,w/13,.26,.06,i%2?0xe7daba:shade);
}

// A single sign sheet shared by all chunks. Each row has a square icon.
function streetLabels(labels) {
  const material=mat('street-icons',()=>{
    const c=cv(256,768),g=c.getContext('2d');
    for(let i=0;i<3;i++) {
      g.save();g.translate(0,i*256);g.fillStyle='white';g.fillRect(0,0,256,256);
      g.fillStyle='#13529e';g.fillRect(9,9,238,238);
      g.fillStyle='white';
      if(i===0){g.font='bold 209px Arial';g.textAlign='center';g.fillText('P',128,204);}
      if(i===1){
        g.fillRect(34,30,188,182);g.fillStyle='#162433';g.fillRect(53,78,150,71);
        for(let x=62;x<186;x+=33){g.fillStyle='white';g.fillRect(x,88,26,30);}
        for(let x of [83,174]){g.fillStyle='#162433';g.beginPath();g.arc(x,153,15,0,7);g.fill();}
      }
      if(i===2){
        g.beginPath();g.moveTo(128,25);g.lineTo(232,222);g.lineTo(24,222);g.fill();
        g.fillStyle='#161c22';g.beginPath();g.arc(132,94,12,0,7);g.fill();
        g.strokeStyle='#161c22';g.lineWidth=12;
        for(const [a,b,d,e] of [[128,107,119,150],[125,119,96,142],[127,115,157,137],[119,147,94,187],[119,147,155,187]]){
          g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.stroke();
        }
        for(let x=60;x<=180;x+=30)g.fillRect(x,195,21,8);
      }
      g.restore();
    }
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    return new THREE.MeshStandardMaterial({map,roughness:.65,side:THREE.DoubleSide});
  });
  const p=[],uv=[];
  for(const [x,y,z,tx,tz,i] of labels) {
    for(const [a,b] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
      p.push(x+tx*(a-.5)*.7,y+(b-.5)*.7,z+tz*(a-.5)*.7);uv.push(a,1-(i+1-b)/3);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  TGT.add(new THREE.Mesh(geo,material));
}
function streetSign(x,y,z,tx,tz,icon) {
  CK.detail.box(x,y+1.3,z,.065,2.6,.065,0,0x818b8b);
  CK.detail.labels.push([x,y+2.42,z,tx,tz,icon]);
}
function addObstacle(points) {
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[2]);
  const b={x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),
    r:[points.flatMap(p=>[p[0],p[2]])],ck:CK.key};
  for(let i=Math.floor((b.x0-.5)/40);i<=Math.floor((b.x1+.5)/40);i++)
    for(let j=Math.floor((b.z0-.5)/40);j<=Math.floor((b.z1+.5)/40);j++){
      const k=i+','+j;
      if(!colGrid.has(k))colGrid.set(k,[]);
      colGrid.get(k).push(b);CK.col.add(k);
    }
}
function parkedCar(x,y,z,tx,tz,colour) {
  const {box,pos}=detailFrame(x,y,z,tx,tz);
  box(0,.63,0,4.22,.65,1.76,colour);
  box(-.12,1.18,0,2.75,.65,1.62,detailGlass,'cab');
  box(-.21,1.51,0,1.88,.085,1.4,colour);
  box(2.12,.54,0,.06,.24,.89,detailInk);
  for(const s of [-1,1]){
    for(const u of [-1.34,1.34]) {
      box(u,.34,s*.83,.67,.67,.23,0x202124,'wheel');
      box(u,.34,s*.95,.4,.4,.03,0x999e9e,'wheel');
    }
    box(-.24,1.2,s*.79,.105,.6,.07,detailInk);
    box(2.12,.79,s*.61,.06,.15,.41,0xffedbe);
    box(-2.12,.78,s*.61,.06,.19,.44,0xa6231d);
    box(s*2.13,.42,0,.04,.12,.48,0xe6e5db);
  }
  addObstacle([pos(-2.13,0,-.96),pos(2.13,0,-.96),pos(2.13,0,.96),pos(-2.13,0,.96)]);
}
function parkingDetails() {
  let total=0;
  for(const [pg,k] of D.a) {
    if(k!==17 || total>=40)continue;
    const rings=ringsM(pg),r=rings[0];let best=0,edge;
    for(let i=0;i<r.length;i+=2){
      const j=(i+2)%r.length,dx=r[j]-r[i],dz=r[j+1]-r[i+1],len=Math.hypot(dx,dz);
      if(len>best){best=len;edge=[r[i],r[i+1],dx/len,dz/len];}
    }
    if(best<6)continue;
    const [ax,az,tx,tz]=edge,s=Math.sign(signedArea(r)),nx=-tz*s,nz=tx*s;
    let signed=false;
    for(let u=1.6;u<best-1.2 && total<40;u+=2.85){
      const x=ax+tx*u+nx*2.9,z=az+tz*u+nz*2.9;
      if(!inChunk(x,z)||detailSeed(x,z,3)<.24||vytMouth(x,z)||basSite(x,z)||(typeof vRoadSkip==="function"&&vRoadSkip(x,z))||water(x,z)>.05)continue;
      const y=H(x,z),{pos}=detailFrame(x,y,z,nx,nz,tx,tz);
      if(![-2.35,0,2.35].every(a=>[-1.1,0,1.1].every(b=>{
        const [px,,pz]=pos(a,0,b);
        return inRings(rings,px,pz)&&!blocked(px,pz,.2)&&roadY(px,pz)==null&&Math.abs(H(px,pz)-y)<.2;
      })))continue;
      const d=detailSeed(x,z,9)<.5?-1:1;
      const colours=[0x90352e,0x273b4d,0xc0c1bf,0xedece5,0x36393a,0x46534a,0x50687c];
      parkedCar(x,y+.04,z,d*nx,d*nz,colours[Math.floor(detailSeed(x,z,7)*colours.length)]);total++;
      if(!signed) {
        const [px,,pz]=pos(-2.32,0,-1.08);
        streetSign(px,H(px,pz),pz,tx,tz,0);signed=true;
      }
    }
  }
}

const overheadStreets=new Set(['Savanorių pr.','K. Baršausko g.','V. Krėvės pr.','Kovo 11-osios g.','Pramonės pr.']);
function trolleySpan(ax,az,bx,bz,w) {
  const len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len/32);
  if(!n)return;
  const tx=(bx-ax)/len,tz=(bz-az)/len, b=CK.detail;
  const at=(t,v,h)=>{
    const x=ax+t*(bx-ax),z=az+t*(bz-az);
    return [x-tz*v,roadCentreY(x,z)+h,z+tx*v];
  };
  for(let i=0;i<n;i++){
    const t=i/n,t1=(i+1)/n;
    for(const side of [-1,1])for(const offset of [-.29,.29]){
      const v=side*w*.24+offset;
      b.beam(at(t,v,5.96),at(t1,v,5.96),.032,detailInk);
    }
    if(len/n<12 && i===0)continue;
    const v=w/2+1.15;
    for(const side of [-1,1]){
      const top=at(t,v*side,6.65),[x,,z]=top;
      if(roadY(x,z)==null&&!blocked(x,z,.3))b.beam([x,H(x,z),z],top,.16,0x555f60);
    }
    b.beam(at(t,-v,6.55),at(t,v,6.55),.042,detailInk);
    for(const side of [-1,1])b.beam(at(t,side*w*.24,6.55),at(t,side*w*.24,5.96),.04,detailInk);
  }
}
function busShelter(x,z,tx,tz,w) {
  const px=x-tz*(w/2+1.8),pz=z+tx*(w/2+1.8),y=roadCentreY(x,z)+.12;
  const {pos,box}=detailFrame(px,y,pz,tx,tz);
  for(const a of [-2.7,0,2.7])for(const b of [-.85,.85]){
    const [cx,,cz]=pos(a,0,b);
    if(blocked(cx,cz,.4)||roadY(cx,cz)!=null||water(cx,cz)>.1||Math.abs(H(cx,cz)-y)>.6)return false;
  }
  box(0,-.07,0,5.5,.18,1.85,detailStone);
  box(0,2.62,0,4.85,.17,1.9,detailInk);
  box(0,2.63,-.96,4.85,.11,.04,0xc54335);
  for(const u of [-2.22,0,2.22])box(u,1.3,.73,.11,2.6,.12,detailInk);
  box(0,1.26,.78,4.4,1.98,.05,0x66838a);
  box(1.48,1.47,.72,1.14,1.62,.06,0xebe4ce);
  for(let i=0;i<7;i++)box(1.48,2.12-i*.18,.68,.89,.05,.04,i===0?0xab3728:0x516875);
  for(const u of [-1.63,.32])box(u,.25,.24,.11,.5,.5,detailInk);
  for(let i=0;i<3;i++)box(-.65,.53,.06+i*.18,2.54,.1,.15,0x995f35);
  box(-.65,.92,.55,2.54,.33,.1,0xa46e43);
  box(-2.65,.47,0,.52,.94,.52,detailInk);
  box(-2.65,.96,0,.56,.08,.56,0x818e88);
  streetSign(...pos(2.52,0,-.66),-tz,tx,1);
  addObstacle([pos(-2.3,0,.86),pos(2.3,0,.86),pos(2.3,0,.57),pos(-2.3,0,.57)]);
  addObstacle([pos(-1.95,0,.6),pos(.65,0,.6),pos(.65,0,-.09),pos(-1.95,0,-.09)]);
  return true;
}

// Infer zebra crossings at shared pedestrian/road vertices only. The pack
// format has no crossing, shelter or contact line tags.
function streetDetails() {
  // Two rows along the parish parking lane, leaving a clear centre.
  if(G.z0 < -500 && G.z1 > -1000 && G.x0 < 2500 && G.x1 > 1500) {
    for (const u of [-24.6,-15.3]) for(let v=8;v<58;v+=5.5) {
      const [x,z]=basWorld(u,v);
      if(!inChunk(x,z)||detailSeed(x,z,17)<.31||(u>-20&&Math.abs(v-49.35)<5))continue; // keep the side entrance stair clear
      parkedCar(x,BAS.base+.18,z,basS,basC,[0x48515b,0xd4d3ce,0x873a33,0x262b31][Math.floor(detailSeed(x,z,19)*4)]);
    }
  }
  const paths=new Set(),crossings=[],stops=[];
  for(const [l,,k,,bridge] of D.r)if(!bridge&&(k===4||k===6))
    for(let i=0;i<l.length;i+=2)paths.add(l[i]+','+l[i+1]);
  for(const [l,width,k,name,bridge] of D.r){
    if(bridge||k>1||!name||width>115||vytApproachSkip(l))continue;
    const w=width/10,wired=overheadStreets.has(name);
    for(let i=0;i<l.length;i+=2){
      const x=l[i]/10,z=l[i+1]/10,j=i+2<l.length?i+2:i-2;
      if(j<0)continue;
      const bx=l[j]/10,bz=l[j+1]/10,len=Math.hypot(bx-x,bz-z);
      if(len<.2)continue;
      const tx=(bx-x)/len,tz=(bz-z)/len,mx=(x+bx)/2,mz=(z+bz)/2;
      if(j>i&&inChunk(mx,mz)&&!vytMouth(mx,mz)){
        if(wired)trolleySpan(x,z,bx,bz,w);
        if(k===0 && len>=34 && w>=8 && stops.length<3 && detailSeed(mx,mz,6)<.36 &&
          stops.every(([a,b])=>Math.hypot(mx-a,mz-b)>210)){
          const d=detailSeed(mx,mz,5)>.5?1:-1;
          if(busShelter(mx,mz,tx*d,tz*d,w))stops.push([mx,mz]);
        }
      }
      if(!inChunk(x,z)||!paths.has(l[i]+','+l[i+1])||vytMouth(x,z)||
        (x>60&&x<110&&z>450&&z<535)||crossings.some(([a,b])=>Math.hypot(x-a,z-b)<14))continue;
      const y=roadCentreY(x,z),{pos,box}=detailFrame(x,y,z,tx,tz);
      if([-1,1].some(s=>{
        const [px,,pz]=pos(0,0,s*(w/2+1));
        return blocked(px,pz,.45)||roadY(px,pz)!=null||Math.abs(H(px,pz)-y)>.6;
      }))continue;
      const count=Math.floor(w);
      for(let n=0;n<count;n++){
        const v=n-(count-1)/2;
        // Short pieces follow uphill streets.
        for(let q=-1;q<=1;q++){
          const [a,,b]=pos(q,0,0);
          box(q,roadCentreY(a,b)-y+.195,v,1.01,.015,.48,0xecebe0,'paint');
        }
      }
      for(const s of [-1,1])streetSign(...pos(-s*1.9,0,s*(w/2+1)),tz*s,-tx*s,2);
      crossings.push([x,z]);
    }
  }
  parkingDetails();
}
