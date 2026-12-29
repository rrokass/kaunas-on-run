// The exhibition of Mokslo sala, after photographs of the opened museum. k carries the drawing helpers of buildScience().
// Position and radius of everything a visitor walks around.
const MS_SHOW=[[122,-4.5,4.5],[133.5,-11.5,1.7],[108.5,-9.5,1.5],[141.2,1.2,2.5],[144.6,1.2,2.3],[139,1.2,2],[170.5,-4.5,2.2],[173,-4.5,1.6],[190.4,-1.6,1.7],[193.5,-1.6,1.7],[196.4,-1.6,1.7],
  [152,-9,1.4],[156,-10.6,1.2],[159,-10.6,1.2],[162,-10.6,1.2],[131,4.1,1.5],[128,4.1,1.5],[113.5,3.6,1.3],[156.5,1,1.3],[108,2,1],[210,-6,1.4],[213,-6,1.4],[203.5,-11.5,1.3],[184,-11.8,1.3],[66,-2.5,1.2],[53,6.5,1.3],[56,6.5,1.3],[20.5,-3.4,.6]];
function msExhibits(k){
  const {add,box,cyl,rod,quad,slab,pt,pBox,pCyl,pBall,pRod,along,rail,steel,frame,plain,glow,strip,hall,rand,inside,mat,glass,CEIL}=k,pi=Math.PI,tau=2*pi;
  // ---- signs: one sheet of lettering ----
  const S=2048,c=cv(S),g=c.getContext('2d'),cell={};g.fillStyle='#f7f6f3';g.fillRect(0,0,S,S);let Y=0;
  const small=(x,y,w,n)=>{g.fillStyle='#8b8d8e';for(let i=0;i<n;i++)g.fillRect(x,y+i*9,w*(.72+.28*rand())*(i===n-1?.5:1),3);};
  function label(id,w,h,lines,o={}){ // o: ground, ink, small print
    const x=cell.x||0;if(x+w>S){cell.x=0;Y+=cell.h;cell.h=0;}const X=cell.x||0;cell.x=X+w+4;cell.h=Math.max(cell.h||0,h+4);
    g.fillStyle=o.bg||'#f7f6f3';g.fillRect(X,Y,w,h);let y=Y+(o.top||18);
    for(const [t,px,bold] of lines){g.fillStyle=o.ink||'#1f2224';g.font=`${bold?700:500} ${px}px "Barlow",Arial,sans-serif`;g.textAlign=o.mid?'center':'left';y+=px;g.fillText(t,X+(o.mid?w/2:22),y);y+=px*.22;}
    if(o.print)small(X+22,y+16,w-60,o.print);if(o.draw)o.draw(X,Y,w,h);
    cell[id]=[X/S,1-(Y+h)/S,w/S,h/S,w/h];
  }
  label('safe',330,760,[['Saugu, saugiau,',42,1],['saugiausia',42,1],['Safe – safer –',34],['the safest',34]],{print:22,top:26});
  label('soil',360,300,[['Dirvožemio',44,1],['sudėtis',44,1]],{print:14});
  label('race',380,430,[['Einam',56,1],['lenktynių?',56,1],['Off to the Races',30]],{print:12});
  label('kal',620,150,[['Tu kaleidoskopo viduje',52,1],['Inside a kaleidoscope',34]],{mid:1});
  label('flow',460,110,[['Plauk pasroviui',42,1],['Go with the flow',28]],{mid:1,bg:'#b9b8b4'});
  label('kids',1150,120,[["VAIKŲ ERDVĖ • CHILDREN'S SPACE",66,1]],{ink:'#8c9193',top:14});
  label('time',240,90,[['00:12.84',52,1]],{bg:'#17191b',ink:'#ff4438',mid:1,top:4});
  label('steps',340,330,[['Žingsnis po',38,1],['žingsnio',38,1]],{print:13});
  label('human',340,330,[['Žmogaus',38,1],['kūnas',38,1]],{print:13});
  label('rules',250,320,[['INSTRUKCIJA',26,1]],{bg:'#17181a',ink:'#ff6a62',print:20});
  label('exit',120,64,[],{bg:'#129a58',draw:(x,y,w,h)=>{g.fillStyle='#fff';g.beginPath();g.arc(x+34,y+15,6,0,7);g.fill();g.lineWidth=6;g.strokeStyle='#fff';g.lineCap='round';g.beginPath();g.moveTo(x+33,y+24);g.lineTo(x+28,y+40);g.lineTo(x+18,y+52);g.moveTo(x+28,y+40);g.lineTo(x+42,y+50);g.moveTo(x+18,y+30);g.lineTo(x+46,y+32);g.moveTo(x+66,y+32);g.lineTo(x+100,y+32);g.moveTo(x+88,y+20);g.lineTo(x+101,y+32);g.lineTo(x+88,y+44);g.stroke();}});
  label('screen',300,190,[],{draw:(x,y,w,h)=>{const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'#1c7fae');q.addColorStop(1,'#6fc8d2');g.fillStyle=q;g.fillRect(x,y,w,h);g.fillStyle='#fff';g.fillRect(x+20,y+22,120,14);g.fillRect(x+20,y+48,180,7);g.fillRect(x+20,y+62,150,7);g.beginPath();g.arc(x+226,y+118,42,0,7);g.fill();g.fillStyle='#1c7fae';g.beginPath();g.arc(x+226,y+118,24,0,7);g.fill();}});
  const sheet=tex(c,true,false),signs=mat(0xffffff,.55,0,{map:sheet,emissiveMap:sheet,emissive:0x8a847a,emissiveIntensity:.5});MS.lit.push(signs);
  if(document.fonts?.load)document.fonts.ready.then(()=>{sheet.needsUpdate=true;});
  function sign(id,x,y,z,w,yaw,flat){ // centred on the point, facing +z before the turn
    const [a,b,p,q,r]=cell[id],G=new THREE.PlaneGeometry(w,w/r),u=G.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,a+u.getX(i)*p,b+u.getY(i)*q);
    if(flat)G.rotateX(-pi/2);add(signs,G.rotateY(yaw).translate(x,y,z));
  }
  const mark=inside(0xa3a8aa,.3,.05,0x4c4a45,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const F=.016; // height of the floor finish
  const strokeOn=(pts,w,m=mark)=>{for(let i=0;i<pts.length-1;i++){const [x,z]=pts[i],[X,Z]=pts[i+1],L=Math.hypot(X-x,Z-z)||1,p=pts[Math.max(0,i-1)],q=pts[Math.min(pts.length-1,i+2)],n=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2];},A=n(p,pts[i+1]),B=n(pts[i],q);quad(m,[x+A[0],F,z+A[1]],[X+B[0],F,Z+B[1]],[X-B[0],F,Z-B[1]],[x-A[0],F,z-A[1]]);}};
  const ring=(x,z,r,w,a0=0,a1=tau,n=72,dash)=>{for(let i=0;i<n;i++){if(dash&&i%2)continue;const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,q=[0,.5,1].map(t=>[x+r*Math.cos(a+(b-a)*t),z+r*Math.sin(a+(b-a)*t)]);strokeOn(q,w);}};
  // ---- the crystal: a leaning polyhedron of steel bars and iridescent panes on a round steel platform ----
  {
    const x=122,z=-4.5,bar=mat(0xc3c4cf,.34,.45),violet=mat(0x8d74ff,.3,.1,{emissive:0x7a4dff,emissiveIntensity:1.5}),blue=mat(0x86a8ff,.3,.1,{emissive:0x5d8bff,emissiveIntensity:1.3});
    const pane=mat(0xb7a4f2,.08,.55,{transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide,emissive:0x6b46e0,emissiveIntensity:.35}),bright=mat(0xdcd3ff,.08,.5,{transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,emissive:0xa48cff,emissiveIntensity:.6});
    cyl(steel,x,.22,z,4.2,.44,96);const deck=mat(0x3a3f4c,.18,.35,{emissive:0x3a22b8,emissiveIntensity:.5});add(deck,new THREE.CircleGeometry(4.12,96).rotateX(-pi/2).translate(x,.446,z));
    add(violet,new THREE.RingGeometry(1.35,1.5,64).rotateX(-pi/2).translate(x,.452,z));
    const G=new THREE.IcosahedronGeometry(1,3),p=G.attributes.position,V=[],key=new Map(),id=[];
    for(let i=0;i<p.count;i++){
      const t=p.getY(i),a=(t+1)/2,rad=.72+.62*Math.sin(Math.min(1,a*1.12)*2.35)-.12*a,bump=1+.07*Math.sin(p.getX(i)*5+t*4)+.06*Math.sin(p.getZ(i)*6-t*3);
      const vx=p.getX(i)*rad*1.72*bump-1.45*(a-.35)*(a>.35?1.1:.6)+.25,vy=.5+a*5.1+p.getX(i)*.22*(a>.5?-1:0),vz=p.getZ(i)*rad*1.5*bump;
      const k1=[p.getX(i),t,p.getZ(i)].map(q=>q.toFixed(3)).join();if(!key.has(k1)){key.set(k1,V.length);V.push([x+vx,vy,z+vz]);}id.push(key.get(k1));
    }
    const edge=new Set();for(let i=0;i<id.length;i+=3){const t=[id[i],id[i+1],id[i+2]];quad((i/3*7919)%10<2?bright:pane,V[t[0]],V[t[1]],V[t[2]],V[t[2]]);for(let j=0;j<3;j++){const a=Math.min(t[j],t[(j+1)%3]),b=Math.max(t[j],t[(j+1)%3]);edge.add(a*1e4+b);}}
    for(const e of edge)rod(bar,V[Math.floor(e/1e4)],V[e%1e4],.026,5);
    for(let i=0;i<70;i++){const a=rand()*tau,d=Math.sqrt(rand())*.95,y=.6+rand()*2.6,h=.6+rand()*1.7;const l=-.3*(y/3);rod(i%3?violet:blue,[x+l+d*Math.cos(a),y,z+d*Math.sin(a)],[x+l-.12+d*Math.cos(a),Math.min(5,y+h),z+d*Math.sin(a)],.011,4);}
    for(let i=0;i<24;i++){const q=(j,y)=>[x+3.95*Math.cos(j*tau/24),y,z+3.95*Math.sin(j*tau/24)];rod(steel,q(i,.44),q(i,1.12),.018,6);rod(steel,q(i,1.12),q(i+1,1.12),.018,6);rod(steel,q(i,.8),q(i+1,.8),.007,4);}
    ring(x,z,6.1,.32,0,tau,36,1);ring(x,z,8,.2,-.4,2.1,40);
  }
  // ---- white perforated sheet and the cage of the car simulator ----
  const dots=(()=>{const q=cv(128),h=q.getContext('2d');h.fillStyle='#f3f2ef';h.fillRect(0,0,128,128);h.fillStyle='#8d8e8d';for(let i=0;i<4;i++)for(let j=0;j<4;j++){h.beginPath();h.arc(16+32*i+(j%2)*16,16+32*j,8,0,7);h.arc(16+32*i+(j%2)*16-128,16+32*j,8,0,7);h.fill();}const t=tex(q,true);t.repeat.set(7,7);return t;})();
  const perf=inside(0xffffff,.5,.05,0x55504a,{map:dots});
  const net=(()=>{const q=cv(128),h=q.getContext('2d');h.fillStyle='#fff';h.lineWidth=11;h.strokeStyle='#fff';for(let i=0;i<=2;i++){h.fillRect(i*64-6,0,12,128);h.fillRect(0,i*64-6,128,12);}return tex(q,true);})();
  const mesh=mat(0xf4f3f0,.5,.1,{map:net,alphaTest:.35,side:THREE.DoubleSide});
  const sheetOf=(m,a,b,y0,y1,s)=>{const G=new THREE.BufferGeometry(),L=Math.hypot(b[0]-a[0],b[1]-a[1]);G.setAttribute('position',new THREE.Float32BufferAttribute([a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y0,a[1],b[0],y1,b[1],a[0],y1,a[1]],3));G.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,L/s,0,L/s,(y1-y0)/s,0,0,L/s,(y1-y0)/s,0,(y1-y0)/s],2));G.computeVertexNormals();add(m,G);};
  // rounded white body: an outline in plan, extruded
  const pill=(m,x,z,w,d,h,r,y=0,a=0)=>{const s=new THREE.Shape(),X=w/2,Z=d/2;r=Math.min(r,X,Z);s.moveTo(-X+r,-Z);s.lineTo(X-r,-Z);s.absarc(X-r,-Z+r,r,-pi/2,0);s.lineTo(X,Z-r);s.absarc(X-r,Z-r,r,0,pi/2);s.lineTo(-X+r,Z);s.absarc(-X+r,Z-r,r,pi/2,pi);s.lineTo(-X,-Z+r);s.absarc(-X+r,-Z+r,r,pi,pi*1.5);const G=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:10}).rotateX(-pi/2).rotateY(a).translate(x,y,z);typeof m==='string'?pt(m,G):add(m,G);};
  // ---- the walking wheel: a white drum with a steel running surface ----
  const wheel=(x,z,yaw)=>{
    const T=G=>G.rotateY(yaw).translate(x,0,z),s=new THREE.Shape();s.moveTo(-1.45,0);s.lineTo(1.45,0);s.lineTo(1.45,1.45);s.absarc(0,1.45,1.45,0,pi);s.lineTo(-1.45,0);const h=new THREE.Path();h.absarc(0,1.4,1.13,0,tau,true);s.holes.push(h);
    const G=new THREE.ExtrudeGeometry(s,{depth:1.25,bevelEnabled:false,curveSegments:40}).translate(0,.06,-.625);add(perf,T(G));
    add(steel,T(new THREE.CylinderGeometry(1.13,1.13,1.27,64,1,true).rotateX(pi/2).translate(0,1.46,0)));
    for(const o of [-.45,-.15,.15,.45])add(frame,T(new THREE.TorusGeometry(1.125,.008,5,64).translate(0,1.46,o)));
    for(const o of [-.635,.635])add(plain,T(new THREE.RingGeometry(1.13,1.33,64).translate(0,1.46,o*1.01)).clone());
    for(const o of [-.64,.64])for(let i=0;i<40;i++)pt('#2a2d30',T(new THREE.BoxGeometry(.012,i%5?.04:.09,.004).translate(0,1.27,0).rotateZ(i*tau/40).translate(0,1.46,o*1.015)));
    pt('#1e2022',T(new THREE.BoxGeometry(.7,.75,.05).translate(-1,1.95,.66)));
    add(mark,T(new THREE.CircleGeometry(1.95,48).rotateX(-pi/2).translate(0,F,0)));ring(x,z,2.6,.13,.2,5.6,48);ring(x,z,3,.09,.6,5.2,48);
  };
  wheel(133.5,-11.5,.5);wheel(108.5,-9.5,1.25);
  // ---- roll-over car: a small silver hatchback on a turning frame, with steps, a mesh cage and its board ----
  {
    const x=142,z=1.2,put=G=>G.rotateZ(.05).translate(x,.98,z),prof=(P,w,b)=>{const s=new THREE.Shape();P.forEach((p,i)=>p.length===2?s[i?'lineTo':'moveTo'](...p):s.quadraticCurveTo(...p));return new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:10}).translate(0,0,-(w-2*b)/2);};
    const body=mat(0xc9cccd,.24,.75),dark=mat(0x141618,.5,.15);
    add(body,put(prof([[-1.75,.3],[-1.8,.62,-1.6,.78],[-1.1,.88,-.72,.92],[1.55,.95],[1.8,.9,1.78,.55],[1.74,.3]],1.62,.07)));
    add(dark,put(prof([[-1.76,.18],[1.75,.18],[1.75,.32],[-1.76,.32]],1.66,.03)));
    add(dark,put(prof([[-.78,.92],[-.32,1.4,-.2,1.42],[1.2,1.43],[1.5,1.38,1.56,.95]],1.4,.05)));
    add(glass,put(prof([[-.74,.95],[-.3,1.39,-.2,1.4],[1.2,1.4],[1.46,1.36,1.52,.96]],1.46,.03)));
    add(body,put(new THREE.BoxGeometry(1.62,.05,1.3).translate(.5,1.475,0)));
    for(const s of [-1,1]){add(body,put(new THREE.BoxGeometry(.05,.5,.03).translate(.34,1.18,s*.745)));add(dark,put(new THREE.BoxGeometry(.012,.5,.012).translate(.36,.62,s*.815)));add(steel,put(new THREE.BoxGeometry(.2,.035,.03).translate(.2,.78,s*.83)));add(body,put(new THREE.SphereGeometry(.1,14,10).scale(.8,.75,1).translate(-.5,1.02,s*.9)));
      for(const o of [-1.18,1.16]){add(dark,put(new THREE.CylinderGeometry(.37,.37,.05,32).rotateX(pi/2).translate(o,.27,s*.8)));add(dark,put(new THREE.TorusGeometry(.235,.075,12,36).translate(o,.25,s*.8)));add(steel,put(new THREE.CylinderGeometry(.06,.06,.06,16).rotateX(pi/2).translate(o,.25,s*.86)));add(steel,put(new THREE.TorusGeometry(.185,.018,8,32).translate(o,.25,s*.855)));for(let i=0;i<5;i++)add(steel,put(new THREE.BoxGeometry(.055,.17,.03).translate(0,.1,0).rotateZ(i*tau/5).translate(o,.25,s*.855)));}
      pt('#f3f1e6',put(new THREE.SphereGeometry(.12,16,12).scale(.6,1,.9).translate(-1.7,.68,s*.56)));pt('#e58416',put(new THREE.SphereGeometry(.05,10,8).translate(-1.42,.7,s*.79)));pt('#b3271f',put(new THREE.BoxGeometry(.05,.24,.14).translate(1.79,.74,s*.66)));}
    for(const [px,pz] of [[-.45,-.33],[-.45,.33],[.75,-.33],[.75,.33]]){add(dark,put(new THREE.BoxGeometry(.12,.55,.42).rotateZ(-.18).translate(px+.35,.98,pz)));add(dark,put(new THREE.BoxGeometry(.1,.17,.24).translate(px+.42,1.31,pz)));}
    box(frame,x,.17,z,5.4,.34,3.1);for(const o of [-1.55,1.7]){rod(frame,[x+o,.3,z-.7],[x+o*.8,1.15,z],.05);rod(frame,[x+o,.3,z+.7],[x+o*.8,1.15,z],.05);}
    for(const [i,h] of [[0,.36],[1,.18]]){box(frame,x-.3,h/2,z-1.85-i*.42,1.7,h,.42);box(steel,x-.3,h+.004,z-1.85-i*.42,1.68,.008,.4);}
    const cage=[[x+.9,z-1.75],[x+3.1,z-1.75],[x+3.1,z+1.75],[x-3,z+1.75],[x-3,z-1.75]];for(let i=0;i<cage.length-1;i++){const [a,b]=cage[i],[d,e]=cage[i+1];sheetOf(mesh,cage[i],cage[i+1],.2,2.35,.2);for(const y of [.2,2.38])rod(plain,[a,y,b],[d,y,e],.035,6);}for(const [a,b] of cage)rod(plain,[a,0,b],[a,2.4,b],.04,8);
    pill(plain,x-2.35,z-1.85,1.35,.16,2.35,.08);sign('safe',x-2.35,1.25,z-1.94,.95,pi);sign('rules',x+1.9,1.6,z-1.79,.5,pi);
    strokeOn([[x-3.2,z-4.6],[x-6.6,z-6.4]],.6);for(let i=0;i<7;i++)strokeOn([[x-3+i*.95,z-2.9],[x-4.4+i*1.05,z-6.2-(i%3)*.5]],.34);
  }
  // ---- race track with timer, barriers and wavy lanes ----
  pill(plain,152,-9,2.3,.9,2.5,.2);pill(plain,152,-9,1.3,.8,3,.3);sign('time',152,2.72,-9.41,.72,pi);sign('race',151.5,1.35,-9.46,1.15,pi);sign('time',153.2,1.9,-9.0,.4,pi/2);pBox('#a9adaf',152.75,1.25,-9.47,.7,1.7,.02);
  for(let i=0;i<4;i++){const a=154.2+i*2.6;for(const z of [-10.6]){sheetOf(perf,[a,z],[a+2.45,z],.12,1.02,1);rod(plain,[a,1.05,z],[a+2.45,1.05,z],.03);for(const o of [0,2.45]){rod(plain,[a+o,0,z],[a+o,1.05,z],.03);rod(plain,[a+o,0,z+.55],[a+o,.95,z],.022);}}}
  for(let j=0;j<4;j++)strokeOn([...Array(40)].map((_,i)=>[149+i*.66,-11.6-j*1.15+.28*Math.sin(i*.33+j*.7)]),.09);
  for(let j=0;j<3;j++)strokeOn([...Array(60)].map((_,i)=>[104+i*.62,-14.2+j*.5+1.1*Math.sin(i*.16+.5)*(i<12?i/12:1)]),.08);
  for(let j=0;j<2;j++)strokeOn([...Array(46)].map((_,i)=>[8+i*1.1,-9.6+j*.6+1.5*Math.sin(i*.21)]),.09);
  for(let i=0;i<14;i++)if(i%1===0)strokeOn([[147+i*1.7,-3.4+.09*i],[148+i*1.7,-3.3+.09*i]],.3);
  // ---- soil column, laboratory counters and round cabinets ----
  pill(plain,129.5,4.9,5.2,.3,2.7,.14);sign('soil',128,1.7,4.74,1.35,pi);pBox('#c79a55',130.9,.5,4.2,2.2,1,1.1);add(glass,new THREE.BoxGeometry(2.15,1.1,1.05).translate(130.9,1.55,4.2));rod(plain,[130.4,1.1,4.2],[131.4,2,4.2],.14,16);for(let i=0;i<4;i++)rod(steel,[130.1+i*.5,1,4.45],[130.1+i*.5,1.9,4.45],.015);
  const counter=(x,z,id,a=0,tone='#e8b93a')=>{pill(plain,x,z,2.6,1,.92,.32,.08,a);pill('#6f7578',x,z,2.45,.85,.08,.28,0,a);pill('#fbfaf7',x,z,2.7,1.1,.045,.36,1,a);const C=Math.cos(a),s=Math.sin(a),P=(p,q)=>[x+p*C+q*s,z-p*s+q*C];
    {const [X,Z]=P(-.75,.1);pBox('#1b1e20',X,1.32,Z,.62,.42,.05,a);sign('screen',...[P(-.75,.07)[0],1.32,P(-.75,.07)[1]],.56,a+pi);sign('screen',P(-.75,.135)[0],1.32,P(-.75,.135)[1],.56,a);pBox('#1b1e20',X,1.1,Z,.06,.14,.06,a);}
    {const [X,Z]=P(.45,0);pCyl(tone,X,1.09,Z,.17,.1,24);pCyl('#f2f0ea',X,1.32,Z,.06,.4,16);pBall(tone,X,1.58,Z,.13,18);}
    {const [X,Z]=P(.95,-.15);pCyl('#d95b43',X,1.07,Z,.13,.05,24);const [U,W]=P(1,.25);pCyl('#3f8f8a',U,1.07,W,.1,.05,24);}
    if(id){pill(plain,...P(0,.75),2.2,.14,2.2,.07,0,a);const [X,Z]=P(0,.67),[U,W]=P(0,.83);sign(id,X,1.45,Z,1.3,a+pi);sign(id,U,1.45,W,1.3,a);}};
  counter(113.5,3.6,'human');counter(156.5,1,'steps',.3,'#2f8f8c');counter(203.5,-11.5,'steps',-.4);counter(184,-11.8,'human',.2,'#ef8a4a');counter(66,-2.5,'human',.5,'#2f8f8c');
  cyl(plain,108,1.1,2,.8,2.2,48);sign('human',108,1.4,1.18,.7,pi);
  for(const x of [53,56]){pill('#e6b22e',x,6.5,2.2,.9,.42,.4);pill(plain,x,6.9,2.4,.22,1.9,.1);sign('steps',x,1.2,6.78,1,pi);}
  for(const x of [210,213]){pill(plain,x,-6,.3,2.6,2.2,.12);pill('#e6b22e',x-.6,-6,.7,2.2,.42,.3);sign('human',x-.16,1.35,-6,1.2,-pi/2);sign('steps',x+.16,1.35,-6,1.2,pi/2);}
  pill('#2f7f77',147.8,5.2,2.6,.35,2.1,.17);pill('#2f7f77',117,5.6,3,.35,2.1,.17);
  // ---- children's space ----
  const tunnel=(c,x,z,w,h,d,t,kind,a=0)=>{const s=new THREE.Shape(),W=w/2;const out=(s,W,h,r)=>{s.moveTo(-W,0);s.lineTo(-W,h-r);s.absarc(-W+r,h-r,r,pi,pi/2,true);s.absarc(W-r,h-r,r,pi/2,0,true);s.lineTo(W,0);};out(s,W,h,kind||W);s.lineTo(W-t,0);s.lineTo(W-t,h-(kind||W));const r=(kind||W)-t;s.absarc(W-(kind||W),h-(kind||W),r,0,pi/2);s.absarc(-W+(kind||W),h-(kind||W),r,pi/2,pi);s.lineTo(-W+t,0);s.closePath();pt(c,new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:24}).rotateY(a).translate(x,0,z));};
  tunnel('#a7cf96',166,5,2.7,2.6,1.9,.24);pill('#a7cf96',166,4.4,3.3,1.9,.16,.9);tunnel('#f0895a',171.6,5.5,2.5,2,1.4,.24);tunnel('#2f8f8c',177,6.84,2,3.3,.05,.09);tunnel('#f0cb2f',182.2,5.2,2.1,2.4,1.7,.13,.24);pBox('#5b5f60',181.2,1.2,5.14,.02,1.7,1);tunnel('#17788c',187,5.2,2.4,2.2,1.7,.24);
  tunnel('#23272a',191.5,6.84,1.5,3,.05,.06,.02);tunnel('#23272a',195.6,6.84,5.4,2.4,.05,.06,.02);for(let i=0;i<9;i++)tunnel('#79aa62',200.5+i*.24,5.7,.12,.02,.02,.005,.005);for(let i=0;i<8;i++)pt('#79aa62',new THREE.TorusGeometry(1.15,.07,8,30,pi).rotateY(pi/2).translate(199+i*.3,.55,6));
  pill(plain,177,4.8,1.6,1,.85,.5,.1);pill('#2f8f8c',177,4.8,1.62,1.02,.1,.5);pill('#fff3c0',177,4.8,1.3,.72,.03,.36,.95);for(const [i,q] of ['#f0b429','#ef6a3c','#8cc152'].entries())pBox(q,176.7+i*.25,1.05,4.8,.13,.13,.13,i);ring(177,3.6,1.9,.1,-.3,pi+.3,30);
  { // the kaleidoscope: white tiled walls in black frames on slim feet, with an arched entrance
    const x=171.5,z=-4.5,w=3.6,d=2.4,y0=.62,y1=2.35;
    const tile=(c,a,b,n,h=6)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let i=0;i<=n;i++){const t=i/n,X=a[0]+(b[0]-a[0])*t,Z=a[1]+(b[1]-a[1])*t;pBox(c,X,(y0+y1)/2,Z,.025,y1-y0,.025);}for(let j=0;j<=h;j++)pBox(c,(a[0]+b[0])/2,y0+(y1-y0)*j/h,(a[1]+b[1])/2,Math.abs(b[0]-a[0])+.02,.022,Math.abs(b[1]-a[1])+.02);};
    const X0=x-w/2,X1=x+w/2,Z0=z-d/2,Z1=z+d/2;
    const s=new THREE.Shape();s.moveTo(-w/2,y0);s.lineTo(-w/2,y1);s.lineTo(w/2,y1);s.lineTo(w/2,y0);s.lineTo(.95,y0);s.lineTo(.95,1.45);s.absarc(.35,1.45,.6,0,pi);s.lineTo(-.25,y0);s.closePath();
    pt('#f4f4f2',new THREE.ExtrudeGeometry(s,{depth:.09,bevelEnabled:false,curveSegments:24}).rotateY(pi).translate(x,0,Z0+.09));
    pBox('#f4f4f2',x,(y0+y1)/2,Z1,w,y1-y0,.07);for(const X of [X0,X1])pBox('#f4f4f2',X,(y0+y1)/2,z,.07,y1-y0,d);
    tile('#e6b22e',[X0,Z0-.004],[x-1.0,Z0-.004],2);tile('#e6b22e',[x+.32,Z0-.004],[X1,Z0-.004],5);tile('#c4566a',[X0-.03,Z0],[X0-.03,Z1],8);tile('#c4566a',[X1+.03,Z0],[X1+.03,Z1],8);
    for(const [r,q,e] of [[.68,'#f0c62f',.05],[.6,'#16181a',.09]])pt(q,new THREE.TorusGeometry(r,e,8,36,pi).translate(x-.35,1.45,Z0-.01));for(const o of [-.95,.25]){pBox('#16181a',x+o,1.03,Z0-.01,.12,.85,.14);}
    sign('kal',x+.95,2.2,Z0-.035,1.5,pi);
    for(const X of [X0,X1])for(const Z of [Z0,Z1]){pCyl('#16181a',X,(y0+y1)/2+.02,Z,.1,y1-y0+.1,18);pCyl('#16181a',X,.32,Z,.035,.64,10);pt('#16181a',new THREE.CircleGeometry(.42,3).rotateX(-pi/2).rotateY(X+Z).translate(X,.02,Z));}
    for(const y of [y0,y1+.02]){for(const Z of [Z0,Z1])pBox('#16181a',x,y,Z,w,.07,.12);for(const X of [X0,X1])pBox('#16181a',X,y,z,.12,.07,d);}
    for(let i=0;i<7;i++)add(steel,new THREE.PlaneGeometry(.5,1.6).rotateY(i*.45).translate(x+Math.sin(i*.45)*-.9+.2,1.5,z+.5-Math.cos(i*.45)*.5));
  }
  { // the water table with a paddle belt and an Archimedes screw
    const x=193.5,z=-1.6,m=[[-4.2,.9]];pill(steel,x,z,9,2.3,.72,.9,.16);pill('#d7e8ea',x,z,8.7,2.05,.02,.85,.8);pill(frame,x,z,8.4,1.8,.16,.8);const water=mat(0x7fb4bd,.06,.4,{transparent:true,opacity:.7});add(water,new THREE.PlaneGeometry(8.4,1.8).rotateX(-pi/2).translate(x,.835,z));
    sign('flow',x-2.4,.56,z-1.16,1.35,pi);const helix=[];for(let i=0;i<=90;i++){const t=i/90,a=t*tau*6;helix.push(new THREE.Vector3(x-1.1+t*1.5+.2*Math.sin(a)*.4,1+t*1.15+.2*Math.cos(a),z+.2*Math.sin(a)));}pt('#11758a',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix),150,.075,7));pRod('#0d5a6b',[x-1.2,.95,z],[x+.5,2.25,z],.05);
    pBox('#1c1e20',x-2,1.5,z+.2,.16,1.5,.1,0);for(let i=0;i<8;i++)pBox('#f4f3ef',x-2.2,.95+i*.17,z+.2,.26,.1,.42);for(let i=0;i<4;i++){pCyl('#dfe9ea',x-3.2+i*.02,1.2,z-.3,.17,.7,20);}
    for(let i=0;i<5;i++){pBox('#11758a',x+1.4+i*.55,1.35,z,.5,.04,.55);for(const o of [-.22,.22])rod(steel,[x+1.4+i*.55,.8,z+o],[x+1.4+i*.55,1.34,z+o],.02);}pt('#11758a',new THREE.TorusGeometry(.3,.04,8,28).translate(x-.35,1.45,z-.6));
  }
  sign('kids',181,F+.004,-8.4,10,pi,1);
  // ---- white globe pendants, exit signs, speakers in the ceiling ----
  for(const [x,z] of [[104.5,2],[136,-6.5],[164.5,-1],[207,-1]]){rod(frame,[x,CEIL,z],[x,CEIL-1.9,z],.008,4);for(let i=0;i<3;i++)pBall('#f6f5f1',x,CEIL-1-i*.42,z,.17-.02*i,18);}
  for(const [x,z,a] of [[104,6.9,pi],[163,6.9,pi],[204,6.9,pi],[101.3,-1,pi/2],[62.2,12,-pi/2]])sign('exit',x,3.6,z,.62,a);
}
