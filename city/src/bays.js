// Store compact wall descriptors on their owning chunk. Build only visible-range groups.
const bayLayout={plaster:[40,22,48,80],panel:[20,34,88,56],glass:[4,4,120,100],brick:[34,26,60,74],concrete:[6,40,116,34],timber:[44,34,40,62],silicate:[30,30,68,64]};
function registerBays(cfg,x,z,g,len,tx,tz,nx,nz,sign,u,top,shop){
  if(len<2||!cfg||!(quality.rooms||quality.arch||quality.frames))return;
  const cells=CK.archCells||=new Map();
  const mx=x+tx*len/2,mz=z+tz*len/2;
  const a=Math.floor(mx/48),b=Math.floor(mz/48),key=a+','+b;
  if(!cells.has(key))cells.set(key,{x:a*48+24,z:b*48+24,r:34,walls:[]});
  const c=cells.get(key);c.r=Math.max(c.r,Math.hypot(mx-c.x,mz-c.z)+len/2);
  const streetBase=shop?Math.min(H(x,z),H(x+tx*len,z+tz*len))-g:0;
  c.walls.push({cfg,x,z,g,len,tx,tz,nx,nz,sign,run:u*12.8,height:top-g,shop,streetBase});
}
function detailBay(w,batch,rooms){
  if(w.win)return winBay(w,batch,rooms);
  const {cfg,x,z,g,len,tx,tz,nx,nz,sign,run,height,shop}=w;
  const {pos}=detailFrame(x,g,z,tx,tz,nx,nz);
  const angle=Math.atan2(-tz,tx);
  const block=(u,y,v,a,b,d,col)=>batch.box(...pos(u,y,v),a,b,d,angle,col);
  const {style,era,wear,seed}=cfg;
  const [wx,wy,ww,wh]=bayLayout[style],width=ww*.025,h=wh*3.1/128;
  const frame=era==='timber'?0xeacfa2:era==='modern'?0x52636c:era==='historic'?0xf1dfc4:cfg.condition==='renovated'?0xf7f7f3:0xc2bfb4;
  const historic=era==='historic',level=quality.arch,frames=quality.frames??level;
  if(level&&len>3){
    block(len/2,.12,.038,len,.54,.088,wear>.45?0x72695e:0x96948d);
    block(len/2,height-.12,.085,len,.15,.23,era==='industrial'?0x697074:frame);
    if(historic||era==='interwar')block(len/2,height-.54,.082,len,.095,.2,0xd7cbb7);
    if(level>1&&len>5){
      block(.23,height*.49,.14,.088,height*.98,.095,0x6a716f);
      for(let y=.8;y<height;y+=3.1)block(.23,y,.13,.14,.06,.17,0x393e3d);
      if(era==='timber')for(const a of [.09,len-.09])block(a,height/2,.02,.17,height,.06,frame);
    }
    if(era==='estate'&&level>1)for(let y=3.1;y<height-.3;y+=3.1)block(len/2,y,.008,len,.032,.024,0x74746b);
  }
  if(shop&&w.streetBase!=null){
    const n=Math.max(1,Math.round(len/6)),pitch=len/n,start=ih(Math.round(x),Math.round(z),8)*16|0;
    for(let i=0;i<n;i++){
      const store=(start+(sign>0?n-1-i:i))%16,base=w.streetBase;
      const at=q=>pitch*(i+.5-sign*(q/256-.5)),ink=0x343b3c;
      if(frames){
        for(const q of [16,127,188,240])block(at(q),base+1.42,.118,.086,2.38,.13,ink);
        block(at(128),base+2.61,.111,pitch*.9,.09,.16,ink);
        block(at(198),base+1.3,.19,.04,.47,.06,0xb79464);
        block(at(70),base+.31,.16,pitch*.43,.16,.29,0xa8a197);
      }
      if(quality.rooms>1)for(const [a,b] of [[19,123],[131,185]]){
        const r=detailSeed(x+tx*i*pitch,z+tz*i*pitch,a);
        rooms.add(pos,at((a+b)/2),base+.51,pitch*(b-a)/256,1.66,nx,nz,sign,([0,7].includes(store)?6:4)+(r>.5?1:0),r,.083,true);
      }
    }
  }
  const first=1.6+Math.ceil((run+width/2+.1-1.6)/3.2)*3.2-run;
  for(let u=first;u<len-width/2-.09;u+=3.2){
    for(let f=shop?1:0;f*3.1<height;f++){
      if(style==='concrete'&&f%2===0)continue;
      const y=f*3.1+(128-wy-wh)*3.1/128;
      if(y+h>height-.12)continue;
      const r=detailSeed(x+tx*u,z+tz*u,f+731);
      const kind=cfg.interior??(era==='industrial'?5:era==='modern'?1:historic?7:era==='estate'&&Math.round(u/3.2)%5===0?6:era==='interwar'?(f?4:3):0);
      if(quality.rooms)rooms.add(pos,u,y,width,h,nx,nz,sign,kind*2+(r>.5?1:0),r,undefined,kind===1||kind===5||kind===6);
      if(!frames)continue;
      block(u,y-.055,.093,width+.24,.105,.27,frame);
      block(u,y+h*.5,.076,.073,h,.074,frame);
      block(u,y+h*.65,.074,width,.063,.078,frame);
      if(frames>1){
        for(const s of [-1,1])block(u+s*(width/2+.038),y+h/2,.064,.084,h+.06,.164,frame);
        block(u,y+h+.044,.06,width+.17,.088,.16,frame);
        if(historic||era==='timber'){
          block(u,y+h+.149,.097,width+.37,.094,.24,frame);
          if(historic)block(u,y+h+.219,.11,.21,.19,.246,0xe3cfb2);
        }
        if(era==='timber'&&seed*7.3%1<.5||historic&&seed*7.3%1<.18)for(const s of [-1,1]){
          const a=u+s*(width/2+.33),c=[0x55705a,0x6e4a35,0x4c5f70,0x8a3f34][seed*31%1*4|0];
          block(a,y+h/2,.05,.46,h+.05,.055,c);
          for(const q of [.27,.73])block(a,y+h*q,.085,.32,h*.34,.03,frame);
        }
        if(r<wear*.62)block(u+width*.43,y-.23,.009,.038+r*.09,.36,.019,0x857a66);
        if(frames===3&&r>.935&&style!=='glass'){
          const a=.27*sign,dx=width*.25;
          batch.box(...pos(u+dx*Math.cos(a),y+h*.32,.12+dx*Math.sin(.27)),width*.48,h*.6,.042,angle-a,0x536973);
        }
        if((era==='interwar'||era==='house')&&f>=1&&f<4&&u>2&&u<len-2&&seed*53%1<(era==='house'?.4:.75)&&Math.abs((u+run)/3.2%3-(seed*97%3|0)-.5)<.1){
          const t=seed*19%1,iron=0x353c3b; // one column of balconies, the railing differs from house to house
          block(u,y-.19,.52,3,.18,1.1,frame);
          if(t<.3)for(const [a,b,v,d] of [[u,2.96,1.02,.1],[u-1.44,.1,.5,1.1],[u+1.44,.1,.5,1.1]])block(a,y+.33,v,b,.86,d,frame);
          else{
            for(const j of t<.6?[-.02,.82]:[.08,.34,.6,.82])block(u,y+j,1.01,3,.045,.055,t<.8?iron:0x8a6244);
            if(t<.6)for(let j=-7;j<=7;j++)block(u+j*.2,y+.4,1.01,.028,.84,.028,iron);
            for(const s of [-1,1]){block(u+1.47*s,y+.34,1,.05,1,.05,iron);block(u+1.47*s,y+.82,.52,.05,.045,1,iron);block(u+1.47*s,y+.3,.52,.03,.05,1,iron);}
          }
        }
      }
    }
  }
}
function buildArchCell(c,parent){
  const batch=new StreetBatch(),rooms=new RoomBatch();
  for(const w of c.walls)detailBay(w,batch,rooms);
  const list=batch.bins.get('box'),group=new THREE.Group();
  if(list?.length){
    const geo=mat('archUnit',()=>{const g=new THREE.BoxGeometry();g.userData.keep=true;return g});
    const mesh=new THREE.InstancedMesh(geo,archMaterial('frames','moulding'),list.length),col=new THREE.Color();
    list.forEach(([m,k],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col.setHex(k))});
    mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  const panes=rooms.finish();if(panes)group.add(panes);
  parent.add(group);c.group=group;
}
function updateArchitecture(eye){
  if(roomNight)roomNight.value=night;
  let next,best=Infinity;
  const range=Math.max([0,38,64,92][quality.rooms],[0,48,76,108][Math.max(quality.arch,quality.frames)]);
  for(const ch of chunks.values())if(ch.archCells)for(const c of ch.archCells.values()){
    const d=Math.hypot(eye.x-c.x,eye.z-c.z)-c.r;
    if(c.group){
      c.group.visible=d<range+(c.group.visible?12:0);
      if(c.group.visible&&c.group.children[0]?.isInstancedMesh)c.group.children[0].castShadow=quality.arch>1&&d<Math.min(quality.shadowRange,32);
    }else if(d<range+14&&d<best){best=d;next=[c,ch.group]}
  }
  if(next)buildArchCell(...next);
}
