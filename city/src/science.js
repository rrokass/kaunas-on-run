// Mokslo sala. Local X (u) runs southeast from the centre of the NW end, local Z (v) southwest; v = -19.4 is the long glass front.
// Two walkable levels: the exhibition hall (0) and the roof plaza, joined by two round amphitheatres, the outside stair and the lawn bank.
const MS={x:1171.6,z:403.45,a:-.581,group:null,lit:[]};
function msNight(n){if(MS.soffit)MS.soffit.emissiveIntensity=.62+.75*n;for(const m of MS.lit)m.emissiveIntensity=(m.userData.lit||1)*(.55+.75*n);for(const [m,q,d=0] of MT.night)m.emissiveIntensity=d+q*n;}
const msC=Math.cos(MS.a),msS=Math.sin(MS.a);
const msWorld=(u,v)=>[MS.x+msC*u+msS*v,MS.z-msS*u+msC*v];
function msLocal(x,z){
  const dx=x-MS.x,dz=z-MS.z;
  return [dx*msC-dz*msS,dx*msS+dz*msC];
}
const MS_TOP=7.55,MS_SLAB=1.01;
const msEdge=u=>19.4-clamp((u-198)/84,0,1)*38.8;
// the roof is level as far as the round skylight and then bends down to the ground at the tip
const msHeight=u=>{const t=clamp((u-164)/118,0,1),a=.35,m=1/(1-a/2);return MS_TOP*(1-(t<a?m*t*t/(2*a):m*(t-a/2)));};
const msCourts=[{c:86,r:13.8,n:42,s:-.24,fl:[[-4.3,-1.5],[1.5,4.3]]},{c:37,r:7.2,n:39,s:-.55,fl:[[-1.5,1.5]]}];
const MS_DOORS=[24.4,60.4,116.4,176.4],MS_NE=-17.35,MS_NW=5.6,MS_SW=17.35;
const msRamp=u=>clamp((u-63)/19,0,1),msEase=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const MS_WALL=[[62,MS_SW],[62,15.2],[101.2,15.2],[101.2,7],[206,7],[238,-7.5],[254,MS_NE]]; // white wall between the hall and the service rooms under the bank
function msSite(x,z,extra=0){
  if(x<1120||x>1470||z<340||z>610)return false;
  const [u,v]=msLocal(x,z);
  return u>=-extra&&u<=282+extra&&v>=-19.4-extra&&v<=msEdge(u)+extra;
}
const msPaved=(u,v)=>u>-46&&u<=0&&Math.abs(v)<23.4||u>-1&&u<268&&v>=-23.4&&v<-19.3||u>=0&&u<63&&v>19.3&&v<21.4;
// the lawn that climbs from the southwest to the roof edge
function msBank(u,v){
  const e=msEdge(u),top=Math.max(0,msHeight(u)*msRamp(u)-.25);
  return top*(v<e?(v>e-1.9?1:0):1-msEase((v-e-2)/20));
}
function msGrade(x,z,h){
  if(x<1080||x>1500||z<300||z>660)return h;
  const [u,v]=msLocal(x,z); if(u<-62||u>300||v<-40||v>64)return h;
  const far=msEdge(u)+4+19*msEase((u-50)/30)*msEase((290-u)/60),d=Math.max(-24.5-v,-47-u,u-284,v-far,0);
  return h+(MS.base+msBank(u,v)-h)*(1-msEase(d/14));
}
function msStep(q,du,v){ // height of the amphitheatre: seats three risers high, with flights of ordinary steps between them
  let k=Math.ceil((v/q.r-q.s)*q.n/(.93-q.s));
  if(!q.fl.some(f=>du>f[0]&&du<f[1]))k=Math.ceil(k/3)*3;
  return MS_TOP*clamp(k,0,q.n)/q.n;
}
function msFloor(x,z){
  const [u,v]=msLocal(x,z),b=MS.base+.23,h=msHeight(u);
  for(const q of msCourts)if(Math.hypot(u-q.c,v)<q.r){const s=msStep(q,u-q.c,v);return s>player.feet-b+.7?b:b+s;}
  return player.feet<b+h-.95?b:b+h;
}
function msOuter(x,z){ // paving and the outside stair, -1e9 elsewhere
  if(x<1080||x>1500||z<300||z>660)return -1e9;
  const [u,v]=msLocal(x,z),e=msEdge(u);
  if(v>e&&v<e+2.05&&u>62.6&&u<82.5)return MS.base+.23+MS_TOP*Math.ceil(msRamp(u)*42)/42;
  return msPaved(u,v)?MS.base+.23:-1e9;
}
let msLines;
function msBlocked(x,z,r){
  if(!msSite(x,z,r+1))return false;
  if(r!==.32)return true;
  const [u,v]=msLocal(x,z),h=msHeight(u),y=player.feet-MS.base-.23,inside=msSite(x,z),low=y<h-.95;
  if(!low){ // on the roof: railings, the skylight and the round openings
    if(!inside||h<.6)return false;
    if(v<-19&&h>.6||u<.45&&y>2||v>msEdge(u)-.4&&u<82)return true;
    if(Math.hypot(u-149,v)<12.6+r)return true;
    for(const q of msCourts){const d=Math.hypot(u-q.c,v);if(Math.abs(d-q.r)<r+.1&&v<.87*q.r)return true;}
    return false;
  }
  if(inside&&h<3.4)return true;
  if(!msLines){
    msLines=[];const wall=(a,b,c,d,doors=[])=>{ // axis-parallel glass with door openings
      const L=Math.hypot(c-a,d-b),at=t=>[a+(c-a)*t/L,b+(d-b)*t/L];let s=0;
      for(const p of doors){msLines.push([...at(s),...at(p-1.15)]);s=p+1.15;}
      msLines.push([...at(s),c,d]);
    };
    wall(MS_NW,MS_NE,264,MS_NE,MS_DOORS.map(p=>p-MS_NW)); wall(MS_NW,MS_NE,MS_NW,MS_SW,[-MS_NE]); wall(MS_NW,MS_SW,62,MS_SW,[30]);
    wall(62,19.4,81,19.4); for(let i=1;i<MS_WALL.length;i++)wall(...MS_WALL[i-1],...MS_WALL[i]);
    for(const [a,b,c,d] of [[9,9.4,24,9.4],[52.2,-2.6,59.8,-2.6]])wall(a,b,c,d); // counters
  }
  for(const q of msCourts){
    const d=Math.hypot(u-q.c,v);
    const s=msStep(q,u-q.c,v);if(d<q.r&&s>y+.7&&s<4.4)return true;
    if(Math.abs(d-q.r)<r+.08&&!(v<0&&Math.abs(u-q.c)<1.15)&&!(y<1&&msStep(q,9,v)>=4.4))return true;
  }
  for(const [a,b,c,d] of msLines){
    const X=c-a,Z=d-b,t=clamp(((u-a)*X+(v-b)*Z)/(X*X+Z*Z||1),0,1);
    if(Math.hypot(u-a-X*t,v-b-Z*t)<r+.1)return true;
  }
  for(const [a,b,R] of MS_SHOW)if(Math.hypot(u-a,v-b)<R+r)return true;
  return false;
}
// the island around the museum is mown lawn with single trees
function msClear(x,z){
  if(x<1080||x>1500||z<290||z>680)return false;
  const [u,v]=msLocal(x,z),e=msEdge(u);
  if(u<-50||u>300||v<-64||v>e+46)return false;
  return u<4&&Math.abs(v)<27||v>-33&&v<e+26||ih(Math.round(x),Math.round(z),613)>.2;
}
const msRoadSkip=(x,z)=>{if(x<1080||x>1500||z<290||z>680)return false;const [u,v]=msLocal(x,z);return msSite(x,z,5)||msPaved(u,v);};
function msLawnCut(g){
  if(G.x0>1500||G.x1<1080||G.z0>680||G.z1<290)return;
  g.fillStyle='#000';
  for(const L of [[[0,-19.4],[282,-19.4],[198,19.4],[0,19.4]],[[-46,-23.4],[270,-23.4],[270,-19],[0,-19],[0,23.4],[-46,23.4]],[[-1,19],[63,19],[83,19],[83,21.6],[-1,21.6]]]){
    g.beginPath();for(const [u,v] of L)g.lineTo(...msWorld(u,v));g.closePath();g.fill();
  }
}
function visitScience(target){
  const air=target==='science-air',hall=target==='science-hall';
  if(flying!==air)toggleFly();
  const [u,v,U,V]=air?[-26,-104,110,0]:hall?[106,-14.6,150,-3]:[70,17.6,92,-7];
  player.feet=MS.base+(hall?.23:9);
  travel(...msWorld(u,v));
  player.feet=MS.base+(air?62:hall?.23:7.78);
  player.pitch=air?-.38:hall?.02:-.03;
  const [x,z]=msWorld(u,v),[X,Z]=msWorld(U,V);player.yaw=Math.atan2(x-X,z-Z);
  player.ground=!air;
}
function placeScience(){
  if(MS.x<G.x0||MS.x>=G.x1||MS.z<G.z0||MS.z>=G.z1)return;
  if(!MS.group)MS.group=buildScience();
  TGT.add(MS.group);
}
// Clear glass for both renderers: see-through when looked at squarely, a mirror of the sky at a glancing angle.
function clearGlass(color=0xdcefee,clear=.12,glance=.86){
  const o={color,roughness:.035,metalness:.92,transparent:true,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.15};
  if(WEBGPU){
    const T=TX,m=new T.MeshStandardNodeMaterial(o),f=T.pow(T.float(1).sub(T.abs(T.dot(T.normalView,T.positionViewDirection))),4);
    m.opacityNode=T.mix(clear,glance,f);m.customProgramCacheKey=()=>'cglass'+clear+'_'+glance;m.forceSinglePass=true;return m;
  }
  const m=new THREE.MeshStandardMaterial(o);m.forceSinglePass=true;
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
    `diffuseColor.a=mix(${clear.toFixed(3)},${glance.toFixed(3)},pow(1.-abs(dot(normalize(vViewPosition),normal)),4.));\n#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'cglass'+clear+'_'+glance;return m;
}
function buildScience(){
  const grp=new THREE.Group(),bins=new Map(),rand=rng(182),pi=Math.PI,tau=2*pi;
  grp.name='Mokslo sala';grp.position.set(MS.x,MS.base+.23,MS.z);grp.rotation.y=MS.a;
  const mat=(color,roughness=.8,metalness=0,props={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...props});
  const T2=(draw,size=6,ppm=128,k=1.3)=>setTex(paintSet(size,size,ppm,draw,k));
  const concrete=T2((g,F)=>{
    const r=rng(822);
    lmRect(g,F,['#f3f1ec',142,212],0,0,6,6);
    for(let i=0;i<70;i++){const x=r()*6,y=r()*6,R=.25+r()*.9;g.save();g.globalAlpha=.05+.05*r();g.fillStyle=F([r()<.5?'#cfcbc1':'#ffffff',142,190+r()*50]);for(const a of [-6,0,6])for(const b of [-6,0,6]){g.beginPath();g.ellipse(x+a,y+b,R,R*(.3+.5*r()),r()*3,0,7);g.fill();}g.restore();}
    for(let i=0;i<15000;i++){const d=.005+.024*r();lmRect(g,F,[r()<.32?'#d9d5cc':'#efece5',134+16*r(),185+60*r()],6*r(),6*r(),d,d);}
    for(const i of [0,3]){lmRect(g,F,['#b9b6ae',80,225],i,0,.011,6);lmRect(g,F,['#b9b6ae',80,225],0,i,6,.011);}
  });
  const panel=T2((g,F)=>{ // fibre-concrete facing in 3 m sheets
    const r=rng(77);lmRect(g,F,['#f6f5f1',150,150],0,0,6,6);
    for(let i=0;i<5000;i++){const d=.005+.02*r();lmRect(g,F,[r()<.4?'#e6e3dc':'#f9f8f5',146+8*r(),140+40*r()],6*r(),6*r(),d,d);}
    for(const i of [0,3])lmRect(g,F,['#8f8e8a',50,200],i,0,.018,6);
  });
  const wool=T2((g,F)=>{ // wood-wool acoustic panels
    const r=rng(9);lmRect(g,F,['#a5a29b',120,235],0,0,6,6);
    for(let i=0;i<46000;i++){const x=r()*6,y=r()*6,a=r()*3.2,L=.015+.035*r(),v=r();g.strokeStyle=F([v<.3?'#5e5b55':v<.55?'#85827b':v<.8?'#c2bfb8':'#dedbd4',70+130*v,235]);g.lineWidth=.006+.006*r();g.beginPath();g.moveTo(x,y);g.lineTo(x+L*Math.cos(a),y+L*Math.sin(a));g.stroke();}
    for(let i=0;i<5;i++)lmRect(g,F,['#57544e',40,235],0,i*1.2,6,.012);for(const i of [0,3])lmRect(g,F,['#57544e',40,235],i,0,.012,6);
  },6,170,1.5);
  const paving=mat(0xf1eee7,1,0,{map:concrete.map,normalMap:concrete.normal,roughnessMap:concrete.rough,side:THREE.DoubleSide});
  const white=mat(0xf4f3ef,1,.02,{map:panel.map,normalMap:panel.normal,roughnessMap:panel.rough,side:THREE.DoubleSide});
  const plain=mat(0xefeeea,.62,.02,{side:THREE.DoubleSide}),steel=mat(0x9aa1a3,.3,.8),frame=mat(0x14191b,.42,.5);
  const glass=clearGlass(0xd5ebe9,.13,.88),railGlass=clearGlass(0xe2f0ee,.10,.7),skyGlass=clearGlass(0xeaf3f4,.42,.92);
  const inside=(color,rough,metal,night,props={})=>{const m=mat(color,rough,metal,{emissive:night,...props});if(m.map&&metal<.5)m.emissiveMap=m.map;m.emissiveIntensity=(m.userData.lit||1)*(.55+night0*.75);MS.lit.push(m);return m;},night0=typeof night==='number'?night:0;
  const floor=inside(0xd9c9b2,.17,.02,0x9a8d79),ceiling=inside(0xe9e6e2,.95,0,0xf6f1ea,{map:wool.map,normalMap:wool.normal,side:THREE.DoubleSide,userData:{lit:2.7}});
  const inW=inside(0xe0d3c0,.55,0,0x8f8474,{side:THREE.DoubleSide}),hall=inside(0xece2d2,.7,0,0xaaa294,{map:panel.map,userData:{lit:1.25},side:THREE.DoubleSide}),warm=inside(0xe8d3b0,.6,0,0xa0713a,{side:THREE.DoubleSide});
  const paint=inside(0xffffff,.42,.05,0x2c2417,{vertexColors:true,side:THREE.DoubleSide});
  const glow=mat(0xfff0cf,.3,0,{emissive:0xffc268}),strip=mat(0xffffff,.4,0,{emissive:0xfff1d6});
  for(const m of [glow,strip]){m.emissiveIntensity=.05+2.5*night0;(window.__glow=window.__glow||[]).push(m);}
  const add=(m,g)=>{if(!bins.has(m))bins.set(m,[]);bins.get(m).push(g.index?g.toNonIndexed():g);};
  const box=(m,x,y,z,w,h,d,a=0)=>add(m,new THREE.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z));
  const cyl=(m,x,y,z,r,h,n=20,r2=r)=>add(m,new THREE.CylinderGeometry(r2,r,h,n).translate(x,y,z));
  const col=new THREE.Color();
  function pt(color,g){ // one coloured part of an exhibit
    g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3);
    for(let i=0;i<n;i++){if(typeof color==='function'){const p=g.attributes.position;col.set(color(p.getX(i),p.getY(i),p.getZ(i)));}else col.set(color);col.toArray(a,i*3);}
    g.setAttribute('color',new THREE.Float32BufferAttribute(a,3));add(paint,g);
  }
  const pBox=(c,x,y,z,w,h,d,a=0)=>pt(c,new THREE.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z)),pCyl=(c,x,y,z,r,h,n=20,r2=r)=>pt(c,new THREE.CylinderGeometry(r2,r,h,n).translate(x,y,z)),pBall=(c,x,y,z,r,n=20)=>pt(c,new THREE.SphereGeometry(r,n,Math.ceil(n*.7)).translate(x,y,z));
  const along=(a,b,r,n)=>{const s=new THREE.Vector3(...a),e=new THREE.Vector3(...b),d=e.clone().sub(s),m=s.lerp(e,.5);return new THREE.CylinderGeometry(r,r,d.length(),n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())).translate(m.x,m.y,m.z);};
  const rod=(m,a,b,r=.028,n=7)=>add(m,along(a,b,r,n)),pRod=(c,a,b,r=.04,n=8)=>pt(c,along(a,b,r,n));
  // Opaque sheets get a face on each side: the ambient-occlusion pass of the WebGL renderer draws front faces only.
  function quad(m,a,b,c,d,s=6){
    if(m.side===THREE.DoubleSide&&!m.transparent)face(m,d,c,b,a,s);face(m,a,b,c,d,s);
  }
  function face(m,a,b,c,d,s){
    const g=new THREE.BufferGeometry(),pts=[a,b,c,a,c,d],flat=Math.abs(a[1]-c[1])+Math.abs(b[1]-d[1])<Math.hypot(a[0]-c[0],a[2]-c[2])*.35;
    g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
    const run=([x,y,z])=>Math.abs(b[0]-a[0])+Math.abs(d[0]-a[0])>Math.abs(b[2]-a[2])+Math.abs(d[2]-a[2])?x:z;
    g.setAttribute('uv',new THREE.Float32BufferAttribute(pts.flatMap(p=>flat?[p[0]/s,p[2]/s]:[run(p)/s,p[1]/s]),2));
    g.computeVertexNormals();add(m,g);
  }
  function slab(m,outline,y,h,holes=[]){ // polygonal plate with round openings
    const sh=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
    for(const [x,r] of holes){const p=new THREE.Path();p.absarc(x,0,r,0,tau,true);sh.holes.push(p);}
    const g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:72}).rotateX(-pi/2).translate(0,y-h,0),{position:p,uv,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++)Math.abs(n.getY(i))>.5?uv.setXY(i,p.getX(i)/6,p.getZ(i)/6):uv.setXY(i,(Math.abs(n.getX(i))>.7?p.getZ(i):p.getX(i))/6,p.getY(i)/6);
    add(m,g);
  }
  const holes=msCourts.map(q=>[q.c,q.r]).concat([[149,12.1]]),TOP=MS_TOP,CEIL=TOP-MS_SLAB;
  // ---- ground slab, plaza with round planting holes, roof plate and its sloping end ----
  slab(paving,[[-46,-23.4],[268,-23.4],[268,-19.4],[-.01,-19.4],[-.01,23.4],[-46,23.4]],0,.6);
  slab(paving,[[0,-19.4],[262,-19.4],[205,8],[205,15],[62,15],[62,21.4],[0,21.4]],-.012,.5);
  slab(paving,[[0,-19.4],[164,-19.4],[164,19.4],[0,19.4]],TOP,.05,holes);
  slab(white,[[-.02,-19.42],[164,-19.42],[164,19.42],[-.02,19.42]],TOP-.05,MS_SLAB-.05,holes);
  const N=30,us=[...Array(N+1)].map((_,i)=>164+118*i/N);us.push(198);us.sort((a,b)=>a-b);
  for(let i=0;i<us.length-1;i++){
    const a=us[i],b=us[i+1];if(b-a<.01)continue;
    const h=msHeight(a),H=msHeight(b),t=y=>Math.max(y-MS_SLAB,-.3),e=msEdge(a),E=msEdge(b);
    quad(paving,[a,h,-19.4],[a,h,e],[b,H,E],[b,H,-19.4]);
    quad(white,[a,h,-19.42],[b,H,-19.42],[b,t(H),-19.42],[a,t(h),-19.42]);
    quad(white,[b,H,E+.02],[a,h,e+.02],[a,t(h),e+.02],[b,t(H),E+.02]);
    if(H>2.2)quad(ceiling,[a,t(h),-19.4],[b,t(H),-19.4],[b,t(H),E],[a,t(h),e]);
  }
  slab(ceiling,[[MS_NW,MS_NE],[164,MS_NE],[164,16],[62,16],[62,MS_SW],[MS_NW,MS_SW]],CEIL-.005,.01,holes);
  slab(floor,[[MS_NW,MS_NE],[252,MS_NE],[238,-7.5],[206,7],[101.2,7],[101.2,15.2],[62,15.2],[62,MS_SW],[MS_NW,MS_SW]],.012,.02);
  // ---- white and timber walls behind the hall ----
  for(let i=1;i<MS_WALL.length;i++){
    const [a,b]=MS_WALL[i-1],[c,d]=MS_WALL[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/4));
    for(let j=0;j<n;j++){const p=t=>[a+(c-a)*t/n,b+(d-b)*t/n],[x,z]=p(j),[X,Z]=p(j+1),h=msHeight(x)-MS_SLAB,H=msHeight(X)-MS_SLAB;
      quad(hall,[x,0,z],[X,0,Z],[X,Math.max(.05,H),Z],[x,Math.max(.05,h),z]);
      if(h>2.5)rod(strip,[x-(d-b)/L*.12,h-.1,z-(c-a)/L*.12],[X-(d-b)/L*.12,H-.1,Z-(c-a)/L*.12],.03,4);}
  }
  slab(white,[[62,17.3],[82,17.3],[82,19.42],[62,19.42]],CEIL,CEIL); // the stair climbs along this wall
  // ---- glass fronts: slim black posts every 1.5 m, two transoms, glazed doors ----
  function curtain(a,b,c,d,step,doors=[]){
    const L=Math.hypot(c-a,d-b),n=Math.round(L/step),X=(c-a)/L,Z=(d-b)/L,yaw=-Math.atan2(Z,X);
    const at=t=>[a+X*t,b+Z*t],h=t=>Math.max(.06,msHeight(a+X*t)-MS_SLAB);
    for(let i=0;i<n;i++){
      const s=L*i/n,e=L*(i+1)/n,[x,z]=at(s),[x1,z1]=at(e),h0=h(s),h1=h(e),mid=(s+e)/2;
      quad(glass,[x,0,z],[x1,0,z1],[x1,h1,z1],[x,h0,z]);
      const door=doors.find(p=>Math.abs(p-s)<1.02); // no post in the middle of a door
      if(!door)box(frame,x,h0/2,z,.062,h0,.17,yaw);
      else box(frame,x,(h0+2.55)/2,z,.062,h0-2.55,.17,yaw);
      for(const y of [2.55,4.7])if(Math.min(h0,h1)>y+.25)box(frame,(x+x1)/2,y,(z+z1)/2,L/n,.05,.12,yaw);
      if(Math.min(h0,h1)>.4){box(frame,(x+x1)/2,.045,(z+z1)/2,L/n,.09,.12,yaw);}
      if(Math.abs(Z)<.5&&h0>2.2&&i%2===0)cyl(glow,x+X*L/n/2,.003,z+(z<0?-.75:.75),.1,.014,14);
    }
    for(const p of doors){
      const [x,z]=at(p);
      for(const o of [-1.12,-.03,.03,1.12])box(frame,x+X*o,1.26,z+Z*o,.06,2.5,.1,yaw);
      box(frame,x,2.5,z,2.3,.1,.16,yaw);
      for(const s of [-1,1])for(const o of [-.09,.09])box(steel,x+X*s*.16-Z*o,1.15,z+Z*s*.16+X*o,.03,.9,.03,yaw);
      box(paving,x,.016,z,2.3,.03,1.5,yaw);
    }
  }
  curtain(MS_NW,MS_NE,264,MS_NE,1.5,MS_DOORS.map(p=>p-MS_NW)); curtain(MS_NW,MS_NE,MS_NW,MS_SW,1.51,[-MS_NE]); curtain(MS_NW,MS_SW,62,MS_SW,1.5,[30]);
  // ---- columns, ceiling joints, black light rails with spots, light strips ----
  for(let i=11;i<246;i+=7.8){
    const h=msHeight(i)-MS_SLAB;if(h<1)continue;
    for(const v of [-15.2,-.6,14.2]){
      if(msCourts.some(q=>Math.hypot(i-q.c,v)<q.r+.8)||v>7&&i>100||v>msEdge(i)-12&&i>205)continue;
      cyl(inW,i,h/2,v,.21,h,24);cyl(steel,i,.03,v,.25,.05,24);
    }
  }
  for(const v of [-14.4,-10.6,-6.8,-3,.8,4.6,8.4,12.2])for(let i=8;i<236;i+=1.15){ // rows of white spotlights on slim tracks
    const h=msHeight(i)-MS_SLAB;if(h<2.6||v>5&&i>60||msCourts.some(q=>Math.hypot(i-q.c,v)<q.r+.7)||Math.hypot(i-149,v)<12.9||v>msEdge(i)-13&&i>205)continue;
    box(steel,i+.57,h-.012,v,1.15,.016,.03);const j=Math.round(i/1.15);
    if(j%4===3)continue;cyl(inW,i,h-.15,v,.042,.2,8);cyl(glow,i,h-.253,v,.03,.006,8);
    if(j%9===0)cyl(inW,i,h-.012,v+1.9,.28,.02,28);
  }
  // ---- hall furniture ----
  const chair=(c,x,z,a)=>{const s=Math.sin(a),k=Math.cos(a);pBox(c,x,.45,z,.42,.05,.42,a);pBox(c,x-.2*s,.72,z-.2*k,.42,.5,.04,a);for(const p of [-1,1])for(const q of [-1,1])pBox('#2b2b2b',x+k*p*.18+s*q*.18,.22,z-s*p*.18+k*q*.18,.03,.44,.03,a);};
  for(let i=0;i<9;i++){const x=10+(i%3)*5.6+(i%2)*.7,z=-13.4+Math.floor(i/3)*4.6;if(Math.hypot(x-37,z)<9)continue;pCyl('#f2f1ed',x,.73,z,.42,.035,24);pCyl('#3a3a3a',x,.36,z,.04,.72,8);pCyl('#3a3a3a',x,.015,z,.25,.03,16);for(let k=0;k<3;k++){const a=k*2.09+i;chair(['#e9b43c','#f0efec','#3f8f8a'][(i+k)%3],x-Math.sin(a)*.72,z-Math.cos(a)*.72,a);}}
  pBox('#e9e7e1',16.5,.55,9.4,15,1.1,.7);pBox('#c39a69',16.5,1.12,9.4,15.1,.05,.85);pBox('#2d3235',16.5,1.7,11.8,14,2.2,.4);for(let i=0;i<24;i++)pBox(['#d8573a','#f1c64a','#4d9a78','#e7e4dc'][i%4],10+i*.56,1.5+(i%3)*.5,11.55,.24,.3,.16);
  pBox('#f2f1ed',56,.55,-2.6,7.6,1.1,1);pBox('#1f8f96',56,.55,-3.13,7.6,.18,.02);for(const o of [-2.4,0,2.4]){pBox('#1a1d20',56+o,1.35,-2.7,.55,.36,.03);pBox('#1a1d20',56+o,1.15,-2.7,.05,.1,.05);}
  for(const [x,z,L] of [[64,-14.6,3.4],[127,-15.6,3],[168,-15.6,3],[196,-15.6,3]]){pBox('#c39a69',x,.42,z,L,.09,.5);for(const s of [-1,1])pBox('#e9e7e1',x+s*L*.4,.19,z,.12,.38,.46);}
  // ---- railings: frameless glass with a steel handrail ----
  function rail(a,b,m=railGlass,h=1.08){
    const up=([x,y,z],k=h)=>[x,y+k,z];
    quad(m,up(a,.06),up(b,.06),up(b),up(a));rod(steel,up(a),up(b),.021,6);box(steel,a[0],a[1]+.06,a[2],.11,.12,.09);
  }
  for(let i=0;i<256;i+=1.6){const p=x=>[x+.12,msHeight(x+.12),-19.16];if(msHeight(i)>.7)rail(p(i),p(i+1.6));}
  for(let i=0;i<80;i+=1.6)rail([i+.12,TOP,19.16],[i+1.72,TOP,19.16]);
  for(let i=-19.16;i<19;i+=1.597)rail([.12,TOP,i],[.12,TOP,i+1.597]);
  msExhibits({add,box,cyl,rod,quad,slab,pt,pBox,pCyl,pBall,pRod,along,rail,steel,frame,plain:inW,glow,strip,hall,rand,inside,mat,glass,CEIL});
  // ---- amphitheatres ----
  for(const q of msCourts){
    const {c:x,r,n,s:s0,fl}=q,span=.93-s0,going=r*span/n,rise=TOP/n,main=x===86,seg=main?84:60;
    const pt2=(i,y,R=r)=>{const a=i*tau/seg;return [x+R*Math.sin(a),y,-R*Math.cos(a)];}; // i = 0 looks northeast, at the doors
    for(let i=0;i<seg;i++){
      const a=pt2(i,0),b=pt2(i+1,0),am=(i+.5)*tau/seg,vm=-r*Math.cos(am),low=Math.min(TOP,msStep({...q,fl:[]},0,Math.max(a[2],b[2])+.02)),isDoor=vm<0&&Math.abs(r*Math.sin(am))<1.1;
      if(CEIL-low>.35){
        quad(glass,[a[0],low,a[2]],[b[0],low,b[2]],[b[0],CEIL,b[2]],[a[0],CEIL,a[2]]);
        if(!(isDoor&&Math.abs(a[0]-x)<.9))box(frame,a[0],(low+CEIL)/2,a[2],.055,CEIL-low,.055);
        if(CEIL-low>3)rod(frame,pt2(i,2.6),pt2(i+1,2.6),.022,5);
      }
      if(low>0){const lo=z=>Math.max(0,TOP*(z/r-s0)/span-2.3);quad(warm,[a[0],lo(a[2]),a[2]],[b[0],lo(b[2]),b[2]],[b[0],Math.min(low,CEIL),b[2]],[a[0],Math.min(low,CEIL),a[2]]);}
      quad(white,pt2(i,CEIL,r-.012),pt2(i+1,CEIL,r-.012),pt2(i+1,TOP,r-.012),pt2(i,TOP,r-.012));
      if(-Math.cos(am)<.87)rail(pt2(i,TOP,r+.11),pt2(i+1,TOP,r+.11));
      if(low<=0&&i%4===2)cyl(glow,...pt2(i+.5,.012,r-.55),.1,.02,14);
    }
    for(const o of [-1.12,0,1.12])box(frame,x+o,1.27,-r+.03+(o?.05:0),.07,2.54,.09);box(frame,x,2.56,-r+.05,2.35,.1,.12);for(const o of [-.1,.1])box(steel,x+o,1.15,-r+.12,.03,.9,.03);
    const half=t=>Math.sqrt(Math.max(0,r*r-t*t)),band=(u0,u1,z,Z,top,h)=>{ // one tread with its riser, clipped by the circle
      const cl=(u,t)=>clamp(u,-half(t),half(t)),a=cl(u0,z),b=cl(u1,z),A=cl(u0,Z),B=cl(u1,Z);
      if(b-a>.02||B-A>.02)quad(paving,[x+a,top,z],[x+A,top,Z],[x+B,top,Z],[x+b,top,z]);
      if(b-a>.02)quad(plain,[x+a,top,z],[x+b,top,z],[x+b,top-h,z],[x+a,top-h,z]);
    };
    const cuts=[-r,...fl.flat(),r];
    for(let k=1;k<=n;k++){const z=s0*r+(k-1)*going;for(const [a,b] of fl){band(a,b,z,k===n?r:z+going,rise*k,rise);if(k%3===1)box(frame,x+(a+b)/2,rise*k+.002,z+.035,b-a-.06,.005,.04);}}
    for(let k=3;k<=n;k+=3){
      const z=s0*r+(k-3)*going,Z=k===n?r:z+3*going;
      for(let j=0;j<cuts.length;j+=2){band(cuts[j],cuts[j+1],z,Z,rise*k,3*rise);const w=(clamp(cuts[j],-half(z),half(z))+clamp(cuts[j+1],-half(z),half(z)))/2;if(k%6===3&&j!==2)cyl(glow,x+w*1.25,rise*k+.006,z+1.5*going,.085,.014,14);}
      for(const [a,b] of fl)for(const e of [a,b])quad(plain,[x+e,rise*k,z],[x+e,rise*k,Z],[x+e,rise*(k-3),Z],[x+e,rise*(k-3),z]); // cheeks of the seats beside the steps
    }
    for(let k=0;k<24;k++){const f=t=>s0*r+(r-s0*r)*t/24,z=Math.min(f(k),r-.01),Z=Math.min(f(k+1),r-.01),y=t=>TOP*(t/r-s0)/span-2.3;if(y(Z)<.02)continue;quad(warm,[x-half(z),Math.max(.02,y(z)),z],[x+half(z),Math.max(.02,y(z)),z],[x+half(Z),Math.min(CEIL,y(Z)),Z],[x-half(Z),Math.min(CEIL,y(Z)),Z]);}
    for(let k=0;k<(main?4:2);k++){box(warm,x-(main?5:2)+k*3.6,.24,r*(main?.62:.5)+(k%2)*1.1,2.7,.48,.75);}
    for(const f of fl.flat()){
      const at=k=>[x+f,rise*k+.95,s0*r+(k-.5)*going];rod(steel,at(1),at(n),.024);rod(steel,[x+f,rise+.55,s0*r+.5*going],[x+f,TOP+.55,s0*r+(n-.5)*going],.012,5);
      for(let k=1;k<=n;k+=main?5:6)rod(steel,[at(k)[0],at(k)[1]-1.2,at(k)[2]],at(k),.02);
    }
  }
  // ---- round skylight: glass under a white grid, open to the hall below ----
  add(plain,new THREE.CylinderGeometry(12.34,12.34,.7,96,1,true).translate(149,TOP+.33,0));add(plain,new THREE.CylinderGeometry(12.1,12.1,1.5,96,1,true).translate(149,TOP-.25,0));
  add(plain,new THREE.RingGeometry(12.05,12.36,96).rotateX(-pi/2).translate(149,TOP+.68,0));
  add(skyGlass,new THREE.CircleGeometry(12.1,96).rotateX(-pi/2).translate(149,TOP+.56,0));
  for(let i=-11;i<=11;i++){const d=2*Math.sqrt(146-i*i);box(plain,149+i,TOP+.57,0,.07,.13,d);if(i%2===0)box(plain,149,TOP+.57,i,d,.12,.06);}
  for(let i=0;i<60;i++){const p=k=>[149+12.55*Math.cos(k*tau/60),TOP,12.55*Math.sin(k*tau/60)];rail(p(i),p(i+1));}
  // ---- the tilted disc over the main court: pale concrete above, polished steel below ----
  const c=cv(1024),g=c.getContext('2d'),wash=g.createLinearGradient(0,0,1024,1024);
  wash.addColorStop(0,'#6d6452');wash.addColorStop(.45,'#b58f4e');wash.addColorStop(1,'#7f7a6c');g.fillStyle=wash;g.fillRect(0,0,1024,1024);
  const rr=rng(44);for(let i=0;i<30;i++){const x=36*i+rr()*22,k=()=>(rr()-.5)*110;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x-57+k(),340,x+89+k(),620,x-13+k(),1024);for(const [w,a] of [[34,.05],[15,.10],[5,.4],[1.8,.85]]){g.strokeStyle=`rgba(255,222,140,${a})`;g.lineWidth=w;g.stroke();}}
  const goldTex=tex(c,true,false),gold=mat(0xe9ddc6,.13,.94,{map:T2((g,F)=>{lmRect(g,F,['#f2ece0',150,120],0,0,6,6);for(const i of [0,3]){lmRect(g,F,['#5b564c',70,200],i,0,.02,6);lmRect(g,F,['#5b564c',70,200],0,i,6,.02);}}).map,emissive:0xffd795,emissiveMap:goldTex,emissiveIntensity:.62+.75*night0,envMapIntensity:1.3});
  gold.emissiveMap.channel=0;MS.soffit=gold;
  const R=13.35,tilt=.43,thick=1.35,cy=TOP-2.7+R*Math.sin(tilt)+thick/2,dir=Math.atan2(.48,.88),disc=geo=>geo.rotateX(-tilt).rotateY(dir).translate(86,cy,0);
  const planar=(geo,s)=>{const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/s+.5,p.getZ(i)/s+.5);return geo;};
  add(paving,disc(planar(new THREE.CircleGeometry(R,120).rotateX(-pi/2).translate(0,thick/2,0),6)));
  add(gold,disc(planar(new THREE.CircleGeometry(R-.05,120).rotateX(pi/2).translate(0,-thick/2,0),27)));
  { const rim=new THREE.CylinderGeometry(R,R,thick,120,1,true),uv=rim.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*14,uv.getY(i)*.22);add(white,disc(rim)); }
  add(steel,disc(new THREE.TorusGeometry(R-.02,.035,6,120).rotateX(pi/2).translate(0,-thick/2,0)));
  { const v=new THREE.Vector3(0,thick/2,R-2.6).applyAxisAngle(new THREE.Vector3(1,0,0),-tilt).applyAxisAngle(new THREE.Vector3(0,1,0),dir);rod(steel,[86+v.x,cy+v.y,v.z],[86+v.x,cy+v.y+4.6,v.z],.03);cyl(plain,86+v.x,cy+v.y+4.75,v.z,.14,.34,12); }
  // ---- outside stair up the bank ----
  for(let k=1;k<=42;k++){const u=63+19*(k-1)/42,y=TOP*k/42;box(paving,u+.24,y-.45,20.42,.47,.9,1.9);if(k%6===0)cyl(glow,u+.24,y+.004,19.62,.05,.01,10);}
  for(const v of [19.62,21.3]){const at=u=>[u,TOP*msRamp(u)+1.05,v];rod(steel,at(63),at(82),.024);rod(steel,[63,.6,v],[82,TOP+.6,v],.012,5);for(let u=63;u<=82.1;u+=2.1)rod(steel,[u,TOP*msRamp(u)-.1,v],at(u),.02);rod(steel,at(82),[83,TOP+1.05,v],.024);}
  // ---- tufts of sedum in round holes, over the roof, the disc and the plaza ----
  const soil=mat(0x5d5748,.95),tuft=mat(0x6f8b45,.95,0,{side:THREE.DoubleSide});
  const clump=(x,y,z,r,m4)=>{const a=new THREE.CylinderGeometry(r,r,.012,9).translate(x,y+.004,z);const b=new THREE.IcosahedronGeometry(r*.92,0).scale(1,.5+rand()*.5,1).rotateY(rand()*6).translate(x+(rand()-.5)*r*.3,y+.01,z);if(m4){m4(a);m4(b);}add(soil,a);if(rand()<.85)add(tuft,b);};
  for(let i=0;i<2600;i++){
    const x=rand()*262,z=-18.6+rand()*(msEdge(x)+17.8);if(vnoise(x/9+3,z/9+8,64,31)<.42+(rand()-.5)*.2)continue;
    if(msCourts.some(q=>Math.hypot(q.c-x,z)<q.r+1)||Math.hypot(149-x,z)<13.4)continue;
    clump(x,msHeight(x),z,.05+rand()*rand()*.13);
  }
  for(let i=0;i<220;i++){const a=rand()*tau,d=Math.sqrt(rand())*(R-1);clump(Math.cos(a)*d,thick/2,Math.sin(a)*d,.05+rand()*.1,disc);}
  for(const [cu,cv0,n] of [[-14,-9,16],[-22,6,20],[-33,-13,12],[-31,15,12],[-9,11,9]])for(let i=0;i<n;i++){const a=rand()*tau,d=rand()*6,R1=.12+rand()*rand()*.75;clump(cu+Math.cos(a)*d*1.5,0,cv0+Math.sin(a)*d,R1);if(R1>.4)for(let k=0;k<5;k++)clump(cu+Math.cos(a)*d*1.5+(rand()-.5)*R1,.02,cv0+Math.sin(a)*d+(rand()-.5)*R1,.13);}
  // ---- square skylights in the bank, benches, stair to the basement, lamps ----
  for(const u of [118,132,146,160]){const v=msEdge(u)+8.5,y=msBank(u,v)-.23,sl=(msBank(u,v+1)-msBank(u,v-1))/2;add(plain,new THREE.BoxGeometry(2.7,.34,2.7).rotateX(-Math.atan(-sl)*-1).translate(u,y+.06,v));add(skyGlass,new THREE.PlaneGeometry(2.4,2.4).rotateX(-pi/2).rotateX(Math.atan(-sl)).translate(u,y+.26,v));}
  for(const [x,z,a] of [[-40,-20,.2],[-31,-21.6,0],[-20,21.4,0],[-34,20.6,.15],[-43,8,1.5],[40,-22.7,0],[96,-22.7,0],[150,-22.7,0]]){box(plain,x,.42,z,2.6,.14,.62,a);box(plain,x,.18,z,1.9,.36,.4,a);}
  for(const [u0,v0] of [[-13,-21.8],[-13,20.8]]){slab(frame,[[u0,v0-1.2],[u0+8,v0-1.2],[u0+8,v0+1.2],[u0,v0+1.2]],.006,.01);for(let i=0;i<8;i+=1.6)for(const s of [-1.2,1.2])rail([u0+i,0,v0+s],[u0+i+1.6,0,v0+s]);rail([u0+8,0,v0-1.2],[u0+8,0,v0+1.2]);}
  for(const [x,z] of [[-44,-22],[-44,22],[-24,-22.4],[-24,22.4],[30,-23],[78,-23],[126,-23],[174,-23],[222,-23]]){cyl(steel,x,2.6,z,.055,5.2,10,.04);cyl(glow,x,5.1,z,.075,.5,12);}
  for(const [m,parts] of bins){
    const mesh=lmAdd(grp,mergeGeometries(parts),m,!m.transparent&&m!==glow&&m!==strip&&m!==tuft);
    parts.forEach(p=>p.dispose());mesh.geometry.userData.keep=true;if(m.transparent)mesh.renderOrder=2;
  }
  return grp;
}
