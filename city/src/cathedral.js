// --- Kaunas Cathedral Basilica of Sts Peter and Paul: Gothic brick basilica, tall nave roof, lean-to aisles, south-west tower ---
const KC = { x: 183.5, z: -3.2, a: -0.362 };
const KCOS = Math.cos(KC.a), KSIN = Math.sin(KC.a);
const kWorld = (u, w) => [KC.x + u * KCOS + w * KSIN, KC.z - u * KSIN + w * KCOS];
const kLocal = (x, z) => { const dx = x - KC.x, dz = z - KC.z; return [dx * KCOS - dz * KSIN, dx * KSIN + dz * KCOS]; };
const KFOOT = [[-37.3, 17.1], [-35.5, -17.1], [36.2, -17.1], [39.4, -14.0], [39.4, -8.0], [43.7, -3.7], [43.8, 3.5], [39.4, 7.6], [39.5, 14.0], [36.3, 17.1]];
const inCathedral = (x, z) => { const [u, w] = kLocal(x, z); return u > -40 && u < 46 && Math.abs(w) < 19.5; };
let kcGroup = null;
function placeCathedral() { if (KC.x >= G.x0 && KC.x < G.x1 && KC.z >= G.z0 && KC.z < G.z1) { if (!kcGroup) kcGroup = buildCathedral(); TGT.add(kcGroup); } }

function cathedralBlocked(x,z,r){
  const [u,v]=kLocal(x,z);
  return u>=-36-r && ((u<39.4+r && Math.abs(v)<17.1+r) ||
    (u<43.8+r && Math.abs(v)<47.5-u+r*1.42));
}
function visitCathedral(air){
  if(flying!==air) toggleFly();
  const [u,v]=air?[-67,68]:[-53,19];
  travel(...kWorld(u,v));
  player.feet=air?H(KC.x,KC.z)+51:groundAt(player.x,player.z);
  player.ground=!air;
  player.yaw=KC.a+Math.atan2(u+(air?0:31),v-(air?0:5));
  player.pitch=air?-.34:.51;
}

