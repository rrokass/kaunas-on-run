// The glass and the interior image are separate layers. A shared roughness
// texture softens reflected sky without a transmission framebuffer per window.
let clearSkin,churchSkin;
function paneFinish(church){
  if(church?churchSkin:clearSkin)return church?churchSkin:clearSkin;
  const c=cv(512,512),g=c.getContext('2d'),rand=rng(835);
  g.fillStyle='#929292';g.fillRect(0,0,512,512);
  for(let i=0;i<13000;i++){
    const v=Math.floor(70+rand()*120);
    g.fillStyle='rgba('+v+','+v+','+v+',.34)';
    g.fillRect(rand()*512,rand()*512,.5+rand()*2,rand()*12);
  }
  for(const x of [0,512]){
    const fade=g.createLinearGradient(x,0,x?466:46,0);
    fade.addColorStop(0,'#eee');fade.addColorStop(1,'#eee0');
    g.fillStyle=fade;g.fillRect(x?466:0,0,46,512);
  }
  const rough=tex(c,false);rough.wrapS=rough.wrapT=THREE.RepeatWrapping;
  const m=new THREE.MeshStandardMaterial({color:church?0x9abcca:0x91afc0,roughnessMap:rough,
    roughness:.24,metalness:.07,transparent:true,opacity:church ? .10 : .14,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  if(church)churchSkin=m;else clearSkin=m;
  return m;
}
// Packed facades store smooth panes and rough stone in the same texture.
// Isolate the glass before drawing reflections, including curved window outlines.
const facadeSkins=new WeakMap();
function paintedSkin(m,church){
  if(facadeSkins.has(m))return facadeSkins.get(m);
  const r=m.roughnessMap;
  if(!r?.image)return null;
  const w=r.image.width,h=r.image.height,c=cv(w,h),g=c.getContext('2d');
  g.drawImage(r.image,0,0);
  const im=g.getImageData(0,0,w,h),a=im.data;
  let count=0;
  for(let i=0;i<a.length;i+=4){
    const pane=a[i+1]<=48;
    if(pane)count++;
    a[i]=a[i+1]=a[i+2]=pane?255:0;
  }
  let skin=null;
  if(count){
    g.putImageData(im,0,0);
    const mask=tex(c,false);
    mask.repeat.copy(r.repeat); mask.wrapS=r.wrapS;mask.wrapT=r.wrapT;
    skin=paneFinish(church).clone();
    skin.alphaMap=mask;skin.alphaTest=.012;skin.side=m.side;
    skin.forceSinglePass=true;
  }
  facadeSkins.set(m,skin);
  return skin;
}
// Blue windows are painted into the modern office tiles. Retain the opaque
// spandrels, metal dividers and white walls when assigning pane roughness.
function officeWindows(m,curtain=false){
  const image=m.map.image,w=image.width,h=image.height,c=cv(w,h),g=c.getContext('2d');
  g.drawImage(image,0,0);
  const im=g.getImageData(0,0,w,h),a=im.data;
  for(let i=0;i<a.length;i+=4){
    const pane=a[i+2]-a[i]>19 && (!curtain || i<214*w*4);
    a[i]=a[i+1]=a[i+2]=pane?31:162;
  }
  g.putImageData(im,0,0);
  m.roughness=1;m.roughnessMap=tex(c,false);
  m.roughnessMap.wrapS=m.map.wrapS;m.roughnessMap.wrapT=m.map.wrapT;
  glassInterior(m,{paint:true,w:5.4,d:7});
}
function glazeLandmark(group){
  const panes=[];
  group.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||mesh.userData.glazed)return;
    const m=mesh.material;
    if(!m?.userData?.gU||m.transparent)return;
    const hall=m.userData.gU.gHall.value===1;
    const finish=m.userData.paintedGlass?paintedSkin(m,hall):paneFinish(hall);
    if(!finish)return;
    mesh.userData.glazed=true;
    const skin=new THREE.Mesh(mesh.geometry,finish);
    skin.name='Exterior glazing';skin.receiveShadow=true;
    panes.push([mesh,skin]);
  });
  for(const [mesh,skin] of panes)mesh.add(skin);
}
function basilicaArtGlass(){
  const c=cv(192,2048),g=c.getContext('2d'),rand=rng(439);
  const palette=['#d58941','#d69c5c','#965031','#f9d988','#9f4432','#f1b956','#87756b'];
  function piece(points,colour){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
    g.closePath();g.fillStyle=colour;g.fill();g.stroke();
  }
  g.lineWidth=3;g.strokeStyle='#403537';
  for(let row=0;row<32;row++)for(let col=0;col<4;col++){
    const x=col*48,y=row*64;
    piece([[x,y],[x+48,y],[x+48,y+64],[x,y+64]],palette[Math.floor(rand()*7)]);
    piece([[x,y],[x+48,y+64],[x,y+64]],palette[Math.floor(rand()*7)]);
  }
  for(const y of [195,545,992]){
    const star=[];
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,r=i%2?20:86;
      star.push([96+Math.cos(a)*r,y+Math.sin(a)*r*1.6]);
    }
    piece(star,'#fff0bb');
  }
  piece([[73,2048],[73,1480],[119,1480],[119,2048]],'#ffe0a2');
  piece([[96,1478],[54,1412],[81,1330],[112,1220],[134,1407]],'#fff9d8');
  const map=tex(c,true);
  return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffe6be,emissiveIntensity:.42,
    transparent:true,opacity:.81,depthWrite:false,roughness:.19});
}

