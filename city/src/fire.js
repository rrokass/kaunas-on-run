// Kauno ugniagesiu rumai (Nemuno g. / I. Kanto g.): a block along Nemuno g. with a concave front of nine gates between two towers.
// Local x runs along Nemuno g. from the west corner to the first tower, local z towards the street (0) from the yard (negative).
const FS={x:1001.4,z:255.7,a:-.5736,base:31.68,group:null,c:[54.1,-4.4],r:22.85,p0:-101.1,p1:8.4};
const fsCos=Math.cos(FS.a),fsSin=Math.sin(FS.a);
const fsWorld=(u,v)=>[FS.x+fsCos*u+fsSin*v,FS.z-fsSin*u+fsCos*v];
const fsLocal=(x,z)=>{const X=x-FS.x,Z=z-FS.z;return [X*fsCos-Z*fsSin,X*fsSin+Z*fsCos];};
const fsPolar=(deg,r)=>{const t=deg*Math.PI/180;return [FS.c[0]+r*Math.sin(t),FS.c[1]-r*Math.cos(t)];};
const fsDepth=deg=>Math.min(10.5,30.9/Math.max(.2,Math.cos(deg*Math.PI/180))-FS.r);
const inFire=(x,z)=>Math.abs(x-1040)<14&&Math.abs(z-255)<14&&Math.hypot(x-1042.6,z-258.3)<9;
function fsGrade(x,z,h){ // the gates open onto level ground
  if(x<990||x>1085||z<215||z>295)return h;
  const [u,v]=fsLocal(x,z),d=Math.hypot(u-FS.c[0],v-FS.c[1]),out=Math.max(-u,u-60,v-.5,-36.5-v,0),yard=d<FS.r?Math.max(0,FS.r-7-d):0;
  const t=clamp(1-Math.max(out,yard)/9,0,1);return h+(FS.base-.03-h)*t*t*(3-2*t);
}
const FS_SEE={fire:[56,3,39,-20,0,.1],'fire-garage':[...fsPolar(-46.35,FS.r-3.2),...fsPolar(-46.35,FS.r+8),0,.02],'fire-museum':[...fsPolar(-53.6,FS.r+1.6),...fsPolar(-68,FS.r+5.2),1,-.03],'fire-lounge':[...fsPolar(-49.6,FS.r+4.6),...fsPolar(-27,FS.r+2.6),1,-.06],'fire-gym':[...fsPolar(-73.4,FS.r+4.6),...fsPolar(-92,FS.r+2.2),1,-.04],'fire-billiard':[...fsPolar(-4.6,FS.r+4.6),...fsPolar(-21,FS.r+2),1,-.08],'fire-hoses':[27.6,-23.9,24.6,-23.6,0,.95]};
function visitFire(name){
  const air=name==='fire-air';if(flying!==air)toggleFly();
  if(air){const [x,z]=fsWorld(63,33),[X,Z]=fsWorld(39,-20);travel(x,z);player.feet=FS.base+27;player.yaw=Math.atan2(x-X,z-Z);player.pitch=-.5;player.ground=false;return;}
  const [u,v,p,q,s,tilt]=FS_SEE[name]||FS_SEE.fire,[x,z]=fsWorld(u,v),[X,Z]=fsWorld(p,q);
  player.feet=FS.base+FSY[s]+.1;travel(x,z);player.x=x;player.z=z;player.feet=FS.base+FSY[s]+.1;player.feet=groundAt(x,z);player.vy=0;player.yaw=Math.atan2(x-X,z-Z);player.pitch=tilt;player.ground=true;
}
function placeFire(){
  const [x,z]=fsWorld(45,-16);
  if(x<G.x0||x>=G.x1||z<G.z0||z>=G.z1)return;
  if(!FS.group)FS.group=buildFire();
  TGT.add(FS.group);
}
function buildFire(){
  const grp=new THREE.Group(),bins=new Map(),rand=rng(1930),pi=Math.PI;grp.name='Ugniagesių rūmai';grp.position.set(FS.x,FS.base,FS.z);grp.rotation.y=FS.a;
  const mat=(color,roughness=.85,metalness=0,p={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...p});
  const add=(m,g)=>{if(!bins.has(m))bins.set(m,[]);bins.get(m).push(g.index?g.toNonIndexed():g);};
  const K=facadeKit(add),{wall,win,block,mould,frameOf,put}=K;
  // ---- plaster: weathered, with patches, streaks and fine grain ----
  const plaster=(base,lo,hi,seed)=>{const S=setTex(paintSet(12,12,quality.facadeSize>1000?140:90,(g,F)=>{
    const r=rng(seed),N=12;lmRect(g,F,[base,150,215],0,0,N,N);const wrap=f=>{for(const a of [-N,0,N])for(const b of [-N,0,N])f(a,b);};
    for(let i=0;i<150;i++){const x=r()*N,y=r()*N,R=.25+r()*1.5,c=r()<.5?lo:hi,q=.3+.6*r(),t=r()*3;g.save();g.globalAlpha=.03+.05*r();g.fillStyle=F([c,150,205+r()*30]);wrap((a,b)=>{g.beginPath();g.ellipse(x+a,y+b,R,R*q,t,0,7);g.fill();g.beginPath();g.ellipse(x+a,y+b,R*.7,R*q*.7,t,0,7);g.fill();});g.restore();}
    for(let i=0;i<150;i++){const x=r()*N,y=r()*N,L=.3+r()*2.2;g.save();g.globalAlpha=.05+.09*r();lmRect(g,F,['#75654c',146,230],x,y-L,.008+.03*r(),L);g.restore();}
    for(let i=0;i<22;i++){const x=.8+r()*(N-1.6),y=.8+r()*(N-1.6),R=.07+.26*r()*r(),K=26,P=[...Array(K)].map((_,k)=>{const a=k/K*2*pi,q=R*(.72+.5*r());return [x+q*Math.cos(a)*1.25,y+q*Math.sin(a)];}),shape=e=>{g.beginPath();P.forEach(([a,b],k)=>g[k?'lineTo':'moveTo'](x+(a-x)*e,y+(b-y)*e));g.closePath();};g.save();g.globalAlpha=.55;g.fillStyle=F([hi,165,205]);shape(1.12);g.fill();g.globalAlpha=.75;g.fillStyle=F([r()<.6?'#bcae92':'#a99b83',116,238]);shape(1);g.fill();g.restore();}
    for(let i=0;i<42000;i++){const d=.005+.013*r();g.save();g.globalAlpha=.32;lmRect(g,F,[r()<.5?lo:hi,136+28*r(),200+45*r()],r()*N,r()*N,d,d);g.restore();}
    for(let i=0;i<20;i++){let x=r()*N,y=r()*N;g.save();g.globalAlpha=.45;g.strokeStyle=F(['#6b5d48',95,235]);g.lineWidth=.006;g.beginPath();g.moveTo(x,y);for(let k=0;k<11;k++){x+=(r()-.5)*.2;y-=.05+.12*r();g.lineTo(x,y);}g.stroke();g.restore();}
  },1.6));for(const t of [S.map,S.normal,S.rough])t.repeat.set(.5,.5);return S;};
  const P1=plaster('#dcbf94','#c6a675','#ecd7b3',5),P2=plaster('#e6dabd','#c6b795','#f3ebd6',6),P3=plaster('#9c9484','#7d766a','#b3ab9b',7);
  const tx=(T,c=0xffffff,p={})=>mat(c,1,0,{map:T.map,normalMap:T.normal,roughnessMap:T.rough,...p});
  const field=tx(P1),cream=tx(P2),plinth=tx(P3),backWall=tx(P1,0xf2ead2);
  const wood=setTex(paintSet(2,2,220,(g,F)=>{const r=rng(3);lmRect(g,F,['#874a35',150,150],0,0,2,2);for(let i=0;i<1500;i++){g.save();g.globalAlpha=.25;lmRect(g,F,[r()<.5?'#5f2f22':'#a2604a',130+40*r(),130+70*r()],r()*2,r()*2,.004+.006*r(),.1+.5*r());g.restore();}},1.4));
  const gate=mat(0xffffff,1,0,{map:wood.map,normalMap:wood.normal,roughnessMap:wood.rough}),gateRim=mat(0x7d2f22,.6,.05),iron=mat(0x24211f,.5,.6);
  const white=mat(0xf1f0ea,.5,.02),zinc=mat(0x8e9498,.45,.6),dark=mat(0x3c4043,.55,.5),black=mat(0x141313,.9),lampM=mat(0xfff1d2,.3,0,{emissive:0xffc777,emissiveIntensity:.05+2.5*night});(window.__glow=window.__glow||[]).push(lampM);
  const pane=glassInterior(mat(0x3c5566,.1,.3,{emissive:0x6a4220,emissiveIntensity:.04+1.5*night}),{w:3.9,d:5}),hallPane=glassInterior(mat(0x232c31,.12,.25,{emissive:0x5a3a1c,emissiveIntensity:.04+1.5*night}),{w:3.9,d:9});facadeMats.push(pane,hallPane);
  // ---- metal roofs: standing seams every 0.6 m, faded paint and rust ----
  const metal=(base,rust,seed,amount)=>setTex(paintSet(6,6,130,(g,F)=>{const r=rng(seed);lmRect(g,F,[base,140,120],0,0,6,6);
    for(let i=0;i<10;i++)for(let j=0;j<4;j++){g.save();g.globalAlpha=.02+.035*r();lmRect(g,F,[r()<.5?'#ffffff':'#3c4348',140,110+60*r()],i*.6,j*1.5,.6,1.5);g.restore();}
    for(let i=0;i<amount;i++){const c=Math.floor(r()*10)*.6,y=r()*6,L=.3+r()*1.5;g.save();const side=r()<.5?.035:.42;for(let k=0;k<26;k++){g.globalAlpha=.10+.22*r();lmRect(g,F,[rust[(i+k)%rust.length],138,215],c+side+(r()-.3)*.12,y+r()*L*.8,.02+.11*r(),.06+.35*r()*L);}g.restore();}
    for(let i=0;i<2600;i++){g.save();g.globalAlpha=.3;lmRect(g,F,[r()<.4?rust[0]:'#5b6266',140,170+50*r()],r()*6,r()*6,.02+.03*r(),.02+.1*r());g.restore();}
    for(let i=0;i<10;i++){lmRect(g,F,[base,235,120],i*.6,0,.035,6);g.save();g.globalAlpha=.5;lmRect(g,F,['#2b2f31',100,160],i*.6+.035,0,.02,6);g.restore();}
    for(let j=0;j<4;j++){g.save();g.globalAlpha=.35;lmRect(g,F,['#2b2f31',110,160],0,j*1.5,6,.02);g.restore();}},1.8));
  const RG=metal('#8d9ca6',['#9a5a2c','#b06a34','#7e4a28'],11,6),RR=metal('#8c3b30',['#6e2a22','#a8623c','#592019'],12,16);
  const roof=(T,p={})=>mat(0xffffff,1,.18,{map:T.map,normalMap:T.normal,roughnessMap:T.rough,side:THREE.DoubleSide,...p}),grey=roof(RG),red=roof(RR);
  function sheet(m,a,b,c,d,ua,ub,run){ // roof plane a-b along the eaves, d-c along the ridge; seams run up the slope
    const g=new THREE.BufferGeometry(),pts=[a,b,c,a,c,d],up2=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2])/6;g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([ua,run||0,ub,run||0,ub,(run||0)+up2,ua,run||0,ub,(run||0)+up2,ua,(run||0)+up2],2));g.computeVertexNormals();
    const r=g.clone(),p=r.attributes.position.array,u=r.attributes.uv.array;for(let i=0;i<6;i+=3){for(let k=0;k<3;k++){const t=p[(i+1)*3+k];p[(i+1)*3+k]=p[(i+2)*3+k];p[(i+2)*3+k]=t;}for(let k=0;k<2;k++){const t=u[(i+1)*2+k];u[(i+1)*2+k]=u[(i+2)*2+k];u[(i+2)*2+k]=t;}}
    r.computeVertexNormals();add(m,g);add(m,r);
  }
  const rod=(m,a,b,r=.03,n=8)=>{const s=new THREE.Vector3(...a),e=new THREE.Vector3(...b),d=e.clone().sub(s),q=s.lerp(e,.5);add(m,new THREE.CylinderGeometry(r,r,d.length(),n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())).translate(q.x,q.y,q.z));};
  const TB=[['h',.64]],EAVE=11.95,W3=[[-1.02,.8],[0,1],[1.02,.8]];
  const clr=clearGlass(0xdfe9ea,.07,.8),art=fsArt(mat);MS.lit.push();
  const glaze=(F,h,o={})=>win(F,h,{frame:white,glass:clr,sill:zinc,depth:.2,bars:TB,...o});
  const line=(a,b,y,ext=0)=>mould(cream,a,b,[[0,y],[.05,y],[.075,y+.03],[.075,y+.1],[.04,y+.14],[0,y+.14]],{ext});
  const cornice=(a,b,y=11.3,ext=0)=>{mould(cream,a,b,[[0,y],[.06,y+.02],[.1,y+.16],[.2,y+.26],[.24,y+.4],[.42,y+.46],[.44,y+.6],[0,y+.62]],{ext});mould(zinc,a,b,[[.36,y+.6],[.5,y+.62],[.53,y+.72],[.5,y+.72],[.47,y+.65],[.36,y+.64]],{ext});};
  const pipe=(F,u,y1,y0=.2)=>{const g=(m,geo)=>put(m,geo,F);g(zinc,new THREE.CylinderGeometry(.06,.06,y1-y0,10).translate(u,(y0+y1)/2,.36));for(let y=y0+1;y<y1;y+=2.4)g(iron,new THREE.BoxGeometry(.17,.03,.17).translate(u,y,.33));g(zinc,new THREE.CylinderGeometry(.13,.07,.24,12).translate(u,y1+.05,.36));};
  // ---- gate: two timber leaves, each with twelve small panes above and carved panels below ----
  function gates(F,u,w,h,open=0){
    const half=w/2,z0=-.26;
    for(const s of [-1,1]){
      const G=F.clone().multiply(new THREE.Matrix4().makeRotationY(s*open).setPosition(u+s*half,0,z0+(open?.2:0))),L=half-.012,b=(m,x,y,W,H,D,Z=0)=>put(m,K.metres(new THREE.BoxGeometry(W,H,D).translate(-s*x,y+H/2,Z),2),G); // x from the hinge
      const y0=.07,mid=h*.47,top=h-.02,iw=L-.26,cx=L/2;b(gate,.065,y0,.13,top-y0,.075);b(gate,L-.065,y0,.13,top-y0,.075);b(gate,cx,y0,iw,.2,.075);b(gate,cx,top-.15,iw,.15,.075);b(gate,cx,mid-.08,iw,.16,.075);
      const ya=mid+.08,yb=top-.15;for(let i=1;i<3;i++)b(gate,.13+iw*i/3,ya,.05,yb-ya,.06);for(let j=1;j<3;j++)b(gate,cx,ya+(yb-ya)*j/3-.025,iw,.05,.06);put(clr,new THREE.PlaneGeometry(iw,yb-ya).translate(-s*cx,(ya+yb)/2,0),G);
      b(gate,cx,y0+.2,.12,mid-.28-y0,.07);b(gate,cx,(y0+.2+mid-.08)/2-.05,iw,.1,.068);b(gate,cx,y0+.2,iw,mid-.28-y0,.03);
      for(const q of [0,1])for(const e of [0,1]){const x=.13+iw*(q?.78:.22)-(q?0:0),W=iw/2-.16,ym=(y0+.2+mid-.08)/2,A=e?ym+.09:y0+.24,B=e?mid-.12:ym-.09;for(const d of [-1,1]){b(gate,x,A,W,B-A,.018,d*.02);b(gate,x,A+.05,W-.1,B-A-.1,.02,d*.026);}}
      for(const y of [.3,1.55,3.2]){b(iron,.24,y,.48,.05,.014,.045);b(iron,.24,y,.48,.05,.014,-.045);put(iron,new THREE.CylinderGeometry(.022,.022,.13,10).translate(0,y+.02,.04),G);}
      b(iron,L-.07,1.22,.03,.24,.05,.05);b(iron,L-.07,1.32,.03,.03,.14,.06);b(iron,L-.13,1.32,.13,.03,.03,.12);b(iron,L-.03,y0,.02,1.1,.02,.05);for(let i=0;i<9;i++)for(const x of [.04,L-.04])b(iron,x,.25+i*.4,.018,.018,.008,.04);
    }
    const b=(m,x,y,W,H,D,Z=0)=>put(m,K.metres(new THREE.BoxGeometry(W,H,D).translate(u+x,y+H/2,z0+Z),2),F);for(const s of [-1,1])b(gateRim,s*(half+.035),0,.09,h+.07,.16,.03);b(gateRim,0,h-.01,w+.16,.09,.16,.03);
    // swan-neck lamp with a glass jar, cable on the plaster
    const L=new THREE.CatmullRomCurve3([[u,h+.42,.02],[u,h+.95,.12],[u,h+1.12,.42],[u,h+.98,.7],[u,h+.78,.74]].map(p=>new THREE.Vector3(...p)));put(iron,new THREE.TubeGeometry(L,24,.017,7),F);put(iron,new THREE.ConeGeometry(.17,.12,20,1,true).translate(u,h+.74,.74),F);put(iron,new THREE.CylinderGeometry(.075,.085,.09,16).translate(u,h+.72,.74),F);put(lampM,new THREE.SphereGeometry(.055,12,8).translate(u,h+.6,.74),F);put(clr,new THREE.CylinderGeometry(.085,.07,.2,16,1,true).translate(u,h+.58,.74),F);for(let i=0;i<6;i++)put(iron,new THREE.CylinderGeometry(.006,.006,.22,5).translate(u+.09*Math.cos(i*1.047),h+.58,.74+.09*Math.sin(i*1.047)),F);
    const cab=new THREE.CatmullRomCurve3([0,.2,.5,.8,1].map((t,i)=>new THREE.Vector3(u-half-.2+(w+.4)*t,h+.45+(i%2?-.05:.04),.025)));put(iron,new THREE.TubeGeometry(cab,20,.012,6),F);
  }
  // geraniums in boxes under the first-floor windows
  const leaf=mat(0x3f6b2c,.85),bloom=mat(0xd3261f,.7),box=mat(0x7a4a33,.8);
  function flowers(F,u,y,w){const r=rand;block(box,F,u,y-.2,w,.17,.2,.03);for(let i=0;i<70;i++){const d=r(),g=new THREE.IcosahedronGeometry(.035+.05*r(),0).scale(1.2,.7,1.2).translate(u+(r()-.5)*w*1.05,y-.02+.24*r()-.35*d*d,.12+.16*d);put(leaf,g,F);}for(let i=0;i<46;i++){const d=r();put(bloom,new THREE.IcosahedronGeometry(.022+.026*r(),0).translate(u+(r()-.5)*w*1.05,y+.06+.24*r()-.36*d*d,.16+.17*d),F);}}
  // ---- the concave front: nine flat bays between flat pilasters ----
  const TW=11.1,A0=FS.p0+TW,A1=FS.p1-TW,n=9,at=i=>A0+(A1-A0)*i/n,OPEN={2:1.72,4:1.72,6:1.72},todo=[];
  for(let i=0;i<n;i++){
    const a=fsPolar(at(i),FS.r),b=fsPolar(at(i+1),FS.r),L=frameOf(a,b)[1],m=L/2,holes=[{u:m,y:-.5,w:L-.62,h:4.35}];
    for(const y of [5.2,8.88])for(const [o,w] of W3)holes.push({u:m+o,y,w,h:2.15});
    const F=wall(field,a,b,-1.5,EAVE,holes,{depth:.24});holes.slice(1).forEach(h=>glaze(F,h,{depth:.24}));gates(F,m,L-.62,3.85,OPEN[i]||0);if(i%2===1||i===4)for(const [o,w] of i===4?[W3[0],W3[2]]:[W3[1]])flowers(F,m+o,5.2,w-.06);
    todo.push([a,b,holes,i]);if(OPEN[i]){const p=x=>[a[0]+(b[0]-a[0])*x/L,a[1]+(b[1]-a[1])*x/L],N=[-(b[1]-a[1])/L,(b[0]-a[0])/L];FS.walls.push([...a,...p(.31),-1,12,.12],[...p(L-.31),...b,-1,12,.12],[...p(.31),...p(L-.31),3.85,12,.12]);for(const [x,s] of [[.31,-1],[L-.31,1]]){const q=p(x),e=p(x+s*.24);FS.walls.push([...q,e[0]+N[0]*1.55,e[1]+N[1]*1.55,0,3.85,.05]);}}else FS.walls.push([...a,...b,-1,12,.16]);
    line(a,b,4.42);line(a,b,7.72);line(a,b,8.1);cornice(a,b);block(cream,F,m,11.02,L,.1,.05);
  }
  for(let i=0;i<=n;i++){ // pilasters on the joints, turned to the middle of the bend; stone foot; downpipes
    const c=fsPolar(at(i),FS.r-.02),t=at(i)*pi/180,F=new THREE.Matrix4().makeRotationY(-t).setPosition(c[0],0,c[1]);
    block(cream,F,0,-1.5,.56,EAVE-.1+1.5,.24,-.1);block(plinth,F,0,-1.5,.64,2.45,.3,-.12);if(i%3===1||i===n)pipe(F,.0,11.6,.25);
  }
  // ---- towers ----
  const crown=(F,L,m,h,a,b)=>{const G=frameOf(a,b,0,-.2)[0];block(field,G,m,12.95,2.75,1.95,.04,-.04);for(const [o,y,w,H] of [[-.98,13.5,.2,.62],[0,13.4,.34,1.12],[.98,13.5,.2,.62]]){block(black,G,m+o,y,w,H,.02,0);for(let i=0;i*.14<H-.1;i++)block(dark,G,m+o,y+.05+i*.14,w,.05,.05,0);block(zinc,G,m+o,y-.04,w+.1,.04,.08,0);}};
  function tower(cx,cz,yaw,w,d,doorSide,hidden){ // seen from its front (local +z of the tower)
    const C=Math.cos(yaw),S=Math.sin(yaw),Q=(x,z)=>[cx+x*C+z*S,cz-x*S+z*C],h=15,X=w/2,Z=d/2,q=[[-X,Z],[X,Z],[X,-Z],[-X,-Z]].map(p=>Q(...p));
    for(let k=0;k<4;k++){
      const a=q[k],b=q[(k+1)%4],[F,L]=frameOf(a,b),m=L/2,r=.98,door=k===doorSide;
      if(hidden.includes(k)){ // inside the house up to the roof: only the crown and the outer corner show
        const near=k===1?0:k===3?1:-1,base=11.0,up=[[0,base],[L,base],[L,h],[L-.75,h],[L-.75,h-.3],[m+.62,h-.3],[m+.62,h+.42],[m-.62,h+.42],[m-.62,h-.3],[.75,h-.3],[.75,h],[0,h]],S3=[{u:m-.98,y:13.35,w:.36,h:.95,top:'arch'},{u:m,y:13.2,w:.62,h:1.55,top:'arch'},{u:m+.98,y:13.35,w:.36,h:.95,top:'arch'}];
        wall(cream,a,b,0,0,S3,{top:up,depth:.2,seg:18});crown(F,L,m,h,a,b);
        for(const s of [0,1]){const u=s?L-.36:.36,v=s?L-.2:.2,y=s===near?-1.5:base;block(cream,F,u,y,.72,h-.15-y,.16,-.05);block(cream,F,v,y,.42,h+.05-y,.28,-.05);block(zinc,F,u,h-.13,.82,.05,.25,-.08);block(zinc,F,v,h+.05,.52,.05,.38,-.08);if(s===near){block(plinth,F,u,-1.5,.84,2.45,.24,-.05);block(plinth,F,v,-1.5,.54,2.45,.36,-.05);}}
        block(cream,F,m,12.72,2.5,.16,.14,0);block(zinc,F,m,h+.4,1.36,.06,.26,-.16);for(const s of [-1,1])block(zinc,F,m+s*1.02,h-.32,.78,.05,.24,-.16);continue;
      }
      const niche={u:m,y:door?-.4:.95,w:2*r,h:(door?12.75:11.4),top:'arch'};
      const step=[[0,-1.5],[L,-1.5],[L,h],[L-.75,h],[L-.75,h-.3],[m+.62,h-.3],[m+.62,h+.42],[m-.62,h+.42],[m-.62,h-.3],[.75,h-.3],[.75,h],[0,h]];
      const slits=[{u:m-.98,y:13.35,w:.36,h:.95,top:'arch'},{u:m,y:13.2,w:.62,h:1.55,top:'arch'},{u:m+.98,y:13.35,w:.36,h:.95,top:'arch'}];
      wall(cream,a,b,0,0,[niche,...slits],{top:step,depth:.2,seg:18});
      // the back of the niche with its windows
      const inner=[{u:m,y:5.2,w:.76,h:2.15},{u:m,y:8.88,w:.76,h:2.15}];inner.push(door?{u:m,y:-.2,w:1.35,h:3.4}:{u:m,y:1.15,w:1.12,h:2.05,top:'arch'});
      wall(field,[a[0],a[1]],[b[0],b[1]],.5*(door?-1:1),12.8,inner,{out:-.2,depth:.2});
      const G=frameOf(a,b,0,-.2)[0];inner.forEach((o,i)=>i<2?glaze(G,o):door?null:glaze(G,o,{bars:[['h',.56],['v',.5]]}));todo.push([a,b,inner,'T'+doorSide,door&&doorSide===1]);if(door&&doorSide===1){const p=x=>[a[0]+(b[0]-a[0])*x/L,a[1]+(b[1]-a[1])*x/L];FS.walls.push([...a,...p(m-.66),-1,15,.3],[...p(m+.66),...b,-1,15,.3],[...p(m-.66),...p(m+.66),2.4,15,.3]);}else FS.walls.push([...a,...b,-1,15,.3]);
      if(door){for(const s of [-1,1]){const swing=s>0&&doorSide===1?1.45:0,D=G.clone().multiply(new THREE.Matrix4().makeRotationY(-s*swing).setPosition(m+s*.655,0,-.2)),bb=(x,y,W,H,d)=>put(black,new THREE.BoxGeometry(W,H,d).translate(-s*x,y+H/2,0),D);bb(.05,.07,.1,2.32,.055);bb(.6,.07,.1,2.32,.055);bb(.325,.07,.46,.75,.045);bb(.325,2.27,.46,.12,.055);bb(.325,1.5,.46,.03,.05);bb(.325,.82,.46,.05,.055);put(clr,new THREE.PlaneGeometry(.46,1.42).translate(-s*.325,1.55,0),D);for(const q of [-1,1])put(zinc,new THREE.BoxGeometry(.12,.025,.03).translate(-s*.58,1.12,q*.05),D);}win(G,{u:m,y:2.4,w:1.35,h:.78},{frame:black,glass:clr,depth:.2,bars:[['v',.5]]});for(let j=0;j<2;j++)block(plinth,F,m,-.5,2-.3*j,.32+.16*j,.55-.28*j,0);}
      else{put(dark,new THREE.CylinderGeometry(.2,.2,.05,24).rotateX(pi/2).translate(m,4.35,.03),G);put(iron,new THREE.TorusGeometry(.2,.03,6,24).translate(m,4.35,.05),G);}
      // woven brick ornament between the upper windows
      for(let i=0;i<5;i++)for(let j=0;j<4;j++)if((i+j)%2)block(cream,G,m-.32+i*.16,7.7+j*.17,.13,.13,.02);
      crown(F,L,m,h,a,b);
      // clasping corner buttresses in two steps, stone foot, ledge with blocks, metal caps
      for(const s of [0,1]){const u=s?L-.36:.36;block(cream,F,u,-1.5,.72,h+1.35,.16,-.05);block(cream,F,s?L-.2:.2,-1.5,.42,h+1.55,.28,-.05);block(plinth,F,u,-1.5,.84,2.45,.24,-.05);block(plinth,F,s?L-.2:.2,-1.5,.54,2.45,.36,-.05);block(zinc,F,u,h-.13,.82,.05,.25,-.08);block(zinc,F,s?L-.2:.2,h+.05,.52,.05,.38,-.08);}
      block(plinth,F,m,-1.5,2.6,2.4,.05,0);block(cream,F,m,12.72,2.5,.16,.14,0);for(const o of [-.85,0,.85])block(field,F,m+o,12.48,.5,.2,.03,0);
      block(zinc,F,m,h+.4,1.36,.06,.26,-.16);for(const s of [-1,1])block(zinc,F,m+s*1.02,h-.32,.78,.05,.24,-.16);
    }
    const lid=new THREE.Shape(q.map(p=>new THREE.Vector2(p[0],-p[1])));add(zinc,new THREE.ShapeGeometry(lid).rotateX(-pi/2).translate(0,h-1.1,0));
    for(let k=0;k<4;k++)wall(plinth,q[(k+1)%4].map((v,i)=>v+(i?cz-v:cx-v)*.09),q[k].map((v,i)=>v+(i?cz-v:cx-v)*.09),h-1.1,h-.3,[],{depth:0});
    rod(iron,[cx,h-1,cz],[cx,h+2.8,cz],.03);
    return q;
  }
  const tq0=fsPolar(FS.p0+TW/2,FS.r+1.75),tq1=fsPolar(FS.p1-TW/2,FS.r+1.75),yawOf=deg=>-deg*pi/180;
  const TA=tower(tq0[0],tq0[1],yawOf(FS.p0+TW/2),4.45,4.5,3,[1,2]),TBq=tower(tq1[0],tq1[1],yawOf(FS.p1-TW/2),4.45,4.5,1,[2,3]);
  // ---- roof over the bend: grey metal towards the square, red metal towards the yard ----
  const seg=36,E0=FS.p0+3,E1=FS.p1-.6;let run=0;
  for(let i=0;i<seg;i++){
    const a=E0+(E1-E0)*i/seg,b=E0+(E1-E0)*(i+1)/seg,da=fsDepth(a),db=fsDepth(b),ra=da-2.6,rb=db-2.6,ya=EAVE+.02+ra*.36,yb=EAVE+.02+rb*.36,arc=(b-a)*pi/180*(FS.r+3)/6;
    const P=(d,r,y)=>{const p=fsPolar(d,r);return [p[0],y,p[1]];},low=(d,D,ry)=>{const t=d*pi/180,hit=Math.max(17/Math.cos(t),25.9/Math.max(.01,Math.abs(Math.sin(t)))),e=FS.r+D+.35,r=d<-49.7&&d>-61.2?Math.min(e,Math.max(hit,FS.r+D-2.6)):e;return P(d,r,10.7+(ry-10.7)*(e-r)/2.95);};
    sheet(grey,P(a,FS.r-.45,EAVE-.05),P(b,FS.r-.45,EAVE-.05),P(b,FS.r+rb,yb),P(a,FS.r+ra,ya),run,run+arc);
    sheet(red,low(b,db,yb),low(a,da,ya),P(a,FS.r+ra,ya),P(b,FS.r+rb,yb),run,run+arc);
    if(i%6===3){const y=EAVE+3.3*.36,c=P(a,FS.r+3.3,y),t=a*pi/180,F=new THREE.Matrix4().makeRotationY(-t).setPosition(...c);const s=new THREE.Shape([[-.55,-.1],[.55,-.1],[0,.75]].map(p=>new THREE.Vector2(...p)));put(zinc,new THREE.ExtrudeGeometry(s,{depth:2,bevelEnabled:false}).translate(0,0,-2),F);put(black,new THREE.ShapeGeometry(new THREE.Shape([[-.36,.02],[.36,.02],[0,.56]].map(p=>new THREE.Vector2(...p)))).translate(0,0,.012),F);}
    run+=arc;
  }
  for(const [d,m,s] of [[E1-.25,field,1],[E0+.25,backWall,-1]]){ // walls under the two open ends of the roof
    const D=fsDepth(d),ra=D-2.6,pts=[[-.3,11.2],[-.3,EAVE],[ra,EAVE+.0+ra*.36],[D+.2,10.85],[D+.2,10.2],[1,10.2]].map(([r,y])=>[...fsPolar(d,FS.r+r),y]);
    for(const flip of [0,1]){const pos=[],uv=[];for(let i=1;i<pts.length-1;i++)for(const j of flip?[0,i+1,i]:[0,i,i+1]){const [x,z,y]=pts[j];pos.push(x,y,z);uv.push(Math.hypot(x-pts[0][0],z-pts[0][1])/6,y/6);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(m,g);}
    for(let i=1;i<3;i++){const A=pts[i],B=pts[i+1];rod(zinc,[A[0],A[2]+.03,A[1]],[B[0],B[2]+.03,B[1]],.07,8);}
  }
  // back of the bend towards the yard and the car park, with plain windows
  const plain=(a,b,h,o={})=>{const L=frameOf(a,b)[1],k=Math.max(1,Math.floor(L/(o.step||3.4))),holes=[];for(let i=0;i<k;i++)for(const y of o.rows||[1.3,4.9,8.4]){if(y+1.6>h)continue;holes.push({u:L*(o.at||(i+.5)/k),y,w:.95,h:1.55});}if(o.blind)holes.length=0;const F=wall(o.m||backWall,a,b,-1.5,h,holes,{depth:.18});holes.forEach(q=>glaze(F,q,{depth:.18,bars:[['v',.5],['h',.66]],...(o.glass?{glass:o.glass}:{})}));if(o.zone)todo.push([a,b,holes,o.zone]);FS.walls.push([...a,...b,-1,12,.16]);return F;};
  const RW=[1.35,5.4,9.0],pol=d=>fsPolar(d,FS.r+fsDepth(d));for(const [p,q] of [[8.4,0],[0,-8.5],[-8.5,-17],[-17,-25.5],[-25.5,-34],[-34,-42.6],[-42.6,-51.3],[-59.1,-69.4],[-69.4,-79.7]])plain(pol(p),pol(q),10.75,{m:p>8?tx(P3,0xc9a585):backWall,zone:'back',rows:RW,blind:p<-30&&p>-50,at:p===-8.5?.76:p===-17?.3:0});
  // the end towards I. Kanto g.: a bay of three windows on each floor behind the tower
  { const a=fsPolar(FS.p1,FS.r+4),b=fsPolar(FS.p1,FS.r+fsDepth(FS.p1)),L=frameOf(a,b)[1],m=L/2-.15,holes=[];for(const y of [1.3,5.2,8.88])for(const [o,w] of W3)holes.push({u:m+o*.93,y,w:w*.9,h:y<2?1.95:2.15});
    const F=wall(field,a,b,-1.5,EAVE,holes,{depth:.22});todo.push([a,b,holes,'end']);FS.walls.push([...a,...b,-1,12,.16]);holes.forEach(h=>glaze(F,h,{depth:.22}));line(a,b,4.42);line(a,b,7.72);line(a,b,8.1);cornice(a,b);for(const [o,w] of W3)block(cream,F,m+o*.93,3.65,w*.85,.5,.03);
    block(cream,F,L-.35,-1.5,.75,14.7,.3,-.3);block(plinth,F,L-.35,-1.5,.85,2.45,.38,-.3);block(plinth,F,L/2,-1.5,L,2.4,.05);block(zinc,F,L-.35,13.18,.9,.06,.5,-.4);pipe(F,L-.95,11.6); }
  // ---- wing along Nemuno g.: seven bays with wide three-part windows, one bay stands forward with its own door ----
  { const a=[0,0],b=[27.35,0],bays=6,L=27.35,w=L/bays,holes=[];for(let i=0;i<bays;i++)for(const [j,y] of [1.15,5.2,8.7].entries()){if(i===4&&!j)continue;holes.push({u:w*(i+.5),y,w:i===4?1.2:2.5,h:j?2.05:1.9,i});}
    holes.push({u:w*4.5,y:-.3,w:1.4,h:3.3,door:1});const F=wall(field,a,b,-1.5,11.3,holes,{depth:.22});todo.push([a,b,holes,'wing']);FS.walls.push([...a,...b,-1,12,.16]);
    for(const h of holes)if(h.door){for(const s of [-1,1])block(gate,F,h.u+s*.34,-.3,.66,2.6,.06,-.2);win(F,{u:h.u,y:2.32,w:1.4,h:.68},{frame:white,glass:clr,depth:.22,bars:[['v',.5]]});}else glaze(F,h,{depth:.22,bars:h.i===4?[['h',.64],['v',.5]]:[['h',.66],['v',.3],['v',.7]]});
    for(let i=0;i<=bays;i++){const u=Math.min(L-.1,Math.max(.4,w*i)),big=i===4||i===5;block(cream,F,u,-1.5,big?.8:.62,big?14.1:12.7,big?.34:.2,-.05);block(plinth,F,u,-1.5,big?.9:.7,2.4,big?.42:.27,-.05);if(big)block(zinc,F,u,12.58,.92,.06,.5,-.15);if(i%2)pipe(F,u+.5,10.9);}
    block(cream,F,w*4.5,11.3,w,1.0,.2,-.1);line(a,b,4.3);line(a,b,7.65);cornice(a,b,10.7);block(plinth,F,L/2,-1.5,L,2.35,.05); }
  plain([0,-33],[0,-10.5],11,{step:3.6,glass:pane});plain([0,-10.5],[0,0],11,{zone:'party',blind:1});plain([37.1,-33],[0,-33],9.2,{step:3.8,rows:[1.3,4.9],glass:pane});plain([21.35,-10.5],[8.5,-10.5],10.8,{step:3.2,zone:'wing',rows:RW});plain([8.5,-10.5],[8.5,-25],10.6,{step:3.2,glass:pane});plain([8.5,-25],[23.2,-25],9,{step:3.4,rows:[1.3,4.9],glass:pane});plain([8.5,-10.2],[0,-10.2],11.2,{blind:1,m:tx(P2)});
  const clip=(P,f)=>{const Q=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],p=f(a),q=f(b);if(p>=0)Q.push(a);if(p*q<0){const t=p/(p-q);Q.push(a.map((v,k)=>v+(b[k]-v)*t));}}return Q;};
  // parts of a polygon outside a convex plan (west side first, from north to south) or, inside it, above the height y
  const outside=(P,C,y)=>{const out=[];let rest=P;for(let i=0;i<C.length&&rest.length>2;i++){const a=C[i],b=C[(i+1)%C.length],f=p=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);const o=clip(rest,f);if(o.length>2)out.push(o);rest=clip(rest,p=>-f(p));}if(rest.length>2){rest=clip(rest,p=>p[1]-y);if(rest.length>2)out.push(rest);}return out;};
  const ROOMS=[[[pol(-51.3),[28.1,-12],[44.6,-12],...[-17,-25.5,-34,-42.6].map(pol)],11.25],[[[23.2,-26.4],[23.2,-21.4],[28.2,-21.4],[28.2,-26.4]],99],[[[0,-10.5],[0,0],[27.35,0],[27.35,-10.5]],11.28]];
  const trimmed=(m,a,b,c,d,ua,ub,run)=>{let L=[[a,b,c,d].filter((p,i,q)=>!i||Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1],p[2]-q[i-1][2])>.001).map(p=>[...p])];const A=new THREE.Vector3(...a),X=new THREE.Vector3(...b).sub(A),lx=X.length();X.divideScalar(lx);const n=new THREE.Vector3().crossVectors(X,new THREE.Vector3(...c).sub(A)).normalize(),Y=new THREE.Vector3().crossVectors(n,X);
    for(const [C,y] of ROOMS)L=L.flatMap(P=>outside(P,C,y));const pos=[],uv=[];for(const P of L)for(let i=1;i<P.length-1;i++)for(const s of [0,1])for(const p of s?[P[0],P[i+1],P[i]]:[P[0],P[i],P[i+1]]){pos.push(...p);const v=new THREE.Vector3(...p).sub(A);uv.push(ua+(ub-ua)*v.dot(X)/lx,(run||0)+v.dot(Y)/6);}
    if(!pos.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(m,g);};
  const gable=(x0,x1,z0,z1,y,rise,m,alongX,e=.4,sheet=trimmed)=>{ // hipped roof over a rectangle
    const X0=x0-e,X1=x1+e,Z0=z0-e,Z1=z1+e,xm=(X0+X1)/2,zm=(Z0+Z1)/2,h=alongX?(Z1-Z0)/2:(X1-X0)/2;
    if(alongX){const p=[X0+h,y+rise,zm],q=[X1-h,y+rise,zm],l=(X1-X0)/6;sheet(m,[X0,y,Z1],[X1,y,Z1],q,p,0,l);sheet(m,[X1,y,Z0],[X0,y,Z0],p,q,0,l);sheet(m,[X0,y,Z0],[X0,y,Z1],p,p,0,h/3);sheet(m,[X1,y,Z1],[X1,y,Z0],q,q,0,h/3);}
    else{const p=[xm,y+rise,Z0+h],q=[xm,y+rise,Z1-h],l=(Z1-Z0)/6;sheet(m,[X0,y,Z0],[X0,y,Z1],q,p,0,l);sheet(m,[X1,y,Z1],[X1,y,Z0],p,q,0,l);sheet(m,[X0,y,Z1],[X1,y,Z1],q,q,0,h/3);sheet(m,[X1,y,Z0],[X0,y,Z0],p,p,0,h/3);}
  };
  gable(0,27.6,-10.5,0,11.3,3.2,red,true,.4,sheet);gable(0,8.5,-33,-2,10.95,2.9,red,false);gable(0,41,-33,-25,9.15,2.4,roof(metal('#8b8f8e',['#8c4b2c','#a5602f','#74402a'],14,60)),true);
  // hose-drying tower and chimneys
  const hoseWall=tx(P2,0xd7d2c4);
  { const q=[[23.2,-21.4],[28.2,-21.4],[28.2,-26.4],[23.2,-26.4]];for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4],holes=[];for(const y of [11.6,15.4,18.1])for(const o of [1.75,3.05])holes.push({u:o,y,w:.62,h:.95});const arch=k===1?{top:[[0,-1],[.75,-1],[.75,3.3],[2.75,3.3],[2.75,-1],[5,-1],[5,20.4],[0,20.4]]}:{},hw=hoseWall;const F=wall(hw,a,b,-1,20.4,holes,{depth:.25,...arch});holes.forEach(h=>win(F,h,{frame:dark,glass:clr,depth:.25,bars:[['v',.5]]}));todo.push([a,b,holes,'hose',k]);block(cream,F,2.5,k<2?11:-1,.5,k<2?9.2:21.2,.12);mould(cream,a,b,[[0,20],[.12,20.05],[.16,20.35],[.24,20.4],[.24,20.55],[0,20.55]],{ext:.2});}
    add(zinc,new THREE.BoxGeometry(5.5,.12,5.5).translate(25.7,20.6,-23.9));add(dark,new THREE.BoxGeometry(1.4,.5,1).translate(25.2,20.9,-24));rod(iron,[27.6,20.6,-22],[27.6,23.6,-22],.03);rod(iron,[23.8,20.6,-25.8],[23.8,22.6,-25.8],.025); }
  for(const [x,z,y0,y1,w] of [[30.4,-24.6,11.3,14.6,1.1],[12,-5.2,13,16,.9],[21,-5.6,13,15.8,.9],[4.3,-14,12.6,15.2,.9],[4.3,-26,12.6,15.4,.8],[15,-29,10.5,13.2,.8],[33.5,-30,11.3,14,1]]){add(cream,K.metres(new THREE.BoxGeometry(w,y1-y0,w*.7).translate(x,(y0+y1)/2,z),6));add(zinc,new THREE.BoxGeometry(w+.16,.08,w*.7+.16).translate(x,y1+.02,z));for(const s of [-1,1])add(black,new THREE.CylinderGeometry(.11,.11,.3,10).translate(x+s*w*.23,y1+.18,z));}
  // ---- forecourt: asphalt worn by the engines, with drain covers and stains ----
  const asphalt=setTex(paintSet(8,8,96,(g,F)=>{const r=rng(8);lmRect(g,F,['#6c6a66',128,225],0,0,8,8);for(let i=0;i<26000;i++){const d=.01+.02*r(),v=r();lmRect(g,F,[v<.4?'#54524f':v<.8?'#7d7a75':'#a09c95',110+50*r(),200+50*r()],r()*8,r()*8,d,d);}for(let i=0;i<34;i++){g.save();g.globalAlpha=.10+.15*r();g.fillStyle=F([r()<.6?'#3d3b39':'#8b8882',126,170+60*r()]);g.beginPath();g.ellipse(r()*8,r()*8,.1+.7*r(),.06+.3*r(),r()*3,0,7);g.fill();g.restore();}for(let i=0;i<8;i++){let x=r()*8,y=r()*8;g.strokeStyle=F(['#2f2e2c',80,240]);g.lineWidth=.014;g.beginPath();g.moveTo(x,y);for(let k=0;k<14;k++){x+=(r()-.5)*.5;y+=(r()-.5)*.5;g.lineTo(x,y);}g.stroke();}},1.2));
  const apron=mat(0xffffff,1,0,{map:asphalt.map,normalMap:asphalt.normal,roughnessMap:asphalt.rough,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3});
  { const pos=[],uv=[],idx=[],Nt=40,Nr=12;for(let j=0;j<=Nr;j++)for(let i=0;i<=Nt;i++){const d=FS.p0+3+(FS.p1-FS.p0-6)*i/Nt,t=d*pi/180,far=Math.max(3.2,Math.min(FS.r,FS.r));const near=4.2+3*Math.max(0,Math.sin(-t-.9)),r=near+(far+.2-near)*j/Nr,p=fsPolar(d,r),[X,Z]=fsWorld(...p);pos.push(p[0],H(X,Z)-FS.base+.045,p[1]);uv.push(p[0]/8,p[1]/8);if(i<Nt&&j<Nr){const k=j*(Nt+1)+i;idx.push(k,k+Nt+1,k+1,k+1,k+Nt+1,k+Nt+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();if(g.attributes.normal.getY(20)<0){for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t;}g.setIndex(idx);g.computeVertexNormals();}add(apron,g);
    for(const [d,r] of [[-62,13],[-30,11],[-48,17]]){const p=fsPolar(d,r);add(iron,new THREE.CylinderGeometry(.33,.33,.03,24).translate(p[0],.05,p[1]));} }
  // ---- flags by the right tower, plates by the doors ----
  { const [F]=frameOf(TBq[0],TBq[1]),eu=cv(480,288),g=eu.getContext('2d');g.fillStyle='#1f3f96';g.fillRect(0,0,480,288);g.fillStyle='#ffcc00';
    for(let k=0;k<12;k++){const a=k*pi/6,cx=240+92*Math.cos(a),cy=144+92*Math.sin(a);g.beginPath();for(let q=0;q<10;q++){const r=q%2?6:15.5,h=-pi/2+q*pi/5;g.lineTo(cx+r*Math.cos(h),cy+r*Math.sin(h));}g.fill();}
    for(const [u,c] of [[-.6,null],[.35,eu]]){const M=F.clone().multiply(new THREE.Matrix4().makeTranslation(u,3.2,.3)).multiply(new THREE.Matrix4().makeRotationX(.75));
      put(iron,new THREE.CylinderGeometry(.018,.018,2.1,8).translate(0,1.05,0),M);put(iron,new THREE.SphereGeometry(.035,10,8).translate(0,2.11,0),M);
      flyingFlag(grp,false,0,1.64,0,.6,u*3,c,{mount:M});} }
  // ---- the rooms, then the engines in their bays ----
  const kit={K,put,mat,add,clr,zinc,art,at,n,TA,TBq},rooms=fsInside(kit);
  for(const [a,b,holes,zone,extra] of todo){
    if(typeof zone==='number')rooms.skin(a,b,holes,[rooms.garage,rooms.tint(at(zone)+4.8,1),rooms.tint(at(zone)+4.8,2)]);
    else if(zone==='back')rooms.skin(a,b,holes,[rooms.garage,rooms.cream,rooms.cream]);
    else if(zone==='T1')rooms.skin(a,b,extra?holes.map((h,i)=>i===2?{...h,h:3.35}:h):holes,rooms.cream,{off:.45,rev:.07,fill:1});
    else if(zone==='T3')rooms.skin(a,b,holes,[rooms.garage,rooms.pink,rooms.mint],{off:.45,rev:.07});
    else if(zone==='end')rooms.skin(a,b,holes,rooms.cream,{fill:1});
    else if(zone==='party')rooms.skin(a,b,holes,[rooms.cream,rooms.mint,rooms.cream],{off:.42});
    else if(zone==='wing')rooms.skin(a,b,holes,[rooms.cream,rooms.mint,rooms.cream]);
    else if(zone==='hose'){const L=frameOf(a,b)[1];K.wall(rooms.hoseIn||(rooms.hoseIn=tx(P2,0xb8b3a8)),b,a,0,20.3,holes.map(h=>({...h,u:L-h.u})),{out:.3,depth:.06,...(extra===1?{top:[[0,0],[2.25,0],[2.25,3.3],[4.25,3.3],[4.25,0],[5,0],[5,20.3],[0,20.3]]}:{})});}
  }
  for(const [i,kind,r] of [[4,'ladder',5.0],[6,'tender',5.0],[1,'van',4.4]]){
    const d=at(i)+4.85,[x,z]=fsPolar(d,FS.r+r),T=new THREE.Matrix4().makeRotationY(-d*pi/180).setPosition(x,FSY[0],z);fsEngine(kit,kind,T);
    const a=fsPolar(d,FS.r+r-(kind==='van'?2.1:3.2)),b=fsPolar(d,FS.r+r+(kind==='van'?2.0:2.9));FS.walls.push([...a,...b,0,3.6,kind==='van'?.95:1.2]);
  }
  for(const [m,parts] of bins){const mesh=lmAdd(grp,mergeGeometries(parts.map(g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k)||k==='color'&&!m.vertexColors)g.deleteAttribute(k);return g;})),m,m!==apron&&m!==lampM&&!m.transparent&&!MS.lit.includes(m));parts.forEach(p=>p.dispose());mesh.geometry.userData.keep=true;}
  return grp;
}
