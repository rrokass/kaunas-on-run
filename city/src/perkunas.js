// Perkūno namas. Local X follows the long northern wall to Aleksoto g.
// See ASSETS-PHASE3.md for sources and approximations.
const thunderHouse={models:new Map(),enabled:!qualityParams.has('legacyHouse')};
function isThunderHouse(rec,o){
  return thunderHouse.enabled&&rec[7]==='Perkūno namas'&&o[0]===12.3&&o[1]===166.9;
}
function placeThunderHouse(o,y,h,lite){
  const length=Math.hypot(o[2]-o[0],o[3]-o[1]),width=Math.hypot(o[4]-o[2],o[5]-o[3]);
  const angle=Math.atan2(o[1]-o[3],o[2]-o[0]),cx=(o[0]+o[4])/2,cz=(o[1]+o[5])/2;
  const detail=lite?0:Math.max(1,quality.arch);
  if(!thunderHouse.models.has(detail)){
    const group=makeThunderHouse(length,width,h,detail);
    group.position.set(cx,y,cz);group.rotation.y=angle;
    thunderHouse.models.set(detail,group);
  }
  TGT.add(thunderHouse.models.get(detail));
  const ax=Math.cos(angle),az=-Math.sin(angle);
  const stair=(u,v)=>[cx+ax*u-az*v,y,cz+az*u+ax*v];
  addObstacle([stair(-5,width/2-.1),stair(2.2,width/2-.1),stair(2.2,width/2+1.65),stair(-5,width/2+1.65)]);
}
function makeThunderHouse(length,width,h,detail){
  const half=length/2,r=width/2,rise=5.7,group=new THREE.Group(),bins=new Map(),pi=Math.PI;
  group.name='Perkūno namas';
  const face=(x,z,a=0)=>geo=>geo.rotateY(a).translate(x,0,z);
  const east=face(half,0,pi/2),south=face(0,r),north=face(0,-r,pi),west=face(-half,0,-pi/2),world=face(0,0);
  function finish(id,kind,color,source){
    const key='perk-'+id;
    if(archMaterials.has(key))return archMaterials.get(key);
    const t=setTex(source);
    return archMaterial(key,kind,{color,map:t.map,normalMap:t.normal,roughnessMap:t.rough,side:THREE.DoubleSide});
  }
  const brick=finish('brick','brick',0xffe6d3,castleTex().brick);
  const tile=finish('roof','tile',0xffd5bd,castleTex().tiles);
  const dark=archMaterial('perk-iron','zinc',{color:0x242526});
  const oak=archMaterial('perk-oak','timber',{color:0x583424});
  const edge=archMaterial('perk-soldier','brick',{color:0x9d4128});
  const red=archMaterial('perk-relief','brick',{color:0xbc5d43});
  const shadow=archMaterial('perk-shade','stone',{color:0x53281d});
  const plaster=archMaterial('perk-lime','limestone',{color:0xe9dabe});
  const glass=archMaterial('perk-glazing','glass',{color:0xb8dbcb,transparent:true,opacity:quality.opacity/100-.07,depthWrite:false,envMapIntensity:1.3,clearcoat:.4});
  function add(f,m,geo){
    if(m===brick||m===tile){
      const {normal:n,position:p,uv}=geo.attributes;
      for(let i=0;i<p.count;i++){
        const side=Math.abs(n.getX(i))>.7,top=Math.abs(n.getY(i))>.7;
        uv.setXY(i,(side?p.getZ(i):p.getX(i))*.5,(top?p.getZ(i):p.getY(i))*.5);
      }
    }
    const a=f(geo);
    if(!bins.has(m))bins.set(m,[]);
    bins.get(m).push(a.index?a.toNonIndexed():a);
  }
  const box=(f,m,x,y,z,w,b,d,angle=0)=>add(f,m,new THREE.BoxGeometry(w,b,d).rotateZ(angle).translate(x,y,z));
  const outline=(f,m,path,d,z)=>add(f,m,new THREE.ExtrudeGeometry(path,{depth:d,bevelEnabled:false,curveSegments:9}).translate(0,0,z));
  function relief(f,m,pts,z,size){
    const curve=new THREE.CatmullRomCurve3(pts.map(([x,y])=>new THREE.Vector3(x,y,z)));
    add(f,m,new THREE.TubeGeometry(curve,detail===3?24:12,size,6,false));
  }
  // The door and window openings remove wall geometry. Interior floor and inner partitions remain visible.
  function wall(f,span,gable,openings){
    const path=new THREE.Shape();
    path.moveTo(-span/2,-1.3);path.lineTo(span/2,-1.3);path.lineTo(span/2,h);
    if(gable)path.lineTo(0,h+rise);
    path.lineTo(-span/2,h);path.closePath();
    for(const [x,y,w,b,door] of openings){
      const shape=winOutline(door?'arch':'rect',x,y,w,b);
      path.holes.push(shape);
      outline(f,door?oak:glass,new THREE.Shape(shape.getPoints(12)),.04,-.22);
      if(!detail)continue;
      for(const s of [-1,1]){
        box(f,red,x+s*(w/2+.065),y+b/2,.032,.13,b+.22,.15);
        box(f,oak,x+s*(w/2-.04),y+b/2,-.14,.083,b,.12);
      }
      box(f,edge,x,y-.088,.08,w+.4,.16,.28);
      box(f,red,x,y+b+.09,.047,w+.28,.17,.19);
      if(door){
        for(const v of [.45,b*.65])box(f,dark,x,y+v,-.172,w*.93,.068,.07);
        relief(f,edge,Array.from({length:11},(_,i)=>[x+w*.5*Math.cos(pi*i/10),y+b-w/2+w*.5*Math.sin(pi*i/10)]),.035,.069);
      }else{
        box(f,oak,x,y+b/2,-.135,.069,b,.12);
        for(let i=1;i<4;i++)box(f,oak,x,y+b*i/4,-.14,w,.045,.086);
        if(f===south)for(const s of [-1,1]){
          const u=x+s*(w*.73+.12);
          box(f,oak,u,y+b/2,.075,w*.42,b,.07);
          for(const j of [.22,.77])box(f,dark,u,y+b*j,.126,w*.4,.057,.032);
        }
      }
    }
    outline(f,brick,path,.38,-.38);
  }
  wall(west,width,true,[]);wall(north,length,false,[]);
  wall(east,width,true,[[-2.65,1.43,1.32,2.1],[-.35,1.67,1.08,1.82],[2.31,1.35,1.34,2.14],
    [-2.57,5.49,1.46,2.48],[-.36,5.69,1.12,2.27],[2.45,5.32,1.39,2.67]]);
  wall(south,length,false,[[4,.27,1.24,2.65,true],[8,.3,1.48,2.9,true],[-8.26,5.51,1.54,2.12],
    [-4.25,5.35,1.32,2.41],[1.35,4.76,1.34,2.81,true],[5.16,5.68,1.15,2],[8.65,5.44,1.31,2.28]]);
  for(const t of [.09,4.67,h-.2])box(world,oak,0,t,0,length-.55,.21,width-.55);
  box(world,shadow,-2,h/2,0,.2,h,width-.6);
  for(const s of [-1,1]){
    const pitch=Math.atan2(rise,r);
    add(world,tile,new THREE.BoxGeometry(length-.25,.2,Math.hypot(rise,r)+.32).rotateX(s*pitch).translate(0,h+rise/2,s*r/2));
  }
  box(world,edge,0,h+rise+.09,0,length,.19,.26);
  for(let i=0;i<27;i++)box(south,brick,-5+(i+.5)*.216,(i+1)*.172-.105,.78,.225,.21,1.58);
  box(south,brick,1.49,4.52,.78,1.41,.4,1.58);
  for(const u of [-3.6,-.93,1.55]){
    const height=Math.min(4.4,(u+5)*.79);
    box(south,brick,u,height/2,.78,.68,height,1.5);
  }
  box(south,brick,-2.085,2.17,.78,7.53,.39,1.51,.673);
  if(detail){
    for(let i=-5;i<=5;i++)for(const y of [2.4,6.8]){
      box(north,shadow,i*1.72,y,.014,.96,1.68,.04);
      box(north,plaster,i*1.72,y,.04,.74,1.42,.022);
    }
    for(let i=-8;i<=8;i++){
      box(east,shadow,i*.512,h-.82,.014,.39,.69,.038);
      box(east,plaster,i*.512,h-.81,.038,.29,.55,.027);
    }
    for(const y of [h-1.29,h-.37,h-.18])box(east,red,0,y,.098,width+.18,.115,.26);
    // Projected northern bay and corbel.
    for(let j=0;j<7;j++)box(east,edge,2.45,4.15+j*.15,.1+j*.052,.57+j*.206,.158,.24+j*.1);
    for(const s of [-1,1])box(east,brick,2.45+s*.86,6.63,.405,.29,3.04,.92);
    box(east,glass,2.45,6.63,.79,1.44,2.8,.04);
    box(east,oak,2.45,6.63,.85,.063,2.86,.08);
    for(const y of [5.24,6.58,8.05])box(east,edge,2.45,y,.81,1.93,.155,.29);
    box(east,tile,2.45,8.32,.42,2.15,.27,1.13);
  }
  for(let i=-2;i<=2;i++){
    const u=i*1.99,base=h-.21,high=rise-Math.abs(i)*2.21+.53;
    add(east,edge,new THREE.BoxGeometry(.37,high,.37).rotateY(pi/4).translate(u,base+high/2,.23));
    box(east,red,u,base+high,.19,.49,.18,.51);
    add(east,edge,new THREE.ConeGeometry(.32,.68,4).translate(u,base+high+.38,.2));
    add(east,red,new THREE.SphereGeometry(.114,8,6).translate(u,base+high+.76,.2));
  }
  for(const s of [-1,1]){
    if(detail){
      for(const x of [1,3]){
        const ht=x===1?2.53:.85,u=x*s;
        outline(east,shadow,new THREE.Shape(winOutline('arch',u,h,.99,ht).getPoints(10)),.08,.009);
        relief(east,red,[[u-.76,h],[u-.75,h+ht*.7],[u,h+ht+.21],[u+.75,h+ht*.7],[u+.76,h]],.16,.104);
      }
      for(const d of [0,.31]){
        relief(east,red,[[0,h+.25+d],[s*.55,h+1.7+d],[s*1.7,h+2.55+d],[s*1.98,h+3.26+d]],.21,.101);
        relief(east,edge,[[s*1.98,h+.25+d],[s*1.53,h+1.7+d],[s*.35,h+3.12+d],[0,h+4.54+d]],.23,.091);
      }
    }
    box(east,edge,r*s/2,h+rise/2,.07,Math.hypot(r,rise),.19,.25,-s*Math.atan2(rise,r));
  }
  for(const [m,parts] of bins){
    const geo=mergeGeometries(parts);
    if(!geo)throw Error('Perkūno namas geometry merge failed');
    geo.userData.keep=true;
    const mesh=new THREE.Mesh(geo,m);
    mesh.castShadow=!m.transparent;mesh.receiveShadow=true;group.add(mesh);
    parts.forEach(p=>p.dispose());
  }
  return group;
}
