// Inside of Kauno ugniagesiu rumai: garage under the whole bend, stairs behind the right tower, hall, museum, gym, lounge and billiard room upstairs, hose tower.
// Same local metres as fire.js. Levels: FSY floors, FSC ceilings.
const FSY=[.06,4.55,8.25],FSC=[4.25,7.95,11.2],fsRc=deg=>FS.r+Math.min(6.6,fsDepth(deg)-2.3);
const FS_ST=(()=>{const [x,z]=fsPolar(2.85,24.6),a=-2.85*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return {x,z,a,to:(u,v)=>{const X=u-x,Z=v-z;return [X*c-Z*s,X*s+Z*c];},at:(X,Z)=>[x+c*X+s*Z,z-s*X+c*Z]};})(); // stair hall, local z towards the square
const fsMid=[(FSY[0]+FSY[1])/2,(FSY[1]+FSY[2])/2];
FS.walls=[];FS.things=[]; // [ax,az,bx,bz,y0,y1,half thickness], [x,z,r,y0,y1]
const fsDeg=(u,v)=>Math.atan2(u-FS.c[0],-(v-FS.c[1]))*180/Math.PI;
function fsPart(u,v){ // which part of the house a local point is in
  if(u<-1||u>60.5||v>1.2||v<-37)return null;
  const [X,Z]=FS_ST.to(u,v);
  if(X>-2&&X<2.3&&Z>-3.72&&Z<2.3)return 'stair';
  const r=Math.hypot(u-FS.c[0],v-FS.c[1]),d=fsDeg(u,v);
  if(d>=-90&&d<=8.4&&r>=FS.r-.02&&r<=FS.r+fsDepth(d)||u>=21.4&&v>-10.5&&v<=.3&&d<-79&&(r>FS.r-.6||d<-90)&&u<32)return 'ring';
  if(u>=23.2&&u<=28.4&&v<=-21.3&&v>=-26.4)return 'hose';
  if(u>=0&&u<=21.5&&v<=0&&v>=-10.5)return 'wing';
  return null;
}
function fsYard(x,z){ // the asphalt in front of the gates
  if(x<1010||x>1075||z<215||z>275)return false;const [u,v]=fsLocal(x,z),d=fsDeg(u,v),r=Math.hypot(u-FS.c[0],v-FS.c[1]);
  return d>FS.p0+2&&d<FS.p1-2&&r<FS.r+.6&&r>5.2+3*Math.max(0,Math.sin(-d*Math.PI/180-.9));
}
function fsFloor(x,z){ // -1e9 outside
  if(x<990||x>1085||z<215||z>295)return -1e9;
  const [u,v]=fsLocal(x,z),p=fsPart(u,v);if(!p)return -1e9;
  const y=player.feet-FS.base+.7,B=FS.base;
  if(p==='hose')return B+FSY[0];
  const L=[FSY[0]];
  if(p==='stair'){
    const [X,Z]=FS_ST.to(u,v);
    if(Z>.5)L.push(...fsMid);else{const f=Math.ceil((Z+3.7)/.3)/14;for(const s of [0,1])L.push(X<0?FSY[s]+(fsMid[s]-FSY[s])*Math.min(1,f):fsMid[s]+(FSY[s+1]-fsMid[s])*Math.min(1,1-f+1/14));}
  }else L.push(FSY[1],FSY[2]);
  let best=L[0];for(const h of L)if(h<=y&&h>best)best=h;return B+best;
}
function fsBlocked(x,z,r){
  if(x<990||x>1085||z<215||z>295)return false;
  const [u,v]=fsLocal(x,z);
  if(r!==.32)return !!fsPart(u,v)||u>-.5&&u<41&&v<.5&&v>-33.5&&u<30&&(v<-25||u<8.5);
  const y=player.feet-FS.base,lo=y+.35,hi=y+1.6;
  for(const [a,b,c,d,y0,y1,t] of FS.walls){if(hi<y0||lo>y1)continue;const dx=c-a,dz=d-b,l=dx*dx+dz*dz||1,k=clamp(((u-a)*dx+(v-b)*dz)/l,0,1);if(Math.hypot(u-a-dx*k,v-b-dz*k)<r*.8+t)return true;}
  for(const [a,b,R,y0,y1] of FS.things)if(hi>y0&&lo<y1&&Math.hypot(u-a,v-b)<r*.8+R)return true;
  return false;
}
// lettering, signs, portraits and pictures: one sheet
function fsArt(mat){
  const S=2048,Q=3072,c=cv(S,Q),g=c.getContext('2d'),cell={},pi=Math.PI;g.fillStyle='#fff';g.fillRect(0,0,S,Q);let X=0,Y=0,Hh=0;
  const cellOf=(id,w,h,draw)=>{if(X+w>S){X=0;Y+=Hh+6;Hh=0;}g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();g.translate(X,Y);draw(w,h);g.restore();if(Y+h>Q)console.warn('fire station sheet is full',id);cell[id]=[(X+1)/S,1-(Y+h-1)/Q,(w-2)/S,(h-2)/Q];X+=w+6;Hh=Math.max(Hh,h);};
  const bg=(col,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);},txt=(t,x,y,px,col,al='center',f='800')=>{g.fillStyle=col;g.font=f+' '+px+'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';g.textAlign=al;g.textBaseline='middle';g.fillText(t,x,y);};
  const red='#b3140e',r=rng(112);
  const chev=(w,h,x0,x1,dir=1)=>{g.save();g.beginPath();g.rect(x0,0,x1-x0,h);g.clip();g.fillStyle='#f4f4f1';g.fillRect(x0,0,x1-x0,h);g.fillStyle='#d2301f';for(let x=x0-h*2;x<x1+h*2;x+=h*.62){g.beginPath();g.moveTo(x,0);g.lineTo(x+h*.31,0);g.lineTo(x+h*.31+dir*h*.8,h);g.lineTo(x+dir*h*.8,h);g.fill();}g.restore();};
  cellOf('n112',256,128,(w,h)=>{bg(red,w,h);txt('112',92,58,104,'#fff');g.strokeStyle='#fff';g.lineWidth=7;g.strokeRect(182,22,56,56);g.beginPath();g.moveTo(192,66);g.lineTo(228,34);g.stroke();for(let i=0;i<2;i++){g.fillStyle='#fff';g.fillRect(12,108+i*9,200-i*40,4);}});
  cellOf('iveco',760,80,(w,h)=>{bg(red,w,h);txt('IVECO MAGIRUS',w/2,h/2+3,82,'#fff');});
  cellOf('kaunas',420,196,(w,h)=>{bg('#f2f2ef',w,h);g.save();g.translate(92,82);g.fillStyle=red;for(let i=0;i<8;i++){g.rotate(pi/4);g.beginPath();g.moveTo(0,-62);g.lineTo(13,-22);g.lineTo(-13,-22);g.fill();}g.beginPath();g.arc(0,0,33,0,7);g.fill();g.fillStyle='#f4c93a';g.beginPath();g.arc(0,0,20,0,7);g.fill();g.restore();txt('KAUNAS',278,72,70,'#1b1b1b');txt('1 KOMANDA',278,128,44,'#1b1b1b');bgStripe(w,h);});
  function bgStripe(w,h){g.fillStyle=red;g.fillRect(0,h-22,w,22);}
  cellOf('stripe',256,32,(w,h)=>{bg('#f4f4f1',w,h);g.fillStyle='#e8d21b';g.fillRect(0,20,w,12);});
  cellOf('chev',512,64,(w,h)=>chev(w,h,0,w));
  cellOf('basket',760,176,(w,h)=>{bg('#f2f2ef',w,h);chev(w,h,0,132,1);chev(w,h,w-132,w,-1);txt('MAGIRUS',w/2,h/2,104,'#23408f');});
  cellOf('mesh',512,64,(w,h)=>{bg('#c9ccce',w,h);g.fillStyle='#3b3f42';for(let i=0;i<64;i++)for(let j=0;j<8;j++){g.beginPath();g.arc(4+i*8+(j%2)*4,4+j*8,2.4,0,7);g.fill();}});
  cellOf('plate',300,66,(w,h)=>{bg('#f6f6f2',w,h);g.fillStyle='#1d3f9b';g.fillRect(0,0,30,h);txt('LT',15,48,22,'#fff');txt('KNS 112',w/2+14,36,60,'#141414');g.strokeStyle='#141414';g.lineWidth=3;g.strokeRect(1.5,1.5,w-3,h-3);});
  cellOf('gelb',420,52,(w,h)=>{bg('#16181a',w,h);txt('GELBĖJIMO TARNYBA',w/2,28,46,'#f3f3ee');});
  cellOf('brave',1180,96,(w,h)=>{bg('#efece6',w,h);txt('APDOVANOTI UŽ NARSUMĄ GAISRUOSE',w/2,h/2+3,76,'#d9502f');});
  cellOf('cause',1300,96,(w,h)=>{bg('#efece6',w,h);txt('GAISRŲ PRIEŽASTYS IR JŲ PASEKMĖS',w/2,h/2+3,76,'#d9502f');});
  const face=(x,y,w,h)=>{const k=g.createLinearGradient(x,y,x+w,y+h);const t=90+r()*70|0;k.addColorStop(0,`rgb(${t+50},${t+48},${t+44})`);k.addColorStop(1,`rgb(${t-20},${t-22},${t-24})`);g.fillStyle=k;g.fillRect(x,y,w,h);const cx=x+w/2+(r()-.5)*w*.06,sk=165+r()*45|0;g.fillStyle=`rgb(${30+r()*40|0},${32+r()*30|0},${34+r()*30|0})`;g.beginPath();g.ellipse(cx,y+h*1.02,w*.46,h*.34,0,0,7);g.fill();g.fillStyle='#d9d6cf';g.beginPath();g.moveTo(cx-w*.09,y+h*.68);g.lineTo(cx+w*.09,y+h*.68);g.lineTo(cx,y+h*.95);g.fill();g.fillStyle=`rgb(${sk},${sk-6},${sk-12})`;g.fillRect(cx-w*.07,y+h*.55,w*.14,h*.16);g.beginPath();g.ellipse(cx,y+h*.43,w*.165,h*.2,0,0,7);g.fill();g.fillStyle=`rgb(${20+r()*90|0},${18+r()*80|0},${16+r()*70|0})`;g.beginPath();g.ellipse(cx,y+h*.33,w*.18,h*.115,0,pi,0);g.fill();g.fillStyle='rgba(40,34,30,.75)';for(const s of [-1,1])g.fillRect(cx+s*w*.07-w*.025,y+h*.42,w*.05,h*.012);g.fillRect(cx-w*.045,y+h*.53,w*.09,h*.01);};
  cellOf('portraits',1000,560,(w,h)=>{bg('#c4452a',w,h);for(let i=0;i<8;i++)for(let j=0;j<4;j++){const x=14+i*123,y=12+j*137;g.fillStyle='#2a1c17';g.fillRect(x,y,112,126);g.fillStyle='#e8e4dc';g.fillRect(x+5,y+5,102,116);face(x+9,y+8,94,96);g.fillStyle='#777';g.fillRect(x+24,y+109,64,4);}});
  cellOf('board',420,1000,(w,h)=>{bg('#d9542f',w,h);for(let j=0;j<15;j++)for(let i=0;i<7;i++){const x=14+i*57,y=16+j*65;if(r()<.08)continue;g.fillStyle='#efe9df';g.fillRect(x,y,49,56);g.fillStyle=`hsl(${r()*50|0},${10+r()*25|0}%,${30+r()*35|0}%)`;g.fillRect(x+4,y+4,41,34);g.fillStyle='#8a8a86';for(let k=0;k<2;k++)g.fillRect(x+5,y+43+k*6,30+r()*10,2);}});
  cellOf('mural',900,520,(w,h)=>{bg('#8f8a80',w,h);const cols=['#5f6a6b','#c9b9a0','#3e4a4e','#d96a3e','#7d958f','#e7ddc9','#2f3638','#a85236','#94a7a3'];for(let i=0;i<34;i++){const x=r()*w,y=r()*h,R=60+r()*170;g.fillStyle=cols[i%cols.length];g.beginPath();g.moveTo(x,y-R);g.bezierCurveTo(x+R*.9,y-R*.6,x+R*.2,y+R*.1,x+R*.7,y+R*.6);g.lineTo(x-R*.1,y+R);g.bezierCurveTo(x-R*.6,y+R*.2,x-R*.1,y-R*.2,x-R*.5,y-R*.5);g.fill();g.strokeStyle='#23292b';g.lineWidth=4;g.stroke();}});
  cellOf('icons',620,96,(w,h)=>{bg('#22606a',w,h);for(let i=0;i<4;i++){const x=16+i*152;g.strokeStyle='#dfe9e6';g.lineWidth=3;g.strokeRect(x,8,140,80);g.fillStyle='#dfe9e6';if(i===3){txt('MŪSŲ',x+70,34,30,'#dfe9e6');txt('ŽALGIRIS',x+70,64,30,'#dfe9e6');}else{g.fillRect(x+20,40-i*4,70,22+i*4);g.fillRect(x+92,46,28,16);for(const q of [40,102]){g.beginPath();g.arc(x+q,66,9,0,7);g.fill();}}}});
  cellOf('tv',420,240,(w,h)=>{const k=g.createLinearGradient(0,0,w,h);k.addColorStop(0,'#5b7f95');k.addColorStop(1,'#223244');g.fillStyle=k;g.fillRect(0,0,w,h);g.fillStyle='#e8903c';for(let i=0;i<9;i++){g.beginPath();g.ellipse(210+Math.sin(i*2)*70,170-i*12,54-i*4,60-i*4,0,0,7);g.globalAlpha=.35;g.fill();}g.globalAlpha=1;g.fillStyle='#b3140e';g.fillRect(40,150,150,56);g.fillStyle='#fff';g.fillRect(40,172,150,9);g.fillStyle='#111';for(const q of [70,160]){g.beginPath();g.arc(q,208,17,0,7);g.fill();}g.fillStyle='#c51f1f';g.fillRect(0,214,w,26);txt('112 • KAUNAS',90,228,22,'#fff');});
  cellOf('chalk',300,420,(w,h)=>{bg('#23302d',w,h);for(let i=0;i<9;i++){txt(i+1+'.',24,34+i*42,24,'#dfe4e0','left','500');g.fillStyle='#cfd6d1';g.fillRect(56,34+i*42,60+r()*90,3);g.fillRect(230,34+i*42,36,3);}});
  for(let i=0;i<4;i++)cellOf('photo'+i,240,180,(w,h)=>{bg('#ddd6c6',w,h);g.fillStyle='#97907f';g.fillRect(12,12,w-24,h-24);const k=g.createLinearGradient(0,12,0,h);k.addColorStop(0,'#c9c1ad');k.addColorStop(1,'#5d574b');g.fillStyle=k;g.fillRect(12,12,w-24,h-24);g.fillStyle='#3d382f';if(i%2){g.fillRect(40,90,110,46);g.fillRect(150,100,40,36);for(const q of [66,166]){g.beginPath();g.arc(q,140,15,0,7);g.fill();}}else for(let j=0;j<6;j++){g.beginPath();g.arc(44+j*30,86+(j%2)*5,9,0,7);g.fill();g.fillRect(34+j*30,96,20,56);}});
  cellOf('door',260,60,(w,h)=>{bg('#2a2320',w,h);txt('MUZIEJUS',w/2,32,44,'#efe6d2');});
  cellOf('exit',120,64,(w,h)=>{bg('#129a58',w,h);g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.moveTo(58,32);g.lineTo(100,32);g.moveTo(86,18);g.lineTo(101,32);g.lineTo(86,46);g.moveTo(30,22);g.lineTo(26,40);g.lineTo(16,52);g.moveTo(26,40);g.lineTo(40,50);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(33,14,6,0,7);g.fill();});
  const t=tex(c,true,false);if(document.fonts?.load)document.fonts.ready.then(()=>{t.needsUpdate=true;});
  const m=mat(0xffffff,.45,0,{map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.1});m.userData.lit=.16;MS.lit.push(m);
  return {mat:m,plane(id,w,h){const [a,b,p,q]=cell[id],G=new THREE.PlaneGeometry(w,h),u=G.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,a+u.getX(i)*p,b+u.getY(i)*q);return G;}};
}
function fsInside(k){
  const {K,put,mat,add,clr,zinc,art,at,n,TA,TBq}=k,pi=Math.PI,P=fsPolar,V=THREE.Vector3,rand=rng(47),W=FS.walls,O=FS.things;
  // surfaces of the rooms carry a little of their own light: the windows alone cannot fill a room in either renderer
  const lit=(m,q=.26)=>{q*=1.9;if(m.map){m.emissiveMap=m.map;m.emissive.copy(m.color);}else m.emissive.copy(m.color);m.emissive.multiply(warm);m.userData.lit=q;m.emissiveIntensity=q*.6;MS.lit.push(m);return m;},warm=new THREE.Color(1,.95,.86);
  const I=(c,r=.8,me=0,q,p={})=>lit(mat(c,r,me,p),q);
  const T=(set,c=0xffffff,q,p={})=>I(c,1,0,q,{map:set.map,normalMap:set.normal,roughnessMap:set.rough,...p});
  const wallTex=setTex(paintSet(4,4,128,(g,F)=>{const r=rng(17);lmRect(g,F,['#f4f2ee',150,205],0,0,4,4);for(let i=0;i<40;i++){g.save();g.globalAlpha=.05;g.fillStyle=F([r()<.5?'#c9c2b6':'#ffffff',150,205]);g.beginPath();g.ellipse(r()*4,r()*4,.2+r()*.7,.1+r()*.4,r()*3,0,7);g.fill();g.restore();}for(let i=0;i<9000;i++){const d=.006+.012*r();g.save();g.globalAlpha=.4;lmRect(g,F,[r()<.5?'#e9e5dd':'#fbfaf7',142+16*r(),195+30*r()],r()*4,r()*4,d,d);g.restore();}},1));
  const tiles=(base,alt,joint,s,m,seed,rough=120)=>setTex(paintSet(m,m,s<.2?170:128,(g,F)=>{const r=rng(seed),N=Math.round(m/s);lmRect(g,F,[joint,110,220],0,0,m,m);for(let i=0;i<N;i++)for(let j=0;j<N;j++){const e=.004,q=r();lmRect(g,F,[q<.24?alt:base,150,rough+30*r()],i*s+e,j*s+e,s-2*e,s-2*e);if(r()<.35){g.save();g.globalAlpha=.12;lmRect(g,F,[r()<.5?'#3a342c':'#ffffff',150,rough+50],i*s+e,j*s+e,s-2*e,s-2*e);g.restore();}}for(let i=0;i<60;i++){g.save();g.globalAlpha=.08;g.fillStyle=F(['#3c352c',148,210]);g.beginPath();g.ellipse(r()*m,r()*m,.05+r()*.35,.03+r()*.2,r()*3,0,7);g.fill();g.restore();}},1));
  const terr=(base,spk,seed)=>setTex(paintSet(2,2,200,(g,F)=>{const r=rng(seed);lmRect(g,F,[base,140,95],0,0,2,2);for(let i=0;i<13000;i++){const d=.004+.012*r();g.save();g.globalAlpha=.75;lmRect(g,F,[spk[i%spk.length],140,80+40*r()],r()*2,r()*2,d,d*(.6+.6*r()));g.restore();}},.6));
  const gTile=tiles('#a89c8b','#9b8f7e','#6d6559',.2,2.4,31,150),wTile=tiles('#f1f0eb','#e6e5df','#b9b6ae',.15,1.8,32,45),teal=tiles('#6fa39b','#639489','#4d726c',.3,2.4,33,110),lino=terr('#6f7a69',['#5d6858','#838d7b','#929b88'],34),gran=terr('#b7b0a4',['#8d867a','#d7d1c5','#5f594f','#c9b8a0'],35),dark=terr('#6b635a',['#4b453e','#8b8378','#a49b8e'],36);
  const garage=T(wallTex,0xf0e6d6,.24),tileW=T(wTile,0xffffff,.22),tileG=T(gTile,0xffffff,.2),fTeal=T(teal,0xffffff,.2),fLino=T(lino,0xffffff,.2),fGran=T(gran,0xffffff,.2),fDark=T(dark,0xffffff,.2);
  const cream=T(wallTex,0xf1e7d3,.24),pink=T(wallTex,0xecd3cb,.24),peach=T(wallTex,0xe9c9a8,.24),rose=T(wallTex,0xd9ab98,.24),brown=T(wallTex,0xc79a83,.22),mint=T(wallTex,0xdde6d8,.24),white=T(wallTex,0xf6f4ef,.3);
  const paint=I(0xf2f0ea,.4,.02,.2),wood=I(0x9a6234,.5,0,.2),beech=I(0xc48650,.45,0,.2),darkW=I(0x3a2a22,.5,0,.2),steel=I(0xa9afb3,.35,.7,.14),iron=I(0x24272a,.55,.5,.12),black=I(0x17181a,.6,.1,.1),redP=I(0xb3140e,.3,.1,.2),cloth=I(0x4d463f,.95,0,.2),green=I(0x3b6b2f,.8,0,.2,{side:THREE.DoubleSide}),pot=I(0xb7562f,.7,0,.2),yellow=I(0xe9cf2a,.6,0,.25),orangeP=I(0xd9542f,.6,0,.22),blind=I(0xe9e4d8,.8,0,.3,{side:THREE.DoubleSide}),navy=I(0x20283a,.85,0,.2),hoseR=I(0xb23a26,.8,0,.22),hoseW=I(0xcfc6b0,.85,0,.24);
  const tube=mat(0xffffff,.4,0,{emissive:0xfff3dc,emissiveIntensity:1});tube.userData.lit=1.7;MS.lit.push(tube);
  // ---- helpers ----
  const pf=(deg,r,y=0,rot=0)=>{const [x,z]=P(deg,r);return new THREE.Matrix4().makeRotationY(-deg*pi/180+rot).setPosition(x,y,z);},xf=(x,y,z,rot=0)=>new THREE.Matrix4().makeRotationY(rot).setPosition(x,y,z);
  const bx=(F,m,w,h,d,x,y,z)=>put(m,new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z),F),cy=(F,m,r,h,x,y,z,ax='y',n=16,r2=r)=>{const g=new THREE.CylinderGeometry(r2,r,h,n);if(ax==='x')g.rotateZ(pi/2);if(ax==='z')g.rotateX(pi/2);put(m,g.translate(x,y,z),F);};
  const rd=(F,m,a,b,r=.02,s=8)=>{const p=new V(...a),q=new V(...b),d=q.clone().sub(p);put(m,new THREE.CylinderGeometry(r,r,d.length(),s).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize())).translate(...p.add(d.multiplyScalar(.5)).toArray()),F);};
  const soft=(F,m,w,h,d,x,y,z,r=.05,tilt=0)=>{const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,pi/2);s.absarc(-a,b,r,pi/2,pi);s.absarc(-a,-b,r,pi,pi*1.5);s.absarc(a,-b,r,pi*1.5,pi*2);put(m,new THREE.ExtrudeGeometry(s,{depth:d-r,bevelEnabled:true,bevelSize:r*.5,bevelThickness:r*.5,bevelOffset:-r*.5,bevelSegments:2,curveSegments:5}).translate(0,0,-(d-r)/2).rotateX(tilt).translate(x,y+h/2,z),F);};
  const pic=(F,id,w,h,x,y,z,ry=0,frame=darkW)=>{if(frame)bx(F,frame,ry?.03:w+.07,h+.07,ry?w+.07:.03,x-(ry?Math.sign(ry)*.018:0),y-.035,z-(ry?0:.018));put(art.mat,art.plane(id,w,h).rotateY(ry).translate(x,y+h/2,z),F);};
  const thing=(F,x,z,r,y0,h)=>{const p=new V(x,0,z).applyMatrix4(F);O.push([p.x,p.z,r,y0,y0+h]);};
  const wallSeg=(a,b,y0,y1,t=.1)=>W.push([a[0],a[1],b[0],b[1],y0,y1,t]);
  // inner skin of an outer wall a-b (left to right from outside), one plate per storey, holes as in the outer wall
  function skin(a,b,holes,m,{off=.3,rev=.09,lv=[0,1,2],fill=0}={}){
    const L=K.frameOf(a,b)[1];for(const s of lv){const y0=FSY[s]-(s?.02:.1),y1=fill&&s<2?FSY[s+1]-.02:FSC[s]+.02,hs=[],mm=Array.isArray(m)?m[s]:m;let top=null;
      for(const h of holes){if(h.y>=y1||h.y+h.h<=y0)continue;const H1={...h,u:L-h.u};if(h.y<y0+.35){const p=H1.u-h.w/2,q=H1.u+h.w/2,t=Math.min(h.y+h.h,y1-.03);top=[[0,y0],[p,y0],[p,t],[q,t],[q,y0],[L,y0],[L,y1],[0,y1]];}else hs.push(H1);}
      K.wall(mm,b,a,y0,y1,hs,{out:off,depth:rev,scale:4,...(top?{top}:{})});}
  }
  // partition p-q with door openings [{u,w,h}], both faces
  function part(p,q,s,doors,m,{t=.14,trim=paint,m2=m,fill=0}={}){
    const [F,L]=K.frameOf(p,q),y0=FSY[s],y1=fill&&s<2?FSY[s+1]:FSC[s]+.02;let u0=0;const seg=(a,b,ya,yb)=>{if(b-a<.01)return;for(const [mm,z,r] of [[m,t/2,0],[m2,-t/2,pi]]){const g=new THREE.PlaneGeometry(b-a,yb-ya),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,(a+uv.getX(i)*(b-a))/4,(ya+uv.getY(i)*(yb-ya))/4);put(mm,g.rotateY(r).translate((a+b)/2,(ya+yb)/2,z),F);}};
    const at2=u=>{const v=new V(u,0,0).applyMatrix4(F);return [v.x,v.z];};
    for(const d of [...doors].sort((a,b)=>a.u-b.u)){const w=d.w||1.1,h=d.h||2.15,a=d.u-w/2,b=d.u+w/2;seg(u0,a,y0,y1);seg(a,b,y0+h,y1);if(a>u0)wallSeg(at2(u0),at2(a),y0,y1,t/2);u0=b;for(const x of [a,b])bx(F,trim,.09,h+.06,t+.07,x,y0,0);bx(F,trim,w+.09,.09,t+.07,d.u,y0+h,0);}
    seg(u0,L,y0,y1);wallSeg(at2(u0),at2(L),y0,y1,t/2);return F;
  }
  const flat=(m,pts,y,up=true,s=1)=>{const g=new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],up?-p[1]:p[1])))).rotateX(up?-pi/2:pi/2).translate(0,y,0),uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/s,p.getZ(i)/s);add(m,g);};
  const arc=(d0,d1,f,step=3)=>{const N=Math.max(1,Math.ceil(Math.abs(d1-d0)/step));return [...Array(N+1)].map((_,i)=>{const d=d0+(d1-d0)*i/N;return P(d,f(d));});};
  const back=d=>FS.r+fsDepth(d)-.12,front=()=>FS.r+.12;
  // place on the back wall between the joints d0 and d1 (share t of its length), out metres from the plaster, facing the room
  const backAt=(d0,d1,t,out,y=0)=>{const q=d=>P(d,FS.r+fsDepth(d)),a=q(d0),b=q(d1),[F,L]=K.frameOf(a,b);return F.multiply(xf(L*t,y,-.3-out,pi));};
  // ---- floors and ceilings: the bend with its two ends, cut for the stairs and the hose tower ----
  const west=[[31.7,-4.3],[31.7,-.12],[21.5,-.12],[21.5,-10.42]],rear=[...arc(-79.6,-59.2,back),[28.25,-21.35],...arc(-51.2,8.2,back)];
  const upper=[...arc(-2.4,-90,front),...west,...rear,P(8.2,28.3),P(-1.2,28.3)],ground=[...arc(-2.4,-90,front),...west,...rear,P(8.2,22.45),P(-2.4,22.45)];
  flat(tileG,ground,FSY[0],true,2.4);for(const s of [1,2])flat(fGran,upper,FSY[s],true,2);for(const s of [0,1])flat(white,upper,FSC[s],false,4);flat(white,ground,FSC[2],false,4);
  { const A=[...TA].map((p,i,q)=>{const cx=(q[0][0]+q[2][0])/2,cz=(q[0][1]+q[2][1])/2;return [p[0]+(cx-p[0])*.16,p[1]+(cz-p[1])*.16];});flat(tileG,A,FSY[0]-.01,true,2.4);for(const s of [1,2])flat(fGran,A,FSY[s]-.01,true,2);for(const s of [0,1,2])flat(white,A,FSC[s]+.01,false,4); }
  const wingP=[[.12,-10.4],[21.5,-10.4],[21.5,-.12],[.12,-.12]];for(const s of [0,1,2]){flat(s?fDark:fGran,wingP,FSY[s],true,2);flat(white,wingP,FSC[s],false,4);}
  { const F=xf(FS_ST.x,0,FS_ST.z,FS_ST.a);for(const s of [0,1])bx(F,white,4.2,.34,.12,0,FSC[s]-.02,-3.7); }
  // the hose tower shows in the garage and the corridors as a plain painted corner
  K.wall(cream,[25.5,-21.4],[28.26,-21.4],0,11.2,[],{out:.05,depth:0,scale:4});K.wall(cream,[28.2,-21.35],[28.2,-25.35],0,0,[],{out:.05,depth:0,scale:4,top:[[0,0],[.7,0],[.7,3.3],[2.7,3.3],[2.7,0],[4,0],[4,11.2],[0,11.2]]});for(const z of [-22.1,-24.1])bx(xf(28.27,0,z),paint,.12,3.36,.1,0,0,0);bx(xf(28.27,3.28,-23.1),paint,.12,.1,2.1,0,0,0);
  for(const d of [0,-8.5,-17,-25.5,-34,-42.6,-69.4])for(const s of [1,2])bx(pf(d,back(d)-.2),cream,.3,FSC[s]-FSY[s],.14,0,FSY[s],0);
  const wallAt=(i,y,side=-1)=>pf(at(i)+4.85,fsRc(at(i)+4.85)*.9964+side*.09,y,side>0?pi:0);
  const sector=(m,d0,d1,f0,f1,y,s)=>{const N=Math.ceil(Math.abs(d1-d0)/2.5),a=arc(d0,d1,f0,2.5),b=arc(d1,d0,f1,2.5);flat(m,[...a,...b],y,true,s);};
  // ---- stairs: two flights per storey, half landings in the tower ----
  { const F=xf(FS_ST.x,0,FS_ST.z,FS_ST.a),st=(x,y,z,w,d,h=.17)=>{bx(F,fDark,w,h,d,x,y-h,z);bx(F,iron,w,.03,.035,x,y-.03,z+(x<0?-1:1)*d/2*.98);};
    for(const s of [0,1]){const r=(fsMid[s]-FSY[s])/14;
      for(let i=0;i<14;i++){st(-.93,FSY[s]+r*(i+1),-3.55+i*.3,1.72,.31);st(.93,fsMid[s]+r*(i+1),.35-i*.3,1.72,.31);}
      bx(F,fDark,3.7,.2,1.35,0,fsMid[s]-.2,1.17);
      const len=Math.hypot(4.2,fsMid[s]-FSY[s]),a=Math.atan2(fsMid[s]-FSY[s],4.2);for(const [x,sg,y] of [[-.93,-1,(FSY[s]+fsMid[s])/2],[.93,1,(fsMid[s]+FSY[s+1])/2]])put(white,new THREE.BoxGeometry(1.72,.1,len).rotateX(sg*a).translate(x,y-.17,-1.6),F);
      for(const [x,ya,yb,za,zb] of [[-.07,FSY[s],fsMid[s],-3.7,.5],[.07,fsMid[s],FSY[s+1],.5,-3.7]]){const q=t=>[x,ya+(yb-ya)*t,za+(zb-za)*t];for(let i=0;i<=14;i++){const p=q(i/14);rd(F,iron,[p[0],p[1]-.05,p[2]],[p[0],p[1]+.92,p[2]],.011,6);}const A=q(0),B=q(1);rd(F,wood,[x,A[1]+.95,A[2]],[x,B[1]+.95,B[2]],.032,10);rd(F,iron,[x,A[1]+.5,A[2]],[x,B[1]+.5,B[2]],.01,6);}}
    for(let i=0;i<=8;i++)rd(F,iron,[-1.75+i*.21,FSY[2],-3.68],[-1.75+i*.21,FSY[2]+.95,-3.68],.011,6);rd(F,wood,[-1.8,FSY[2]+.97,-3.68],[0,FSY[2]+.97,-3.68],.032,10);wallSeg(FS_ST.at(-1.85,-3.68),FS_ST.at(0,-3.68),FSY[2],FSY[2]+1.2,.03);
    wallSeg(FS_ST.at(0,-3.6),FS_ST.at(0,.45),0,11,.03);wallSeg(FS_ST.at(-1.85,-1.4),FS_ST.at(0,-1.4),0,1.2,.05);
    // walls of the stair hall
    for(const s of [0,1,2])part(FS_ST.at(-2.02,1.95),FS_ST.at(-2.02,-6.15),s,[{u:6.9,w:1.25,h:s?2.2:2.4}],cream,{m2:s?(s===1?brown:cream):garage,fill:1});
    put(cream,K.metres(new THREE.BoxGeometry(1.15,11.2,.8).translate(2.18,5.65,-2.35),4),F);
    for(const s of [0,1])bx(F,tube,.14,.05,1.2,1.0,FSC[s]-.05,-4.8);bx(F,tube,.14,.05,1.2,0,FSC[2]-.05,.9);bx(F,tube,.14,.05,1.2,0,FSC[2]-.05,-4.6);put(art.mat,art.plane('exit',.3,.16).rotateY(pi).translate(1.2,2.42,1.72),F);
  }
  // ---- garage: columns, beams, tiled dado, lamps, duct ----
  for(let i=0;i<=n;i++){const d=at(i);for(const [r,big] of [[FS.r+.42,0],[FS.r+5.2,1],[back(d)-.33,0]]){if(i===n&&r<FS.r+6&&big)continue;const F=pf(d,r),w=big?.46:.5,h=FSC[0];if(big&&(d<-75))thing(F,0,0,.3,0,4);
      const g=(m,y0,y1,e)=>{const q=K.metres(new THREE.BoxGeometry(w+e,y1-y0,(big?w:.24)+e).translate(0,(y0+y1)/2,0),m===tileW?1.8:4);put(m,q,F);};g(tileW,0,1.95,.03);g(garage,1.95,h,0);if(big){O.push([...P(d,r),.27,0,4]);}
      for(const s of [1,2])if(r<FS.r+1)bx(F,s===1?cream:mint,.5,FSC[s]-FSY[s],.16,0,FSY[s],-.0);}
    { const a=FS.r+.35,b=back(d)-.1;put(garage,K.metres(new THREE.BoxGeometry(.34,.36,b-a).translate(0,FSC[0]-.18,-(b-a)/2),4),pf(d,a)); }
    if(i<n){const F=pf(d+4.85,FS.r+5.2),w=2*(FS.r+5.2)*Math.sin(4.85*pi/180);put(garage,K.metres(new THREE.BoxGeometry(w,.36,.34).translate(0,FSC[0]-.18,0),4),F);for(const r of [2.7,i===3?7:Math.min(7.6,fsDepth(d+4.85)-1.25)]){const G=pf(d+4.85,FS.r+r,FSC[0]);bx(G,paint,.2,.06,1.5,0,-.09,0);bx(G,tube,.1,.03,1.42,0,-.115,0);}}
  }
  { const pts=arc(-88,-6,()=>FS.r+6.6,4).map(p=>new V(p[0],3.62,p[1]));put(iron,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.17,14),new THREE.Matrix4());for(let i=1;i<pts.length;i+=2)rd(new THREE.Matrix4(),steel,pts[i].toArray(),[pts[i].x,FSC[0],pts[i].z],.012,6); }
  // yellow parking lines, rubber stops
  for(let i=0;i<n;i++)for(const q of [-1.45,1.45]){const F=pf(at(i)+4.85,FS.r+5.2);bx(F,yellow,.07,.004,8.2,q,FSY[0]+.002,0);if(i!==0)bx(F,black,.5,.12,.14,q*.62,FSY[0],-4.55);}
  // firemen's kit along the back: open lockers with coats, helmets and boots
  const lockers=(d0,d1,t,N,y=FSY[0])=>{const F=backAt(d0,d1,t,.28,y),w=N*.46;bx(F,steel,w+.04,.04,.5,0,2.0,0);bx(F,steel,w+.04,.04,.5,0,.12,0);bx(F,steel,w+.04,.03,.4,0,1.62,0);for(let i=0;i<=N;i++)bx(F,steel,.025,2.02,.5,-w/2+i*.46,0,0);
    for(let i=0;i<N;i++){const x=-w/2+(i+.5)*.46;soft(F,navy,.36,.86,.2,x,.72,.02,.06);for(const h of [.86,1.18])bx(F,yellow,.365,.05,.235,x,h,.02);for(const s of [-1,1])soft(F,navy,.1,.6,.13,x+s*.2,.92,.04,.04);put(i%3?redP:yellow,new THREE.SphereGeometry(.135,14,8,0,2*pi,0,pi/2).scale(1,.95,1.2).translate(x,1.68,.04),F);cy(F,i%3?redP:yellow,.17,.02,x,1.685,.05);for(const s of [-1,1]){cy(F,black,.055,.3,x+s*.09,.31,.02,'y',10);bx(F,black,.1,.09,.26,x+s*.09,.16,.06);}}
    for(let i=-w/2;i<=w/2;i+=.5)thing(F,i,0,.3,y,2);};
  lockers(-69.4,-79.7,.28,3);lockers(-69.4,-79.7,.79,5);lockers(-34,-42.6,.435,8);lockers(-8.5,-17,.2,3);
  { // hose rack, workbench, compressor, extinguishers, reel cart
    let F=pf(-83.5,FS.r+8.3,FSY[0]);for(const x of [-.9,0,.9])for(const y of [0,1.9])bx(F,steel,.05,.05,.5,x,y,0);for(const x of [-.92,.92])for(const z of [-.24,.24])bx(F,steel,.05,1.95,.05,x,0,z);for(let j=0;j<4;j++){bx(F,steel,1.85,.03,.5,0,.1+j*.47,0);for(let i=0;i<6;i++){put((i+j)%3?hoseW:hoseR,new THREE.TorusGeometry(.13,.062,8,20).rotateY(pi/2).translate(-.76+i*.3,.32+j*.47,0),F);cy(F,steel,.045,.1,-.76+i*.3,.32+j*.47,0,'x',10);}}thing(F,-.5,0,.45,0,2);thing(F,.5,0,.45,0,2);
    F=backAt(-17,-25.5,.285,.4,FSY[0]);bx(F,wood,2.4,.07,.75,0,.85,0);for(const x of [-1.1,1.1])bx(F,iron,.08,.85,.65,x,0,0);bx(F,steel,.24,.2,.3,.8,.92,.1);cy(F,steel,.03,.4,.8,1.05,.35,'z');bx(F,redP,.6,.75,.45,-.4,.05,0);for(let i=0;i<5;i++)bx(F,steel,.56,.015,.01,-.4,.18+i*.13,.23);bx(F,I(0x35506a,.7),.62,1.0,.03,-.92,1.25,-.38);for(let i=0;i<5;i++)rd(F,i%2?redP:steel,[-1.14+i*.11,1.5,-.35],[-1.12+i*.11,2.0,-.35],.014,6);for(const x of [-.8,0,.8])thing(F,x,0,.42,0,2);
    for(const d of [-80.3,-41.5,-4.4]){F=pf(d,FS.r+.75,FSY[0]);cy(F,redP,.085,.5,.0,.65,0,'y',18);cy(F,black,.04,.1,0,.95,0);bx(F,steel,.12,.03,.1,0,1.0,.03);rd(F,black,[.02,.95,0],[.12,.62,.05],.012);}
    F=pf(-84,FS.r+3.0,FSY[0]);for(const s of [-1,1]){put(black,new THREE.TorusGeometry(.3,.05,8,28).rotateY(pi/2).translate(s*.45,.35,0),F);put(redP,new THREE.TorusGeometry(.42,.02,6,28).rotateY(pi/2).translate(s*.32,.62,0),F);}cy(F,hoseW,.32,.6,0,.62,0,'x',28);rd(F,redP,[-.35,.62,0],[-.35,1.05,.75],.02);rd(F,redP,[.35,.62,0],[.35,1.05,.75],.02);rd(F,redP,[-.35,1.05,.75],[.35,1.05,.75],.02);thing(F,0,.1,.55,0,1.2);
    F=pf(-59.8,FS.r+6.4,FSY[0]);for(let i=0;i<3;i++){put(orangeP,new THREE.ConeGeometry(.16,.55,18,1).translate(-.5+i*.5,.3,(i%2)*.3),F);bx(F,orangeP,.36,.03,.36,-.5+i*.5,0,(i%2)*.3);cy(F,paint,.105,.1,-.5+i*.5,.3,(i%2)*.3,'y',18,.09);}
  }
  // ---- hose tower: arched cross walls, galleries, hoses hung from the top grid ----
  { const x0=23.45,x1=27.95,z0=-26.15,z1=-21.65,c=25.7,cz=-23.9,plaster=T(wallTex,0xb9b4a8,.12),E=new THREE.Matrix4();
    flat(tileG,[[x0,z0],[x1+.35,z0],[x1+.35,z1],[x0,z1]],FSY[0],true,2.4);flat(plaster,[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],20.2,false,4);
    for(const z of [-22.95,-24.95]){const H=[{u:2.25,y:.05,w:2.9,h:10.3,top:'arch'},{u:2.25,y:11.2,w:2.9,h:8.2,top:'arch'}];const o=[[0,0],[.8,0],[.8,9.1],...[...Array(13)].map((_,i)=>[2.25-1.45*Math.cos(i*pi/12),9.0+1.45*Math.sin(i*pi/12)]),[3.7,9.0],[3.7,0],[4.5,0],[4.5,20.2],[0,20.2]];for(const [p,q,s] of [[[x0,z+.16],[x1,z+.16],1],[[x1,z-.16],[x0,z-.16],1]])K.wall(plaster,p,q,0,0,[H[1]],{top:o,depth:.32,scale:4});
      { const pt=[[.8,0],[.8,9.0],...[...Array(13)].map((_,i)=>[2.25-1.45*Math.cos(i*pi/12),9.0+1.45*Math.sin(i*pi/12)]),[3.7,0]];for(let i=0;i<pt.length-1;i++){const [a,b]=pt[i],[p,q]=pt[i+1],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([x0+a,b,z+.16,x0+p,q,z+.16,x0+p,q,z-.16,x0+a,b,z+.16,x0+p,q,z-.16,x0+a,b,z-.16],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,b/4,0,q/4,.08,q/4,0,b/4,.08,q/4,.08,b/4],2));g.computeVertexNormals();add(plaster,g);} }
      for(const s of [0,1])wallSeg([s?x1-.8:x0,z],[s?x1:x0+.8,z],0,12,.16);}
    for(const y of [4.6,8.6,12.6,16.4]){for(const s of [-1,1]){bx(E,plaster,.75,.16,4.5,c+s*1.87,y,cz);rd(E,iron,[c+s*1.5,y+1.1,z0],[c+s*1.5,y+1.1,z1],.02);rd(E,iron,[c+s*1.5,y+.62,z0],[c+s*1.5,y+.62,z1],.014);for(let i=0;i<8;i++)rd(E,iron,[c+s*1.5,y+.1,z0+.1+i*.62],[c+s*1.5,y+1.1,z0+.1+i*.62],.012,6);}}
    for(let i=0;i<9;i++)bx(E,darkW,2.9,.06,.14,c,19.2,z0+.45+i*.45);bx(E,black,2.9,.03,4.3,c,19.5,cz);for(let i=0;i<18;i++){const a=i*2.4,X=c+.85*Math.cos(a)*(.4+.6*(i%3)/2),Z=cz+.75*Math.sin(a),q=c+(X-c)*.45,w=cz+(Z-cz)*.4;const curve=new THREE.CatmullRomCurve3([new V(q,19.2,w),new V(q+(X-q)*.3,13,w+(Z-w)*.3),new V(X,5,Z),new V(X+.05*Math.sin(i),.5+.05*(i%4),Z)]);put(i%3?hoseW:hoseR,new THREE.TubeGeometry(curve,24,.042,7).scale(1,1,1),E);cy(E,steel,.05,.12,X+.05*Math.sin(i),.42+.05*(i%4),Z);}
    for(const s of [-.18,.18])rd(E,steel,[x0+.14,.1,cz+s],[x0+.14,19,cz+s],.018);for(let i=0;i<62;i++)rd(E,steel,[x0+.14,.35+i*.3,cz-.18],[x0+.14,.35+i*.3,cz+.18],.012,5);O.push([c,cz,.85,0,4]);bx(E,tube,.08,.04,.9,x1-.4,4.5,cz);
    for(const [a,b] of [[[23.2,-21.52],[28.32,-21.52]],[[23.32,-21.4],[23.32,-26.4]],[[23.2,-26.28],[28.2,-26.28]],[[28.08,-26.4],[28.08,-24.15]],[[28.08,-22.15],[28.08,-21.4]]])wallSeg(a,b,0,21,.18);wallSeg([28.08,-21.4],[28.08,-26.4],3.3,21,.18);
  }
  // ---- upper storeys: rooms towards the square, a wide corridor behind them ----
  const J=[-90,-70.6,-51.2,-22.1],DEND=-2.7;
  const colors=[null,[pink,peach,rose,brown],[mint,cream,mint,cream]],floors=[null,[fTeal,fGran,fLino,fDark],[fLino,fDark,fLino,fGran]],tint=(d,s)=>colors[s][d<-70.6?0:d<-51.2?1:d<-22.1?2:3];
  for(const s of [1,2]){
    for(const [i,d] of J.entries())if(i)part(P(d,FS.r+.3),P(d,fsRc(d)),s,[],colors[s][i],{m2:colors[s][i-1]});
    // corridor wall, chords between the window joints
    for(let i=0;i<n;i++){const a=at(i),b=i===n-1?DEND+.3:at(i+1),mid=[1,3,5,7].includes(i),L=Math.hypot(P(b,fsRc(b))[0]-P(a,fsRc(a))[0],P(b,fsRc(b))[1]-P(a,fsRc(a))[1]);part(P(a-.03,fsRc(a)),P(b+.03,fsRc(b)),s,mid?[{u:L/2,w:1.2}]:[],tint((a+b)/2,s),{m2:cream});}
    part([21.5,-4.4],P(-90,fsRc(-90)),s,[],tint(-91,s),{m2:cream}); // west room, wing door in the corridor
    part([21.5,-.2],[21.5,-10.4],s,[{u:8.7,w:1.2}],tint(-91,s),{m2:cream});
    const y=FSY[s]+.012,ins=d=>fsRc(d)-.02;for(let i=0;i<4;i++)sector(floors[s][i],i?J[i]:-90,i<3?J[i+1]:-2.4,()=>FS.r+.12,ins,y,floors[s][i]===fTeal?2.4:2);
    flat(floors[s][0],[[21.55,-4.4],P(-90,fsRc(-90)),P(-90,FS.r+.12),[31.7,-4.3],[31.7,-.12],[21.55,-.12]],y,true,floors[s][0]===fTeal?2.4:2);
    for(let i=0;i<n;i++){const m=at(i)+4.85;for(const [r,l] of [[FS.r+3.4,1.3],[i===3?FS.r+7.3:(fsRc(m)+back(m))/2,1.0]]){const F=pf(m,r,FSC[s]);if(s===1&&i>3&&i<7&&r<FS.r+4){rd(F,steel,[0,0,0],[0,-.35,0],.008);put(tube,new THREE.SphereGeometry(.14,18,12).translate(0,-.47,0),F);}else{bx(F,paint,l,.05,.24,0,-.05,0);bx(F,tube,l-.08,.02,.18,0,-.065,0);}}
      const R=pf(m,FS.r+.52,FSY[s]);for(let j=0;j<14;j++)soft(R,paint,.05,.5,.1,-.42+j*.065,.08,0,.02);rd(R,paint,[-.5,.12,0],[.5,.12,0],.018);}
  }
  for(const y of [FSY[1],FSY[2]])for(const [d0,d1,w] of [[-69.4,-79.7,1.6],[-59.1,-69.4,1.8],[-34,-42.6,1.8],[-8.5,-17,1.6]]){const F=backAt(d0,d1,.5,.24,y);soft(F,wood,w,.06,.36,0,.42,0,.02);for(const x of [-w/2+.15,w/2-.15])bx(F,iron,.05,.42,.32,x,0,0);thing(F,0,0,.35,y,.6);}
  for(let i=0;i<9;i++){pic(wallAt(i,FSY[1],1),'photo'+i%4,.6,.45,1.35,1.45,.02);if(i%2)pic(wallAt(i,FSY[2],1),'photo'+(i+1)%4,.6,.45,1.35,1.45,.02);}
  pic(wallAt(3,FSY[1],1),'door',.7,.16,-1.15,1.75,.02);
  const plant=(F,x,z,h=1.7,N=26)=>{cy(F,pot,.17,.32,x,.16,z,'y',18,.21);rd(F,wood,[x,.3,z],[x+.04,h*.72,z],.022);rd(F,wood,[x+.02,h*.35,z],[x-.18,h*.8,z+.1],.015);for(let i=0;i<N;i++){const a=i*2.4,y=h*(.55+.45*((i*7)%N)/N),l=.42+.25*((i*5)%7)/7,g=new THREE.PlaneGeometry(.055,l,1,4),p=g.attributes.position;for(let j=0;j<p.count;j++){const t=(p.getY(j)+l/2)/l,w=1-Math.abs(t-.35)*1.1;p.setXYZ(j,p.getX(j)*w,.18*Math.sin(t*2.4)-.34*t*t,t*l);}g.computeVertexNormals();put(green,g.rotateY(a).translate(x+(i%2?.04:-.16)*(y/h),y,z),F);}thing(F,x,z,.24,F.elements[13],1.5);};
  { // gym (bays 1-2 and the west tower): punch bag, rings, wall bars, benches, plates, framed photographs
    const y=FSY[1],F=pf(-80.3,FS.r+3.2,y);rd(F,black,[0,3.4,0],[0,2.35,0],.02);for(const a of [0,1.57,3.14,4.71])rd(F,black,[.16*Math.cos(a),1.95,.16*Math.sin(a)],[0,2.4,0],.012);put(black,new THREE.CylinderGeometry(.2,.2,.3,24).translate(0,1.8,0),F);put(I(0x77766c,.95),new THREE.CylinderGeometry(.205,.205,.75,24).translate(0,1.28,0),F);put(black,new THREE.CylinderGeometry(.205,.19,.28,24).translate(0,.78,0),F);put(black,new THREE.SphereGeometry(.19,20,8,0,2*pi,pi/2,pi/2).scale(1,.5,1).translate(0,.64,0),F);for(const h of [.95,1.1,1.5,1.62])cy(F,black,.208,.035,0,h,0,'y',24);thing(F,0,0,.25,y,1.8);
    for(const s of [-1,1]){rd(F,black,[-1.3+s*.24,3.4,.3],[-1.3+s*.24,1.72,.3],.012);put(beech,new THREE.TorusGeometry(.11,.014,8,28).translate(-1.3+s*.24,1.6,.3),F);}
    const G=pf(-71.6,FS.r+3.4,y,-pi/2);for(let q=0;q<2;q++){const x=-1.0+q*2.0;for(const s of [-1,1])bx(G,beech,.05,2.6,.1,x+s*.46,0,0);for(let i=0;i<14;i++)rd(G,beech,[x-.46,.18+i*.175,.03],[x+.46,.18+i*.175,.03],.019);for(let i=-1;i<2;i++)thing(G,x+i*.35,0,.16,y,2.5);}
    for(const [d,r] of [[-86.6,2.6],[-86.0,4.8]]){const B=pf(d,FS.r+r,y,.3);soft(B,black,.32,.1,1.25,0,.42,0,.03);for(const z of [-.5,.5])for(const s of [-1,1])rd(B,paint,[s*.02,.42,z],[s*.28,0,z],.02);for(const s of [-1,1]){rd(B,paint,[s*.52,0,-.62],[s*.52,1.12,-.62],.025);rd(B,paint,[s*.52,.02,-.9],[s*.52,.02,-.3],.025);}rd(B,steel,[-1.0,1.14,-.62],[1.0,1.14,-.62],.015);for(const s of [-1,1])for(const [q,R] of [[.74,.22],[.8,.22],[.86,.16]])cy(B,iron,R,.045,s*q,1.14,-.62,'x',28);thing(B,0,0,.35,y,.9);thing(B,0,-.62,.5,y,1.2);}
    const D=pf(-75.4,FS.r+.95,y);for(let j=0;j<2;j++){bx(D,paint,2.1,.05,.3,0,.42+j*.36,0);for(let i=0;i<8;i++){const x=-.9+i*.26;cy(D,steel,.015,.22,x,.55+j*.36,0,'z',8);for(const s of [-1,1])cy(D,iron,.055,.07,x,.55+j*.36,s*.09,'z',14);}}for(const x of [-1,1])bx(D,paint,.05,.85,.3,x,0,0);for(const x of [-.7,0,.7])thing(D,x,0,.25,y,.9);
    const Q=wallAt(0,y);for(let i=0;i<5;i++)pic(Q,'photo'+i%4,.55,.42,-1.2+i*.72,1.55,.03,0,redP);pic(Q,'chalk',.7,.98,2.7,1.0,.03);for(let i=0;i<4;i++)put(iron,new THREE.CylinderGeometry(.24-.03*i,.24-.03*i,.05,28).rotateX(pi/2-.18).translate(-1.6+i*.52,.24-.03*i,.12),Q);
    const N=xf(26.5,y,-2.3,.4);bx(N,black,.9,.16,1.7,0,0,0);for(const s of [-1,1])rd(N,steel,[s*.4,.1,.7],[s*.4,1.25,.85],.025);bx(N,black,.85,.3,.06,0,1.2,.85);thing(N,0,0,.6,y,1.3);const M=xf(24.2,y,-1.6);soft(M,I(0x2d5f8d,.8),1.2,.05,2,0,0,0,.02);for(let i=0;i<3;i++)put([redP,I(0x2d5f8d,.6),pot][i],new THREE.SphereGeometry(.16,18,12).translate(1.2,.16,-.6+i*.45),M);
  }
  { // museum (bays 3-4): cabinets with niches, the wall of the brave, planters, flat cases, the burnt safe with its television
    const y=FSY[1],F=pf(-68.9,FS.r+3.5,y,-pi/2+.0);// along the west partition, facing east
    const g=new THREE.Matrix4();const p0=P(-70.6,FS.r+.8),p1=P(-70.6,FS.r+6.0),[E,L]=K.frameOf(p0,p1);E.setPosition(p0[0],y,p0[1]);const side=1;
    const Z=.34;bx(E,paint,L,.42,.62,L/2,2.25,Z);put(art.mat,art.plane('cause',4.9,.36).translate(L/2,2.46,Z+.316),E);for(let i=0;i<=6;i++)bx(E,paint,.05,2.25,.62,i*L/6,0,Z);bx(E,I(0xcfc9be,.8),L,2.25,.03,L/2,0,.09);for(let i=0;i<6;i++){const x=(i+.5)*L/6;if(i===5){bx(E,orangeP,L/6-.05,2.2,.03,x,.02,Z+.29);put(art.mat,art.plane('board',L/6-.09,2.08).translate(x,1.12,Z+.308),E);continue;}for(const h of [.45,1.1,1.65])bx(E,paint,L/6-.05,.03,.58,x,h,Z);bx(E,orangeP,L/6,.1,.6,x,0,Z);
      if(i%2){cy(E,redP,.06,.34,x-.2,.66,Z);put(steel,new THREE.LatheGeometry([[.0,0],[.08,0],[.02,.06],[.02,.12],[.1,.2],[.11,.32]].map(q=>new THREE.Vector2(...q)),20).translate(x+.15,1.13,Z),E);bx(E,black,.3,.16,.2,x,1.68,Z);}else{put(i?redP:yellow,new THREE.SphereGeometry(.13,16,8,0,2*pi,0,pi/2).scale(1,1,1.2).translate(x-.1,1.14,Z),E);cy(E,black,.05,.4,x+.18,.68,Z,'x');bx(E,wood,.28,.2,.18,x,.49,Z);put(steel,new THREE.TorusGeometry(.09,.012,6,20).translate(x,1.8,Z),E);}}
    for(let i=0;i<7;i++)thing(E,i*L/6,Z,.36,y,2.4);
    const B=wallAt(2,y),off=.35;bx(B,paint,3.2,.42,.12,off,2.35,.02);put(art.mat,art.plane('brave',3.05,.27).translate(off,2.56,.085),B);bx(B,orangeP,3.05,1.72,.05,off,.62,.02);put(art.mat,art.plane('portraits',2.96,1.64).translate(off,1.48,.05),B);for(let i=0;i<3;i++){const x=off-.8+i*.8;put(orangeP,new THREE.CylinderGeometry(.26,.2,.42,6).translate(x,.21,.55),B);for(let j=0;j<34;j++){const a=j*2.4,l=.4+.2*(j%5)/5,q=new THREE.PlaneGeometry(.022,l,1,4),p=q.attributes.position;for(let m=0;m<p.count;m++){const t=(p.getY(m)+l/2)/l;p.setXYZ(m,p.getX(m)*(1-t*.8),.5*l*Math.sin(t*2.7),t*l*.75);}q.computeVertexNormals();put(green,q.rotateY(a).translate(x,.42,.55),B);}thing(B,x,.55,.3,y,.8);}
    for(const [d,r,rot] of [[-56.2,1.1,0],[-60.9,1.1,0],[-64.8,1.1,0]]){const C=pf(d,FS.r+r,y,rot);bx(C,paint,1.5,.62,.55,0,0,0);bx(C,orangeP,1.52,.08,.57,0,0,0);bx(C,wood,1.42,.01,.48,0,.63,0);for(let i=0;i<7;i++)bx(C,[steel,redP,paint,yellow][i%4],.1+.06*(i%3),.025,.14,-.58+i*.19,.64,(i%2)*.1-.05);put(clr,new THREE.BoxGeometry(1.5,.22,.55).translate(0,.74,0),C);for(const x of [-.5,0,.5])thing(C,x,0,.3,y,1);}
    const C=pf(-53.2,FS.r+3.8,y,pi/2+.0);soft(C,black,.95,.85,.7,0,0,0,.03);bx(C,I(0x2b1d17,.95),.7,.55,.05,0,.15,.34);for(let i=0;i<14;i++)bx(C,i%2?black:I(0x4a2f22,.95),.06+.1*rand(),.05+.1*rand(),.06,-.3+.6*rand(),.18+.45*rand(),.36);bx(C,steel,.5,.05,.4,0,1.35,0);for(const s of [-1,1])rd(C,black,[s*.24,.85,.1],[s*.2,1.35,0],.016);soft(C,steel,.72,.5,.09,0,1.42,0,.03);put(art.mat,art.plane('tv',.62,.4).translate(0,1.68,.05),C);bx(C,black,.4,.07,.28,.1,.86,.1);thing(C,0,0,.55,y,1.6);plant(C,-.9,.1,1.4,20);
    for(const d of [-65.75,-56.05])for(let j=0;j<22;j++)put(blind,new THREE.PlaneGeometry(.1,2.3).rotateY(.9).translate(-1.55+j*.148,2.0,.0),pf(d,FS.r+.42,y));
  }
  { // lounge (bays 5-7): bent-wood armchairs before a television, footstools, tall plants, vertical blinds
    const y=FSY[1],Ch=(F)=>{for(const s of [-1,1]){const x=s*.33;const c=new THREE.CatmullRomCurve3([[x,.03,-.62],[x,.05,-.2],[x,.3,.28],[x,.52,.42],[x,.62,.22],[x,.6,-.2],[x,.42,-.36],[x,.16,-.1],[x,.03,.42]].map(p=>new V(...p)));put(beech,new THREE.TubeGeometry(c,40,.026,8),F);}rd(F,beech,[-.33,.1,-.15],[.33,.1,-.15],.02);soft(F,cloth,.6,.14,.62,0,.3,.05,.05,.12);soft(F,cloth,.6,.98,.15,0,.36,-.44,.06,-.42);soft(F,cloth,.5,.24,.13,0,1.05,-.62,.05,-.42);thing(F,0,-.1,.42,y,1.2);};
    for(let i=0;i<5;i++)Ch(pf(-47+i*2.1,FS.r+2.2+i*.42,y,-1.35));for(let i=0;i<2;i++)Ch(pf(-33.6+i*2.3,FS.r+1.6,y,pi*.62));
    const st=pf(-26.2,FS.r+3.6,y,-pi/2);for(const [x,w] of [[0,1.5]]){bx(st,black,w,.45,.42,x,.02,0);bx(st,I(0x33373a,.3,.2),w-.1,.2,.01,x,.1,.215);bx(st,black,.5,.03,.24,x,.47,0);soft(st,black,1.35,.78,.05,x,.52,0,.02);put(art.mat,art.plane('tv',1.28,.71).translate(x,.91,.032),st);}for(const x of [-.5,0,.5])thing(st,x,0,.3,y,1.2);
    const oc=I(0x8d6f66,.9,0,.2);for(const [d,r] of [[-33.5,3.6],[-39.6,5.2]]){const F=pf(d,FS.r+r,y,.4);soft(F,oc,.7,.42,.7,0,.02,0,.06);soft(F,I(0xa9948a,.9),.72,.1,.72,0,.36,0,.04);thing(F,0,0,.42,y,.5);}
    for(const [d,r,h] of [[-24,1.3,2.1],[-24.3,5.4,2.3],[-49.6,1.1,1.8],[-49.4,5.7,2.2],[-29,1.0,1.5]])plant(pf(d,FS.r+r,y),0,0,h,34);for(let i=4;i<7;i++)for(let j=0;j<24;j++){if(j>9&&j<15&&i===5)continue;put(blind,new THREE.PlaneGeometry(.1,2.35).rotateY(.75).translate(-1.6+j*.139,2.0,.0),pf(at(i)+4.85,FS.r+.42,y));}
    const Q=wallAt(4,y);for(let i=0;i<3;i++)pic(Q,'photo'+i,.5,.38,.2+i*.75,1.5,.03);for(let i=0;i<3;i++)cy(Q,wood,.11,.03,-.8-i*.34,1.6+.1*(i%2),.03,'z',20);
  }
  { // billiard room (bays 8-9): slate table with turquoise cloth under a long lamp, painted wall, cues
    const y=FSY[1],F=pf(-13.2,FS.r+3.0,y,.12),teal2=I(0x1c8f8b,.95,0,.3);for(const [x,z] of [[-1.05,-.5],[1.05,-.5],[-1.05,.5],[1.05,.5],[0,.5],[0,-.5]])cy(F,darkW,.07,.68,x,.34,z,'y',12,.1);bx(F,darkW,2.5,.2,1.4,0,.62,0);bx(F,teal2,2.24,.02,1.14,0,.81,0);for(const s of [-1,1]){soft(F,darkW,2.54,.09,.13,0,.79,s*.64,.03);soft(F,darkW,.13,.09,1.4,s*1.2,.79,0,.03);bx(F,teal2,2.2,.04,.05,0,.82,s*.555);bx(F,teal2,.05,.04,1.05,s*1.11,.82,0);}for(const [x,z] of [[-1.13,-.57],[1.13,-.57],[-1.13,.57],[1.13,.57],[0,-.6],[0,.6]])cy(F,black,.06,.012,x,.885,z,'y',16);
    let k=0;for(let i=0;i<5;i++)for(let j=0;j<=i;j++)put([yellow,redP,paint,orangeP,teal2,black][k++%6],new THREE.SphereGeometry(.029,14,10).translate(.45+i*.052,.859,(j-i/2)*.06),F);put(paint,new THREE.SphereGeometry(.029,14,10).translate(-.6,.859,.05),F);rd(F,beech,[-1.3,.92,.1],[-.66,.862,.05],.009);bx(F,black,1.7,.1,.3,0,1.92,0);bx(F,tube,1.6,.02,.22,0,1.905,0);for(const x of [-.6,.6])rd(F,black,[x,2.0,0],[x,3.4,0],.008);for(const x of [-.85,0,.85])thing(F,x,0,.68,y,1);
    const q0=P(-22.1,FS.r+.5),q1=P(-22.1,fsRc(-22.1)-.1),[E,L]=K.frameOf(q0,q1);E.setPosition(q0[0],y,q0[1]);put(art.mat,art.plane('mural',L,3.2).translate(L/2,1.65,.085),E);
    const Q=wallAt(8,y);bx(Q,darkW,.9,1.5,.06,1.0,.6,.03);for(let i=0;i<5;i++)rd(Q,beech,[.68+i*.16,.65,.1],[.68+i*.16,2.0,.08],.011);put(art.mat,art.plane('icons',1.7,.26).translate(-1.9+.6,2.4,.02),Q);for(const d of [-19.2,-5])plant(pf(d,FS.r+1.1,y),0,0,1.6,24);
    for(const [d,r] of [[-7,2.4],[-6.3,3.7]]){const G=pf(d,FS.r+r,y,pi/2);soft(G,cloth,.5,.08,.5,0,.44,0,.03);soft(G,cloth,.5,.5,.07,0,.55,-.24,.03,-.12);for(const [a,b] of [[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]])rd(G,steel,[a,0,b],[a,.45,b],.014);thing(G,0,0,.3,y,1);}
  }
  // ---- third storey: dormitories, class room, dining room ----
  const chair=(F,x,z,rot,m)=>{const G=F.clone().multiply(xf(x,0,z,rot));soft(G,m,.42,.05,.42,0,.44,0,.02);soft(G,m,.42,.34,.05,0,.6,-.2,.02,-.1);for(const [a,b] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])rd(G,steel,[a,0,b],[a,b<0?.8:.44,b],.012,6);thing(G,0,0,.24,F.elements[13],.8);},table=(F,x,z,w,d,m)=>{bx(F,m,w,.04,d,x,.72,z);for(const a of [-1,1])for(const b of [-1,1])rd(F,steel,[x+a*(w/2-.06),0,z+b*(d/2-.06)],[x+a*(w/2-.06),.72,z+b*(d/2-.06)],.018,6);for(let q=-w/2+.3;q<=w/2-.2;q+=.5)thing(F,x+q,z,d*.5,F.elements[13],.8);};
  const bed=(F,m)=>{bx(F,steel,.9,.06,1.95,0,.3,0);for(const z of [-.97,.97]){for(const s of [-1,1])rd(F,steel,[s*.43,0,z],[s*.43,z<0?.95:.7,z],.02);rd(F,steel,[-.43,z<0?.95:.7,z],[.43,z<0?.95:.7,z],.02);}soft(F,paint,.86,.16,1.9,0,.36,0,.05);soft(F,m,.9,.08,1.35,0,.49,.26,.03);soft(F,paint,.6,.12,.36,0,.51,-.7,.05);for(const z of [-.6,0,.6])thing(F,0,z,.42,FSY[2],.8);};
  { const y=FSY[2];for(let i=0;i<4;i++)bed(pf(-87.5+i*4.6,FS.r+3.9,y),[I(0x3b4d6b,.9),I(0x5b6b4a,.9)][i%2]);for(let i=0;i<2;i++)bed(xf(23.6+i*2.3,y,-1.7),I(0x3b4d6b,.9));for(let i=0;i<3;i++)bed(pf(-47.5+i*4.3,FS.r+3.9,y),I(0x6b3b35,.9));for(let i=0;i<3;i++)bed(pf(-34+i*4.0,FS.r+3.9,y),I(0x3b4d6b,.9));
    for(let a=0;a<3;a++)for(let b=0;b<2;b++){const F=pf(-66.5+a*5.4,FS.r+2.3+b*2.0,y);table(F,0,0,1.25,.55,beech);chair(F,-.3,-.55,0,wood);chair(F,.3,-.55,0,wood);}{const F=wallAt(2,y);bx(F,black,2.4,1.15,.03,0,.95,.02);pic(F,'chalk',.8,1.1,0,.98,.045,0,null);}
    for(let a=0;a<2;a++){const F=pf(-17+a*7.4,FS.r+2.7,y);table(F,0,0,1.6,.85,beech);for(const x of [-.45,.45]){chair(F,x,-.7,0,redP);chair(F,x,.7,pi,redP);}for(const x of [-.4,.4]){cy(F,paint,.12,.015,x,.77,.18,'y',20);cy(F,paint,.04,.09,x+.2,.81,.1,'y',14);}}
    const U=wallAt(8,y).multiply(xf(1.5,0,.42));bx(U,paint,3.0,.86,.58,-1.6,0,0);bx(U,I(0x4a4c4e,.35,.1),3.04,.04,.62,-1.6,.86,0);bx(U,paint,3.0,.65,.32,-1.6,1.5,-.12);for(let i=0;i<5;i++){bx(U,steel,.12,.015,.02,-2.8+i*.6,.72,.3);bx(U,steel,.12,.015,.02,-2.8+i*.6,1.58,.05);}cy(U,steel,.17,.03,-1.6,.905,.02,'y',24);for(let x=-2.9;x<0;x+=.5)thing(U,x,0,.34,y,1.2); }
  // ---- the wing along Nemuno g.: offices and watch rooms off a corridor on the yard side ----
  for(const s of [0,1,2]){const m=[cream,mint,cream][s],q=[[.3,-7.6],[21.5,-7.6]];part(q[0],q[1],s,[{u:4.4},{u:13.4},{u:19.6}],m,{m2:cream});for(const x of [9.12,18.1])part([x,-.25],[x,-7.6],s,[],m);if(!s)part([21.5,-.2],[21.5,-10.4],0,[{u:8.7,w:1.2}],garage,{m2:cream});
    for(const x of [2.3,6.8,11.4,15.9,19.8]){const F=xf(x,FSC[s],-3.6);bx(F,paint,1.2,.05,.24,0,-.05,0);bx(F,tube,1.12,.02,.18,0,-.065,0);}for(const x of [4,10,16])bx(xf(x,FSC[s],-9),tube,1.1,.03,.12,0,-.04,0);
    for(const x of [2.5,6.6,11.6,15.6]){const F=xf(x,FSY[s],-2.3,x<9?0:pi);table(F,0,0,1.5,.75,beech);chair(F,0,-.65,0,navy);soft(F,black,.52,.34,.03,.2,.86,.05,.01);bx(F,black,.05,.12,.05,.2,.76,.05);put(art.mat,art.plane('tv',.48,.3).rotateY(pi).translate(.2,1.03,.03),F);bx(F,paint,.22,.03,.3,-.45,.76,0);}
    for(const x of [1.4,8.2,10.2,17]){const F=xf(x,FSY[s],-7.2);bx(F,wood,1.1,2.05,.42,0,0,0);for(const q2 of [-.27,.27]){bx(F,beech,.5,1.95,.02,q2,.05,.215);bx(F,steel,.02,.14,.03,q2*.2,1,.235);}thing(F,-.3,0,.3,FSY[s],2);thing(F,.3,0,.3,FSY[s],2);}
    plant(xf(19.4,FSY[s],-1.1),0,0,1.6,22);for(const x of [3,12]){const F=xf(x,FSY[s],-7.7,pi);pic(F,'photo'+(s+(x>9))%4,.6,.45,1.4,1.45,.01);}}
  return {skin,tint,cream,garage,mint,pink,white,rose,tileW,wallSeg,back};
}
