// Identify the mapped island bowl, never a residential building with a similar area.
// Retain the game's exact perimeter, roof, height and collision ring.
function isArenaFootprint(o){
  return o.length===26&&Math.abs(o[0]-1748.5)<.05&&Math.abs(o[1]-783.6)<.05;
}
function arenaFace(x,z,g,top,len,tx,tz,nx,nz){
  const {box}=detailFrame(x,g,z,tx,tz,nx,nz);
  const height=top-g,n=Math.ceil(len/2.5),pitch=len/n;
  // Concourse behind a continuous glass skin, with dark steel mullions and slab ends.
  box(len/2,height*.5-1,-3.5,len+3,height+2,.28,0x44484a);
  box(len/2,height*.5,-.05,len,height,.08,0x9bb7be,'balcony');
  box(len/2,-.55,0,len+.02,1.95,.36,0x96948f);
  for(let f=0;f<=3;f++){
    const y=.32+(height-.48)*f/3;
    box(len/2,y,-1.62,len+.05,.28,3.56,0x888788);
    box(len/2,y,.14,len,.14,.12,0x36393b);
    if(f<3)box(len/2,y+(height-.48)/6,.026,len,.069,.08,0x373f43);
  }
  for(let j=0;j<n;j++){
    const u=j*pitch;
    box(u,height/2,.055,.092,height,.14,0x434a4b);
    if(j%3===0)box(u,height/2,-1.56,.45,height,.45,0xaca9a3);
    if(j%2===0)box(u+pitch*.5,height-.74,.12,pitch-.04,1.41,.18,0x794b39);
  }
}
