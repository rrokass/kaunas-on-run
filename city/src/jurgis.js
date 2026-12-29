// St George the Martyr, Papilio g. Local X runs along the nave to the choir.
const JG={x:-176,z:-139.7,a:-Math.atan2(14.3,34.5)};
const jCos=Math.cos(JG.a),jSin=Math.sin(JG.a);
const jWorld=(x,z)=>[JG.x+x*jCos+z*jSin,JG.z-x*jSin+z*jCos];
const jLocal=(x,z)=>[(x-JG.x)*jCos-(z-JG.z)*jSin,(x-JG.x)*jSin+(z-JG.z)*jCos];
let jGroup;
function visitGeorge(target){
  const seats=target==='george-steps',roof=target==='george-roof',domus=target==='george-domus',court=target==='george-court',air=roof||target==='george-air',door=target==='george-door';
  if(flying!==air)toggleFly();
  const [x,z]=seats?[-90,-156]:roof?jWorld(74,76):domus?jWorld(63,40):court?jWorld(18,39):door?jWorld(3.72,-4.2):air?[-86,-193]:[-136,-164];
  const [u,v]=seats?[-101,-129]:roof?jWorld(25,31):domus?jWorld(46,45):court?jWorld(35,29):door?jWorld(3.72,0):jWorld(air?34:25,2);
  travel(x,z);
  player.feet=roof?JLEV+52:air?Hraw(x,z)+36:groundAt(x,z);
  player.ground=!air;
  player.yaw=Math.atan2(x-u,z-v);
  player.pitch=seats?.27:roof?-.56:domus||court?.29:door?.045:air?-.265:.38;
}
// Straight seating banks along the south rim, with paired half-steps in each aisle.
const amphTop=x=>-134.4+(x+126)*.145;
const amphY=x=>JLEV+.09;
function amphGrade(x,z,h){
  if(x < -132 || x > -54 || z < -165 || z > -117)return h;
  const d=amphTop(x)-z;
  const f=clamp(Math.min((x+132)/6,(-54-x)/6,(d+4)/4,(28-d)/12),0,1);
  if(!f)return h;
  const y=amphY(x)-clamp(d,0,16)*.51-.09;
  return h+(y-h)*f*f*(3-2*f);
}
// Three level seating blocks between four stepped aisles.
const AMPH_ENDS=[-126,-104,-82,-60],AMPH_AW=1.7;
const amphAisles=[-126+AMPH_AW/2,-104,-82,-60-AMPH_AW/2];
const amphBlockY=x=>{const b=x< -104?0:x< -82?1:2;return amphY((AMPH_ENDS[b]+AMPH_ENDS[b+1])/2);};
function amphFloor(x,z){
  const d=amphTop(x)-z;
  if(x< -126||x> -60||d<0||d>=16)return -Infinity;
  const a=amphAisles.find(a=>Math.abs(x-a)<AMPH_AW/2);
  return a!==undefined?amphY(a)-Math.floor(d*2)*.255:amphBlockY(x)-Math.floor(d)*.51;
}
const jWalls=[];
function jBlocked(x,z,r){
  if(jFenceHit(x,z,r))return true;
  if(x< -213||x> -90||z< -160||z> -88)return false;
  const [u,v]=jLocal(x,z);
  if(u>37&&u<54.3+r&&v>6.6-r&&v<19.6+r)return true;
  if(u>15.5-r&&u<21.7+r&&v> -1.32-r&&v<0)return true;
  return jWalls.some(([a,b,c,d])=>{
    const t=clamp(((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2),0,1);
    return Math.hypot(u-a-t*(c-a),v-b-t*(d-b))<r+.25;
  });
}
function georgeChurch(){
  const grp=new THREE.Group(),part=castleParts(grp),pi=Math.PI;
  const gy=JLEV;
  const mat=(color,opt={})=>new THREE.MeshStandardMaterial({color,roughness:.84,...opt});
  const brickSet=cathedralBrick(),tileSet=setTex(castleTex().tiles);
  const surface=(t,color)=>mat(color,{map:t.map,normalMap:t.normal,roughnessMap:t.rough,side:THREE.DoubleSide});
  const brick=surface(brickSet,0xf5dfd1),tile=surface(tileSet,0xffdacf);
  const trim=mat(0xf5edda),clay=mat(0x9e4930),shade=mat(0x713326),stone=mat(0x938375);
  const iron=mat(0x302a29,{metalness:.48,roughness:.46}),brass=mat(0xad7743,{metalness:.53,roughness:.36});
  const inside=mat(0x453731),oak=mat(0x915c32),recess=mat(0x422718),carved=mat(0x754421);
  // Fine lead cames in clear, slightly varied panes, tiled in metre-space.
  const lead=cv(256,256),ctx=lead.getContext('2d'),rand=rng(219);
  ctx.strokeStyle='#383736';ctx.lineWidth=2.4;
  for(let j=0;j<=8;j++)for(let i=0;i<=4;i++){
    const x=i*64+(j%2)*32,y=j*32;
    ctx.fillStyle=['#c8dce4','#d8e6e5','#efe4cf','#dce2ed'][Math.floor(rand()*4)];
    ctx.beginPath();ctx.moveTo(x-32,y);ctx.lineTo(x,y-32);ctx.lineTo(x+32,y);ctx.lineTo(x,y+32);ctx.closePath();ctx.fill();ctx.stroke();
  }
  const lattice=tex(lead,true,true);lattice.wrapS=lattice.wrapT=THREE.RepeatWrapping;
  const glass=mat(0x9cbbce,{transparent:true,map:lattice,roughnessMap:paneFinish(true).roughnessMap,opacity:.42,depthWrite:false,side:THREE.DoubleSide,roughness:.18,metalness:.13});
  const face=(x,z,a=0)=>g=>g.rotateY(a).translate(x,0,z);
  const root=face(0,0),north=face(0,0,pi),west=face(0,13.1,-pi/2),east=face(37.2,13.1,pi/2);
  function put(f,m,g){
    f(g);
    if(m===brick){
      const {position:p,normal:n,uv}=g.attributes;
      for(let i=0;i<p.count;i++)uv.setXY(i,(Math.abs(n.getX(i))>.65?p.getZ(i):p.getX(i))/6.4,p.getY(i)/4.8);
    }
    part(m,g);
  }
  const box=(f,m,x,y,z,w,h,b,a=0)=>put(f,m,new THREE.BoxGeometry(w,h,b).rotateZ(a).translate(x,y,z));
  const ball=(f,m,x,y,z,w,h,b,a=0)=>put(f,m,new THREE.SphereGeometry(1,14,10).scale(w,h,b).rotateZ(a).translate(x,y,z));
  const shape=pts=>new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));
  const extrude=(f,m,s,d,b)=>put(f,m,new THREE.ExtrudeGeometry(s,{depth:b,bevelEnabled:false,curveSegments:12}).translate(0,0,d));
  const line=(f,m,points,r)=>put(f,m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(4,points.length*3),r,6));
  function arch(f,m,x,y,d,w,h,b,t=0,k='lancet'){
    const path=i=>winOutline(k,x,y+i,w-2*i,h-2*i);
    const sh=new THREE.Shape(path(0).getPoints(18));
    if(t)sh.holes.push(path(t));
    extrude(f,m,sh,d,b);
  }
  // Each facade is a thick shell with real through-openings.
  const historyPane=leadedArt("friars");
  function wall(f,len,h,windows,choir=false,art=false){
    const sh=shape([[-len/2,-3],[len/2,-3],[len/2,h],[-len/2,h]]);
    for(const [x,y,w,ht] of windows){
      sh.holes.push(winOutline('lancet',x,y,w,ht));
      put(f,art?historyPane:glass,art?lancetPane(x,y,w,ht,-.25):new THREE.ShapeGeometry(new THREE.Shape(winOutline("lancet",x,y,w,ht).getPoints(18))).translate(0,0,-.25));
      arch(f,shade,x,y-.34,-.03,w+.68,ht+.68,.21,.17);
      arch(f,brick,x,y-.49,0,w+.98,ht+.98,.22,.16);
      arch(f,trim,x,y-.19,-.36,w+.38,ht+.38,.39,.245);
      const step=w/3;
      for(let i=-1;i<=1;i++){
        const top=choir?ht-1.42:ht-(i?.92:.39);
        arch(f,trim,x+i*step,y,-.26,step,top,.26,.065,choir?'arch':'lancet');
        for(let j=1;j<top-.48;j+=.91)box(f,iron,x+i*step,y+j,-.205,step,.046,.048);
      }
      box(f,trim,x,y-.18,.05,w+.45,.32,.5);
      if(choir){
        for(let i=-1;i<=1;i++)put(f,trim,new THREE.TorusGeometry(i?.164:.229,.067,7,18).translate(x+i*.55,y+ht-(i?1.19:.93),-.08));
        const Y=y+ht-.7;
        for(const [dy,m,r] of [[0,trim,.17],[.31,clay,.13],[.67,shade,.1]]){
          const a=Y+dy;
          const k=w/2.68;line(f,m,[[-len/2,a,.12],[x-1.95*k,a,.12],[x-1.05*k,a+.72,.12],[x,a+1.23,.12],[x+1.05*k,a+.72,.12],[x+1.95*k,a,.12],[len/2,a,.12]],r);
        }
        box(f,trim,0,y-.65,.04,len,.23,.18);
      }else{
        for(const s of [-1,1])line(f,trim,[[x+s*w*.42,y+ht-1.35,-.1],[x+s*.43,y+ht-.98,-.1],[x-s*.18,y+ht-.47,-.1]],.058);
      }
    }
    extrude(f,brick,sh,-.76,.76);
    box(f,shade,0,.32,.08,len,.32,.21);
    box(f,choir?brick:trim,0,h-.31,0,len+.11,.47,.44);
    box(f,iron,0,h-.02,.27,len+.26,.16,.2);
  }
  function pier(f,x,h,choir=false){
    const w=choir?.82:1.04;
    box(f,brick,x,1.15,.42,w+.54,4.7,1.5);
    box(f,brick,x,(h+3.4)/2,.32,w,h-3.4,1.05);
    for(const y of [1,3.54,h*.56,h-.18])box(f,brick,x,y,.39,w+.24,.17,1.24);
    put(f,clay,new THREE.BoxGeometry(w+.24,.15,1.51).rotateX(.56).translate(x,h+.23,.38));
    if(choir)arch(f,trim,x,1.24,1.17,.54,1.98,.046,0,'arch');
  }
  const L=37.2,W=26.2,Hn=20.6,ridge=33.9;
  for(const s of [-1,1]){
    const f=face(L/2,s<0?0:W,s<0?pi:0);
    wall(f,L,Hn,(s>0?[0,1,2]:[-2,-1,0,1,2]).map(i=>[i*7.44,i===0?6.58:5.48,2.14,i===0?12.15:13.25])); // south side: the two west bays sit behind the friary's west wing, no windows
    for(let i=0;i<=5;i++)pier(f,i*7.44-18.6,19.05);
    for(let i=0;i<32;i++)box(f,iron,(i-15.5)*1.14,19.81,.018,.14,.18,.07);
    for(const x of [-17.62,3.22,17.62])line(f,iron,[[x,.28,.52],[x,1.14,.28],[x,19.51,.28],[x,20.56,.52]],.091);
  }
  wall(west,W,Hn,[-8.37,0,8.37].map(x=>[x,5.25,2.55,13.39]));
  for(const x of [-12.7,-4.19,4.19,12.7])pier(west,x,19.18);
  wall(east,W,Hn,[10].map(x=>[x,5.25,2.18,13.39])); // the south window of the east gable is walled up by the friary
  for(const f of [west,east]){
    extrude(f,trim,shape([[-13.48,Hn],[13.48,Hn],[0,ridge]]),-.5,.54);
    for(const s of [-1,1]){
      line(f,stone,[[13.42*s,Hn+.1,.1],[0,ridge,.1]],.095);
      box(f,stone,3*s,25,.07,3.36,.1,.15);
      box(f,stone,3*s,28.2,.07,3.36,.1,.15);
    }
    box(f,stone,0,29.3,.07,3.3,.1,.15);
    box(f,trim,0,20.71,.19,26.58,.22,.45);
  }
  arch(west,iron,0,21.21,.06,1.1,2.04,.086,0,'arch');
  put(root,tile,hipRoofGeo(L,W,ridge-Hn,.38,true).rotateY(pi/2).translate(18.6,Hn,13.1));
  line(root,clay,[[-.36,ridge,13.1],[37.56,ridge,13.1]],.153);
  // Choir and three facets of the polygonal apse.
  const path=[[37.2,6.6],[42.9,6.6],[48.6,6.6],[54.3,6.6],[58.5,10.45],[58.5,15.75],[54.3,19.6],[48.6,19.6],[42.9,19.6],[37.2,19.6]];
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],len=Math.hypot(c-a,d-b);
    const f=face((a+c)/2,(b+d)/2,Math.atan2(d-b,a-c));
    wall(f,len,16.3,i>=8?[]:i===7?[[.95,4.08,2.4,10.22]]:[[0,4.08,2.68,10.22]],true,i===5); // bay 7: the friary's east block stands against its west part, so the window moves east, clear of it // the two west bays on the south side abut the friary: no windows
    pier(f,-len/2,15.36,true);
    if(i===2)arch(f,trim,0,1.02,.04,1.07,2.13,.1,0,'arch');
    if(i>=4&&i<=6){
      const g=new THREE.BufferGeometry();
      // wound so the facet faces up and out (it was wound inwards: lit from below and missing from the AO normal pass)
      g.setAttribute('position',new THREE.Float32BufferAttribute([c,16.3,d,a,16.3,b,54.3,24.46,13.1],3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute([len/2,0,0,0,len/4,4.9],2));
      g.computeVertexNormals();put(root,tile,g);
      for(const [u,v] of [[a,b],[c,d]])line(root,clay,[[u,16.3,v],[54.3,24.46,13.1]],.104);
    }
  }
  put(root,tile,hipRoofGeo(17.1,13,8.16,0,true).rotateY(pi/2).translate(45.75,16.3,13.1));
  box(root,inside,18.6,20.22,13.1,L-.6,.17,W-.6);
  const vault=shape(path.map(([x,z])=>[x,-z]));
  put(root,inside,new THREE.ExtrudeGeometry(vault,{depth:.15,bevelEnabled:false}).rotateX(-pi/2).translate(0,16.03,0).scale(.996,1,.996).translate(.19,0,.052));
  for(const x of [7.44,14.88,22.32,29.76])for(const z of [8.6,17.6]){
    box(root,stone,x,9.7,z,.95,21,.95);
    box(root,trim,x,16.22,z,1.42,.45,1.42);
  }
  function finial(x,y,s){
    ball(root,brass,x,y+.31*s,13.1,.31*s,.37*s,.31*s);
    box(root,iron,x,y+1.67*s,13.1,.058*s,3.15*s,.058*s);
    box(root,iron,x,y+2.19*s,13.1,.055*s,.062*s,1.58*s);
    for(let i=0;i<8;i++){
      const a=i*pi/4;
      line(root,iron,[[x,y+2.19*s,13.1],[x,y+(2.19+.45*Math.sin(a))*s,13.1+.45*Math.cos(a)*s]],.022*s);
    }
  }
  for(const x of [0,L])finial(x,ridge,1);
  finial(54.3,24.46,.75);
  const turret=(prof)=>put(root,iron,new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(...p)),8).translate(40.61,23,13.1));
  turret([[.91,-.4],[.88,1.38],[1.04,1.86],[.8,2.1]]);
  for(let i=0;i<8;i++)box(root,iron,40.61+.69*Math.cos(i*pi/4),25.62,13.1+.69*Math.sin(i*pi/4),.15,1.19,.15);
  turret([[1,3.16],[.58,3.38],[.94,3.84],[1,4.28],[.88,4.66],[.36,5.08],[.1,5.54]]);
  finial(40.61,28.5,.67);
  // Projecting porch at the middle bay.
  box(north,brick,-18.6,2.14,.6,5.62,6.53,1.29);
  put(north,tile,new THREE.BoxGeometry(6.09,.24,1.89).rotateX(.43).translate(-18.6,5.74,.77));
  arch(north,iron,-18.6,-.52,1.26,2.5,4.68,.084,0,'arch');
  arch(north,shade,-18.6,-.68,1.26,2.86,5.03,.22,.21,'arch');
  for(let i=-5;i<=5;i++)box(north,recess,-18.6+i*.21,1.35,1.36,.018,3.1,.043);
  box(north,iron,-18.6,2.77,1.38,2.51,.1,.11);
  // The Franciscan oak double doors occupy the west bay on the north side.
  const door=face(3.72,0,pi);
  arch(door,trim,0,-.52,.012,3.68,5.17,.23);
  for(let j=0;j<3;j++)arch(door,j===2?brick:trim,0,-.55,.18,3.75+.32*j,5.22+.2*j,.16+.14*j,.133);
  // Carved oak leaves (Pax et Bonum): one relief, displaced and normal-mapped from a painted height field.
  for(const s of [-1,1])box(door,oak,s*.63,1.7,.29,1.255,3.36,.19);
  {
    const rg=new THREE.PlaneGeometry(2.52,3.36,256,342).translate(0,1.7,.386);
    door(rg);
    const rm=lmAdd(grp,rg,franciscanRelief());rm.castShadow=false;rm.geometry.userData.keep=true;
  }
  // Black strap brackets at the corners and the long twisted pull.
  for(const s of [-1,1])for(const y of [3.12,.34]){
    box(door,iron,s*1.2,y,.43,.14,.05,.04);
    box(door,iron,s*1.29,y,.33,.05,.1,.2);
  }
  {
    const hp=[];
    for(let i=0;i<=70;i++){const t=i/70;hp.push([.1+.007*Math.cos(t*58),1.08+t*.9,.468+.007*Math.sin(t*58)]);}
    line(door,iron,hp,.0155);
    for(const y of [1.06,2])line(door,iron,[[.1,y,.395],[.1,y+(y>1.5?-.02:.02),.468]],.013);
  }
  box(door,stone,0,-.055,.46,3.03,.18,1.22);
  part.finish();
  jMonastery(grp);jGroundFinish(grp);
  grp.position.set(JG.x,gy,JG.z);grp.rotation.y=JG.a;
  grp.traverse(o=>{if(o.material?.transparent)o.castShadow=false;});
  return grp;
}
// --- placement, OSM suppression, lawn, the castle amphitheatre and the brick yard wall ---
const inGeorge=(x,z,m=0)=>{const [u,v]=jLocal(x,z);return u>-1-m&&u<60+m&&v>-1-m&&v<27.5+m;};
const inAmph=(x,z,m=0)=>{if(x< -127-m||x> -59+m)return false;const d=amphTop(x)-z;return d>-1-m&&d<16.5+m;};
// The yard wall from OSM way 316551064, closed against the north-west buttress.
const JFENCE=[[-208.9,-122.9],[-203.3,-147.7],[-174.0,-145.9],jWorld(-.35,-.9)];
// The friary car yard walls (aerial): from the shed down to the south-west corner and east to the brick house 9A,
// then on from 9A to the white house on the east.
const JYARD=[[[-17.4,62.7],[-14.5,82.9],[7.1,79.3]].map(p=>jWorld(...p)),[[18.8,77.4],[29.6,72.9],[35.8,71.4]].map(p=>jWorld(...p))];
function jFenceHit(x,z,r){
  for(const W of [JFENCE,...JYARD])for(let i=1;i<W.length;i++){
    const [a,b]=W[i-1],[c,d]=W[i],dx=c-a,dz=d-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    if(Math.hypot(x-a-t*dx,z-b-t*dz)<r+.32)return true;
  }
  return false;
}
// Lawn wraps the choir on the north and east, as in the photos.
const JLAWN=[[37.6,-4.4],[64.5,-4.4],[64.5,23],[55,23],[55,19.6],[37.6,6.4]];
function jgLawnPath(g){g.beginPath();for(const [u,v] of JLAWN)g.lineTo(...jWorld(u,v));g.closePath();}
function jGrassBank(x,z){
  return x>-155&&x< -54&&z<amphTop(x)+1.4&&z>amphTop(x)-24;
}
function jgPaint(g,rg,gmg){
  if(!(JG.x>G.x0-150&&JG.x<G.x1+150&&JG.z>G.z0-150&&JG.z<G.z1+150))return;
  for(const dest of [g,rg,gmg])if(dest){
    dest.fillStyle=dest===g?AREA_COL[3]:dest===gmg?'#fff':'rgb(0,245,0)';
    dest.beginPath();
    for(const [x,d] of [[-155,0],[-54,0],[-54,24],[-155,24]])dest.lineTo(x,amphTop(x)-d);
    dest.closePath();dest.fill();
  }
  if(gmg){gmg.fillStyle='#fff';jgLawnPath(gmg);gmg.fill();}
  g.fillStyle=AREA_COL[3];jgLawnPath(g);g.fill();
  if(rg){rg.fillStyle='rgb(0,245,0)';jgLawnPath(rg);rg.fill();}
}
function jgLawnCut(g){
  if(!(JG.x>G.x0-150&&JG.x<G.x1+150&&JG.z>G.z0-150&&JG.z<G.z1+150))return;
  g.fillStyle='#000';
  for(const q of [[[0,-.2],[-0.5,-6.5],[-28.3,3.1],[-24,28.1],[-0.1,25.1]],[[-13.2,37.8],[14,26],[45,26],[45.6,64.6],[-4.3,64.5],[-9.7,61.4]],[[17,66],[47,66],[47,91],[17,91]]]){g.beginPath();for(const [u,v] of q)g.lineTo(...jWorld(u,v));g.closePath();g.fill();}
  g.fillStyle='#fff';jgLawnPath(g);g.fill();
  g.beginPath();for(const [u,v] of [[16.6,29],[32.4,29],[32.1,40.5],[16.6,40.5]])g.lineTo(...jWorld(u,v));g.closePath();g.fill();
  g.fillStyle='#000';g.beginPath();
  for(const [x,d] of [[-127.5,-1.2],[-58.5,-1.2],[-58.5,16.6],[-127.5,16.6]])g.lineTo(x,amphTop(x)-d);
  g.closePath();g.fill();
}
let jExtra=null;
function placeGeorge(){
  if(!(JG.x>=G.x0&&JG.x<G.x1&&JG.z>=G.z0&&JG.z<G.z1))return;
  if(!jGroup){jGroup=georgeChurch();jExtra=georgeGrounds();}
  TGT.add(jGroup,jExtra);
}
// World-space pieces: the amphitheatre benches and the yard wall.
function georgeGrounds(){
  const grp=new THREE.Group(),part=castleParts(grp);
  const mat=(color,opt={})=>new THREE.MeshStandardMaterial({color,roughness:.84,...opt});
  const bs=cathedralBrick(),ts=setTex(castleTex().tiles);
  const brick=mat(0xf5dfd1,{map:bs.map,normalMap:bs.normal,roughnessMap:bs.rough});
  const tile=mat(0xffdacf,{map:ts.map,normalMap:ts.normal,roughnessMap:ts.rough,side:THREE.DoubleSide});
  const seat=mat(0x3d4044,{roughness:.72}),nose=mat(0x5d6165,{roughness:.6}),step=mat(0x8b8c88,{roughness:.9});
  const iron=mat(0x26292b,{metalness:.55,roughness:.45}),conc=mat(0x9a9890,{roughness:.95});
  // A block with a free plan quad (a,b,c,d anticlockwise from above) between two heights.
  function prism(m,q,y0,y1){
    const P=[...q.map(([x,z])=>[x,y0,z]),...q.map(([x,z])=>[x,y1,z])],idx=[],pos=[],uv=[];
    const F=[[4,5,6,7],[3,2,1,0],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
    for(const f of F){
      const [A,B,C,D]=f.map(i=>P[i]);
      for(const v of [A,B,C,A,C,D]){
        pos.push(...v);
        const top=f===F[0]||f===F[1];
        uv.push(top?v[0]/1.5:(v[0]+v[2])/1.5,top?v[2]/1.5:v[1]/1.5);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();part(m,g);
  }
  // Seating: three blocks of sixteen 1 m rows, split by stepped aisles.
  const R=16,AW=1.7,ends=[-126,-104,-82,-60];
  const rowY=(x,k)=>amphY(x)-k*.51;
  for(let b=0;b<3;b++){
    const xa=ends[b]+(b?AW/2:AW),xb=ends[b+1]-(b<2?AW/2:AW);
    for(let k=0;k<R;k++){
      const y=amphBlockY((xa+xb)/2)-k*.51;
      const q=d=>[[xa,amphTop(xa)-d],[xb,amphTop(xb)-d]];
      const [a,bq]=q(k),[c,dq]=q(k+1);
      prism(seat,[a,bq,dq,c],y-.9,y);
      // pale nosing along each bench edge
      const [e,f]=q(k+.97);
      prism(nose,[e,f,dq,c],y,y+.018);
    }
  }
  // Aisles: two half-steps per bench row, plus the end stairs.
  for(let i=0;i<4;i++){
    const xc=ends[i]+(i===0?AW/2:i===3?-AW/2:0),xa=xc-AW/2,xb=xc+AW/2;
    for(let h=0;h<R*2;h++){
      const d=h/2,y=amphY(xc)-h*.255;
      const q=dd=>[[xa,amphTop(xa)-dd],[xb,amphTop(xb)-dd]];
      const [a,b]=q(d),[c,e]=q(d+.5);
      prism(step,[a,b,e,c],y-.6,y);
    }
    if(i===0||i===3)for(let k=0;k<=R;k+=2){
      // handrail posts on the outer stairs
      const d=k,x=xc+(i?AW/2-.05:-AW/2+.05),z=amphTop(x)-d,y=amphY(xc)-d*.51;
      put0(iron,new THREE.CylinderGeometry(.03,.03,1,6).translate(x,y+.5,z));
    }
  }
  function put0(m,g){part(m,g);}
  for(const i of [0,3]){
    const x=ends[i]+(i?-.05:.05),pts=[];
    for(let d=0;d<=R;d+=1)pts.push(new THREE.Vector3(x,amphY(ends[i]+(i?-AW/2:AW/2))-d*.51+1,amphTop(x)-d));
    part(iron,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.025,6));
  }
  // Keep the four stair entrances clear at the promenade.
  for(let i=0;i<3;i++){
    const a=amphAisles[i]+AW/2,b=amphAisles[i+1]-AW/2,n=Math.ceil((b-a)/2.2);
    for(let k=0;k<=n;k++){
      const x=a+(b-a)*k/n;
      part(iron,new THREE.CylinderGeometry(.032,.032,1.52,8).translate(x,amphY(x)+.29,amphTop(x)+.17));
    }
    for(const dy of [.56,1.05]){
      const p=x=>new THREE.Vector3(x,amphY(x)+dy,amphTop(x)+.17);
      part(iron,new THREE.TubeGeometry(new THREE.LineCurve3(p(a),p(b)),1,.032,8));
    }
  }
  // Bottom kerb on the moat lawn.
  prism(conc,[[-126,amphTop(-126)-16],[-60,amphTop(-60)-16],[-60,amphTop(-60)-16.45],[-126,amphTop(-126)-16.45]],amphY(-93)-8.16-.9,amphY(-93)-16*.51+.04);
  // Brick yard wall with a tiled coping, stepping with the ground; an iron gate near the church.
  const WH=2.55,WT=.48;
  for(const W of [JFENCE,...JYARD])for(let i=1;i<W.length;i++){
    const [a,b]=W[i-1],[c,d]=W[i],len=Math.hypot(c-a,d-b),ang=Math.atan2(-(d-b),c-a);
    const gate=W===JFENCE&&i===W.length-1,n=gate?5:Math.max(1,Math.round(len/2.4));
    for(let j=0;j<n;j++){
      const t0=j/n,t1=(j+1)/n,tm=(t0+t1)/2;
      if(gate&&j>0&&j<4)continue;
      const x=a+(c-a)*tm,z=b+(d-b)*tm,gy=H(x,z),l=len/n+.02;
      const g=new THREE.BoxGeometry(l-.02,WH+.6,WT),{position:p,normal:nn,uv}=g.attributes;
      for(let k=0;k<p.count;k++)uv.setXY(k,(Math.abs(nn.getX(k))>.65?p.getZ(k):p.getX(k)+len*tm)/6.4,(p.getY(k)+WH/2+.3)/4.8);
      part(brick,g.rotateY(ang).translate(x,gy+WH/2-.3,z));
      const cap=new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.38,0),new THREE.Vector2(.38,0),new THREE.Vector2(0,.24)]),{depth:l-.02,bevelEnabled:false});
      cap.translate(0,0,-l/2).rotateY(Math.PI/2).rotateY(ang).translate(x,gy+WH,z);
      part(tile,cap);
      if(j%2===0&&!gate)part(brick,new THREE.BoxGeometry(.62,WH-.3,WT+.24).rotateY(ang).translate(a+(c-a)*t0,gy+(WH-.3)/2-.25,b+(d-b)*t0));
    }
    if(gate){
      const p0=.2,p1=.8;
      for(const t of [p0,p1]){const x=a+(c-a)*t,z=b+(d-b)*t,gy=H(x,z);part(brick,new THREE.BoxGeometry(.7,WH+.5,.7).rotateY(ang).translate(x,gy+WH/2,z));part(tile,new THREE.ConeGeometry(.55,.32,4).rotateY(Math.PI/4+ang).translate(x,gy+WH+.42,z));}
      const xm=a+(c-a)*(p0+p1)/2,zm=b+(d-b)*(p0+p1)/2,gy=H(xm,zm),gw=len*(p1-p0)-.7;
      for(let k=0;k<=Math.round(gw/.12);k++){const s=-gw/2+k*gw/Math.round(gw/.12);part(iron,new THREE.BoxGeometry(.025,2.05,.025).translate(s,gy+1.06,0).rotateY(ang).translate(xm,0,zm));}
      for(const y of [.12,1,1.98])part(iron,new THREE.BoxGeometry(gw,.06,.05).rotateY(ang).translate(xm,gy+y,zm));
    }
  }
  part.finish();
  return grp;
}
// The Franciscan door relief, painted as a height field at about 4 px per cm:
// St Francis with halo, raised hands, birds, a doe and fishes on the left leaf;
// birds, the Canticle of the Creatures and three lambs on the right.
function franciscanRelief(){
  const W=1024,Hc=1366,hc=cv(W,Hc),g=hc.getContext('2d');
  const op=(mode,v,blur,draw)=>{g.save();g.globalCompositeOperation=mode;g.filter=blur?`blur(${blur}px)`:'none';g.fillStyle=g.strokeStyle=`rgb(${v},${v},${v})`;g.lineCap=g.lineJoin='round';draw();g.restore();};
  const add=(v,b,d)=>op('lighter',v,b,d),cut=(v,b,d)=>op('multiply',v,b,d),set=(v,b,d)=>op('source-over',v,b,d);
  const E=(x,y,rx,ry,r=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,r,0,7);g.fill();};
  const S=(w,...p)=>{g.lineWidth=w;g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)p[i].length===4?g.quadraticCurveTo(...p[i]):g.lineTo(...p[i]);g.stroke();};
  const F=(...p)=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)p[i].length===4?g.quadraticCurveTo(...p[i]):g.lineTo(...p[i]);g.closePath();g.fill();};
  const rand=rng(2026);
  g.fillStyle='#000';g.fillRect(0,0,W,Hc);
  set(150,1.5,()=>g.fillRect(4,4,W-8,Hc-8));
  const PX=[58,570],PY=120,PW=396,PH=1170;
  for(const px of PX){
    set(96,2,()=>g.fillRect(px,PY,PW,PH));
    add(55,1.6,()=>{g.lineWidth=9;g.strokeRect(px-5,PY-5,PW+10,PH+10);});
    cut(150,1,()=>{g.lineWidth=2;g.strokeRect(px-11,PY-11,PW+22,PH+22);});
  }
  cut(50,1,()=>S(3,[512,4],[512,Hc-4]));
  add(70,1.3,()=>{g.font='700 70px Georgia, "Times New Roman", serif';g.textAlign='center';g.textBaseline='middle';g.fillText('PAX ET',256,66,330);g.fillText('BONUM',768,66,330);});
  const clip=(px,fn)=>{g.save();g.beginPath();g.rect(px,PY,PW,PH);g.clip();fn();g.restore();};
  function bird(x,y,s,dir=1,tilt=0){
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(s*dir,s);
    add(58,1.6,()=>{E(0,0,20,7.5,-.15);F([14,-4],[27,-9],[21,1]);F([-17,2],[-31,-2],[-29,6],[-16,5]);});
    add(52,1.2,()=>{F([-6,-2],[-10,-20,-30,-34],[-18,-36,-2,-5]);F([4,-3],[12,-26,30,-30],[18,-24,9,-3]);});
    cut(170,.6,()=>{for(let k=1;k<4;k++){S(1.6,[-6-k*4,-6-k*5],[-12-k*4,-16-k*4]);S(1.6,[6+k*4,-6-k*5],[13+k*5,-14-k*4]);}});
    g.restore();
  }
  // Left leaf: St Francis
  clip(PX[0],()=>{
    const cx=244,cy=352,hem=1150;
    cut(178,.8,()=>{for(let a=-3.05;a<.1;a+=.105){S(2.4,[cx+Math.cos(a)*82,cy+Math.sin(a)*82],[cx+Math.cos(a)*560,cy+Math.sin(a)*560]);}});
    cut(185,.8,()=>{for(let a=.25;a<2.9;a+=.16)S(2.2,[cx+Math.cos(a)*260,cy+Math.sin(a)*260],[cx+Math.cos(a)*900,cy+Math.sin(a)*900]);});
    add(16,2,()=>E(cx,cy-4,66,66));
    add(60,1.6,()=>{g.lineWidth=12;g.beginPath();g.arc(cx,cy-4,70,0,7);g.stroke();});
    // robe, sleeves and raised arms (drawn 1.25x wide, 1.05x tall about the head)
    g.save();g.translate(cx,cy);g.scale(1.25,1.05);g.translate(-cx,-cy);
    add(52,12,()=>F([cx-74,cy+60],[cx+74,cy+60],[cx+96,hem-40],[cx+112,hem],[cx-108,hem],[cx-92,hem-40]));
    add(36,18,()=>F([cx-50,cy+80],[cx+50,cy+80],[cx+70,hem-30],[cx-66,hem-30]));
    for(const s of [-1,1]){
      add(40,8,()=>F([cx+s*58,cy+70],[cx+s*118,cy+4],[cx+s*134,cy+40],[cx+s*128,cy+150],[cx+s*84,cy+200]));
      add(48,7,()=>S(40,[cx+s*62,cy+78],[cx+s*102,cy+46,cx+s*120,cy-6]));
      cut(160,1.2,()=>{for(let k=0;k<4;k++)S(3,[cx+s*(92+k*9),cy+40+k*8],[cx+s*(98+k*8),cy+120+k*16,cx+s*(86+k*6),cy+175]);});
      // open palms with fingers
      add(56,3,()=>E(cx+s*122,cy-34,16,21,s*.15));
      add(44,1.4,()=>{for(let f=0;f<4;f++)S(6.5,[cx+s*(112+f*7),cy-46],[cx+s*(108+f*8.5),cy-76+Math.abs(f-1.5)*5]);S(6.5,[cx+s*108,cy-30],[cx+s*96,cy-48]);});
      cut(175,.6,()=>S(1.4,[cx+s*118,cy-36],[cx+s*126,cy-24]));
    }
    // hood, head, tonsure, face and beard
    add(46,6,()=>E(cx,cy+56,62,26));
    cut(165,1,()=>{S(3,[cx-52,cy+52],[cx,cy+80,cx+52,cy+52]);});
    add(68,9,()=>E(cx,cy,33,42));add(38,3.5,()=>E(cx,cy+2,28,37));
    add(18,1.5,()=>{g.lineWidth=7;g.beginPath();g.ellipse(cx,cy-14,30,26,0,Math.PI*1.05,Math.PI*1.95);g.stroke();});
    cut(120,.7,()=>{E(cx-11,cy-4,6,2.3);E(cx+11,cy-4,6,2.3);S(2,[cx-7,cy+21],[cx,cy+23,cx+7,cy+21]);S(1.6,[cx-20,cy-12],[cx-11,cy-15,cx-4,cy-12]);S(1.6,[cx+20,cy-12],[cx+11,cy-15,cx+4,cy-12]);});
    add(24,1.6,()=>F([cx-3,cy-6],[cx+3,cy-6],[cx+6,cy+12],[cx-6,cy+12]));
    add(22,2,()=>E(cx,cy+31,21,15));
    cut(175,.6,()=>{for(let k=-3;k<=3;k++)S(1.4,[cx+k*5,cy+22],[cx+k*6,cy+44]);});
    // folds, cord with knots, rosary, feet
    cut(158,1.4,()=>{for(let k=-3;k<=3;k++)S(4,[cx+k*15,cy+250],[cx+k*16+(k%2)*6,cy+560,cx+k*25,hem-8]);});
    add(16,3,()=>{for(let k=-3;k<3;k++)S(6,[cx+k*15+8,cy+270],[cx+k*20+10,hem-14]);});
    add(42,1.8,()=>{S(9,[cx-70,cy+236],[cx,cy+250,cx+70,cy+236]);S(8,[cx-24,cy+246],[cx-30,cy+400,cx-42,cy+590]);});
    add(44,1.6,()=>{for(const t of [.33,.62,.92])E(cx-24-18*t,cy+246+344*t,10,11);});
    add(46,1,()=>{for(let k=0;k<26;k++){const t=k/25;E(cx+28+18*Math.sin(t*3),cy+250+240*t,5,5);}S(5,[cx+46,cy+505],[cx+46,cy+548]);S(5,[cx+33,cy+520],[cx+59,cy+520]);});
    add(48,3,()=>{E(cx-30,hem+6,24,10);E(cx+30,hem+6,24,10);});
    g.restore();
    for(const [x,y,s,d,t] of [[cx-118,cy-150,1,1,-.2],[cx+30,cy-196,.9,-1,.1],[cx+128,cy-128,1.05,-1,.15],[cx-150,cy-30,.8,1,-.4]])bird(x,y,s,d,t);
    // the doe at his side
    {
      const x=cx+152,y=PY+760;
      add(54,6,()=>E(x,y,40,17,-.06));add(20,3,()=>E(x-4,y+2,30,11));
      add(48,4,()=>S(17,[x+28,y-8],[x+38,y-58]));
      add(52,3,()=>E(x+42,y-70,17,10,-.55));
      add(46,1.5,()=>{E(x+33,y-86,4,11,-.5);E(x+44,y-88,4,11,.15);});
      add(44,1.5,()=>{for(const [lx,dx] of [[-28,-4],[-17,4],[22,-3],[31,5]])S(5,[x+lx,y+8],[x+lx+dx,y+74]);S(6,[x-44,y-6],[x-54,y-14]);});
      cut(140,.6,()=>E(x+48,y-73,2.5,2));
    }
    // waves and fishes at his feet
    cut(170,1,()=>{for(let k=0;k<3;k++){g.lineWidth=2.5;g.beginPath();for(let i=0;i<=40;i++){const xx=PX[0]+i*10,yy=PY+PH-60+k*20+Math.sin(i*.9+k)*5;i?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();}});
    for(const [x,y,s] of [[PX[0]+74,PY+PH-46,1],[PX[0]+330,PY+PH-62,-.9]]){
      g.save();g.translate(x,y);g.scale(s,Math.abs(s));
      add(56,3.5,()=>{E(0,0,48,15);F([40,0],[66,-16],[60,0],[66,16]);});
      cut(150,.7,()=>{E(-30,-3,3,3);S(1.6,[-22,-12],[-18,0,-22,12]);for(let k=0;k<6;k++)S(1.3,[-8+k*8,-9],[-3+k*8,0,-8+k*8,9]);});
      g.restore();
    }
  });
  // Right leaf: rays, birds, the Canticle and the lambs
  clip(PX[1],()=>{
    const fx=PX[1]-40,fy=PY-30;
    for(let k=0;k<16;k++){const a0=.08+k*.1;if(k%2)add(12,1.2,()=>F([fx,fy],[fx+Math.cos(a0)*1600,fy+Math.sin(a0)*1600],[fx+Math.cos(a0+.1)*1600,fy+Math.sin(a0+.1)*1600]));}
    cut(172,.8,()=>{for(let a=.08;a<1.7;a+=.05)S(2.2,[fx,fy],[fx+Math.cos(a)*1600,fy+Math.sin(a)*1600]);});
    for(const [x,y,s,d,t] of [[640,205,.9,1,-.3],[712,172,1,1,-.15],[786,214,.85,1,-.25],[856,170,1,-1,.2],[920,236,.8,-1,.1],[690,292,.75,1,-.4]])bird(x,y,s,d,t);
    const lines=['BŪK PAGARBINTAS','MANO VIEŠPATIE SU','VISA SAVO KŪRINIJA','YPAČ SU ŠVIESIĄJA','SESE SAULE','BŪK PAGARBINTAS','MANO VIEŠPATIE','PER BROLĮ MĖNULĮ','IR SESES ŽVAIGŽDES'];
    set(104,3,()=>g.fillRect(PX[1]+8,PY+372,PW-16,lines.length*42+26));
    add(76,1.1,()=>{g.font='700 37px Georgia, "Times New Roman", serif';g.textAlign='center';g.textBaseline='middle';lines.forEach((t,i)=>g.fillText(t,PX[1]+PW/2,PY+405+i*42,PW-26));});
    function lamb(x,y,s,dir){
      g.save();g.translate(x,y);g.scale(s*dir,s);
      add(50,7,()=>E(0,0,54,30));
      add(12,3,()=>{for(let k=0;k<14;k++){const a=k/14*Math.PI*2;E(Math.cos(a)*40,Math.sin(a)*20-4,15,13);}for(let k=0;k<6;k++)E(-24+k*10,-8+(k%2)*10,12,11);});
      add(44,2,()=>{for(const lx of [-34,-18,22,36])S(8,[lx,18],[lx+(lx>0?2:-2),68]);});
      add(54,3,()=>E(-58,-30,15,23,.55));
      add(40,1.5,()=>{E(-46,-48,13,5,-.35);E(-71,-46,12,5,.5);});
      cut(140,.6,()=>{E(-63,-33,2.6,2);S(1.4,[-70,-16],[-64,-12]);});
      g.restore();
    }
    lamb(PX[1]+246,PY+900,1.3,-1);lamb(PX[1]+112,PY+1030,1.2,1);lamb(PX[1]+292,PY+1080,1.28,-1);
  });
  // derived maps: normals from slope, colour from height and cavities
  const H=g.getImageData(0,0,W,Hc).data;
  const bc=cv(W,Hc),bg=bc.getContext('2d');bg.filter='blur(7px)';bg.drawImage(hc,0,0);const B=bg.getImageData(0,0,W,Hc).data;
  const nc=cv(W,Hc),ng=nc.getContext('2d'),N=ng.createImageData(W,Hc),cc=cv(W,Hc),cg=cc.getContext('2d'),C=cg.createImageData(W,Hc);
  const k=.05,ph=new Float32Array(W).map(()=>rand()*6.3);
  for(let y=0;y<Hc;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4,xl=x?i-4:i,xr=x<W-1?i+4:i,yu=y?i-W*4:i,yd=y<Hc-1?i+W*4:i;
    let nx=-(H[xr]-H[xl])*k,ny=(H[yd]-H[yu])*k;const l=Math.hypot(nx,ny,1);
    N.data[i]=(nx/l*.5+.5)*255;N.data[i+1]=(ny/l*.5+.5)*255;N.data[i+2]=(1/l*.5+.5)*255;N.data[i+3]=255;
    const h=H[i]/255,cav=Math.max(0,(B[i]-H[i])/255);
    const grain=.5+.5*Math.sin(x*.21+ph[x]+Math.sin(y*.006+x*.013)*2.4);
    const f=Math.max(.22,(.66+.5*h-cav*2)*(.9+.14*grain));
    C.data[i]=Math.min(255,204*f);C.data[i+1]=Math.min(255,140*f);C.data[i+2]=Math.min(255,74*f);C.data[i+3]=255;
  }
  ng.putImageData(N,0,0);cg.putImageData(C,0,0);
  const t=(c,s)=>{const x=tex(c,s,false);x.anisotropy=8;return x;};
  return new THREE.MeshStandardMaterial({map:t(cc,true),normalMap:t(nc,false),displacementMap:t(hc,false),displacementScale:.034,roughness:.56,metalness:0});
}
// --- Domus Pacis (the Bernardine friary) south of the church, its yards, and a level site ---
const JLEV=29.8; // the whole church block sits on one level plane
function jGrade(x,z,h){
  if(x< -280||x> -40||z< -200||z>40)return h;
  const [u,v]=jLocal(x,z);
  const d=Math.min(Math.hypot(Math.max(-29-u,0,u-62),Math.max(-8-v,0,v-92)),
    Math.hypot(Math.max(-14-u,0,u-66),Math.max(88-v,0,v-122))); // + the car park and the paved parking square south of it, out to the service road
  const B=16;                 // wide soft bank: the site sits at the street level of Papilio g., the land falls away west and north
  if(d>=B)return h;
  const t=1-d/B,f=t*t*(3-2*t);
  return h+(JLEV-h)*f;
}
// OSM service roads over the friary car yard and car park are left out: those surfaces are laid by hand
function jRoadSkip(x,z){if(x< -280||x> -40||z< -200||z>40)return false;const [u,v]=jLocal(x,z);return u>-16&&u<31&&v>60&&v<116;}
const jSkip=(x,z)=>{const [u,v]=jLocal(x,z);return u>-26&&u<52&&v>18&&v<82;};
const inDomus=(x,z,m=0)=>{const [u,v]=jLocal(x,z);return u>-1-m&&u<51+m&&v>26.5-m&&v<57.5+m&&!(u>14.5&&u<34.5&&v>27&&v<42.5);};
// Facade bays painted at 64 px per metre: fieldstone plinth, two brick storeys with
// white Gothic niches, a plastered top storey with round-headed windows.
function jFacade(kind){
  const P=64,spec={mon:[3.4,12],house:[3.2,7.2],shed:[4.6,3.2],brick:[3,4.2]}[kind],[bay,eav]=spec;
  const W=Math.round(bay*P),Hh=Math.round((eav+1)*P),c=cv(W,Hh),g=c.getContext('2d'),r=rng(kind.length*91+7);
  const Y=y=>(eav-y)*P,X=x=>x*P;
  const rect=(col,x0,y0,x1,y1)=>{g.fillStyle=col;g.fillRect(X(x0),Y(y1),X(x1-x0),(y1-y0)*P);};
  function bricks(y0,y1){
    rect('#b9a48f',0,y0,bay,y1);
    const bh=.075*P;let row=0;
    for(let py=Y(y1);py<Y(y0);py+=bh,row++){
      const off=(row%2)*.13*P;
      for(let px=-off;px<W;px+=.26*P){
        const k=r();g.fillStyle=k<.08?'#6f3326':k<.5?'#a4523a':k<.8?'#b3603f':'#94452f';
        g.fillRect(px+1,py+1,.26*P-2,bh-2);
      }
    }
    for(let i=0;i<5;i++){g.fillStyle=`rgba(225,215,200,${.25+r()*.35})`;const w=(.3+r()*.8)*P;g.fillRect(r()*W,Y(y0+.3+r()*(y1-y0-.6)),w,(.2+r()*.6)*P);}
  }
  function plaster(col,y0,y1){rect(col,0,y0,bay,y1);for(let i=0;i<300;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},.035)`;g.fillRect(r()*W,Y(y0)-r()*(y1-y0)*P,2+r()*7,2+r()*7);}}
  function stones(y0,y1){rect('#6d675f',0,y0,bay,y1);for(let i=0;i<90;i++){const cols=['#8f887d','#a19a8e','#77716a','#9a8f80','#857e76'];g.fillStyle=cols[(r()*5)|0];g.beginPath();g.ellipse(r()*W,Y(y0)-r()*(y1-y0)*P,(.12+r()*.14)*P,(.08+r()*.08)*P,r()*3,0,7);g.fill();}}
  function win(cx,sill,w,h,top,frame,rim=0){
    const path=(i)=>{g.beginPath();const x0=X(cx-w/2)-i,x1=X(cx+w/2)+i,yb=Y(sill)+i,yt=Y(sill+h)-i;
      if(top==='round'){const rr=(x1-x0)/2;g.moveTo(x0,yb);g.lineTo(x0,yt+rr);g.arc((x0+x1)/2,yt+rr,rr,Math.PI,0);g.lineTo(x1,yb);}
      else if(top==='point'){g.moveTo(x0,yb);g.lineTo(x0,yt+(x1-x0)*.55);g.quadraticCurveTo(x0,yt,(x0+x1)/2,yt-2);g.quadraticCurveTo(x1,yt,x1,yt+(x1-x0)*.55);g.lineTo(x1,yb);}
      else g.rect(x0,yt,x1-x0,yb-yt);g.closePath();};
    if(rim){g.fillStyle=frame;path(rim);g.fill();}
    if(top==='niche'){return;}
    g.fillStyle='#262c31';path(0);g.fill();
    g.strokeStyle='#e9e6df';g.lineWidth=3;path(0);g.stroke();
    g.lineWidth=2.5;g.beginPath();g.moveTo(X(cx),Y(sill));g.lineTo(X(cx),Y(sill+h)+4);g.moveTo(X(cx-w/2),Y(sill+h*.62));g.lineTo(X(cx+w/2),Y(sill+h*.62));g.stroke();
    g.fillStyle='rgba(150,180,200,.18)';g.fillRect(X(cx-w/2)+4,Y(sill+h)+8,X(w/2)-8,(h*.5)*P);
  }
  const niche=(cx,sill,w,h)=>{g.fillStyle='#eeebe3';g.beginPath();const x0=X(cx-w/2),x1=X(cx+w/2),yb=Y(sill),yt=Y(sill+h);g.moveTo(x0,yb);g.lineTo(x0,yt+(x1-x0)*.6);g.quadraticCurveTo(x0,yt,(x0+x1)/2,yt-3);g.quadraticCurveTo(x1,yt,x1,yt+(x1-x0)*.6);g.lineTo(x1,yb);g.closePath();g.fill();g.strokeStyle='#8a4a36';g.lineWidth=3;g.stroke();};
  if(kind==='mon'){
    plaster('#cfcfcb',8.1,eav);bricks(.8,8.1);stones(-1,.8);
    rect('#ecebe5',0,7.85,bay,8.2);rect('#8f8c86',0,7.8,bay,7.86);
    rect('#e7e5df',0,11.55,bay,eav);rect('#7d7a74',0,11.45,bay,11.56);
    win(bay/2,8.7,1.05,2.0,'round','#e6e4de',9);
    niche(.42,4.6,.42,2.1);niche(bay-.42,4.6,.42,2.1);
    win(bay/2,5.0,1.0,1.6,'rect','#efece4',10);
    niche(.55,1.2,.5,2.2);niche(bay-.55,1.2,.5,2.2);
    win(bay/2,1.5,.7,1.5,'point','#efece4',7);
  }else if(kind==='house'){
    plaster('#eeece6',0,eav);stones(-1,.35);rect('#f7f6f2',0,eav-.35,bay,eav);rect('#c9c6bf',0,3.55,bay,3.7);
    win(bay/2,1.0,1.1,1.6,'rect','#ffffff',6);win(bay/2,4.4,1.1,1.6,'rect','#ffffff',6);
  }else if(kind==='shed'){
    plaster('#cfcbc3',-1,eav);rect('#8c8f91',.4,0,bay-.4,2.5);for(let i=1;i<9;i++)rect('#6f7274',.4,i*.28,bay-.4,i*.28+.03);
  }else{
    bricks(-1,eav);rect('#ece9e1',0,3.3,bay,3.55);win(bay/2,1.1,.6,1.05,'round','#ece9e1',6);
  }
  const t=tex(c,true);t.wrapT=THREE.ClampToEdgeWrapping;
  return {mat:new THREE.MeshStandardMaterial({map:t,roughness:.9,side:THREE.DoubleSide}),bay,eav};
}
// One painted facade per wall, drawn from the photos: fieldstone plinth, two brick storeys with
// white Gothic niches and framed windows, plastered top storey, and a plastered risalit under each gable.
// Paints a colour map and a height map side by side; the normal map comes from the height map.
function jWallMat(L,style,gts,seed){
  const lights=[];
  const E=12,P=style==='court'?30:40,W=Math.max(64,Math.round(L*P)),Hc=(E+1)*P;
  const c=cv(W,Hc),g=c.getContext('2d'),hc=cv(W,Hc),h=hc.getContext('2d'),r=rng(seed);
  const X=x=>x*P,Y=y=>(E-y)*P,pi=Math.PI;
  const hv=v=>`rgb(${v},${v},${v})`;
  const both=(col,v,path)=>{g.fillStyle=col;path(g);g.fill();h.fillStyle=hv(v);path(h);h.fill();};
  const R=(x0,y0,x1,y1)=>q=>{q.beginPath();q.rect(X(x0),Y(y1),X(x1-x0),(y1-y0)*P);};
  const A=(cx,y0,w,hh,kind)=>q=>{
    const x0=X(cx-w/2),x1=X(cx+w/2),yb=Y(y0),yt=Y(y0+hh),rw=(x1-x0)/2;q.beginPath();q.moveTo(x0,yb);
    if(kind==='round'){q.lineTo(x0,yt+rw);q.arc(x0+rw,yt+rw,rw,pi,0);}
    else if(kind==='point'){const s=rw*1.9;q.lineTo(x0,yt+s);q.quadraticCurveTo(x0,yt+s*.3,x0+rw,yt);q.quadraticCurveTo(x1,yt+s*.3,x1,yt+s);}
    else if(kind==='seg'){const s=rw*.5;q.lineTo(x0,yt+s);q.quadraticCurveTo(x0+rw,yt-s*.6,x1,yt+s);}
    else{q.lineTo(x0,yt);q.lineTo(x1,yt);}
    q.lineTo(x1,yb);q.closePath();};
  const clip=(path,fn)=>{g.save();h.save();path(g);g.clip();path(h);h.clip();fn();g.restore();h.restore();};
  const BC=['#a4523a','#b05d3e','#9a4a33','#b8674a','#8e4030','#c07052','#a85a40'];
  function bricks(x0,x1,y0,y1,diamond,dark=0){
    clip(R(x0,y0,x1,y1),()=>{
      both('#b3a18c',112,R(x0,y0,x1,y1));
      const bh=.077*P,bw=.27*P;let row=0;
      for(let py=Y(y1);py<Y(y0);py+=bh,row++){
        const off=(row%2)*bw/2;let col=0;
        for(let px=X(x0)-off;px<X(x1);px+=bw,col++){
          let cl=BC[(r()*BC.length)|0];
          if(diamond){const k=col*2+(row%2);if(((k+row)%16===0)||(((k-row)%16)+16)%16===0)cl='#4f2b22';}
          if(dark&&r()<dark)cl='#7c3627';
          g.fillStyle=cl;g.fillRect(px+.7,py+.7,bw-1.4,bh-1.2);
          h.fillStyle=hv(160+(r()*30|0));h.fillRect(px+.7,py+.7,bw-1.4,bh-1.2);
        }
      }
    });
  }
  function plaster(x0,x1,y0,y1,col,v=200){
    both(col,v,R(x0,y0,x1,y1));
    clip(R(x0,y0,x1,y1),()=>{
      for(let i=0;i<(x1-x0)*(y1-y0)*6;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},.04)`;g.fillRect(X(x0+r()*(x1-x0)),Y(y0+r()*(y1-y0)),3+r()*9,3+r()*9);}
      const gr=g.createLinearGradient(0,Y(y0+1.2),0,Y(y0));gr.addColorStop(0,'rgba(60,50,40,0)');gr.addColorStop(1,'rgba(60,50,40,.16)');g.fillStyle=gr;g.fillRect(X(x0),Y(y0+1.2),X(x1-x0),1.2*P);
    });
  }
  function stones(x0,x1,y0,y1){
    both('#5e5953',95,R(x0,y0,x1,y1));
    clip(R(x0,y0,x1,y1),()=>{
      const n=(x1-x0)*(y1-y0)*26;const SC=['#8f887d','#a19a8e','#77716a','#9a8f80','#857e76','#6f6a63','#a39788'];
      for(let i=0;i<n;i++){const cx=X(x0+r()*(x1-x0)),cy=Y(y0+r()*(y1-y0)),rx=(.1+r()*.14)*P,ry=(.07+r()*.08)*P,a=r()*3;
        g.fillStyle=SC[(r()*SC.length)|0];g.beginPath();g.ellipse(cx,cy,rx,ry,a,0,7);g.fill();
        const s=h.createRadialGradient(cx,cy,0,cx,cy,rx);s.addColorStop(0,hv(215));s.addColorStop(1,hv(130));h.fillStyle=s;h.beginPath();h.ellipse(cx,cy,rx,ry,a,0,7);h.fill();}
    });
  }
  // lime-plaster patches left on old brickwork
  function patches(x0,x1,y0,y1,n,vertical){
    for(let i=0;i<n;i++){
      const w=vertical?.25+r()*.35:.5+r()*1.6,hh=vertical?1+r()*2.6:.25+r()*.7,x=x0+r()*(x1-x0-w),y=y0+r()*(y1-y0-hh);
      g.fillStyle=`rgba(${222+r()*15|0},${212+r()*12|0},${196+r()*12|0},${.35+r()*.3})`;h.fillStyle=hv(178);
      for(const q of [g,h]){q.beginPath();const k=14;for(let j=0;j<k;j++){const t=j/k*2*pi,c=Math.cos(t),sn=Math.sin(t),m=1/Math.max(Math.abs(c),Math.abs(sn));q.lineTo(X(x+w/2+c*m*w/2*(.7+r()*.3)),Y(y+hh/2+sn*m*hh/2*(.6+r()*.4)));}q.closePath();q.fill();}
    }
  }
  function glass(cx,y0,w,hh,kind,cols=2,rows=3){
    lights.push({cx,y0,w,hh,kind,cols,rows});
    g.fillStyle='rgba(90,90,90,.9)';h.fillStyle=hv(225);R(cx-w/2-.08,y0-.12,cx+w/2+.08,y0)(g);g.fill();R(cx-w/2-.08,y0-.12,cx+w/2+.08,y0)(h);h.fill();
  }
  // a window set in a plastered surround with a shadowed reveal
  function win(cx,y0,w,hh,kind,surround,cols,rows,sc='#ebe8e1'){
    if(surround)both(sc,212,A(cx,y0-surround,w+2*surround,hh+2*surround,kind));
    both('#7e776d',100,A(cx,y0,w+.1,hh+.05,kind));
    glass(cx,y0+.03,w-.04,hh-.04,kind,cols,rows);
  }
  function niche(cx,y0,w,hh,kind='point',col='#ebe6dc'){
    both(col,128,A(cx,y0,w,hh,kind));
    clip(A(cx,y0,w,hh,kind),()=>{const gr=g.createLinearGradient(X(cx-w/2),0,X(cx+w/2),0);gr.addColorStop(0,'rgba(0,0,0,.18)');gr.addColorStop(.35,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X(cx-w/2),Y(y0+hh),X(w),hh*P);});
    g.strokeStyle='rgba(110,50,35,.7)';g.lineWidth=2;A(cx,y0,w,hh,kind)(g);g.stroke();
  }
  function brickArch(cx,y0,w,hh,kind){both('#8e4532',185,A(cx,y0,w+.36,hh+.2,kind));}

  // East courtyard wall with the lift, after the courtyard photo: to the south of the lift two brick storeys
  // with white-framed round-arched windows under a weathered plastered top storey; to the north the old
  // wall, brick to the eaves with scraps of plaster, small niches and a round vent.
  function yardWall(){
    const LS=10.3,LN=12.3;                      // lift between LS and LN metres from the south end
    stones(0,L,-1,.3);
    bricks(0,L,.3,8.0,false,.05);
    plaster(0,LS+.2,8.0,E,'#d8cfbd');
    clip(R(0,8,LS+.2,E),()=>{for(let i=0;i<40;i++){g.fillStyle='rgba(90,75,55,'+(.05+r()*.08)+')';g.fillRect(X(r()*LS),Y(8+r()*3.5),(.3+r()*1.6)*P,(.2+r()*1.4)*P);}});
    both('#a59a8a',205,R(0,7.88,LS+.2,8.1));g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,Y(7.88),X(LS+.2),3);
    bricks(LS+.2,L,8.0,E,false,.12);
    for(let i=0;i<9;i++){const x=LN+r()*(L-LN-1.2),y=9+r()*2.3,w=.6+r()*1.8,hh=.25+r()*.6;
      g.fillStyle='rgba('+(214+r()*20|0)+','+(204+r()*18|0)+','+(186+r()*16|0)+',.9)';h.fillStyle=hv(182);
      for(const q of [g,h]){q.beginPath();for(let j=0;j<12;j++){const t=j/12*2*pi,c=Math.cos(t),sn=Math.sin(t),m=1/Math.max(Math.abs(c),Math.abs(sn));q.lineTo(X(x+w/2+c*m*w/2*(.7+r()*.3)),Y(y+hh/2+sn*m*hh/2*(.5+r()*.5)));}q.closePath();q.fill();}}
    g.fillStyle='rgba(40,30,25,.35)';g.fillRect(X(LN),Y(9.6),X(L-LN),3);
    patches(LN,L,.6,8,6,false);
    // ground floor: five double-light round-arched windows in thick white frames
    for(const x of [.9,2.6,4.6,6.6,8.6]){
      both('#f3f1ec',222,A(x,1.05,1.42,2.2,'round'));
      both('#7e776d',100,A(x,1.2,1.06,1.9,'round'));
      glass(x,1.23,1.0,1.84,'round',2,2);
    }
    // first floor: a big white-framed round window, small dark arched windows with brick arches
    both('#f3f1ec',222,A(8.4,4.75,1.6,1.8,'round'));both('#7e776d',100,A(8.4,4.92,1.22,1.48,'round'));glass(8.4,4.95,1.16,1.42,'round',2,2);
    for(const x of [6.4,9.8]){brickArch(x,5.1,.72,1.25,'round');both('#7e776d',100,A(x,5.1,.74,1.25,'round'));glass(x,5.12,.68,1.2,'round',1,2);}
    // top storey: three plain windows with white frames
    for(const x of [5.0,6.9,9.0])win(x,9.0,.95,1.5,'rect',.1,2,3,'#f6f5f1');
    // old wall north of the lift
    for(const x of [13.2,14.3])niche(x,1.3,.62,1.55,'round','#d9d0c1');
    brickArch(14.9,5.4,.55,1.0,'round');both('#7e776d',100,A(14.9,5.4,.56,1.0,'round'));glass(14.9,5.42,.5,.95,'round',1,1);
    both('#2a2522',60,q=>{q.beginPath();q.arc(X(15.7),Y(6.4),.13*P,0,7);});
    both('#2a2522',60,q=>{q.beginPath();q.arc(X(13.6),Y(9.9),.17*P,0,7);});
    // eaves: a dark gutter line along the top
    both('#3d3632',190,R(0,11.82,L,E));
  }
  if(style==='yard')yardWall();else{
  const TOP={east:'#e0ddd5',south:'#c5c7c8',west:'#c5c7c8',court:'#dcd7cb'}[style];
  const PL=style==='east'?1.0:style==='court'?.35:.6, BAND=7.9;
  // base layers
  bricks(0,L,PL,BAND+.1,style==='east',style==='court'?0:.04);
  if(style==='court')bricks(0,L,-1,PL,false,.2);else stones(0,L,-1,PL);
  plaster(0,L,BAND,E,TOP);
  if(style!=='east')patches(0,L,PL+.2,BAND-.2,Math.round(L*(style==='court'?.3:.55)),false);
  else patches(0,L,PL+.2,BAND-.2,Math.round(L*.35),true);
  // gable risalits
  const RW=4.7,inR=x=>gts.some(t=>Math.abs(x-t*L)<RW+.35);
  for(const t of gts){
    const cx=t*L;
    if(style!=='east')plaster(cx-2.2,cx+2.2,PL,BAND,TOP);
    for(const s of [-1,1]){
      if(style!=='east')for(const d of [2.2])both('#e9e6df',225,R(cx+s*d-.21,PL,cx+s*d+.21,BAND));
    }
    // top storey: round-headed windows between the pilasters
    for(const d of [-3.4,-1.1,1.1,3.4]){
      if(style==='east')both('#d3d0c7',150,A(cx+d,8.45,1.45,2.55,'round'));
      win(cx+d,8.75,.95,1.95,'round',style==='east'?0:.1,2,3);
    }
    if(style==='east'){
      for(const d of [-2.6,2.6]){brickArch(cx+d,5.0,.75,1.45,'seg');win(cx+d,5.0,.75,1.45,'seg',0,2,2);}
    }else{
      for(const d of [-1.1,1.1])win(cx+d,4.7,.85,1.6,'round',.1,2,3);
      for(const d of [-3.5,3.5])win(cx+d,4.9,.95,1.45,'rect',.14,2,3);
      win(cx,1.0,1.1,2.3,'round',.12,2,3);
      for(const d of [-3.5,3.5])niche(d+cx,1.2,.55,2.4);
    }
  }
  // regular bays
  const n=Math.max(1,Math.round((L-1)/3.25)),bw=(L-1)/n;
  for(let i=0;i<n;i++){
    const cx=.5+(i+.5)*bw;if(inR(cx))continue;
    const p1=r(),p2=r();
    if(style==='east'){
      both('#d3d0c7',150,A(cx,8.45,1.45,2.55,'round'));win(cx,8.75,.95,1.95,'round',0,2,3);
      if(p1<.62){brickArch(cx,5.0,.78,1.45,'seg');win(cx,5.0,.78,1.45,'seg',0,2,2);}
      else if(p1<.8)niche(cx,4.8,.6,2.0,'seg','#cfc6b6');
      if(p2<.72){brickArch(cx,PL+.4,1.1,2.1,'round');win(cx,PL+.4,1.1,2.1,'round',0,2,3);}
      else niche(cx,PL+.3,.9,2.3,'round','#8a4533');
    }else{
      const cw=style==='court'?.85:.95;
      win(cx,8.8,cw,1.45,'rect',.12,2,3);
      if(p1<.38)win(cx,4.75,1.0,1.45,'rect',.2,2,3);
      else if(p1<.72){niche(cx-.45,4.5,.5,2.5);niche(cx+.45,4.5,.5,2.5);}
      else{both('#ebe8e1',212,A(cx,4.35,1.2,2.9,'point'));win(cx,4.6,.72,2.1,'point',0,2,3);}
      if(p2<.42){both('#ebe8e1',212,R(cx-.75,PL+.25,cx+.75,PL+2.95));both('#d8d3c9',160,A(cx,PL+.4,1.15,2.4,'point'));win(cx,PL+.6,.85,1.45,'rect',0,2,3);}
      else if(p2<.74){niche(cx-.45,PL+.3,.52,2.6);niche(cx+.45,PL+.3,.52,2.6);}
      else if(p2<.88){both('#7d3a2b',90,A(cx,PL,1.2,2.55,'round'));both('#51463d',70,A(cx,PL,.95,2.3,'round'));}
      else niche(cx,PL+.4,.62,2.3);
    }
  }
  // string course and cornice
  both('#ece9e2',222,R(0,BAND-.12,L,BAND+.16));g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,Y(BAND-.12),W,3);
  both('#efede8',230,R(0,11.42,L,E));g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,Y(11.42),W,4);
  both('#d9d6cf',205,R(0,11.62,L,11.75));
  // corner pilaster strips
  for(const x of [0,L-.38])if(style!=='court')both('#bdb9b0',190,R(x,BAND,x+.38,11.42));
  }
  // normal map from the height map
  const H=h.getImageData(0,0,W,Hc).data,nc=cv(W,Hc),ng=nc.getContext('2d'),N=ng.createImageData(W,Hc),k=.035;
  for(let y=0;y<Hc;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4,xl=x?i-4:i,xr=x<W-1?i+4:i,yu=y?i-W*4:i,yd=y<Hc-1?i+W*4:i;
    const nx=-(H[xr]-H[xl])*k,ny=(H[yd]-H[yu])*k,l=Math.hypot(nx,ny,1);
    N.data[i]=(nx/l*.5+.5)*255;N.data[i+1]=(ny/l*.5+.5)*255;N.data[i+2]=(1/l*.5+.5)*255;N.data[i+3]=255;
  }
  ng.putImageData(N,0,0);
  const t=(cc,s)=>{const x=tex(cc,s,false);x.anisotropy=8;return x;};
  return {lights,material:new THREE.MeshStandardMaterial({map:t(c,true),normalMap:t(nc,false),roughness:.88,side:THREE.DoubleSide})};
}
function jMonastery(grp){
  const part=castleParts(grp),pi=Math.PI;
  const mat=(color,opt={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...opt});
  const ts=setTex(castleTex().tiles),tile=mat(0xffd9cc,{map:ts.map,normalMap:ts.normal,roughnessMap:ts.rough,side:THREE.DoubleSide});
  const bs=cathedralBrick(),brick=mat(0xf5dfd1,{map:bs.map,normalMap:bs.normal,roughnessMap:bs.rough,side:THREE.DoubleSide});
  const white=mat(0xeeebe4,{side:THREE.DoubleSide}),grey=mat(0xcfcfcb,{side:THREE.DoubleSide}),dark=mat(0x262b30,{roughness:.35});
  const pipe=mat(0x3a3330,{metalness:.4,roughness:.5}),metal=mat(0x777c80,{metalness:.5,roughness:.55,side:THREE.DoubleSide}),brown=mat(0x5b4a42,{metalness:.3,roughness:.6,side:THREE.DoubleSide});
  const F={mon:jFacade('mon'),house:jFacade('house'),shed:jFacade('shed'),brick:jFacade('brick')};
  // A single double-sided surface per triangle avoids coincident opposing faces.
  const geo=(pos,uv)=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();return g;
  };
  // GTAO uses front faces for depth even on double-sided tiles. Wind each
  // slope upward so the pass sees the roof instead of the rooms below it.
  function roofGeo(pos,uv){
    for(let i=0,j=0;i<pos.length;i+=9,j+=6){
      const ny=(pos[i+5]-pos[i+2])*(pos[i+6]-pos[i])
              -(pos[i+3]-pos[i])*(pos[i+8]-pos[i+2]);
      if(ny>=0)continue;
      for(let k=i+3;k<i+6;k++)[pos[k],pos[k+3]]=[pos[k+3],pos[k]];
      for(let k=j+2;k<j+4;k++)[uv[k],uv[k+2]]=[uv[k+2],uv[k]];
    }
    return geo(pos,uv);
  }
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const GP=[[-0.2,38.15],[24.15,57.11],[46.38,47.42]];let wseed=11;
  const pane=mat(0x7794ac,{roughnessMap:paneFinish(false).roughnessMap,side:THREE.DoubleSide,roughness:.23,transparent:true,opacity:.29,depthWrite:false});
  const reveals=mat(0x958477,{side:THREE.DoubleSide});
  function facade(a,b,f,T=12){
    if(f===null)return;
    if(typeof f==='string'){
      const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,gts=[];
      for(const p of GP){const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L,off=Math.abs((p[0]-a[0])*dz-(p[1]-a[1])*dx);if(off<.6&&t>0&&t<1)gts.push(t);}
      const {lights,material}=jWallMat(L,f,gts,wseed+=7);
      const shell=new THREE.Shape();
      shell.moveTo(0,-1);shell.lineTo(L,-1);shell.lineTo(L,T);shell.lineTo(0,T);shell.closePath();
      const M=new THREE.Matrix4().makeRotationY(Math.atan2(-dz,dx)).setPosition(a[0],0,a[1]);
      const dir=f==='south'||f==='court'&&dz===0?-1:1;
      const block=(m,x,y,d,w,h,b)=>part(m,new THREE.BoxGeometry(w,h,b).translate(x,y,d*dir).applyMatrix4(M));
      for(const {cx,y0,w,hh,kind,cols,rows} of lights){
        const type=kind==='round'?'arch':kind==='point'?'lancet':'rect';
        const opening=winOutline(type,cx,y0,w,hh);
        shell.holes.push(opening);
        const ring=opening.getPoints(10), outline=new THREE.Shape(ring);
        part(pane,new THREE.ShapeGeometry(outline).translate(0,0,-.17*dir).applyMatrix4(M));
        const edges=[],uvs=[];
        for(let i=1;i<ring.length;i++){
          const a=ring[i-1],b=ring[i];
          edges.push(a.x,a.y,0,b.x,b.y,0,b.x,b.y,-.2*dir,a.x,a.y,0,b.x,b.y,-.2*dir,a.x,a.y,-.2*dir);
          uvs.push(0,0,1,0,1,1,0,0,1,1,0,1);
        }
        part(reveals,geo(edges,uvs).applyMatrix4(M));
        const frame=f==='yard'&&y0<3?white:pipe;
        for(let i=1;i<cols;i++)block(frame,cx-w/2+w*i/cols,y0+hh/2,-.13,.052,hh,.08);
        for(let i=1;i<rows;i++)block(frame,cx,y0+hh*i/rows*(type==='rect'?1:.81),-.13,w,.042,.08);
        block(metal,cx,y0-.045,.015,w+.18,.09,.38);
      }
      const wall=new THREE.ShapeGeometry(shell,10),{position,uv}=wall.attributes;
      for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/L,(position.getY(i)+1)/13);
      part(material,wall.applyMatrix4(M));
      if(f!=='yard')for(const y of [7.94,11.58,11.79])block(y===11.79?pipe:grey,L/2,y,.04,L,.12,.19);
      return;
    }
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/f.bay)),U=n,y0=-1,y1=f.eav;
    part(f.mat,geo([a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y0,a[1],b[0],y1,b[1],a[0],y1,a[1]],[0,0,U,0,U,1,0,0,U,1,0,1]));
  }
  // walls, gable ends and a pitched roof over a quad p0,p1 | p3,p2, ridge from mid(p0,p3) to mid(p1,p2)
  // hip: [start, end] true turns that end into a hipped slope instead of a gable
  function wing(q,f,ridge,roofM,gableM,over=.45,hip=[false,false],walls){
    const [p0,p1,p2,p3]=q,e=f.eav;
    [[p0,p1],[p1,p2],[p2,p3],[p3,p0]].forEach(([a,b],i)=>facade(a,b,walls?walls[i]:f));
    let R0=mid(p0,p3),R1=mid(p1,p2);
    const rd=[R1[0]-R0[0],R1[1]-R0[1]],rl0=Math.hypot(...rd),ux=rd[0]/rl0,uz=rd[1]/rl0;
    const hw0=Math.hypot(p0[0]-p3[0],p0[1]-p3[1])/2,hw1=Math.hypot(p1[0]-p2[0],p1[1]-p2[1])/2;
    if(hip[0])R0=[R0[0]+ux*hw0,R0[1]+uz*hw0];
    if(hip[1])R1=[R1[0]-ux*hw1,R1[1]-uz*hw1];
    const rl=Math.hypot(R1[0]-R0[0],R1[1]-R0[1]);
    // eaves corners, shared by the long slopes and the hipped ends so their edges meet exactly
    const corner=(p,start)=>{const nx=-uz,nz=ux,s=((p[0]-R0[0])*nx+(p[1]-R0[1])*nz)>0?1:-1,k=start?1:-1;
      return [p[0]+s*nx*over-ux*over*k,e-over*(ridge-e)/(start?hw0:hw1),p[1]+s*nz*over-uz*over*k];};
    for(const [a,b,R,h,st] of [[p0,p3,R0,hip[0],true],[p1,p2,R1,hip[1],false]]){
      if(!h){part(gableM,geo([a[0],e,a[1],b[0],e,b[1],R[0],ridge,R[1]],[0,0,1,0,.5,1]));continue;}
      const A=corner(a,st),B=corner(b,st),hw=st?hw0:hw1,hs=Math.hypot(hw,ridge-e)/2;
      part(roofM,roofGeo([...A,...B,R[0],ridge,R[1]],[-hw/2,0,hw/2,0,0,hs]));
    }
    for(const [a,b] of [[p0,p1],[p3,p2]]){
      const A=[...corner(a,true),hw0],B=[...corner(b,false),hw1],r0=hip[0]?[R0[0],ridge,R0[1]]:[R0[0]-ux*over,ridge,R0[1]-uz*over],r1=hip[1]?[R1[0],ridge,R1[1]]:[R1[0]+ux*over,ridge,R1[1]+uz*over];
      const s=Math.hypot(A[3]+over,ridge-A[1])/2,al=x=>((x[0]-R0[0])*ux+(x[2]-R0[1])*uz)/2;
      part(roofM,roofGeo([A[0],A[1],A[2],B[0],B[1],B[2],r1[0],r1[1],r1[2],A[0],A[1],A[2],r1[0],r1[1],r1[2],r0[0],r0[1],r0[2]],
        [al(A),0,al(B),0,al(r1),s,al(A),0,al(r1),s,al(r0),s]));
      part(pipe,new THREE.BoxGeometry(.16,.16,1).scale(1,1,rl+2*over).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(ux,uz))).translate((A[0]+B[0])/2,A[1]-.08,(A[2]+B[2])/2));
    }
    return {R0,R1};
  }
  // a frame at point p on a wall a->b, x along the wall, z out of the building (away from c)
  function frameAt(a,b,t,c){
    const ax=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...ax),X=new THREE.Vector3(ax[0]/l,0,ax[1]/l);
    let Z=new THREE.Vector3(-X.z,0,X.x);const p=[a[0]+ax[0]*t,a[1]+ax[1]*t];
    if((c[0]-p[0])*Z.x+(c[1]-p[1])*Z.z>0){Z.negate();X.negate();}
    return new THREE.Matrix4().makeBasis(X,new THREE.Vector3(0,1,0),Z).setPosition(p[0],0,p[1]);
  }
  const at=(m,M,g)=>part(m,g.applyMatrix4(M));
  // Baroque dormer gable: scrolls, pilasters, cornices, oculus or a niche with a statue
  function gable(M,e,niche,back=-6){
    const s=new THREE.Shape();
    s.moveTo(4.7,0);s.lineTo(4.7,.9);s.lineTo(3.5,.9);s.quadraticCurveTo(3.5,2.3,2.45,2.5);s.lineTo(2.45,3.55);
    s.quadraticCurveTo(2.45,4.9,1.15,5.15);s.lineTo(1.15,5.6);s.absarc(0,5.6,1.15,0,pi,false);
    s.lineTo(-1.15,5.15);s.quadraticCurveTo(-2.45,4.9,-2.45,3.55);s.lineTo(-2.45,2.5);s.quadraticCurveTo(-3.5,2.3,-3.5,.9);
    s.lineTo(-4.7,.9);s.lineTo(-4.7,0);s.closePath();
    at(white,M,new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false,curveSegments:10}).translate(0,e,-.3));
    for(const [w,y] of [[9.7,0],[9.6,.9],[5.2,2.5],[2.6,3.6]])at(white,M,new THREE.BoxGeometry(w,.18,.62).translate(0,e+y,-.05));
    for(const x of [-2.2,2.2,-4.4,4.4])at(white,M,new THREE.BoxGeometry(.42,Math.abs(x)>3?.9:2.5,.62).translate(x,e+(Math.abs(x)>3?.45:1.25),-.04));
    for(const x of [-2.2,2.2])at(white,M,new THREE.BoxGeometry(.4,4,.4).translate(x,e-2,.15));
    for(const x of [-4.6,4.6])at(white,M,new THREE.BoxGeometry(.42,4,.4).translate(x,e-2,.15));
    at(dark,M,new THREE.TorusGeometry(1.15,.095,8,36,pi).translate(0,e+5.6,.23));
    for(const sign of [-1,1]){
      const arr=s.getPoints(20).filter(p=>p.y>.85&&p.y<=5.61&&sign*p.x>=1.14);
      at(grey,M,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arr.map(p=>new THREE.Vector3(p.x,e+p.y,.23))),48,.083,8));
    }
    if(niche){
      at(dark,M,new THREE.CircleGeometry(.42,20).translate(0,e+4.55,.21));
      at(mat(0x3c4652),M,new THREE.BoxGeometry(.9,1.7,.2).translate(0,e+2.55,.22));
      at(mat(0xe9e6de),M,new THREE.CylinderGeometry(.13,.31,1.08,14).translate(0,e+2.5,.42));
      at(mat(0xe9e6de),M,new THREE.SphereGeometry(.15,10,8).translate(0,e+3.17,.43));
    }else{
      at(white,M,new THREE.TorusGeometry(.62,.1,8,24).translate(0,e+3.2,.22));
      at(dark,M,new THREE.CircleGeometry(.55,24).translate(0,e+3.2,.21));
      for(let i=0;i<4;i++)at(white,M,new THREE.BoxGeometry(1.1,.05,.05).rotateZ(i*pi/4).translate(0,e+3.2,.24));
    }
    // dormer roof back into the main slope
    // back: how far the dormer roof runs into the main roof; it must end before it comes out of the far slope
    for(const sg of [-1,1]){
      const A=[sg*4.8,e+.05,.02],B=[0,e+5.05,.02],C=[0,e+5.05,back],D=[sg*4.8,e+.05,back];
      const g=roofGeo([...A,...B,...C,...A,...C,...D],[0,0,0,3.5,3.3,3.5,0,0,3.3,3.5,3.3,0]);
      at(tile,M,g);
    }
  }
  const E=12,RID=18.4,C0=[24,41];
  // east wing: courtyard wall line and street wall line (u at v); its ridge runs down the middle and meets the south wing ridge at XR
  const CW=v=>36.6-(v-26.45)*1.2/16.55, EW=v=>50.4-(v-20.2)*5.5/37, XR=[(CW(50)+EW(50))/2,50];
  const S=[[-0.2,43],[44.3,43],[44.9,57.2],[-0.2,57]],Wn=[[-0.2,26.3],[-0.2,50],[14.1,50],[14.1,26.3]],Ea=[[40.8,20.2],[40.4,57.1],[44.9,57.2],[50.4,20.2]];
  // each wall once: walls hidden inside another wing or against the church are left out (no coplanar overlap)
  // the south wing runs into the east wing up to its ridge, so the two roofs meet in a valley
  facade(S[2],S[3],'south');
  facade(Wn[0],S[3],'west');
  facade([14.1,43],[14.1,26.2],'court');
  facade([14.1,43],[35.4,43],'court');
  part(brick,new THREE.BoxGeometry(.22,12.2,.3).translate(-.1,5.9,26.2));

  // Storey slabs behind the recessed panes, stopping at the cloister.
  for(const y of [.22,4.01,7.85,11.45]){
    for(const [x,z,w,d] of [[7,34.65,14.2,16.7],[22.1,50,44.5,13.95]]){
      part(dark,new THREE.BoxGeometry(w,.19,d).translate(x,y,z));
    }
    const slab=new THREE.Shape([[37.25,19.65],[EW(19.65),19.65],[EW(43),43],[35.45,43],[36.65,26.3],[37.25,26.3]].map(([u,v])=>new THREE.Vector2(u,-v)));
    part(dark,new THREE.ExtrudeGeometry(slab,{depth:.18,bevelEnabled:false}).rotateX(-pi/2).translate(0,y-.09,0));
  }
  // Roof windows: an aluminium frame, a dark room behind, and clear glass over it that mirrors the sky.
  const skyFrame=mat(0x8a8f93,{metalness:.6,roughness:.4}),skyRoom=mat(0x1d1a18,{roughness:.95});
  const skyGlass=new THREE.MeshStandardMaterial({color:0xa9c2d2,roughnessMap:paneFinish(false).roughnessMap,metalness:.24,roughness:.18,transparent:true,opacity:.38,depthWrite:false});
  // (u,y,v) a point on the roof; ax 'z' tilts about the v axis (slope along u), 'x' about the u axis
  function skylight(u,y,v,ax,ang,w=.78,h=1.15){
    const rot=g=>(ax==='z'?g.rotateZ(ang):g.rotateX(ang)).translate(u,y,v);
    const [W,D]=ax==='z'?[h,w]:[w,h];
    part(skyFrame,rot(new THREE.BoxGeometry(W+.14,.16,D+.14).translate(0,.04,0)));
    part(skyRoom,rot(new THREE.PlaneGeometry(W-.02,D-.02).rotateX(-Math.PI/2).translate(0,.125,0)));
    part(skyGlass,rot(new THREE.PlaneGeometry(W-.04,D-.04).rotateX(-Math.PI/2).translate(0,.165,0)));
    part(skyFrame,rot(new THREE.BoxGeometry(ax==='z'?.04:W,.03,ax==='z'?D:.04).translate(0,.17,0)));
  }
  // small zinc ventilation dormers seen in the aerial
  function vent(u,y,v,ax,ang){
    const s=new THREE.Shape([new THREE.Vector2(-.45,0),new THREE.Vector2(.45,0),new THREE.Vector2(0,.62)]);
    const g=new THREE.ExtrudeGeometry(s,{depth:1.1,bevelEnabled:false}).translate(0,-.05,-.55);
    if(ax==='z')g.rotateY(Math.PI/2);
    part(metal,(ax==='z'?g.rotateZ(ang):g.rotateX(ang)).translate(u,y,v));
  }
  // East wing as in the aerial: one roof with equal slopes over the whole block, from the courtyard wall (the lift side)
  // to the street wall. Hipped at the south end over the street front; at the north it runs into the choir roof
  // (its gable end hidden inside), so nothing is left open against the choir and the nave.
  // The two wings make an L: the east wing ridge (same height as the south wing's) meets the south wing ridge at XR,
  // a hip runs from there down to the outer south-east corner and a valley down to the inner courtyard corner.
  // At the north the roof runs on into the choir roof, its open end hidden inside it.
  const onTri=(P,Q,R,u,v)=>{const d=(Q[2]-R[2])*(P[0]-R[0])+(R[0]-Q[0])*(P[2]-R[2]),a=((Q[2]-R[2])*(u-R[0])+(R[0]-Q[0])*(v-R[2]))/d,b=((R[2]-P[2])*(u-R[0])+(P[0]-R[0])*(v-R[2]))/d,c=1-a-b;return a>=-1e-6&&b>=-1e-6&&c>=-1e-6?a*P[1]+b*Q[1]+c*R[1]:null;};
  const eo=.45,ey=E-eo*(RID-E)/7,eu=eo/.9891;                     // eaves overhang and height, as on the south wing
  const X=[XR[0],RID,XR[1]],R17=[(CW(17)+EW(17))/2,RID,17];
  const Ne=[EW(17)+eu,ey,17],SEc=[EW(57.2+eo)+eu,ey,57.2+eo],Sx=[XR[0],ey,57.2+eo];
  const Nw=[CW(17)-eu,ey,17],IC=[CW(43-eo)-eu,ey,43-eo];
  const uvE=p=>[p[2]/2,(EW(p[2])+eu-p[0])*.78],uvW=p=>[p[2]/2,(p[0]-CW(p[2])+eu)*.78],uvS=p=>[p[0]/2,(57+eo-p[2])*.68];
  const tri=(a,b,c,f)=>part(tile,roofGeo([...a,...b,...c],[...f(a),...f(b),...f(c)]));
  // Shared valley corners and hip ridges. No hidden roof crossing the cloister.
  const westEnd=[6.95,RID,26],elbow=[6.95,RID,50];
  const nw=[-.65,ey,26],ne=[14.55,ey,26],sw=[-.65,ey,57.45],inner=[14.55,ey,42.55];
  const westUV=p=>[p[2]/2,(p[1]-ey)*.75],northUV=p=>[p[0]/2,(p[1]-ey)*.75];
  const quad=(a,b,c,d,uv)=>{tri(a,b,c,uv);tri(a,c,d,uv);};
  quad(nw,sw,elbow,westEnd,westUV);quad(ne,westEnd,elbow,inner,westUV);
  quad(inner,elbow,X,IC,northUV);quad(sw,Sx,X,elbow,uvS);
  for(const [a,b] of [[nw,sw],[ne,inner],[inner,IC],[sw,Sx],[westEnd,elbow],[elbow,X],[X,R17],[X,SEc],[sw,elbow],[IC,X],[inner,elbow]]){
    const l=new THREE.LineCurve3(new THREE.Vector3(...a),new THREE.Vector3(...b));
    part(pipe,new THREE.TubeGeometry(l,1,.085,8));
  }
  tri(Ne,SEc,X,uvE);tri(Ne,X,R17,uvE);           // street slope
  tri(Sx,SEc,X,uvS);                             // south slope carried on to the corner hip
  tri(Nw,IC,X,uvW);tri(Nw,X,R17,uvW);            // courtyard slope
  const yEa=(u,v)=>onTri(Nw,IC,X,u,v)??onTri(Nw,X,R17,u,v);
  for(const [a,b] of [[Ne,SEc],[Sx,SEc],[Nw,IC]]){const dx=b[0]-a[0],dz=b[2]-a[2];
    part(pipe,new THREE.BoxGeometry(.16,.16,Math.hypot(dx,dz)).rotateY(Math.atan2(dx,dz)).translate((a[0]+b[0])/2,ey-.08,(a[2]+b[2])/2));}
  facade(Ea[2],[EW(19.62),19.62],'east');
  {
    const LT=[[35.4,43],[CW(26.15),26.15]];
    facade(LT[0],LT[1],'yard',E);   // the courtyard wall with the lift, full height up to the eaves
    // roof lights on the courtyard slope, clear of the lift head and of the valley with the south wing
    for(const v of [22.5,25.5,36,38.6]){const u=CW(v)+2.3,sl=(yEa(u+.4,v)-yEa(u-.4,v))/.8;skylight(u,yEa(u,v),v,'z',Math.atan(sl));}
    for(const v of [29,41.6]){const M=frameAt(LT[0],LT[1],(43-v)/16.55,C0);at(pipe,M,new THREE.CylinderGeometry(.07,.07,E+.2,6).translate(0,E/2-.3,.14));}
  }
  // Glass lift (photos from the courtyard): a slim dark-framed glass shaft against the east wall,
  // glazed in stacked panels, with a glass head above the eaves under a pink mono-pitch roof
  // that reaches back over the lean-to (the box seen in the aerial).
  {
    const x0=34.35,x1=36.2,z0=30.7,z1=32.7,top=12.25,cx=(x0+x1)/2,cz=(z0+z1)/2;
    const lg=new THREE.MeshStandardMaterial({color:0x9fb6c0,metalness:.4,roughness:.05,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide});
    const fr=mat(0x26292b,{metalness:.55,roughness:.45}),car=mat(0xc9cdcf,{metalness:.55,roughness:.3});
    const pink=mat(0xd9ab9c,{roughness:.75,side:THREE.DoubleSide}),pinkRoof=mat(0xe2b4a6,{metalness:.35,roughness:.5,side:THREE.DoubleSide});
    const faces=(X0,X1,Z0,Z1,Y0,Y1,step,skipEast)=>{
      for(const [a,b] of [[[X0,Z0],[X0,Z1]],[[X0,Z0],[X1,Z0]],[[X0,Z1],[X1,Z1]],[[X1,Z0],[X1,Z1]]]){
        if(skipEast&&a[0]===X1&&b[0]===X1)continue;
        const L=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,rY=a[0]===b[0]?Math.PI/2:0;
        part(lg,new THREE.PlaneGeometry(L,Y1-Y0).rotateY(rY).translate(mx,(Y0+Y1)/2,mz));
        for(let y=Y0;y<=Y1+.01;y+=step)part(fr,new THREE.BoxGeometry(L+.1,.07,.1).rotateY(rY).translate(mx,y,mz));
      }
      for(const [x,z] of [[X0,Z0],[X0,Z1],[X1,Z0],[X1,Z1]])part(fr,new THREE.BoxGeometry(.13,Y1-Y0,.13).translate(x,(Y0+Y1)/2,z));
    };
    part(grey,new THREE.BoxGeometry(x1-x0+.25,.18,z1-z0+.25).translate(cx,.09,cz));
    faces(x0,x1,z0,z1,.18,top,(top-.18)/8,true);
    for(const z of [z0+.25,z1-.25])part(fr,new THREE.BoxGeometry(.07,top,.07).translate(x1-.22,top/2,z));
    part(car,new THREE.BoxGeometry(1.35,2.3,1.6).translate(cx-.05,3.9+1.15,cz));
    part(mat(0xfff1d2,{emissive:0xffe6b0,emissiveIntensity:.55}),new THREE.PlaneGeometry(1.0,1.8).rotateY(-Math.PI/2).translate(cx-.73,5.0,cz));
    part(fr,new THREE.BoxGeometry(1.35,.1,1.6).translate(cx-.05,6.25,cz));
    // head: glass box over the shaft, and a plastered link reaching back over the lean-to roof
    const hx0=34.0,hx1=36.7,hz0=30.1,hz1=33.3,h0=top,h1=15.6;
    faces(hx0,hx1,hz0,hz1,h0,h1,(h1-h0)/2,true);
    part(fr,new THREE.BoxGeometry(hx1-hx0+.1,.14,hz1-hz0+.1).translate((hx0+hx1)/2,h0,(hz0+hz1)/2));
    part(pink,new THREE.BoxGeometry(38.5-36.7,h1-11.8,hz1-hz0).translate(37.6,(h1+11.8)/2,(hz0+hz1)/2));
    part(lg,new THREE.PlaneGeometry(1.4,.9).translate(37.6,14.75,hz1+.01));part(lg,new THREE.PlaneGeometry(1.4,.9).translate(37.6,14.75,hz0-.01));
    // pink mono-pitch roof falling towards the courtyard
    const rx0=hx0-.35,rx1=38.9,rz0=hz0-.3,rz1=hz1+.3,ry0=h1+.12,ry1=h1+.62;
    // Closed wedge with a level soffit seated on the glazed head's top frame.
    const cap=new THREE.Shape();
    cap.moveTo(rx0,h1+.02);
    cap.lineTo(rx1,h1+.02);
    cap.lineTo(rx1,ry1);
    cap.lineTo(rx0,ry0);
    cap.closePath();
    part(pinkRoof,new THREE.ExtrudeGeometry(cap,{depth:rz1-rz0,bevelEnabled:false}).translate(0,0,rz0));
  }

  gable(frameAt([-0.2,26.3],[-0.2,50],.5,C0),E,false);          // west front (photo from the parking)
  gable(frameAt([-0.2,57],[44.9,57.2],.54,C0),E,false);        // south front
  const eastM=frameAt([50.4,20.2],[44.9,57.2],.7357,C0);
  gable(eastM,E,true,-4.6);                                        // east front with the statue niche
  // Main entrance of the Domus Pacis guest house under the east gable.
  at(white,eastM,new THREE.BoxGeometry(2.6,3.9,.35).translate(0,1.95,.12));
  {const s=new THREE.Shape();s.moveTo(-.75,0);s.lineTo(-.75,2.4);s.absarc(0,2.4,.75,pi,0,true);s.lineTo(.75,0);s.closePath();
   at(mat(0x1d2327,{roughness:.2,metalness:.3}),eastM,new THREE.ShapeGeometry(s,12).translate(0,.02,.31));}
  {
    const c=cv(512,256),g=c.getContext('2d');g.fillStyle='#2c2a27';g.fillRect(0,0,512,256);g.strokeStyle='#c9a45c';g.lineWidth=6;g.strokeRect(10,10,492,236);
    g.fillStyle='#e8d6a8';g.textAlign='center';g.font='700 66px Georgia, serif';g.fillText('DOMUS PACIS',256,98);
    g.font='600 34px Georgia, serif';g.fillText('Piligrimų namai',256,152);g.font='28px Georgia, serif';g.fillText('Svečių namai · Guest house',256,204);
    at(mat(0xffffff,{map:tex(c,true,false),roughness:.5}),eastM,new THREE.PlaneGeometry(1.1,.55).translate(1.95,1.85,.33));
  }
  for(const x of [-.74,0,.74])at(pipe,eastM,new THREE.BoxGeometry(.055,2.4,.08).translate(x,1.2,.36));
  for(const y of [.23,2.27])at(pipe,eastM,new THREE.BoxGeometry(1.52,.08,.08).translate(0,y,.36));
  at(metal,eastM,new THREE.BoxGeometry(.034,.65,.1).translate(.12,1.12,.43));
  at(pane,eastM,new THREE.PlaneGeometry(1.43,2).translate(0,1.24,.327));
  for(const [i,cols] of [[0,['#fdb913','#006a44','#c1272d']],[1,['#ffe000','#ffffff']],[2,['#ffffff','#c8102e']]]){
    const x=2.15+i*1.72,c=cv(96,64),g=c.getContext('2d');
    cols.forEach((cl,k)=>{g.fillStyle=cl;if(cols.length===3)g.fillRect(0,k*64/3,96,64/3+1);else g.fillRect(k*48,0,48,64);});
    const pole=new THREE.Matrix4().makeTranslation(x,3.98,.12).multiply(new THREE.Matrix4().makeRotationX(.6));
    const mount=eastM.clone().multiply(pole);
    at(pipe,mount,new THREE.CylinderGeometry(.026,.026,2.52,10).translate(0,1.26,0));
    at(metal,mount,new THREE.SphereGeometry(.063,10,8).translate(0,2.52,0));
    at(pipe,eastM,new THREE.BoxGeometry(.2,.35,.28).translate(x,3.98,.08));
    const cloth=new THREE.PlaneGeometry(1,1,32,12);
    cloth.attributes.position.setUsage(THREE.DynamicDrawUsage);
    cloth.userData.keep=true;
    cloth.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0,-.9),2.6);
    const flag=lmAdd(grp,cloth,mat(0xffffff,{map:tex(c,true,false),side:THREE.DoubleSide}));
    flag.scale.setScalar(.79);
    flag.rotation.y=pi;
    flag.position.y=1.93;
    flag.applyMatrix4(mount);
    townFlags.push({geo:cloth,flag,width:1.9,phase:1.3*i,wall:true});
    waveTownFlags(0);
  }
  // downpipes, chimneys and roof lights
  for(const [a,b,c] of [[S[3],S[2],C0],[Wn[0],Wn[1],C0],[Ea[3],Ea[2],C0],[[14.1,26.3],[14.1,43],[7,35]],[[14,43],[35.4,43],[24,50]]]){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let t=.12;t<1;t+=Math.max(.18,9/l)){const M=frameAt(a,b,t,c);at(pipe,M,new THREE.CylinderGeometry(.07,.07,E+.2,6).translate(0,E/2-.3,.14));}
  }
  for(const u of [6,17,31])part(brick,new THREE.BoxGeometry(.8,2.2,1).translate(u,RID-.4,50.05));
  {const sW=(RID-E)/7.15,aW=Math.atan(sW),yW=d=>RID-d*sW; // west wing: ridge at u 6.95
   for(const v of [28,30.6,33.2,35.8,38.4,41])skylight(10.4,yW(3.45),v,'z',-aW);     // courtyard slope
   for(const v of [29.3,37.1])vent(12.2,yW(5.25),v,'z',-aW);
   for(const v of [31,45])skylight(3.5,yW(3.45),v,'z',aW);                      // street slope
   const sS=(RID-E)/7,aS=Math.atan(sS);                                              // south wing courtyard slope, ridge at v 50
   for(let u=15.6;u<34;u+=2.55)skylight(u,E+3.3*sS,46.3,'x',-aS);
   for(const u of [20.9,26])vent(u,E+1.6*sS,44.6,'x',-aS);
   for(const u of [8,22,30])skylight(u,E+3.3*sS,53.7,'x',aS);}                        // street slope
  // west house, long shed, and the little brick house with a brown roof (Papilio 9A)
  const HS=[[-23.9,27.8],[-0.2,25.2],[-4.6,36.6],[-22.1,38]];wing(HS,F.house,11.3,tile,white,.5,[true,true]); // hipped at both ends (aerial)
  for(const u of [-17,-8])part(brick,new THREE.BoxGeometry(.7,1.6,.7).translate(u,10.4,30.4));
  wing([[-22.1,38],[-17.4,62.7],[-9.7,61.4],[-13.2,37.8]],F.shed,4.4,metal,grey,.35);
  wing([[5.2,67.3],[17,65.4],[18.8,77.4],[7.1,79.3]],F.brick,7.6,brown,brick,.4,[true,true]); // its south wall is part of the yard wall
  part.finish();
}
// Ground finishes laid flat on the level site: courtyard lawn, checkered west yard, cobbles, car park.
function jGroundFinish(grp){
  const part=castleParts(grp);
  const painted=(w,h,draw,rep=true)=>{const c=cv(w,h),g=c.getContext('2d');draw(g,c);return tex(c,true,rep);};
  const r=rng(5150);
  const cobbleT=painted(256,256,g=>{g.fillStyle='#5f5c57';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=13)for(let x=-(y%26?6:0);x<256;x+=13){const v=110+r()*60|0;g.fillStyle=`rgb(${v},${v-3},${v-8})`;g.beginPath();g.roundRect(x+1.5,y+1.5,10,10,3);g.fill();}});
  // West yard paving (aerial): cream pavers, pink pavers laid in diagonal lines that form a diamond lattice,
  // and a small diamond of grey pavers in the middle of every cell. 12 pavers per repeat.
  const checkT=painted(576,576,g=>{
    const N=12,S=576/N,m=(a,n)=>((a%n)+n)%n;
    g.fillStyle='#a8a097';g.fillRect(0,0,576,576);
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){
      let base=[233,226,214];
      if(m(i+j,N)===0||m(i-j,N)===0)base=[196,142,128];
      for(const [ci,cj] of [[6,0],[0,6],[12,6],[6,12]]){const dx=i-ci,dy=j-cj;if(Math.abs(dx)+Math.abs(dy)<=2&&m(dx+dy,2)===0)base=[142,139,135];}
      const k=.93+r()*.12;g.fillStyle='rgb('+base.map(c=>Math.min(255,c*k|0)).join(',')+')';
      g.fillRect(i*S+1.5,j*S+1.5,S-3,S-3);
      for(let n=0;n<14;n++){g.fillStyle='rgba('+(r()<.5?'0,0,0':'255,255,255')+',.05)';g.fillRect(i*S+2+r()*(S-8),j*S+2+r()*(S-8),3+r()*5,3+r()*5);}
    }
  });
  const lawnT=painted(256,256,g=>{g.fillStyle='#4d6b30';g.fillRect(0,0,256,256);for(let i=0;i<2500;i++){g.fillStyle=r()<.5?'rgba(30,50,15,.25)':'rgba(140,170,80,.2)';g.fillRect(r()*256,r()*256,2,4);}});
  const terraT=painted(128,128,g=>{g.fillStyle='#9a6a52';g.fillRect(0,0,128,128);for(let y=0;y<128;y+=16)for(let x=-(y%32?16:0);x<128;x+=32){g.fillStyle=['#b4553a','#c0603f','#a94d33'][(r()*3)|0];g.fillRect(x+1,y+1,30,14);}});
  const concT=painted(256,256,g=>{g.fillStyle='#b7b4ad';g.fillRect(0,0,256,256);for(let i=0;i<1500;i++){g.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},.05)`;g.fillRect(r()*256,r()*256,3,3);}});
  const M=t=>new THREE.MeshStandardMaterial({map:t,roughness:.92,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const flat=(pts,m,scale,y=.03)=>{const s=new THREE.Shape(pts.map(([u,v])=>new THREE.Vector2(u,-v)));const g=new THREE.ShapeGeometry(s).rotateX(-Math.PI/2).translate(0,y,0);const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/scale,p.getZ(i)/scale);part(m,g);};
  // the yard inside the brick fence, laid over the street-surface meshes so they cannot show through
  flat([[-0.35,-0.9],[-0.53,-6.49],[-28.28,3.06],[-23.96,28.12],[-0.1,25.1]],M(checkT),3.3,.17);
  flat([[14.1,26.3],[35,26.3],[34.6,43],[14.1,43]],M(cobbleT),2);
  flat([[14.3,26.4],[34.9,26.4],[34.9,27.9],[14.3,27.9]],M(terraT),1.6,.06);
  flat([[16.4,28.8],[32.6,28.8],[32.3,40.7],[16.4,40.7]],M(lawnT),4,.06);
  flat([[-13.2,37.8],[-0.2,37.8],[-0.2,57],[44.9,57.2],[45.6,64.6],[-4.3,64.5],[-9.7,61.4]],M(cobbleT),2);
  // the car yard inside the walls: worn light asphalt
  const yardT=painted(256,256,g=>{g.fillStyle='#8f8b84';g.fillRect(0,0,256,256);for(let k=0;k<2600;k++){const v=110+r()*70|0;g.fillStyle=`rgba(${v},${v-4},${v-10},.35)`;g.fillRect(r()*256,r()*256,2+r()*3,2+r()*3);}});
  flat([[-9.7,61.4],[-17.4,62.7],[-14.5,82.9],[7.1,79.3],[18.8,77.4],[29.6,72.9],[35.8,71.4],[35.8,64.6],[-4.3,64.5]],M(yardT),5,.42);
  // concrete car park south of the yard wall (aerial), draped over the ground beyond the level site
  const cm=M(concT),lm=new THREE.MeshStandardMaterial({color:0xf2f2ee,roughness:.7,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const wallV=u=>u<7.1?82.9+(u+14.5)*(79.3-82.9)/21.6:u<18.8?79.3+(u-7.1)*(77.4-79.3)/11.7:77.4+(u-18.8)*(72.9-77.4)/10.8;
  const u0=-12.5,u1=30,v1=108,nu=34,nv=20,pos=[],uv=[],idx=[];
  const yAt=(u,v)=>H(...jWorld(u,v))-JLEV+.45; // above the OSM service-road strips (about .28 up)
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=u0+(u1-u0)*i/nu,va=wallV(u)+.5,v=va+(v1-va)*j/nv;pos.push(u,yAt(u,v),v);uv.push(u/4,v/4);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d);}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));pg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));pg.setIndex(idx);pg.computeVertexNormals();
  part(cm,pg.toNonIndexed());
  const bay=(u,va,vb)=>{const g=new THREE.BoxGeometry(.1,.02,vb-va).translate(u,0,(va+vb)/2),p=g.attributes.position;
    for(let k=0;k<p.count;k++)p.setY(k,p.getY(k)+yAt(p.getX(k),p.getZ(k))+.01);part(lm,g);};
  for(let u=-11;u<=28.6;u+=2.6){const w=wallV(u);bay(u,w+.7,w+5.5);}           // a row along the wall
  for(let u=-9;u<=27;u+=2.6){bay(u,89.5,94.5);bay(u,94.5,99.5);}                // a double row in the middle
  part.finish();
}
