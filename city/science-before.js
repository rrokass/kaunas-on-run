// Mokslo sala. Local X runs southeast from the centre of the mapped NW wall.
const MS={x:1171.6,z:403.45,a:-.581,group:null};
const msC=Math.cos(MS.a),msS=Math.sin(MS.a);
const msWorld=(u,v)=>[MS.x+msC*u+msS*v,MS.z-msS*u+msC*v];
function msLocal(x,z){
  const dx=x-MS.x,dz=z-MS.z;
  return [dx*msC-dz*msS,dx*msS+dz*msC];
}
const msEdge=u=>19.4-Math.max(0,u-198)*38.8/84;
const msHeight=u=>7.55*clamp((282-u)/98,0,1);
const msCourts=[[86,13.8,43],[37,7.2,38]];
function msSite(x,z,extra=0){
  if(x<1120||x>1470||z<340||z>610)return false;
  const [u,v]=msLocal(x,z);
  return u>=-extra&&u<=282+extra&&v>=-19.4-extra&&v<=msEdge(u)+extra;
}
function msGrade(x,z,h){
  if(!msSite(x,z,21))return h;
  const [u,v]=msLocal(x,z);
  const t=clamp(Math.min(u+20,302-u,v+39.4,msEdge(u)+20-v)/12,0,1);
  return h+(MS.base-h)*t*t*(3-2*t);
}
function msFloor(x,z){
  const [u,v]=msLocal(x,z);
  for(const [c,r,n] of msCourts)
    if(Math.hypot(u-c,v)<r)return MS.base+.23+7.55*clamp(Math.ceil((v/r+.24)*n/1.17),0,n)/n;
  return MS.base+.23+msHeight(u);
}
function msBlocked(x,z,r){
  if(!msSite(x,z,r+1))return false;
  if(r!==.32)return true;
  const [u,v]=msLocal(x,z),[p,q]=msLocal(player.x,player.z);
  const inside=msSite(x,z),was=msSite(player.x,player.z);
  if(!inside||!was)return (inside||was)&&msHeight(u)>.42&&player.feet<MS.base+msHeight(u)-.48;
  if(Math.hypot(u-149,v)<12.4+r)return true;
  for(const [c,R] of msCourts){
    const d=Math.hypot(u-c,v),prev=Math.hypot(p-c,q);
    if((d<R)!==(prev<R)&&v<.87*R)return true;
    if(d<R&&d>R-.28&&v<.86*R&&d>prev)return true;
  }
  return (v<-18.94||v>msEdge(u)-.46||u<.48)&&msHeight(u)>.55;
}
function visitScience(air){
  if(flying!==air)toggleFly();
  const u=air?-18:68,v=air?-112:17;
  travel(...msWorld(u,v));
  player.feet=MS.base+(air?68:7.78);
  player.pitch=air?-.37:-.085;
  player.yaw=MS.a+Math.atan2(u-(air?105:86),v);
  player.ground=!air;
}
function placeScience(){
  if(G.x0!==1000||G.z0!==0)return;
  if(!MS.group)MS.group=buildScience();
  TGT.add(MS.group);
}
function buildScience(){
  const grp=new THREE.Group(),bins=new Map(),rand=rng(182),pi=Math.PI,tau=2*pi;
  grp.name='Mokslo sala';grp.position.set(MS.x,MS.base+.23,MS.z);grp.rotation.y=MS.a;
  const mat=(color,roughness=.8,metalness=0,props={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...props});
  const concrete=setTex(paintSet(6,6,128,(g,F)=>{
    const r=rng(822);
    lmRect(g,F,['#f6f4f0',142,207],0,0,6,6);
    for(let i=0;i<19500;i++){
      const d=.006+.027*r();
      lmRect(g,F,[r()<.32?'#d4d0c6':'#efebe4',130+22*r(),180+65*r()],6*r(),6*r(),d,d);
    }
    for(let i=0;i<6;i+=2){
      lmRect(g,F,['#bbb8af',88,225],i,0,.012,6);
      lmRect(g,F,['#bbb8af',88,225],0,i,6,.012);
    }
  },1.3));
  const paving=mat(0xf2eee6,1,0,{map:concrete.map,normalMap:concrete.normal,roughnessMap:concrete.rough,side:THREE.DoubleSide});
  const white=mat(0xf6f5f1,.53,.06,{side:THREE.DoubleSide}),steel=mat(0x81888b,.34,.65),frame=mat(0x192a2e,.39,.45);
  const green=mat(0xefefce,.95,0,{map:grassTile(),side:THREE.DoubleSide});
  const tint=mat(0x7db2bc,.14,.18,{transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide});
  const glass=mat(0x56828a,.25,.16,{roughnessMap:paneFinish(false).roughnessMap,side:THREE.DoubleSide,transparent:true,opacity:.36,depthWrite:false});
  const lobby=mat(0xb7af94,.77,0,{emissive:0xad6a31}),glow=mat(0xffedb5,.27,0,{emissive:0xffae41});
  const sun=mat(0xbad7de,.25,.24,{emissive:0x7c9ca3});
  for(const m of [lobby,glow,sun]){m.emissiveIntensity=.04+night*1.5;facadeMats.push(m);}
  function add(m,g){
    if(!bins.has(m))bins.set(m,[]);
    bins.get(m).push(g.index?g.toNonIndexed():g);
  }
  const box=(m,x,y,z,w,h,d,a=0)=>add(m,new THREE.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z));
  const cyl=(m,x,y,z,r,h,n=32)=>add(m,new THREE.CylinderGeometry(r,r,h,n).translate(x,y,z));
  function rod(m,a,b,r=.028){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start),mid=start.lerp(end,.5);
    add(m,new THREE.CylinderGeometry(r,r,dir.length(),7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize())).translate(mid.x,mid.y,mid.z));
  }
  function quad(m,a,b,c,d,scale=6){
    const g=new THREE.BufferGeometry(),pts=[a,b,c,a,c,d];
    g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(pts.flatMap(([x,y,z])=>[x/scale,z/scale]),2));
    g.computeVertexNormals();add(m,g);
  }
  // Polygonal slabs with open stair wells.
  function slab(m,outline,y,h,holes=[]){
    const sh=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
    for(const [x,r] of holes){
      const p=new THREE.Path();p.absarc(x,0,r,0,tau,true);sh.holes.push(p);
    }
    const g=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:72}).rotateX(-pi/2).translate(0,y-h,0);
    const {position:p,uv}=g.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/6,p.getZ(i)/6);
    add(m,g);
  }
  slab(paving,[[-5,-23],[282,-23],[282,-19.4],[198,21],[0,21],[-5,21]],0,.54);
  slab(paving,[[0,-19.4],[184,-19.4],[184,19.4],[0,19.4]],7.55,1.01,msCourts);
  for(const [a,b] of [[184,198],[198,282]]){
    const A=[a,msHeight(a),-19.4],B=[b,msHeight(b),-19.4],C=[b,msHeight(b),msEdge(b)],D=[a,msHeight(a),msEdge(a)];
    quad(paving,A,D,C,B);
    for(const [p,q] of [[A,B],[D,C]])quad(white,p,q,[q[0],q[1]-.97,q[2]],[p[0],p[1]-.97,p[2]]);
  }
  function curtain(x,z,X,Z,n){
    const dx=(X-x)/n,dz=(Z-z)/n;
    for(let i=0;i<n;i++){
      const a=x+dx*i,b=z+dz*i,h=Math.max(.08,msHeight(a)-.94),H=Math.max(.08,msHeight(a+dx)-.94);
      quad(glass,[a,0,b],[a+dx,0,b+dz],[a+dx,H,b+dz],[a,h,b]);
      box(frame,a,h/2,b,.078,h,.078);
      if(h>3.32)rod(frame,[a,3.21,b],[a+dx,3.21,b+dz],.041);
      if(i%5===0&&h>2.9)cyl(glow,a,-.005,b-.47,.087,.05,12);
    }
  }
  curtain(2,-17.35,264,-17.35,166);
  curtain(2,17.35,2,-17.35,22);
  curtain(191,17.35,2,17.35,120);
  curtain(264,-17.35,191,17.35,51);
  for(let i=6;i<241;i+=7.8){
    const h=msHeight(i)-.94;
    cyl(white,i,h/2,-14.5,.205,h);
    box(lobby,i,h/2,i>68&&i<105?-14.13:-10,7.78,h,.22);
    box(white,i,h-.12,-15.86,.28,.29,3.27);
    box(glow,i,h-.31,-15,4.2,.054,.093);
    if(i<183){
      box(lobby,i,3.24,i>68&&i<105?14.12:11,7.76,6.48,.21);
      cyl(white,i,3.24,15,.2,6.48);
    }
  }
  for(const x of [18,55,86,120,165]){
    for(const s of [-1,0,1])box(frame,x+s*1.45,1.58,-17.51,.12,3.16,.2);
    box(frame,x,3.13,-17.51,3,.14,.19);
    for(const s of [-1,1])box(steel,x+s*.16,1.36,-17.67,.04,1.11,.055);
  }
  for(let x=85;x<276;x++){
    const bank=u=>Math.min(1,(u-85)/28)*msHeight(u);
    const p=u=>[u,bank(u)-.05,msEdge(u)-.02],q=u=>[u,-.28,msEdge(u)+Math.max(3,bank(u)*2.46)];
    quad(green,p(x),p(x+1),q(x+1),q(x),3);
  }
  function rail(a,b){
    const high=([x,y,z])=>[x,y+1.09,z];
    quad(tint,a,b,high(b),high(a));
    rod(steel,high(a),high(b),.019);
    box(steel,a[0],a[1]+.067,a[2],.109,.145,.096);
  }
  for(const s of [-1,1]){
    for(let i=0;i<264;i+=2){
      const edge=x=>[x+.2,msHeight(x+.2),s<0?-19.06:msEdge(x+.2)-.34];
      rail(edge(i),edge(i+2));
    }
  }
  for(let i=-19;i<19;i+=2)rail([.24,7.55,i],[.24,7.55,i+2]);
  for(const [x,r,n] of msCourts){
    const main=x===86;
    const point=(i,y,R=r)=>[x+R*Math.sin(i*tau/72),y,R*Math.cos(i*tau/72)];
    for(let i=0;i<72;i++){
      const a=point(i,0),b=point(i+1,0);
      quad(glass,a,b,point(i+1,6.57),point(i,6.57));
      if(main||i%2===0)box(frame,a[0],3.29,a[2],.069,6.58,.069);
      rod(frame,point(i,3.26),point(i+1,3.26),.035);
      if(Math.cos((i+.5)*tau/72)<.88)rail(point(i,7.55,r+.09),point(i+1,7.55,r+.09));
      if(i%3===0&&a[2]<-.27*r)cyl(glow,...point(i,.017,r-.39),.104,.044,12);
    }
    const step=r*1.17/n;
    for(let j=1;j<=n;j++){
      const z=-.24*r+(j-1)*step,top=7.55*j/n;
      const half=t=>Math.sqrt(Math.max(0,r*r-t*t));
      const w=half(z),W=half(z+step);
      quad(paving,[x-w,top,z],[x-W,top,z+step],[x+W,top,z+step],[x+w,top,z]);
      quad(white,[x-w,top,z],[x+w,top,z],[x+w,top-7.55/n,z],[x-w,top-7.55/n,z]);
      box(steel,x,top+.002,z+.029,w*2,.006,.034);
      if(j%3===0)for(const s of [-1,1])cyl(glow,x+s*(Math.min(w,W)-.37),top+.015,z+step/2,.081,.034,12);
    }
    const cap=new THREE.Shape(),a=Math.asin(.93);
    cap.absarc(x,0,r,a,pi-a,false);cap.closePath();
    add(white,new THREE.ShapeGeometry(cap,48).rotateX(pi/2).translate(0,7.55,0));
    for(const k of (main?[-4,-1.45,1.45,4]:[-1.59,1.59])){
      const at=t=>[x+k,1+7.55*t,r*(-.24+1.17*t)];
      rod(steel,at(0),at(1),.039);
      for(let j=0;j<=10;j++){
        const [u,h,v]=at(j/10);cyl(steel,u,h-.5,v,.029,1.04,7);
      }
    }
    for(const s of [-1,0,1])box(steel,x+s*1.61,1.51,-r+.17,.115,3.02,.16);
    box(steel,x,3,-r+.17,3.31,.13,.16);
  }
  cyl(steel,149,7.85,0,12.32,.62,96);
  cyl(sun,149,8.19,0,12.08,.12,96);
  for(let i=-11;i<=11;i++){
    const d=2*Math.sqrt(144-i*i);
    box(white,149+i,8.26,0,.06,.045,d);
    box(white,149,8.26,i,d,.045,.06);
  }
  // Wavy highlights and fine sheet joints on the warm metal soffit.
  const c=cv(1024),g=c.getContext('2d');
  const wash=g.createLinearGradient(0,0,0,1024);
  wash.addColorStop(0,'#897351');wash.addColorStop(.42,'#ebbb64');wash.addColorStop(1,'#697d80');
  g.fillStyle=wash;g.fillRect(0,0,1024,1024);
  for(let i=0;i<24;i++){
    const x=42*i+13;
    g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x-57,395,x+89,465,x-13,1024);
    for(const width of [32,12,4,1.6]){
      g.strokeStyle='rgba(255,230,149,'+(width>5 ? .13 : .61)+')';g.lineWidth=width;g.stroke();
    }
  }
  g.fillStyle='rgba(46,45,38,.51)';
  for(let i=0;i<1024;i+=64){g.fillRect(i,0,1,1024);g.fillRect(0,i,1024,1);}
  const goldTex=tex(c,true,false);
  const gold=mat(0xfff6dc,.28,.32,{map:goldTex,emissive:0xffcf82,emissiveMap:goldTex,emissiveIntensity:.48+night});
  MS.soffit=gold;
  const tilt=.409,rad=13.63,cy=7.56+rad*Math.sin(tilt)+.64;
  const disc=geo=>geo.rotateX(-tilt).translate(86,cy,0);
  add(white,disc(new THREE.CylinderGeometry(rad,rad,1.42,144)));
  add(gold,disc(new THREE.CircleGeometry(rad-.065,144).rotateX(pi/2).translate(0,-.726,0)));
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    add(steel,disc(new THREE.CylinderGeometry(.013,.013,1.41,6).translate(rad*Math.cos(a),0,rad*Math.sin(a))));
  }
  const gravel=mat(0x827c69);
  for(let i=0;i<1350;i++){
    const x=rand()*259,z=-18+rand()*(msEdge(x)+17);
    if(msCourts.some(([u,r])=>Math.hypot(u-x,z)<r+2)||Math.hypot(149-x,z)<14||Math.abs(x-86)<5)continue;
    cyl(i%4?green:gravel,x,msHeight(x)+.013,z,.043+rand()*.094,.049,7);
  }
  for(const [m,parts] of bins){
    const mesh=lmAdd(grp,mergeGeometries(parts),m,!m.transparent&&m!==glow);
    mesh.geometry.userData.keep=true;
  }
  return grp;
}
