const heritageWays=new Set(['Vilniaus g.','Rotušės a.','Aleksoto g.','M. Daukšos g.','Muitinės g.']);
let ROCKN=null; // cracks, chips and grain of split fieldstone, as a normal map
function rockNormal(){ if(ROCKN)return ROCKN; const S=512,h=cv(S); h.getContext('2d').drawImage(field(S,(u,v,x,y)=>{
    const c1=Math.abs(fbm(u*5,v*5,5,4,301)-.5),c2=Math.abs(fbm(u*11,v*11,11,3,317)-.5),crack=Math.min(clamp(c1/.018,0,1),.35+.65*clamp(c2/.02,0,1));
    const f=(fbm(u*7,v*7,7,5,331)*170+ih(x,y,337)*16)*(.45+.55*crack); return [f,f,f]; }),0,0);
  ROCKN=tex(normalFrom(h,3.4),false); return ROCKN; }
function finishAggregate(g,seed){
  const r=rng(seed),s=cv(256),ctx=s.getContext('2d'),im=ctx.createImageData(256,256);
  for(let i=0;i<im.data.length;i+=4){
    const grain=r()<.5?255:2;
    im.data[i]=im.data[i+1]=im.data[i+2]=grain;
    im.data[i+3]=r()*21;
  }
  ctx.putImageData(im,0,0);
  g.save();g.resetTransform();g.globalAlpha=1;
  g.fillStyle=g.createPattern(s,'repeat');g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore();
}
function streetKit(x,z,tx,tz,w,len,name){
  const seed=detailSeed(x,z,609);
  if(len<18||seed>=quality.furniture/100||water(x,z)>.1)return;
  const side=detailSeed(x,z,777)<.5?-1:1;
  const y=roadCentreY(x,z),{box,pos}=detailFrame(x,y,z,tx*side,tz*side);
  const a=w/2,iron=0x343b3e;
  if(len>26&&seed<.52){
    const v=a-.49;
    box(0,.172,v,.7,.018,.37,iron,'paint');
    for(let i=-4;i<=4;i++)box(i*.07,.187,v,.023,.017,.33,0x646869,'paint');
  }
  const edge=a+1.93,[px,,pz]=pos(0,0,edge);
  const room=u=>{
    const [a,,b]=pos(u,0,edge);
    return roadY(a,b)==null&&!blocked(a,b,.72)&&Math.abs(H(a,b)-y)<.44&&water(a,b)<.1;
  };
  if(!room(-1.4)||!room(0)||!room(1.4)||!inChunk(px,pz))return;
  const mode=Math.floor(detailSeed(x,z,778)*4);
  if(mode===0){
    for(let j=-1;j<=1;j++){
      for(const s of [-1,1])box(j*.96+s*.31,.5,edge,.055,.82,.055,iron);
      box(j*.96,.91,edge,.67,.06,.055,iron);
    }
  }else if(mode===1){
    for(let s of [-1,1])box(s*.8,.32,edge,.115,.48,.56,iron);
    for(let j=0;j<4;j++)box(0,.59,edge-.21+j*.14,2.1,.07,.118,0x935e36);
    for(let s of [-1,1])box(s*.8,.84,edge+.27,.08,.72,.07,iron);
    for(let j=0;j<3;j++)box(0,.86+j*.124,edge+.22,2.1,.103,.057,0x915a34);
  }else if(mode===2){
    box(0,.68,edge,.95,1.14,.42,0x87908a);
    box(0,1.27,edge,1,.06,.47,0x454a48);
    for(let i=0;i<6;i++)box(.22,.38+i*.048,edge-.216,.26,.019,.016,iron);
    box(0,.68,edge-.22,.017,1.11,.02,iron);
  }else{
    for(const s of [-1,0,1]){
      box(s,.58,edge,.106,.98,.106,iron);
      box(s,.95,edge,.113,.065,.113,0xe5e2d4);
    }
  }
  const extent=[1.33,1.06,.5,1.06][mode];
  if(mode===3){for(let u=-1;u<=1;u++)addObstacle([pos(u-.07,0,edge-.07),pos(u+.07,0,edge-.07),pos(u+.07,0,edge+.07),pos(u-.07,0,edge+.07)])}
  else addObstacle([pos(-extent,0,edge-.29),pos(extent,0,edge-.29),pos(extent,0,edge+.29),pos(-extent,0,edge+.29)]);
}
function tactileStrip(box,w,s){
  box(0,.145,s*(w/2+.63),2.42,.04,.57,0xc0ad77,'paint');
  for(let i=-8;i<=8;i++)box(i*.136,.17,s*(w/2+.63),.042,.016,.43,0xe0ce97,'paint');
}
function roadPatch(g,h){
  const r=rng(404);
  for(let i=0;i<4;i++){
    const x=45+r()*730,y=40+r()*700,w=75+r()*98,d=52+r()*156;
    g.fillStyle='rgba(29,31,34,.16)';g.fillRect(x,y,w,d);
    g.strokeStyle='rgba(18,18,18,.24)';g.lineWidth=1.5;g.strokeRect(x,y,w,d);
    h.strokeStyle='#353535';h.strokeRect(x,y,w,d);
  }
  for(let i=0;i<15000;i++){
    g.fillStyle=r()<.5?'rgba(234,216,198,.17)':'rgba(24,22,18,.18)';
    g.fillRect(1024*r(),1024*r(),.8,.75);
  }
}
