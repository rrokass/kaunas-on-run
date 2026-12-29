// Phase 3. Reuse facade UVs (four 3.2 x 3.1 m bays per atlas).
const archMaterials=new Map(), archOverrides=new Map();
const archSurface={
 brick:[.88,0],weatheredBrick:[.96,0],plaster:[.85,0],moulding:[.78,0],panel:[.87,0],concrete:[.94,0],
 granite:[.51,.02],stone:[.94,0],limestone:[.81,0],tile:[.6,0],zinc:[.38,.76],rust:[.81,.28],
 paint:[.51,.19],siding:[.7,0],timber:[.88,0],glass:[.14,.04],asphalt:[.96,0],cobble:[.82,0],
 pavement:[.93,0],marking:[.54,.02]
};
function archMaterial(id,surface,options={}){
  if(!archMaterials.has(id)){
    const [roughness,metalness]=archSurface[surface];
    const M=options.clearcoat!=null?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
    const m=new M({roughness,metalness,...options});
    m.name='Kaunas '+id;archMaterials.set(id,m);
  }
  return archMaterials.get(id);
}
function archRecord(x,z,type,style,height,pitched,seed){
  const district=districtAt(x,z),id=Math.round(x*10)+'/'+Math.round(z*10)+'/'+type;
  const old=district==='Centras'&&x<800,wood=/^(Žaliakalnis|Šančiai|Vilijampolė|Panemunė|Aleksotas)$/.test(district)&&height<9&&pitched&&seed<.52;
  const era=style==='panel'?'estate':style==='glass'?'modern':style==='concrete'?'industrial':
    old?'historic':district==='Centras'?'interwar':wood?'timber':'house';
  const condition=seed<.12?'new':seed<.34?'renovated':seed<.75?'maintained':seed<.95?'aged':'neglected';
  const cfg={id,district,style,era,condition,seed,floors:Math.floor((height+.25)/3.1),roof:pitched?'pitched':'flat',...archOverrides.get(id)};
  cfg.wear=quality.wear/3*({new:.02,renovated:.08,maintained:.29,aged:.64,neglected:.91,abandoned:1}[cfg.condition]??.3);
  return cfg;
}
function archPaint(g,style,seed){
  const r=rng(seed+791);
  // Canvas units are always 1/40 metre horizontally, regardless of resolution.
  if(style!=='glass'){
    for(let i=0;i<2400*quality.wear;i++){
      const x=r()*512,y=r()*512;
      g.fillStyle=r()<.55?'rgba(48,39,23,.12)':'rgba(250,238,218,.15)';
      g.fillRect(x,y,.23+r()*.62,.3+r()*.7);
    }
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const x=i*128,y=j*128;
      const shade=g.createLinearGradient(0,y+109,0,y+126);
      shade.addColorStop(0,'rgba(48,37,29,.19)');shade.addColorStop(1,'rgba(45,33,20,0)');
      g.fillStyle=shade;g.fillRect(x+27,y+109,74,17);
      if(style==='panel'){
        g.fillStyle='rgba(255,255,255,.32)';g.fillRect(x+2,y,1,128);g.fillRect(x,y+2,128,1);
      }
    }
  }
}
function roomAtlas(){
  const side=[256,512,1024,2048][quality.rooms],c=cv(side),g=c.getContext('2d');
  // Four variants for each pair of room uses. Kept in a single sRGB atlas.
  for(let i=0;i<16;i++){
    const r=rng(311+i),kind=i>>1;
    g.save();g.scale(side/1024,side/1024);g.translate(i%4*256,Math.floor(i/4)*256);
    g.beginPath();g.rect(0,0,256,256);g.clip();
    function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
    const light=g.createRadialGradient(120,58,8,128,126,180);
    light.addColorStop(0,['#f2dfbe','#d5dfe0','#eedcc1','#c4cbd2'][i%4]);light.addColorStop(1,'#595147');
    rect(0,0,256,256,light);rect(0,197,256,59,'#574535');rect(0,193,256,5,'#352f2d');
    const ink='#292b2e',oak='#634835';
    if(kind===6){for(let j=0;j<11;j++)rect(16+j*21,202-j*14,22,10,ink)}
    else if(kind===2||kind===5){
      for(let j=0;j<4;j++){
        rect(15,76+35*j,226,5,ink);
        for(let b=0;b<11;b++)rect(19+b*20,54+j*35,14,22,['#826956','#45464d','#9c916d'][r()*3|0]);
      }
    }else{
      rect(49,60,74,54,oak);rect(54,65,64,44,'#829599');rect(54,94,64,15,'#52695b');
      rect(36,146,164,11,oak);for(const x of [40,187])rect(x,157,7,53,ink);
      if(kind===1){rect(105,101,63,37,ink);rect(132,138,8,9,ink)}
      else if(kind===3){for(let x of [21,177]){rect(x,128,45,46,ink);rect(x,174,6,40,ink)}}
      else{rect(41,143,141,60,kind===4?'#d8c6ab':'#495357');rect(30,165,164,35,'#373937');rect(51,149,48,29,'#94826c')}
      rect(202,144,26,54,oak);
      for(let j=0;j<15;j++){g.fillStyle='#384c38';g.beginPath();g.ellipse(212+r()*16,115+r()*33,6,24,r()*2-1,0,7);g.fill()}
    }
    rect(126,0,3,33,ink);rect(104,32,48,11,'#fff5cd');
    if(i%2){for(let j=0;j<5;j++)rect(j*7,0,7,240,j%2?'#9c8979':'#c6b7a5')}
    else for(let j=0;j<6;j++)rect(0,j*7,256,5,'#746e65');
    g.restore();
  }
  return tex(c,true,false);
}
