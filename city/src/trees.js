// A cutout spray of twigs and veined leaves. The stem starts at bottom centre.
function leafySpray(){
  const c=cv(512),g=c.getContext('2d'),r=rng(747);
  g.lineCap='round';
  function twig(x,y,u,v,w){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle='#705237';g.lineWidth=w;g.stroke();
  }
  function leaf(x,y,a){
    g.save();g.translate(x,y);g.rotate(a);
    const size=.68+r()*.49;
    g.scale(size,size);
    const shade=157+Math.floor(96*r());
    g.fillStyle='rgb('+shade+','+shade+','+Math.floor(shade*.84)+')';
    g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(-31,-22,-9,-41,0,-55);
    g.bezierCurveTo(10,-36,29,-18,0,0);g.fill();
    g.beginPath();g.moveTo(0,0);g.lineTo(0,-46);
    g.strokeStyle='#fffbc0';g.lineWidth=1.5;g.stroke();g.restore();
  }
  twig(256,512,256,61,8);
  for(let i=0;i<11;i++){
    const s=i%2?1:-1,y=459-32*i,u=256+s*(117+r()*63)*(1-i*.055),v=y-81-r()*51;
    twig(256,y,u,v,4);
    for(let j=1;j<=6;j++){
      const t=j/6;
      leaf(256+(u-256)*t,y+(v-y)*t,s*(j%2?1.57:.13)+r()*.32);
    }
    leaf(u,v,s*.82);
  }
  leaf(256,61,0);
  return c;
}
function canopyTexture(spray){
  const c=cv(1024),g=c.getContext('2d'),r=rng(391);
  for(let j=0;j<21;j++){
    g.save();
    g.translate(512,512);
    g.rotate(j*2.4);
    const d=285+r()*218;
    g.drawImage(spray,-d*.5,-d,d,d);
    g.restore();
  }
  return tex(c,true,false);
}
// Each shape shares a trunk, branching skeleton and spray positions.
// Coordinates are fractions of mature tree height.
function treeShape(seed){
  const r=rng(seed*973),wood=[],sprays=[],V=THREE.Vector3,up=new V(0,1,0);
  function stem(a,b,base,tip){
    const axis=b.clone().sub(a),h=axis.length(),mid=a.clone().lerp(b,.5);
    const g=new THREE.CylinderGeometry(tip,base,h,base>.01?8:5,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
    wood.push(g.translate(mid.x,mid.y,mid.z));
  }
  stem(new V(0,-.035,0),new V(0,.71,0),.018,.006);
  for(let j=0;j<12;j++){
    const a=2.4*j+r()*.52,h=.265+.032*j;
    const point=(angle,d,y)=>new V(Math.cos(angle)*d,y,Math.sin(angle)*d);
    const joint=point(a,.124,h+.102);
    stem(new V(0,h,0),joint,.009,.005);
    for(const s of [-1,1]){
      const b=a+s*(.19+r()*.29),length=(.26+r()*.082)*(1-.024*j);
      const end=point(b,length,h+.128+r()*.099);
      stem(joint,end,.005,.0015);
      for(const tilt of [.22,1.26]){
        const size=.123+r()*.08;
        const quad=new THREE.PlaneGeometry(size*.96,size).translate(0,size/2,0);
        quad.rotateZ((r()-.5)*.8).rotateX(tilt).rotateY(Math.PI/2-b);
        sprays.push(quad.translate(end.x,end.y,end.z));
      }
    }
  }
  // Crossed leafy clusters around the leader and the ends of the scaffolds.
  const clusters=[];
  for(let i=0;i<29;i++){
    const a=2.4*i,t=i/28,radius=(.16+.085*r())*Math.sqrt(1-t*t);
    const y=.476+t*.415+r()*.053,d=.27+r()*.152;
    for(let j=0;j<2;j++){
      const card=new THREE.PlaneGeometry(d,d),colors=[];
      card.rotateZ(r()*6.28).rotateX(j===0 ? -.38 : .97).rotateY(a+j*1.6);
      card.translate(radius*Math.cos(a),y,radius*Math.sin(a));
      for(let v=0;v<4;v++){
        const k=.48+.69*clamp((card.attributes.position.getY(v)-.32)/.72,0,1);
        colors.push(k,k,k);
      }
      card.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      clusters.push(card);
    }
  }
  return [mergeGeometries(wood),mergeGeometries(clusters),mergeGeometries(sprays)].map(g=>{
    g.userData.keep=true;
    return g;
  });
}
function plantTrees(pts){
  if(!pts.length)return;
  const shapes=mat('treeShapes',()=>[1,2,3].map(treeShape));
  const materials=mat('treeSurfaces',()=>{
    const spray=leafySpray();
    return [
    new THREE.MeshStandardMaterial({color:0x594334,roughness:.98,normalMap:T.groundN}),
    new THREE.MeshStandardMaterial({map:canopyTexture(spray),alphaTest:.38,side:THREE.DoubleSide,vertexColors:true,roughness:.89}),
    new THREE.MeshStandardMaterial({map:tex(spray,true,false),alphaTest:.32,side:THREE.DoubleSide,roughness:.83})
    ];
  });
  const groups=[[],[],[]];
  for(let i=0;i<pts.length;i+=2)groups[Math.floor(ih(Math.round(pts[i]*3),Math.round(pts[i+1]*3),77)*3)].push(i);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),scale=new THREE.Vector3(),p=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const green=new THREE.Color(0x447639),olive=new THREE.Color(0x9ca340),rust=new THREE.Color(0xad672e),c=new THREE.Color();
  groups.forEach((ids,k)=>{
    if(!ids.length)return;
    const parts=shapes[k].map((g,j)=>new THREE.InstancedMesh(g,materials[j],ids.length));
    ids.forEach((i,n)=>{
      const x=pts[i],z=pts[i+1],ix=Math.round(x*3),iz=Math.round(z*3);
      const h=7+9*ih(ix,iz,7),w=h*(.84+.33*ih(ix,iz,21));
      q.setFromAxisAngle(up,6.283*ih(ix,iz,29));
      m.compose(p.set(x,H(x,z),z),q,scale.set(w,h,w));
      for(const mesh of parts)mesh.setMatrixAt(n,m);
      const dry=.54*vnoise(x/32,z/32,256,441)+.31*vnoise((x+z)/11,(z-x)/11,256,441)
        +.15*vnoise(x/2.63,z/2.63,256,441)+.21*(ih(ix,iz,38)-.5);
      c.copy(green).lerp(olive,clamp((dry-.31)*2.65,0,1))
        .lerp(rust,clamp((dry-.68)*4.3,0,1)).multiplyScalar(.73+.59*ih(ix,iz,55));
      parts[1].setColorAt(n,c.multiplyScalar(1.58));
      parts[2].setColorAt(n,c.multiplyScalar(1.16));
    });
    parts.forEach((mesh,j)=>{
      mesh.castShadow=j!==2;mesh.receiveShadow=true;TGT.add(mesh);
    });
  });
}