// Locally normalized UVs keep the art aligned when a bay rotates or changes width.
function lancetPane(x,y,w,h,z){
  const g=new THREE.ShapeGeometry(new THREE.Shape(winOutline('lancet',x,y,w,h).getPoints(18)));
  const {uv,position:p}=g.attributes;
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-x)/w+.5,(p.getY(i)-y)/h);
  return g.translate(0,0,z);
}
// Interpretations of the heraldic and Franciscan windows, drawn in leaded sections.
function leadedArt(kind){
  const c=cv(384,1536),g=c.getContext('2d'),random=rng(413);
  const gold='#f5c55e',red='#aa2d35',blue='#21518d',ivory='#ffefd2',ink='#24212b';
  const friars=kind==='friars';
  const palette=friars?['#166992','#254584','#339294','#763757','#b37943']:['#c5c6ae','#d9ceac','#97acaa','#d1d6c6','#949f98'];
  g.strokeStyle=ink;g.lineJoin='round';g.lineWidth=3;
  function shape(fill,...points){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
    g.closePath();g.fillStyle=fill;g.fill();g.stroke();
  }
  function disk(x,y,r,fill){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();g.stroke();
  }
  for(let row=0;row<34;row++)for(let k=-1;k<=4;k++){
    const x=k*96+(row%2)*48,y=row*48;
    shape(palette[Math.floor(random()*5)],[x-48,y],[x,y-48],[x+48,y],[x,y+48]);
  }
  for(let k=0;k<32;k++)for(const x of [0,360])
    shape(k%2?gold:red,[x,k*48],[x+24,k*48],[x+24,k*48+48],[x,k*48+48]);
  disk(192,348,98,gold);disk(192,348,86,blue);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    disk(192+54*Math.cos(a),348+54*Math.sin(a),20,ivory);
  }
  disk(192,348,30,red);
  if(friars){
    for(let i=0;i<6;i++){
      const x=75+i%3*117,y=620+Math.floor(i/3)*420;
      disk(x,y,49,gold);disk(x,y+9,31,'#c78c66');
      shape([red,'#794430',blue,'#487561','#833457','#aa662d'][i],[x-32,y+40],[x+32,y+40],[x+51,y+321],[x-51,y+321]);
      shape(ivory,[x-32,y+40],[x+32,y+40],[x+18,y+96]);
      shape(gold,[x-40,y+130],[x+40,y+130],[x+40,y+142],[x-40,y+142]);
      for(const sign of [-1,1])shape('#594050',[x+sign*7,y+150],[x+sign*28,y+321],[x+sign*37,y+321]);
    }
  }else{
    for(const scale of [1,.92]){
      g.save();g.translate(192,824);g.scale(scale,scale);
      shape(scale===1?gold:red,[-151,-220],[151,-220],[138,76],[94,158],[0,233],[-94,158],[-138,76]);
      g.restore();
    }
    g.fillStyle=ivory;
    for(const [x,y,w,h] of [[174,666,36,307],[92,733,200,35],[92,843,200,35]]){
      g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);
    }
    for(const y of [537,1170,1320,1470])for(const x of [93,192,291])disk(x,y,22,gold);
  }
  const map=tex(c,true,false);
  return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xfff0da,emissiveIntensity:.46,
    transparent:true,opacity:.77,depthWrite:false,roughness:.21,side:THREE.DoubleSide,forceSinglePass:true});
}
