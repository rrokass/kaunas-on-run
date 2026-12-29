// Fire engines of the Kaunas station, after its photographs: the turntable ladder, the rescue tender and the orange van.
// x to the right, y up, z forward; every part goes through k.add() into the merged meshes of the building.
function fsEngine(k,kind,T){
  const {put,mat,art,clearG}=k,pi=Math.PI,V=THREE.Vector3,ladder=kind==='ladder',van=kind==='van';
  const S=FS.paint||(FS.paint={
    red:mat(0xb3140e,.2,.22),orange:mat(0xe0590f,.24,.2),white:mat(0xf1f1ee,.28,.1),tyre:mat(0x151617,.92),rubber:mat(0x1d1e20,.75),chrome:mat(0xc9cdd0,.18,.92),steel:mat(0x8d9397,.38,.8),
    grey:mat(0x5d6367,.55,.35),seat:mat(0x2b3036,.85),dash:mat(0x23262a,.7),blue:mat(0x2a5cff,.15,.1,{emissive:0x1d4dff,emissiveIntensity:.75}),amber:mat(0xff8a16,.25,.1,{emissive:0xff7a00,emissiveIntensity:.25}),rear:mat(0xa01010,.25,.1,{emissive:0x7a0505,emissiveIntensity:.3}),
    lens:mat(0xf5f8fa,.08,.35,{emissive:0xdfe8f0,emissiveIntensity:.18}),yellow:mat(0xf0d21d,.35,.05,{emissive:0x6b5b00,emissiveIntensity:.25}),hose:mat(0xc9bfa6,.9),glass:clearGlass(0x9db0b5,.16,.82),
    shutter:(()=>{const t=setTex(paintSet(1.2,1.2,220,(g,F)=>{lmRect(g,F,['#b9bec1',150,95],0,0,1.2,1.2);for(let i=0;i<24;i++){lmRect(g,F,['#d5d9db',205,80],0,i*.05+.012,1.2,.026);lmRect(g,F,['#6f7578',70,150],0,i*.05,1.2,.007);}},2));return mat(0xffffff,1,.62,{map:t.map,normalMap:t.normal,roughnessMap:t.rough});})(),
    plate:(()=>{const t=setTex(paintSet(.6,.6,320,(g,F)=>{lmRect(g,F,['#9aa0a3',130,120],0,0,.6,.6);for(let i=0;i<12;i++)for(let j=0;j<12;j++){g.save();g.translate(i*.05+.025,j*.05+.025);g.rotate((i+j)%2?.8:-.8);g.fillStyle=F(['#c3c8ca',225,80]);g.fillRect(-.016,-.004,.032,.008);g.restore();}},2));return mat(0xffffff,1,.6,{map:t.map,normalMap:t.normal,roughnessMap:t.rough});})()
  });
  const P=(m,g)=>put(m,g,T),box=(m,w,h,d,x,y,z)=>P(m,new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z));
  const cyl=(m,r,h,x,y,z,ax='y',n=20,r2=r)=>{const g=new THREE.CylinderGeometry(r2,r,h,n);if(ax==='x')g.rotateZ(pi/2);if(ax==='z')g.rotateX(pi/2);P(m,g.translate(x,y,z));};
  const rod=(m,a,b,r=.02,n=6)=>{const s=new V(...a),e=new V(...b),d=e.clone().sub(s);P(m,new THREE.CylinderGeometry(r,r,d.length(),n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize())).translate(...s.add(d.multiplyScalar(.5)).toArray()));};
  // solid from a side profile [z,y] across the vehicle, edges rounded
  const prof=(m,pts,w,x=0,b=.04)=>P(m,new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),{depth:w-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:3}).translate(0,0,-(w-2*b)/2).rotateY(-pi/2).translate(x,0,0));
  // plate with openings from a side profile, standing at x
  const side=(m,pts,holes,x,t=.05)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));for(const h of holes)s.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(...p))));P(m,new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}).translate(0,0,-t/2).rotateY(-pi/2).translate(x,0,0));};
  const pane=(m,pts)=>{const g=new THREE.BufferGeometry(),[a,b,c,d]=pts;g.setAttribute('position',new THREE.Float32BufferAttribute([a,b,c,a,c,d].flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));g.computeVertexNormals();P(m,g);};
  const decal=(id,w,h,x,y,z,ry=0,rx=0)=>P(art.mat,art.plane(id,w,h).rotateX(rx).rotateY(ry).translate(x,y,z));
  const body=van?S.orange:S.red;
  function wheel(x,z,r,dual){
    const s=Math.sign(x),w=dual?.56:.3,L=[];for(const [a,b] of [[.58,-.5],[.62,-.5],[.93,-.5],[1,-.38],[1,.38],[.93,.5],[.62,.5],[.58,.5]])L.push(new THREE.Vector2(r*a,b*w));
    P(S.tyre,new THREE.LatheGeometry(L,40).rotateZ(-pi/2).translate(x,r,z));for(let i=0;i<32;i++){const a=i/32*2*pi;for(const q of [-.3,.3])P(S.rubber,new THREE.BoxGeometry(w*.3,.02,.05).rotateX(a+q).translate(x+q*w,r+Math.cos(a)*r,z+Math.sin(a)*r));}
    const X=x+s*w*.32;cyl(dual?S.steel:S.white,r*.6,.03,X,r,z,'x',32);cyl(S.steel,r*.36,.09,X+s*.03,r,z,'x',24);cyl(S.chrome,r*.2,.16,X+s*.06,r,z,'x',20);
    for(let i=0;i<10;i++){const a=i/10*2*pi;cyl(S.chrome,.017,.06,X+s*.04,r+Math.cos(a)*r*.46,z+Math.sin(a)*r*.46,'x',6);}
    for(let i=0;i<8;i++){const a=(i+.5)/8*2*pi;cyl(S.rubber,.035,.012,X+s*.016,r+Math.cos(a)*r*.53,z+Math.sin(a)*r*.53,'x',10);}
  }
  const arch=(x,z,r,w=.12)=>P(S.rubber,new THREE.TorusGeometry(r,.045,8,28,pi).scale(1,1,w/.045/2).rotateY(pi/2).translate(x,r*.92,z));
  const beacon=(x,y,z)=>{cyl(S.rubber,.085,.04,x,y+.02,z);cyl(S.blue,.075,.13,x,y+.1,z,'y',20,.06);P(S.blue,new THREE.SphereGeometry(.06,16,8,0,2*pi,0,pi/2).translate(x,y+.165,z));};
  const zf=van?2.65:3.95,zb=van?-.2:1.75,W=van?1.96:2.46,yb=van?.45:.8,ym=van?1.15:1.72,yt=van?2.05:2.72,lean=van?.95:.34;
  // ---- cab: lower shell, pillars around real openings, roof, seats and dashboard behind clear glass ----
  prof(body,van?[[zb,yb],[zf-.05,yb],[zf,.72],[zf-.06,.98],[zf-.55,1.17],[zb,1.17]]:[[zb,yb],[zf-.02,yb],[zf+.03,1.05],[zf+.04,1.5],[zf,ym+.03],[zb,ym+.03]],W,0,.05);
  const zw=van?zf-.62:zf,zr=zw-lean,out=[[zb,ym],[zw,ym],[zr,yt],[zb,yt]],zd=van?zb+.98:(zb+zf)/2-.15;
  const wa=[[zd+.08,ym+.08],[zw-.12-lean*.08,ym+.08],[zr-.03+lean*.02,yt-.16],[zd+.08,yt-.16]],wb=[[zb+.14,ym+.08],[zd-.06,ym+.08],[zd-.06,yt-.16],[zb+.14,yt-.16]];
  for(const s of [-1,1]){
    const x=s*(W/2-.035);side(body,out,[wa,wb],x,.06);
    for(const q of [wa,wb]){const g=q.map(([z,y])=>[x,y,z]);pane(S.glass,g);const e=.022;for(let i=0;i<4;i++)rod(S.rubber,g[i],g[(i+1)%4],e*.6);}
    for(const z of [zd+.01,zb+.06])box(S.rubber,.012,yt-yb-.35,.012,s*(W/2+.004),yb+.1,z);
    box(S.rubber,.03,.045,.16,s*(W/2+.012),ym-.12,zd+.14);box(S.rubber,.03,.045,.16,s*(W/2+.012),ym-.12,zb+.2);
    // mirrors on tubular arms
    const zM=van?zw-.35:zf+.16,yM=van?1.3:2.0;rod(S.rubber,[s*(W/2-.05),yM+.45,zr+.05],[s*(W/2+.2),yM+.42,zM],.017);rod(S.rubber,[s*(W/2-.02),yM-.15,zf-.15],[s*(W/2+.2),yM-.1,zM],.017);prof(S.rubber,[[zM-.05,yM-.12],[zM+.06,yM-.12],[zM+.06,yM+.42],[zM-.05,yM+.42]],.24,s*(W/2+.22),.03);box(S.chrome,.18,.44,.01,s*(W/2+.22),yM-.07,zM-.056);
    if(!van){for(let i=0;i<3;i++)box(i?S.rubber:S.plate,.12,.04,.5,s*(W/2-.03),.36+i*.22,zd+.62);for(let i=0;i<4;i++)box(S.rubber,.02,.35,.018,s*(W/2+.005),.98+(i%2)*0,zb+.1+i*.045);rod(S.chrome,[s*(W/2+.03),1.1,zb+.16],[s*(W/2+.03),2.0,zb+.16],.014);}
  }
  { // windscreen with its frame, wipers and visor
    const a=[-W/2+.02,ym,zw],b=[W/2-.02,ym,zw],c=[W/2-.02,yt,zr],d=[-W/2+.02,yt,zr],n=.12,mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t),g=[mix(mix(a,b,.045),mix(d,c,.045),n*.6),mix(mix(a,b,.955),mix(d,c,.955),n*.6),mix(mix(a,b,.95),mix(d,c,.95),1-n),mix(mix(a,b,.05),mix(d,c,.05),1-n)];
    const strip=(p,q,r,s)=>{pane(body,[p,q,r,s]);pane(body,[q,p,s,r]);};strip(a,b,g[1],g[0]);strip(b,c,g[2],g[1]);strip(c,d,g[3],g[2]);strip(d,a,g[0],g[3]);pane(S.glass,g);for(let i=0;i<4;i++)rod(S.rubber,g[i],g[(i+1)%4],.018);
    for(const s of van?[-.35,.35]:[-.75,-.02,.7]){const p=mix(mix(a,b,.5+s/W),mix(d,c,.5+s/W),.03),q=mix(mix(a,b,.5+(s+.42)/W),mix(d,c,.5+(s+.42)/W),.42);p[2]+=.03;q[2]+=.03;rod(S.rubber,p,q,.011);const m=mix(p,q,.72);rod(S.rubber,[m[0]-.12,m[1]-.2,m[2]+.06+.01],[m[0]+.14,m[1]+.24,m[2]-.02],.009);}
    prof(body,[[zb,yt-.05],[zr+.02,yt-.05],[zr-.02,yt+.05],[zr-.3,yt+.12],[zb,yt+.12]],W,0,.045);
    if(!van)prof(S.rubber,[[zr+.02,yt-.02],[zr+.2,yt-.1],[zr+.2,yt-.075],[zr+.02,yt+.03]],W-.3,0,.004);
    box(body,W-.1,yt-ym,.05,0,ym,zb+.03);box(S.dash,W-.14,.04,zf-zb-.1,0,yb+.12,(zf+zb)/2);
    prof(S.dash,[[zw-.52,ym-.18],[zw-.06,ym-.2],[zw-.07,ym+.05],[zw-.3,ym+.1],[zw-.5,ym+.02]],W-.16,0,.02);
    P(S.rubber,new THREE.TorusGeometry(.21,.017,8,28).rotateX(-.95).translate(-.55,ym+.1,zw-.62));rod(S.rubber,[-.55,ym+.09,zw-.62],[-.55,ym-.15,zw-.4],.025);for(const q of [0,2.1,4.2])rod(S.rubber,[-.55,ym+.1,zw-.62],[-.55+.2*Math.sin(q),ym+.1+.2*Math.cos(q)*.58,zw-.62-.2*Math.cos(q)*.81],.012);
    const seat=(x,z)=>{prof(S.seat,[[z-.02,ym-.45],[z+.48,ym-.42],[z+.48,ym-.28],[z,ym-.3]],.5,x,.04);prof(S.seat,[[z-.14,ym-.35],[z+.02,ym-.35],[z-.06,ym+.32],[z-.18,ym+.32]],.46,x,.04);prof(S.seat,[[z-.17,ym+.34],[z-.08,ym+.34],[z-.09,ym+.52],[z-.18,ym+.52]],.27,x,.03);};
    for(const x of van?[-.5,.5]:[-.68,0,.68])seat(x,zw-1.35);if(!van)for(const x of [-.68,0,.68])seat(x,zb+.28);
  }
  // ---- front: grille, lamps, bumper, number plate ----
  if(van){
    box(S.rubber,.9,.2,.05,0,.72,zf+.0);for(let i=0;i<4;i++)box(S.chrome,.86,.014,.02,0,.75+i*.045,zf+.03);prof(S.rubber,[[zf-.2,.32],[zf+.08,.34],[zf+.1,.6],[zf-.1,.64]],W-.04,0,.04);for(const s of [-1,1]){P(S.lens,new THREE.SphereGeometry(.14,16,10).scale(1.25,.85,.5).translate(s*.72,.84,zf-.06));P(S.amber,new THREE.SphereGeometry(.06,10,8).translate(s*.92,.84,zf-.12));}decal('plate',.5,.11,0,.47,zf+.105);
    prof(S.orange,[[-2.6,yb],[zb,yb],[zb,yt+.12],[-2.5,yt+.12],[-2.62,1.5]],W,0,.05);for(const s of [-1,1]){decal('stripe',2.3,.16,s*(W/2+.006),.95,-1.4,s*pi/2);decal('n112',.62,.31,s*(W/2+.007),1.35,-1.5,s*pi/2);box(S.rubber,.01,1.45,.01,s*(W/2+.004),.5,-1.05);box(S.rubber,.014,.03,1.2,s*(W/2+.006),1.2,-1.7);}
    for(const s of [-1,1])for(const z of [1.75,-1.75]){wheel(s*(W/2-.13),z,.36);arch(s*(W/2+.0),z,.42,.05);box(S.rubber,.1,.5,.95,s*(W/2-.06),.36,z);}
    box(S.white,1.5,.09,.26,0,yt+.12,.6);beacon(-.6,yt+.2,.6);beacon(.6,yt+.2,.6);for(const s of [-1,1]){rod(S.steel,[s*.7,yt+.22,-2.3],[s*.7,yt+.22,.2],.018);for(const z of [-2.2,-1,.1])rod(S.steel,[s*.7,yt+.1,z],[s*.7,yt+.22,z],.014);}
    return;
  }
  const deep=ladder?.84:.98;
  box(S.rubber,1.55,.3,.05,0,deep+.02,zf+.02);for(let i=0;i<5;i++)prof(S.rubber,[[zf+.03,deep+.04+i*.058],[zf+.075,deep+.05+i*.058],[zf+.075,deep+.072+i*.058],[zf+.03,deep+.085+i*.058]],1.5,0,.005);
  if(ladder){decal('iveco',1.05,.115,0,1.59,zf+.055);for(const x of [-.13,.13])box(S.white,.17,.42,.012,x,1.16,zf+.047);decal('n112',.42,.21,-.86,1.42,zf+.052);for(const s of [-1,1])for(let i=0;i<3;i++)box(S.rubber,.24,.022,.01,s*1.02,1.12+i*.05,zf+.047);}
  else{for(const x of [-.15,.15])box(S.white,.2,.62,.012,x,1.28-.12,zf+.05);P(S.chrome,new THREE.TorusGeometry(.09,.02,4,4).scale(.75,1.25,1).translate(0,1.5,zf+.07));decal('n112',.4,.2,-.82,1.52,zf+.052);prof(S.rubber,[[zf+.03,1.31],[zf+.08,1.33],[zf+.08,1.37],[zf+.03,1.38]],1.7,0,.006);}
  const bm=ladder?S.white:S.rubber;prof(bm,[[zf-.35,.42],[zf+.12,.42],[zf+.2,.52],[zf+.2,.8],[zf+.1,.86],[zf-.35,.86]],W+.04,0,.05);box(S.rubber,1.0,.14,.03,0,.45,zf+.2);
  for(const s of [-1,1]){
    const x=s*.94;P(S.rubber,new THREE.BoxGeometry(.5,.24,.05).translate(x,.68,zf+.19));for(const [q,r] of [[-.11,.085],[.1,.075]]){P(S.chrome,new THREE.TorusGeometry(r,.012,6,20).translate(x+q*s,.68,zf+.222));P(S.lens,new THREE.SphereGeometry(r,18,10,0,2*pi,0,pi/2).rotateX(pi/2).scale(1,1,.35).translate(x+q*s,.68,zf+.215));}
    P(S.amber,new THREE.BoxGeometry(.06,.2,.09).translate(s*1.2,.68,zf+.15));cyl(S.lens,.055,.03,s*.62,.5,zf+.21,'z',16);box(S.blue,.17,.06,.03,s*.5,ladder?1.08:1.12,zf+.07);box(S.chrome,.05,.09,.1,s*.33,.46,zf+.2);
  }
  decal('plate',.52,.115,0,.6,zf+.206);
  if(!ladder){box(S.steel,.55,.16,.2,0,.44,zf+.24);cyl(S.rubber,.07,.36,0,.52,zf+.33,'x');rod(S.chrome,[-.3,.42,zf+.36],[.3,.42,zf+.36],.02);}
  // ---- chassis and wheels ----
  for(const s of [-1,1]){box(S.grey,.09,.24,7.3,s*.42,.66,-.05);cyl(S.steel,.27,1.0,s*.85,.62,.45,'z',28);for(const z of [.1,.8])P(S.rubber,new THREE.TorusGeometry(.275,.012,5,24).translate(s*.85,.62,z));}
  const rw=.5;for(const s of [-1,1]){wheel(s*1.07,2.85,rw);wheel(s*.97,-2.0,rw,true);arch(s*1.16,2.85,rw+.1);arch(s*1.16,-2.0,rw+.1);box(S.rubber,.02,.42,.5,s*1.05,.18,-2.72);}
  cyl(S.grey,.09,2.0,0,rw,2.85,'x');cyl(S.grey,.11,1.8,0,rw,-2.0,'x');P(S.grey,new THREE.SphereGeometry(.24,16,12).translate(0,rw,-2));
  const y0=.98;
  if(!ladder){
    // ---- tender: closed body with roller shutters, one bay open on its gear ----
    const top=2.72,z0=-3.75,z1=1.62,Wb=2.46,L=z1-z0;box(body,Wb-.16,top-y0,.05,0,y0,z1);box(body,Wb-.1,.09,L,0,top-.05,(z0+z1)/2);box(S.plate,Wb-.3,.02,L-.2,0,top+.045,(z0+z1)/2);box(S.grey,Wb-.12,.08,L,0,y0-.06,(z0+z1)/2);
    const cells=[[z1-.12,1.55],[z1-1.75,1.55],[z1-3.42,1.75]];
    for(const s of [-1,1]){
      const x=s*(Wb/2-.03);box(body,.06,.16,L,x,top-.16,(z0+z1)/2);box(S.white,.062,.2,L,x,y0-.02,(z0+z1)/2);decal('stripe',L-.3,.11,s*(Wb/2+.004),y0+.09,(z0+z1)/2,s*pi/2);
      for(const z of [z1-.05,z1-1.71,z1-3.37,z0+.05])box(body,.06,top-y0-.1,.13,x,y0+.05,z);
      cells.forEach(([z,w],i)=>{const zc=z-w/2,h=top-y0-.36,Y=y0+.19,open=s>0&&i===1;
        if(!open){const g=new THREE.PlaneGeometry(w,h);const uv=g.attributes.uv;for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)*w/1.2,uv.getY(j)*h/1.2);P(S.shutter,g.rotateY(s*pi/2).translate(s*(Wb/2-.045),Y+h/2,zc));box(S.chrome,.03,.05,w-.1,s*(Wb/2-.03),Y+.02,zc);return;}
        cyl(S.shutter,.09,w,s*(Wb/2-.14),Y+h-.08,zc,'z',18);box(S.steel,.02,h,w,s*.35,Y,zc);for(const q of [0,.46,.92])box(S.steel,.8,.02,w,s*.77,Y+q,zc);
        for(let j=0;j<4;j++){const g=new THREE.TorusGeometry(.13,.055,8,20);P(j%2?S.hose:S.red,g.rotateY(pi/2).translate(s*(.75+.0*j),Y+.2,zc-.55+j*.36));cyl(S.chrome,.05,.09,s*1.0,Y+.2,zc-.55+j*.36,'x',12);}
        for(let j=0;j<3;j++){cyl(S.yellow,.085,.5,s*.8,Y+.48+.27,zc-.5+j*.24);cyl(S.rubber,.03,.09,s*.8,Y+1.04,zc-.5+j*.24);}box(S.red,.45,.32,.42,s*.75,Y+.5,zc+.45);rod(S.rubber,[s*.75,Y+.9,zc+.28],[s*.75,Y+.9,zc+.6],.018);
        for(let j=0;j<5;j++){cyl(S.chrome,.025,.4,s*.7,Y+1.0,zc-.6+j*.16,'x',10);cyl(S.red,.045,.08,s*.92,Y+1.0,zc-.6+j*.16,'x',12);}
      });
      rod(S.chrome,[s*(Wb/2+.03),top-.02,z0+.1],[s*(Wb/2+.03),top-.02,z1-.1],.016);decal('kaunas',.9,.42,s*(W/2+.006),1.3,zd+.75,s*pi/2);decal('n112',.56,.28,s*(W/2+.006),1.32,zb+.42,s*pi/2);
      box(S.rear,.14,.26,.03,s*1.08,y0+.02,z0-.04);box(S.amber,.14,.1,.03,s*1.08,y0+.3,z0-.04);beacon(s*1.0,top+.05,z0+.25);
    }
    box(body,Wb-.1,top-y0,.05,0,y0,z0);{const g=new THREE.PlaneGeometry(1.3,1.35);const uv=g.attributes.uv;for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)*1.1,uv.getY(j)*1.12);P(S.shutter,g.rotateY(pi).translate(-.15,y0+.98,z0-.035));}for(const x of [.85,1.12])rod(S.chrome,[x,y0-.2,z0-.08],[x,top+.1,z0-.08],.018);for(let i=0;i<7;i++)rod(S.chrome,[.85,y0-.05+i*.27,z0-.08],[1.12,y0-.05+i*.27,z0-.08],.014);decal('chev',2.2,.18,0,y0-.12,z0-.04,pi);
    // roof: ladders, suction hoses, monitor
    for(const s of [0,1]){const x=.45+s*.02,y=top+.16+s*.12;for(const q of [-.2,.2])rod(S.chrome,[x+q,y,-3.6],[x+q,y,1.4],.025);for(let i=0;i<17;i++)rod(S.chrome,[x-.2,y,-3.5+i*.3],[x+.2,y,-3.5+i*.3],.014);}
    for(let i=0;i<3;i++)cyl(S.rubber,.06,3.4,-.45-i*.16,top+.13,-1.2,'z',12);box(S.red,.35,.18,.35,-.2,top+.05,1.0);rod(S.chrome,[-.2,top+.25,.95],[-.2,top+.42,1.55],.045,12);rod(S.red,[-.2,top+.4,1.5],[-.2,top+.45,1.68],.06,12);
  }else{
    // ---- turntable ladder: deck lockers, stays, turret, four nested truss sections, basket over the cab ----
    const z0=-3.7,z1=1.6,L=z1-z0;box(S.plate,2.4,.05,L,0,1.36,(z0+z1)/2);box(S.grey,2.2,.1,L,0,.9,(z0+z1)/2);
    for(const s of [-1,1]){
      for(const [z,w] of [[1.0,1.1],[-.35,1.4],[-3.2,.85]]){box(S.red,.62,.46,w,s*.9,.92,z);const g=new THREE.PlaneGeometry(w-.12,.34);const uv=g.attributes.uv;for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)*w/1.2,uv.getY(j)*.3);P(S.shutter,g.rotateY(s*pi/2).translate(s*1.213,1.16,z));}
      box(S.white,.03,.07,L,s*1.21,.9,(z0+z1)/2);decal('stripe',L-.2,.09,s*1.228,.935,(z0+z1)/2,s*pi/2);
      for(const z of [.28,-2.75]){box(S.grey,.34,.2,.26,s*1.05,.66,z);box(S.yellow,.05,.21,.27,s*1.23,.655,z);cyl(S.steel,.05,.42,s*1.14,.45,z);cyl(S.rubber,.15,.04,s*1.14,.26,z,'y',20);}
      rod(S.chrome,[s*1.15,1.4,-3.6],[s*1.15,1.95,-3.6],.018);rod(S.chrome,[s*1.15,1.95,-3.6],[s*1.15,1.95,-1.4],.018);rod(S.chrome,[s*1.15,1.4,-1.4],[s*1.15,1.95,-1.4],.018);box(S.rear,.16,.24,.03,s*1.05,.95,z0-.02);box(S.amber,.16,.09,.03,s*1.05,1.2,z0-.02);
      decal('kaunas',.95,.44,s*(W/2+.006),1.3,zd+.75,s*pi/2);decal('n112',.5,.25,s*(W/2+.006),1.32,zb+.42,s*pi/2);
    }
    decal('chev',2.2,.2,0,1.0,z0-.03,pi);
    const tz=-2.35;cyl(S.grey,.72,.12,0,1.45,tz,'y',36);cyl(S.steel,.6,.12,0,1.55,tz,'y',36);prof(S.red,[[tz-.85,1.6],[tz+.55,1.6],[tz+.4,2.0],[tz-.35,2.55],[tz-.8,2.5]],.16,-.62,.03);prof(S.red,[[tz-.85,1.6],[tz+.55,1.6],[tz+.4,2.0],[tz-.35,2.55],[tz-.8,2.5]],.16,.62,.03);box(S.grey,1.3,.3,.9,0,1.6,tz-.35);
    for(const s of [-1,1]){rod(S.chrome,[s*.38,1.75,tz+.5],[s*.38,2.6,tz+1.9],.05,14);rod(S.red,[s*.38,1.7,tz+.4],[s*.38,2.2,tz+1.2],.085,14);}
    prof(S.seat,[[tz-.2,1.75],[tz+.25,1.75],[tz+.25,1.86],[tz-.2,1.86]],.45,-1.0,.02);box(S.grey,.4,.55,.25,-1.0,1.6,tz+.55);
    const yaw=0,slope=.028;for(let q=0;q<4;q++){const w=1.28-q*.2,h=.44-q*.055,Y=2.62+q*.055,a=-3.55+q*.12,b=3.35+q*.12,yz=z=>Y+(z+3.5)*slope;
      for(const s of [-1,1]){const x=s*w/2;rod(q%2?S.steel:S.white,[x,yz(a),a],[x,yz(b),b],.032,8);rod(q%2?S.steel:S.white,[x,yz(a)+h,a],[x,yz(b)+h,b],.026,8);const n=15;for(let i=0;i<n;i++){const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n,m=(u+v)/2;rod(S.steel,[x,yz(u),u],[x,yz(m)+h,m],.012,5);rod(S.steel,[x,yz(m)+h,m],[x,yz(v),v],.012,5);}}
      if(q>1)for(let i=0;i<23;i++){const z=a+(b-a)*(i+.5)/23;rod(S.steel,[-w/2,yz(z)+.02,z],[w/2,yz(z)+.02,z],.014,6);}}
    { // basket, folded back over the cab
      const Y=2.88,z=3.62,w=1.86,h=.68,d=.72;box(S.grey,w,.05,d,0,Y,z);for(const s of [-1,1])for(const q of [-d/2,d/2])rod(S.chrome,[s*w/2,Y,z+q],[s*w/2,Y+h+.06,z+q],.02);for(const q of [-d/2,d/2])rod(S.chrome,[-w/2,Y+h+.06,z+q],[w/2,Y+h+.06,z+q],.02);for(const s of [-1,1])rod(S.chrome,[s*w/2,Y+h+.06,z-d/2],[s*w/2,Y+h+.06,z+d/2],.02);
      box(S.white,w,.44,.03,0,Y+.22,z+d/2);box(S.steel,w,.2,.03,0,Y+.02,z+d/2);decal('basket',w-.04,.42,0,Y+.44,z+d/2+.02);decal('mesh',w-.04,.19,0,Y+.12,z+d/2+.018);for(const s of [-1,1]){box(S.white,.03,.6,d,s*w/2,Y+.04,z);decal('chev',d-.06,.2,s*(w/2+.02),Y+.45,z,s*pi/2);P(S.lens,new THREE.SphereGeometry(.07,12,8).translate(s*(w/2-.12),Y+h+.02,z+d/2+.05));}
      box(S.grey,.5,.12,.6,0,Y-.12,z-.1);
    }
  }
  beacon(-.92,yt+.12,zr-.28);beacon(.92,yt+.12,zr-.28);box(S.white,.9,.05,.18,0,yt+.12,zr-.2);if(!ladder)decal('gelb',.8,.1,0,yt+.02,zr+.005,0,-.35);
}