// Lime joints, alternating headers and worn faces. All three maps share the same bond.
function cathedralBrick(){
  return setTex(paintSet(6.4,4.8,200,(g,F)=>{
    const rand=rng(1413), colors=['#994f39','#ae6446','#884736','#aa5c42','#b37256','#995840','#9b513c','#b9795c'];
    g.fillStyle=F(['#baa18a',80,240]);g.fillRect(0,0,6.4,4.8);
    for(let j=0;j<48;j++){
      for(let i=0;i<40;){
        const n=i===39||rand()<.3?1:2,x=i*.16-(j%2)*.08,y=j*.1;
        const col=F([colors[Math.floor(rand()*colors.length)],145+Math.floor(rand()*22),184+Math.floor(rand()*55)]);
        const gap=.005+rand()*.004;
        for(const u of i===0?[x,x+6.4]:[x]){
          g.fillStyle=col;
          g.beginPath();g.roundRect(u+gap,y+gap,n*.16-.013,.087,.009);g.fill();
          g.globalAlpha=.22;
          for(let k=0;k<14;k++){
            g.fillStyle=F([k%2?'#e6b492':'#4c241e',k%2?175:110,225]);
            g.fillRect(u+rand()*(n*.16-.03),y+rand()*.09,.008+rand()*.029,.004+rand()*.009);
          }
          g.globalAlpha=1;
        }
        i+=n;
      }
    }
  },1.65));
}
function buildCathedral(){
  const grp=new THREE.Group(),bins=new Map(),pi=Math.PI;
  const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.84,...opts});
  const masonry=cathedralBrick(), tiles=setTex(castleTex().tiles);
  const surface=(t,color)=>mat(color,{map:t.map,normalMap:t.normal,roughnessMap:t.rough,side:THREE.DoubleSide});
  const brick=surface(masonry,0xffffff),roof=surface(tiles,0xffc7b6);
  const lime=mat(0xf6efde),stone=mat(0xb9a892),archRed=mat(0x863e2c),clay=mat(0xa4422e);
  const iron=mat(0x353639,{metalness:.48,roughness:.44}),black=mat(0x19171a);
  const copper=mat(0xb14e3e,{metalness:.32,roughness:.54,side:THREE.DoubleSide});
  const gold=mat(0xdbaa54,{metalness:.58,roughness:.35}),oak=mat(0x603825),panel=mat(0x3c251e);
  const glass=glassInterior(mat(0x263542,{roughness:.23,metalness:.28,emissive:0x68401d}),{hall:true,d:16});
  facadeMats.push(glass);
  function add(m,g){
    if(m===brick){
      const {position:p,normal:n,uv}=g.attributes;
      for(let i=0;i<p.count;i++){
        uv.setXY(i,(Math.abs(n.getX(i))>.65?p.getZ(i):p.getX(i))/6.4,
          (Math.abs(n.getY(i))>.65?p.getZ(i):p.getY(i))/4.8);
      }
    }
    if(!bins.has(m))bins.set(m,[]);
    bins.get(m).push(g.index?g.toNonIndexed():g);
  }
  // Facade frames use X across, Y up, Z out from the wall.
  const face=(x,z,a=0)=>g=>g.rotateY(a).translate(x,0,z);
  const world=face(0,0),west=face(-36,0,-pi/2);
  const box=(f,m,x,y,d,w,h,b,a=0)=>add(m,f(new THREE.BoxGeometry(w,h,b).rotateZ(a).translate(x,y,d)));
  function polygon(f,m,points,d,b){
    const sh=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));
    add(m,f(new THREE.ExtrudeGeometry(sh,{depth:b,bevelEnabled:false}).translate(0,0,d)));
  }
  function rod(f,m,a,b,r){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),dir=B.clone().sub(A),mid=A.lerp(B,.5);
    add(m,f(new THREE.CylinderGeometry(r,r,dir.length(),6)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize())).translate(mid.x,mid.y,mid.z)));
  }
  function arch(f,m,x,y,d,w,h,b,t=0,kind='lancet'){
    const path=k=>winOutline(kind,x,y+k,w-2*k,h-2*k);
    const sh=new THREE.Shape(path(0).getPoints(12));
    if(t)sh.holes.push(path(t));
    add(m,f(new THREE.ExtrudeGeometry(sh,{depth:b,bevelEnabled:false,curveSegments:12}).translate(0,0,d)));
  }
  function lancet(f,x,y,w,h,trim=archRed,lights=2){
    const large=w>3.5,t=large?.48:.17,bar=trim===lime?lime:stone;
    arch(f,glass,x,y,.012,w,h,.03);
    arch(f,black,x,y-.09,.02,w+.18,h+.18,.11,.105);
    arch(f,trim,x,y-.09-t,.005,w+.18+2*t,h+.18+2*t,large?.48:.23,t);
    arch(f,trim===lime?stone:clay,x,y-.14-t,.01,w+.28+2*t,h+.28+2*t,large?.52:.27,.055);
    box(f,trim===lime?copper:stone,x,y-.09,.19,w+.39,.13,large?1.05:.45);
    const pitch=w/lights;
    for(let j=0;j<lights;j++){
      const u=x-w/2+(j+.5)*pitch;
      const len=h-(lights===1?0:large?[1.85,.68,.68,1.85][j]:.55);
      arch(f,bar,u,y,.055,pitch,len,.085,large?.067:.041);
      box(f,iron,u,y+len*.48,.062,.032,len*.93,.04);
    }
    for(let a=.52;a<h-.3;a+=.53){
      const k=Math.max(0,1-(h-a)/(.85*w));
      box(f,iron,x,y+a,.057,w*(1-k*k),.032,.04);
    }
  }
  function door(f,x,w,h){
    const spring=h-w/2;
    arch(f,black,x,0,.01,w,h,.07,0,'arch');
    for(let j=1;j<=3;j++)arch(f,j===3?archRed:panel,x,-.13*j,.025,w+.26*j,h+.26*j,.12+j*.074,.135,'arch');
    for(const s of [-1,1]){
      const u=x+s*w/4;
      box(f,oak,u,spring/2,.095,w/2-.025,spring,.06);
      for(let i=0;i<3;i++)for(const k of [-1,1]){
        const v=u+k*w*.108,y=(i+.5)*spring/3;
        box(f,panel,v,y,.14,w*.193,spring*.265,.045);
        box(f,oak,v,y,.165,w*.163,spring*.232,.04);
      }
      for(const y of [.42,spring-.43])box(f,iron,x+s*w*.35,y,.195,w*.29,.09,.04);
      add(gold,f(new THREE.TorusGeometry(.102,.024,6,16).translate(x+s*.18,1.4,.225)));
    }
    for(let i=1;i<12;i++){
      const a=i*pi/12;
      rod(f,stone,[x,spring,.128],[x+w*.49*Math.cos(a),spring+w*.49*Math.sin(a),.11],.024);
    }
    box(f,stone,x,spring,.13,w,.11,.16);
    box(f,stone,x,h+.19,.28,.37,.65,.38);
  }
  function cross(x,y,z){
    rod(world,iron,[x,y,z],[x,y+1.62,z],.05);
    for(let i=0;i<8;i++){
      const a=i*pi/4,l=i%2?.33:.58;
      rod(world,iron,[x,y+1,z],[x+.66*l*Math.cos(a),y+1+l*Math.sin(a),z+.75*l*Math.cos(a)],.031);
    }
    add(gold,new THREE.SphereGeometry(.19,12,8).translate(x,y+.12,z));
  }

  // Nave, lean-to aisles and polygonal east choir.
  polygon(west,brick,[[-17.1,-2],[17.1,-2],[17.1,11.4],[7.65,17.15],[7.65,25.5],[-7.65,25.5],[-7.65,17.15],[-17.1,11.4]],-75.4,75.4);
  box(world,archRed,1.7,.45,0,75.56,.36,34.36);
  box(world,stone,1.7,.14,0,75.65,.3,34.46);
  add(roof,hipRoofGeo(75.4,15.3,6.45,.29,true).rotateY(pi/2).translate(1.7,25.5,0));
  rod(world,clay,[-36.36,31.95,0],[39.7,31.95,0],.18);
  const aps=[[39.4,-7.65],[43.8,-3.6],[43.8,3.6],[39.4,7.65]];
  for(let i=0;i<3;i++){
    const [x,z]=aps[i],[X,Z]=aps[i+1],len=Math.hypot(X-x,Z-z);
    const f=face((x+X)/2,(z+Z)/2,Math.atan2(Z-z,x-X));
    box(f,brick,0,11.75,-.55,len+1.05,27.5,1.1);
    lancet(f,0,4.7,2.95,19.5);
    box(f,lime,0,25.16,0,len+.33,.49,.33);
    box(f,brick,len/2,11.85,.21,.76,24,1.1);
    const tri=new THREE.BufferGeometry();
    tri.setAttribute('position',new THREE.Float32BufferAttribute([x,25.5,z,X,25.5,Z,39.4,31.95,0],3));
    tri.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,len/2,0,len/4,4],2));
    tri.computeVertexNormals();add(roof,tri);
    rod(world,clay,[x,25.5,z],[39.4,31.95,0],.122);
  }
  // White west gable, recessed four-light window and the main oak portal.
  polygon(west,lime,[[-7.78,25.45],[7.78,25.45],[0,31.91]],-.42,.56);
  box(west,lime,0,25.38,.13,15.95,.36,.53);
  box(west,stone,0,25.74,.19,15.65,.12,.43);
  for(const s of [-1,1]){
    rod(west,iron,[s*7.99,25.5,.28],[0,32,.28],.114);
    rod(west,stone,[s*7.13,25.76,.22],[0,31.51,.22],.083);
    arch(west,panel,s*.49,27.1,.145,.83,1.64,.08,0,'arch');
    for(let i=0;i<7;i++)box(west,iron,s*.49,27.22+i*.177,.24,.8,.08,.08);
    for(const z of [11.1,12.4,14.7])arch(west,panel,s*z,7.65,.008,.35,z>14?.7:1.26,.04,0,'arch');
    for(let i=0;i<6;i++)box(west,panel,s*(8.4+i*1.35),15.4-.85*i,.02,.22,.28,.05);
  }
  box(west,lime,0,32,-.4,1.04,1.22,1.1);
  box(west,copper,0,32.66,-.4,1.21,.14,1.22);
  cross(-35.6,32.7,0);
  lancet(west,0,10.48,4.1,13.99,lime,4);
  const portalHeight=6.05;
  box(west,lime,0,portalHeight-.23,.007,4.96,1.64,.009);
  box(west,stone,0,portalHeight+.67,.13,5.14,.18,.44);
  box(west,iron,0,portalHeight+.8,.18,5.34,.08,.53);
  door(west,0,3.96,portalHeight);
  // Hooded roof vents with a dark triangular mouth.
  function vent(f,x,y,z,slope){
    polygon(f,black,[[x-.54,y],[x+.54,y],[x,y+.86]],z-.12,.13);
    for(const s of [-1,1]){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute([x+s*.62,y-.06,z+.04,x,y+.92,z+.04,x,y+.91,z-.91/slope],3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1],2));
      g.computeVertexNormals();add(iron,g);
    }
  }
  iron.side=THREE.DoubleSide;
  // Single tiled fall from the nave to the outer aisle gutter.
  function leanTo(f,start,end,high,low){
    const length=end-start,run=17.43-7.65,rise=high-low;
    const span=Math.hypot(run,rise);
    const plane=new THREE.PlaneGeometry(length,span)
      .rotateX(-Math.atan2(run,rise)).translate((start+end)/2,(high+low)/2,7.65+run/2);
    const uv=plane.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,length/2*uv.getX(i),span/2*uv.getY(i));
    add(roof,f(plane));
  }
  const chapelLift=2, chimneyX=28.15, chapelHigh=19.05+chapelLift;
  for(const s of [-1,1]){
    const f=face(0,0,s===1?0:pi),side=face(0,s*17.1,s===1?0:pi),upper=face(0,s*7.65,s===1?0:pi);
    const slope=5.75/9.45;
    if(s>0)leanTo(f,-36.3,39.7,17.29,11.34);
    else leanTo(f,-17.65,36.3,17.29,11.34);
    for(const [z,y] of [[17.1,11.27],[7.65,25.46]]){
      const end=s<0&&z>10?17.65:39.4,center=(end-36)/2;
      box(f,s===1?lime:stone,center*s,y-.38,z,end+36.14,.56,.27);
      box(f,lime,center*s,y-.1,z,end+36.26,.14,.53);
      rod(f,iron,[-36*s,y,z+.32],[(end+.15)*s,y,z+.32],.111);
      for(const x of [-35.61,-12,17.6,38.94]){
        if(x>end)continue;
        const bottom=z<10?17:0;
        rod(f,iron,[s*x,bottom,z+.17],[s*x,y,z+.17],.086);
      }
    }
    for(const x of [-17,-7,3,13,20.25,25.5,30.75,36]){
      // Short clerestory lights clear the raised north roof.
      if(s<0 && x>17.65) lancet(upper,x*s,chapelHigh+.54,1.18,1.96,archRed,1);
      else lancet(upper,x*s,17.84,x<16?2.75:2.13,6.34);
      if(x<16)for(const d of [-.97,.97])lancet(side,x*s+d,4.1,1.5,6.17,archRed,1);
      else if(s<0)lancet(side,x*s,1.52,2.38,9.12+chapelLift,archRed,3);
      else lancet(side,x*s,3.34,1.87,6.83);
    }
    for(const x of [-22,-12,-2,8,17.65,22.9,28.15,33.4,38.65]){
      box(upper,brick,x*s,19.95,.54,.88,6.94,1.19);
      if(s>0&&x<18)box(upper,lime,x*s,20.12,1.15,.91,6.74,.09);
      add(copper,f(new THREE.BoxGeometry(1.11,.14,1.72).rotateX(.56).translate(x*s,23.82,8.24)));
      if(x>17||s<0){
        const lift=s<0&&x>17?chapelLift:0;
        box(side,brick,x*s,5+lift/2,.31,.83,10.36+lift,.74);
        box(side,stone,x*s,2.94,.39,1.01,.22,.84);
        if(lift){
          for(let j=0;j<5;j++)box(side,brick,x*s,11.36+j*.105,.4,.86+j*.069,.11,.84+j*.058);
        }
        add(copper,side(new THREE.BoxGeometry(lift?1.26:1.02,.16,lift?1.32:1.1).rotateX(lift?.19:.45).translate(x*s,10.34+lift,.38)));
      }
    }
    for(const x of [-30,-20,-10,0,10,20,30])vent(f,s*x,26.67,6.53,.81);
    for(const x of [-16,0,14])vent(f,s*x,12.52,15.49,slope);
    for(let x=-35;x<40;x+=2.45)box(f,iron,s*x,26.02,7.55,.043,.6,.043);
    for(const h of [25.99,26.28])box(f,iron,s*1.7,h,7.55,75,.033,.033);
    if(s<0){
      lancet(upper,29,17.9,2.62,6.23);
      lancet(side,29,3.4,2.13,6.83);
    }
  }
  // Raised north chapel: continuous slope, brick end cheek and stepped eaves.
  {
    const north=face(0,0,pi),end=face(39.4,0,pi/2);
    const high=chapelHigh, low=12.38+chapelLift;
    const wallTop=low+(high-low)*.33/9.78-.08;
    polygon(end,brick,[[7.65,17.13],[17.1,11.38],[17.1,wallTop],[7.65,high-.08]],-21.75,21.75);
    leanTo(north,-39.68,-17.65,high,low);
    box(world,archRed,28.525,low-.46,-17.18,21.85,.16,.34);
    box(world,brick,28.525,low-.24,-17.21,21.85,.28,.39);
    for(const [a,b] of [[17.65,chimneyX-.54],[chimneyX+.54,39.68]]){
      rod(world,iron,[a,low-.04,-17.43],[b,low-.04,-17.43],.105);
      rod(world,iron,[a,low+.66,-17.16],[b,low+.66,-17.16],.033);
      const count=Math.ceil((b-a)/1.45);
      for(let j=0;j<=count;j++)box(world,iron,a+(b-a)*j/count,low+.4,-17.16,.045,.58,.045);
    }
    for(const x of [17.65,39.45]){
      rod(world,archRed,[x,high+.07,-7.65],[x,low+.07,-17.43],.147);
      box(world,brick,x,low+.48,-17.06,.68,1.24,.63);
      box(world,copper,x,low+1.14,-17.06,.78,.1,.76);
    }
    lancet(end,12.42,1.58,1.98,9.25+chapelLift,lime,1);

    // Brick flue rises from the central buttress, with open vents under a slab cap.
    const stack=face(chimneyX,-17.12,pi);
    box(stack,brick,0,low+1.24,0,1.08,6.96,1.14);
    for(const y of [low-.82,low+4.57,low+4.72])
      box(stack,brick,0,y,0,1.18,.14,1.24);
    box(stack,black,0,low+4.8,0,.98,.04,1.04);
    for(const i of [-1,1])for(const j of [-1,1])
      box(stack,brick,i*.42,low+5.06,j*.45,.31,.57,.31);
    box(stack,brick,0,low+5.42,0,1.25,.18,1.31);
    box(stack,iron,0,low+5.55,0,1.4,.09,1.46);
    for(const x of [18.43,32.62]){
      rod(world,iron,[x,.28,-17.28],[x,low-.18,-17.28],.085);
      box(world,iron,x,low-.23,-17.34,.31,.39,.33);
    }
  }
  // Only the south chapel has a cross gable.
  {
    const x=31.97,z=12.38,w=12.65,y=11.4,h=7.44;
    add(roof,hipRoofGeo(9.45,w,h,.28,true).translate(x,y,z));
    const f=face(x,17.1);
    polygon(f,brick,[[-w/2,y-.15],[w/2,y-.15],[0,y+h]],-9.44,9.44);
    for(const s of [-1,1])rod(f,iron,[s*(w/2+.28),y,.27],[0,y+h,.27],.102);
    lancet(f,0,y+.54,1.3,3.27);
  }

  // Chamfered south-west campanile.
  const tx=-27.15,tz=12.375,r=4.725;
  function drum(m,y,h,R){
    const c=R-.56;
    polygon(g=>g.rotateX(-pi/2).translate(tx,0,tz),m,
      [[-c,R],[c,R],[R,c],[R,-c],[c,-R],[-c,-R],[-R,-c],[-R,c]],y,h);
  }
  drum(brick,11.38,23.71,r);
  for(const y of [18.47,25.79]){
    drum(archRed,y-.17,.17,r+.09);
    drum(iron,y,.09,r+.17);
  }
  drum(lime,35,1.15,r+.09);
  drum(stone,34.9,.16,r+.17);
  drum(lime,36.03,.22,r+.26);
  drum(iron,36.25,.1,r+.33);
  for(let i=0;i<4;i++){
    const a=i*pi/2,f=face(tx+r*Math.sin(a),tz+r*Math.cos(a),a);
    if(i!==3)lancet(f,0,13.4,1.53,3.54,lime,1);
    if(i!==2)lancet(f,0,20.22,1.61,3.86,lime,1);
    arch(f,black,0,27.56,.017,3.27,5.87,.08,0,'arch');
    arch(f,lime,0,27.33,.01,3.73,6.33,.29,.24,'arch');
    for(let j=0;j<36;j++){
      const y=27.66+j*.16,d=Math.max(0,y-31.79);
      box(f,iron,0,y,.144,2*Math.sqrt(2.64-d*d),.109,.16);
    }
    box(f,stone,0,27.33,.19,3.99,.18,.52);
    polygon(f,lime,[[-1.88,31.89],[-1.88,33.52],[0,34.56],[1.88,33.52],[1.88,31.89],[1.64,31.89],[1.43,32.6],[.86,33.19],[0,33.44],[-.86,33.19],[-1.43,32.6],[-1.64,31.89]],.03,.145);
    box(f,stone,0,33.63,.19,4.07,.15,.46);
    for(const s of [-1,1])rod(f,iron,[s*2.08,33.65,.42],[0,34.72,.42],.078);
    for(const x of [-3.45,-1.15,1.15,3.45]){
      add(black,f(new THREE.CircleGeometry(.15,14).translate(x,35.56,.105)));
      add(stone,f(new THREE.TorusGeometry(.181,.044,6,16).translate(x,35.56,.13)));
    }
    const center=face(tx,tz,a);
    for(let j=-7;j<=7;j++){
      rod(center,archRed,[j*.73,36.37,5.13],[j*.071,41.64,.502],.037);
    }
  }
  add(copper,new THREE.CylinderGeometry(.7,7.23,5.32,4,1,false,pi/4).translate(tx,39,tz));
  add(copper,new THREE.CylinderGeometry(.103,.69,4.72,8).translate(tx,44,tz));
  cross(tx,46.32,tz);
  const south=face(0,17.1);
  door(south,tx,3.39,5.48);
  lancet(south,tx,6.38,2.1,3.95);
  for(let i=0;i<3;i++)arch(south,lime,-34.96+i*1.04,8.52,.04,.99,1.22,.19,.11,'arch');
  for(const [m,parts] of bins){
    lmAdd(grp,mergeGeometries(parts),m,m!==glass);
    parts.forEach(g=>g.dispose());
  }
  grp.position.set(KC.x,lmGround(KC.x,KC.z,KC.a,KFOOT),KC.z);
  grp.rotation.y=KC.a;
  grp.traverse(o=>{if(o.geometry)o.geometry.userData.keep=true;});
  return grp;
}
