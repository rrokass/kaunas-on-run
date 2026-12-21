const motion={x:0,z:0,time:0}, lodOverrides=new Map();
let viewScale=1, lastBuild=0;
function computeWant(){
  const px=player.x,pz=player.z,now=performance.now(),dt=(now-motion.time)/1000;
  let vx=0,vz=0;
  if(motion.time&&dt>.05&&dt<1.5){
    vx=(px-motion.x)/dt;vz=(pz-motion.z)/dt;
    if(Math.hypot(vx,vz)>160)vx=vz=0;
  }
  Object.assign(motion,{x:px,z:pz,time:now});
  const reach=quality.distance*viewScale,lead=Math.min(450,Math.hypot(vx,vz)*4);
  const ahead=lead/Math.max(.001,Math.hypot(vx,vz));
  const span=reach+lead,out=[],need=new Set();
  for(let cx=Math.max(CX0(),Math.floor((px-span)/CH));cx<=Math.min(CX1(),Math.floor((px+span)/CH));cx++)
    for(let cz=Math.max(CZ0(),Math.floor((pz-span)/CH));cz<=Math.min(CZ1(),Math.floor((pz+span)/CH));cz++){
      const key=cx+'_'+cz, C=chunks.get(key);
      const dist=(x,z)=>Math.hypot(Math.max(cx*CH-x,0,x-(cx+1)*CH),Math.max(cz*CH-z,0,z-(cz+1)*CH));
      const d=dist(px,pz),future=dist(px+vx*ahead,pz+vz*ahead);
      if(Math.min(d,future)>=reach)continue;
      const level=Math.min(3,lodFor(d,C?.level,lodOverrides.get(key)||1));
      out.push([d,key,level<2,level,Math.min(d,future+125)]);
    }
  out.sort((a,b)=>a[4]-b[4]||a[0]-b[0]);want=out;
  residentKeys=new Set();
  for(const w of out){
    residentKeys.add(w[1]);
    for(const pk of dependencies(w[1]))need.add(pk);
  }
  for(const pk of packs.keys())if(!need.has(pk))packs.delete(pk);
  for(const pk of need)loadPack(pk);
}
function stream(now,budget=1){
  if(!lastWant||now-lastWant>250){computeWant();lastWant=now}
  const start=performance.now();
  let built=0;
  for(const [,key,full,level] of want){
    const C=chunks.get(key);
    if(C?.level===level)continue;
    if(dependencies(key).some(pk=>!loadPack(pk).j))continue;
    if(C&&C.level<2&&full)changeNearTerrain(C,level);
    else {
      if(C)unloadChunk(C);
      buildChunk(key,!full,level);
    }
    lastBuild=performance.now()-start;
    if(++built>=budget||lastBuild>4)break;
  }
  if(pendingFree&&chunks.has(Math.floor(player.x/CH)+'_'+Math.floor(player.z/CH))){
    pendingFree=false;if(!flying){player.feet=groundAt(player.x,player.z);freeSpot()}
  }
  // Release up to two retired tiles per frame. Never evict the predictive corridor.
  const keep=residentKeys;
  let released=0;
  for(const C of chunks.values()){
    if(keep.has(C.key))continue;
    const edge=Math.hypot(Math.max(0,Math.abs((C.cx+.5)*CH-player.x)-CH/2),Math.max(0,Math.abs((C.cz+.5)*CH-player.z)-CH/2));
    if(edge>quality.distance*viewScale+80){unloadChunk(C);if(++released===2)break}
  }
  // Gradually thin the fine twig layer. The main canopy remains intact.
  for(const c of chunks.values())if(c.twigs){
    const edge=Math.hypot(Math.max(0,Math.abs((c.cx+.5)*CH-player.x)-CH/2),Math.max(0,Math.abs((c.cz+.5)*CH-player.z)-CH/2));
    const weight=clamp((300-edge)/200,0,1);
    for(const m of c.twigs)m.count=Math.round(m.instanceMatrix.count*weight);
  }
  return built;
}
// Distant ordinary blocks share a unit cube. Keep churches, parts and pitched roofs.
function skyline(){
  const boxes=[],rest=[];
  for(const rec of D.b){
    const [pg,h,min,type,color,,pitched]=rec;
    if(pitched||min||type===5||pg.length!==1){rest.push(rec);continue}
    const [l,t,r,b]=bbox(pg),x=(l+r)/2,z=(t+b)/2;
    if(landmarkSkip(x,z)||msSite(x,z,1)||basPart(x,z)||water(x,z)>.6||
       Math.hypot(x-SOB.x,z-SOB.z)<27||Math.hypot(x-CAS.x,z-CAS.z)<30)continue;
    const ring=ringsM(pg)[0];
    let theta=0,longest=0;
    for(let i=0;i<ring.length;i+=2){
      const dx=ring[(i+2)%ring.length]-ring[i],dz=ring[(i+3)%ring.length]-ring[i+1];
      if(dx*dx+dz*dz>longest){longest=dx*dx+dz*dz;theta=Math.atan2(dz,dx)}
    }
    const c=Math.cos(theta),s=Math.sin(theta);
    let u=0,v=0;
    for(let i=0;i<ring.length;i+=2){
      const a=ring[i]-x,b=ring[i+1]-z;
      u=Math.max(u,Math.abs(a*c+b*s));v=Math.max(v,Math.abs(b*c-a*s));
    }
    if(!u||!v||Math.abs(signedArea(ring))<3.45*u*v){rest.push(rec);continue}
    boxes.push([x,H(x,z)+h/20-1,z,theta,u*2,h/10+2,v*2,color||0xb5b0a7]);
  }
  D.b=rest;
  if(!boxes.length)return;
  const [geo,m]=mat('skyline',()=>{const g=new THREE.BoxGeometry();g.userData.keep=true;
    return [g,new THREE.MeshStandardMaterial({roughness:1})]});
  const mesh=new THREE.InstancedMesh(geo,m,boxes.length),obj=new THREE.Object3D();
  boxes.forEach(([x,y,z,a,w,h,d,col],i)=>{
    obj.position.set(x,y,z);obj.rotation.y=-a;obj.scale.set(w,h,d);obj.updateMatrix();
    mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new THREE.Color(col));
  });
  TGT.add(mesh);
}
