// One local atlas per occupied chunk. No canvas is allocated for an empty list.
function addAddress(o,ring,y){
  const label=addressIndex[ring.slice(0,4).join()+','+ring.length];
  if(!label)return;
  const s=Math.sign(signedArea(o));
  let best=-Infinity,plate;
  for(let i=0;i<o.length;i+=2){
    const j=(i+2)%o.length,dx=o[j]-o[i],dz=o[j+1]-o[i+1],len=Math.hypot(dx,dz);
    if(len<2.8)continue;
    const nx=s*dz/len,nz=-s*dx/len,tx=nz,tz=-nx;
    const x=(o[i]+o[j])/2,z=(o[i+1]+o[j+1])/2;
    const score=Math.min(14,len)+(nearRoad(x+nx*5,z+nz*5,10)?20:0);
    if(score<=best)continue;
    const a=x-tx*(len*.5-.99)+nx*.22,b=z-tz*(len*.5-.99)+nz*.22;
    best=score;plate=[a,Math.max(y,H(a,b))+2.98,b,tx,tz,label];
  }
  if(plate)(CK.plates||=[]).push(plate);
}
function addressMesh(plates){
  const rows=Math.ceil(plates.length/4),atlas=cv(1024,64*rows),g=atlas.getContext('2d');
  const p=[],uv=[];
  g.textAlign='center';g.textBaseline='middle';g.font='600 30px Arial';
  plates.forEach(([x,y,z,tx,tz,label],i)=>{
    const col=i%4,row=i>>2,u=col*256,v=row*64;
    g.fillStyle='#15394e';g.fillRect(u,v,256,64);
    g.strokeStyle='#c8dce2';g.lineWidth=2;g.strokeRect(u+5,v+5,246,54);
    g.fillStyle='#f8fbf8';g.fillText(label,u+128,v+33,227);
    for(const [a,b] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
      p.push(x+tx*(a-.5)*1.44,y+(b-.5)*.36,z+tz*(a-.5)*1.44);
      uv.push((col+.009+.982*a)/4,1-(row+.023+.954*(1-b))/rows);
    }
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({map:tex(atlas,true,false),roughness:.46,metalness:.1});
  material.userData.own=true;
  geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,material);
  mesh.boundingSphere=geo.boundingSphere;
  mesh.receiveShadow=true;
  TGT.add(mesh);CK.facadeGroups.push(mesh);
}
