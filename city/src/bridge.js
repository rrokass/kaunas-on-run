// --- Vytautas the Great (Aleksotas) bridge: red-orange plate girders on pink concrete piers, grey granite tower posts with reliefs and iron rods, blue-strip lamps ---
const VBR = { a: [88.6, 249.5], b: [83.6, 507.0], road: 6.4, walk: 9.3, bypass: 11.55, towerDepth: 2.85, grade: 27.1, west: 69, east: 98 };
// OSM junction (83,520.5). North kerb offset by half the width of each way.
function vytCurb(x) {
  if (x < 83) return 520.5 + (x - 83) * 2.6 / 16 - 4.8 * Math.hypot(1, 2.6 / 16);
  return 517.1 + Math.min(0, x - 92.6) * 2.1 / 9.6;
}
const vytMouth = (x, z) => vjHull(x, z) || x > VBR.west && x < VBR.east && z > 505 && z < vytCurb(x) + 7;
const vytApproachSkip = l10 => { for (let i = 0; i < l10.length; i += 2) { const x = l10[i] / 10, z = l10[i + 1] / 10; if (x < 72 || x > 100 || z < 500 || z > 525) return false; } return true; };
// H. ir O. Minkovskių g. sits down on the river embankment (~16 m) and the bridge crosses it as an overpass; the elevation data smooths that into one
// long ramp, so the corridor is flattened (s = z - 0.1x runs across the road) and the rise to Veiverių g. becomes a steep slope
// Minkovskių g. runs in a cutting: level at 16 m from the river side up to its south pavement (s = z - 0.1x ≈ 482.5), then a straight
// rock-faced bank rises to the north pavement edge of Veiverių g. (VEIV_S: that edge's s along x), so neither street sits on the slope
const MINK = { h: 22.3, s0: 445, s1: 455, s2: 482.5, x0: -30, x1: 260 };
const VEIV_S = [[-30, 489], [-10, 491.5], [38, 497], [54, 499.3], [67, 502.8], [83, 503.6], [103, 503.6], [125, 499.5], [147, 497.5], [200, 498.2], [233, 498.8], [260, 499]];
function veivS(x) { const T = VEIV_S; if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const t = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * t; } return T[T.length - 1][1]; }
function Hraw(x, z) { const b = Hbase(x, z); if (x < MINK.x0 || x > MINK.x1 || z < 380 || z > 580) return b; const s = z - 0.1 * x, s3 = veivS(x);
  let w = s <= MINK.s0 || s >= s3 ? 0 : s < MINK.s1 ? (s - MINK.s0) / (MINK.s1 - MINK.s0) : s <= MINK.s2 ? 1 : (s3 - s) / (s3 - MINK.s2);
  let wx = clamp(Math.min((x - MINK.x0) / 50, (MINK.x1 - x) / 60), 0, 1); wx = wx * wx * (3 - 2 * wx); const original = b - Math.max(0, b - MINK.h) * w * wx;
  // Restore both carriageways to a common elevation below the span. Rise
  // only behind the south pavement, reaching the landing before the kerbs.
  const blend = clamp(Math.min((48 - Math.abs(x - 83)) / 26, (551 - z) / 19, (s - 445) / 10), 0, 1);
  if (!blend) return original;
  const rise = clamp((s - MINK.s2) / (506.5 - 0.1 * x - MINK.s2), 0, 1);
  const target = MINK.h + (VBR.grade - MINK.h) * rise;
  return original + (target - original) * blend * blend * (3 - 2 * blend);
}
// what one walks and drives on: the drawn deck itself, and beyond it the drawn corners towards Veiverių g. (triangles of VBR.tri)
function vytBridgeFloor(x, z) {
  if (!VBR.floor || x < 55 || x > 112 || z < 245 || z > 525) return -1e9;
  const [UC, R, Wk] = VBR.floor, [u, v] = VBR.coords(x, z); if (u >= 0 && u <= UC && v <= Wk) return VBR.deck(u) + (v < R ? .005 : .18);
  let y = -1e9; if (z > 504) for (const t of VBR.tri) { const X = x - t[0], Z = z - t[2], a = (X * (t[8] - t[2]) - (t[6] - t[0]) * Z) / t[9], b = ((t[3] - t[0]) * Z - X * (t[5] - t[2])) / t[9]; if (a < -1e-3 || b < -1e-3 || a + b > 1.001) continue; y = Math.max(y, t[1] + a * (t[4] - t[1]) + b * (t[7] - t[1])); }
  return y;
}
const inVytBridge = (x, z) => x > 72 && x < 100 && z > 243 && z < 513;
function brCanvasTex(w, h, draw, rx = 1, ry = 1) { const c = cv(w, h), g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t; }
function brNoise(g, w, h, base, n, amp) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const s = Math.random(); g.fillStyle = s < 0.5 ? `rgba(0,0,0,${Math.random() * amp})` : `rgba(255,240,220,${Math.random() * amp * 0.7})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }
function buildVytBridge() {
  const [ax, az] = VBR.a, [bx, bz] = VBR.b, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
  const UE = L + (520.5 - bz) / dz;
  const y0 = mpGrade(ax, az, Hbase(ax, az)) + 0.35, y1 = VBR.grade + 0.16;
  // the deck lies .35 m over the ground; its last 14 m towards the town come down to the street (before: a step of .35 m in the carriageway)
  const Y = u => u >= L ? y1 : y0 + (y1 - y0) * u / L + Math.sin(Math.PI * u / L) - (u < 14 ? (y0 - mpY(0) - MPH.road) * (1 - Math.max(0, u) / 14) ** 2 * (1 + Math.max(0, u) / 7) : 0);
  const W = (u, v) => [ax + dx * u + nx * v, az + dz * u + nz * v];
  const grp = new THREE.Group(), add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; };
  const at = (geo, u, v, y, rot = 0) => { const [x, z] = W(u, v); return geo.rotateY(Math.atan2(-dz, dx) + rot).translate(x, y, z); };
  // materials
  const granT = brCanvasTex(128, 128, (g, w, h) => { brNoise(g, w, h, '#6f5c49', 2600, 0.22); g.strokeStyle = 'rgba(40,30,22,0.35)'; g.lineWidth = 1; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  const gran = new THREE.MeshStandardMaterial({ map: granT, roughness: 0.82 });
  const pierM = new THREE.MeshStandardMaterial({ map: brCanvasTex(128, 128, (g, w, h) => brNoise(g, w, h, '#a2705f', 2200, 0.18)), roughness: 0.9 });
  const girT = brCanvasTex(256,128,(g,w,h)=>brNoise(g,w,h,'#dc592a',8200,.14));
  const girM = new THREE.MeshStandardMaterial({ map: girT, roughness: 0.55, metalness: 0.25 });
  const corM = new THREE.MeshStandardMaterial({ color: 0x7f776e, roughness: 0.8 }), railM = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.55, metalness: 0.5 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: 0.9 }), ironM = new THREE.MeshStandardMaterial({ color: 0x252525, roughness: 0.5, metalness: 0.7 });
  const poleM = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.5, metalness: 0.6 }), blueM = new THREE.MeshStandardMaterial({ color: 0x1d3268, emissive: 0x3d6dff, emissiveIntensity: 0.05, roughness: 0.35 }); (window.__glow = window.__glow || []).push(blueM);
  // ribbon along the bridge between two cross offsets (v0, y0off) -> (v1, y1off)
  const ST = 2, NS = Math.ceil(L / ST);
  const ribbon = (v0, o0, v1, o1, uScale = 2, vSpan = 1, ua = 0, ub = L) => { const pos = [], uv = [], idx = [], ns = Math.max(1, Math.ceil((ub - ua) / ST)); for (let i = 0; i <= ns; i++) { const u = Math.min(ub, ua + i * (ub - ua) / ns), y = Y(u), p0 = W(u, v0), p1 = W(u, v1); pos.push(p0[0], y + o0, p0[1], p1[0], y + o1, p1[1]); uv.push(u / uScale, 0, u / uScale, vSpan); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const two = (f) => { f(1); f(-1); };
  const depthScale=VBR.towerDepth/1.56, towerAxis=VBR.road+VBR.towerDepth/2, outerRail=VBR.bypass, lip=outerRail+.14;
  const piers=[43,92,139,188],spacing=L/Math.ceil(L/2),stair=105*spacing;
  const bays=VBR.bays=piers.slice(1,3).map(u=>({u,a:Math.floor((u-4.1)/spacing)*spacing,b:Math.ceil((u+4.1)/spacing)*spacing}));
  const R = VBR.road, Wk = VBR.walk, GD = 2.7;
  // roadway in the city's own asphalt, with the same lane markings as other main streets: dashed centre line, solid edge lines
  const roadM = new THREE.MeshStandardMaterial({ map: T.asphalt.map, roughnessMap: T.asphalt.rough, normalMap: T.asphalt.normal, roughness: 1, metalness: 0 });
  const tileM = new THREE.MeshStandardMaterial({ map: T.tiles.map, roughnessMap: T.tiles.rough, normalMap: T.tiles.normal, roughness: 1, metalness: 0 });
  const markM = new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  add(ribbon(-R, 0, R, 0, T.asphalt.scale, 2 * R / T.asphalt.scale), roadM, false);
  const mk=[],LD=(R-.45)/3;
  for(let u=1;u+3<L;u+=6)mk.push(ribbon(-LD-.07,.014,-LD+.07,.014,4,1,u,u+3));
  for(const v of [-R+.32,LD-.12,LD+.12,R-.32])mk.push(ribbon(v-.064,.014,v+.064,.014,4,1));
  add(mergeGeometries(mk), markM, false); buildVytJunction(add, corM, markM);
  girM.side = THREE.DoubleSide; corM.side = THREE.DoubleSide; darkM.side = THREE.DoubleSide;
  const bayConcrete=new THREE.MeshStandardMaterial({map:brCanvasTex(512,512,(g,w,h)=>{
    brNoise(g,w,h,'#afa89c',76000,.14);
    const rand=rng(876);
    for(let i=0;i<140;i++){
      g.fillStyle='rgba(81,70,58,.045)';g.beginPath();
      g.ellipse(rand()*w,rand()*h,rand()*34,rand()*20,rand()*3,0,Math.PI*2);g.fill();
    }
    g.fillStyle='#726c61';g.fillRect(0,0,1.6,h);
  }),roughness:.96});
  two(s => {
    for(const [a,b] of [[0,bays[0].a],[bays[0].b,bays[1].a],[bays[1].b,L]])
      add(ribbon(Math.min(s*R,s*Wk),.18,Math.max(s*R,s*Wk),.18,T.tiles.scale,(Wk-R)/T.tiles.scale,a,b),tileM,false);
    add(ribbon(s * R, 0, s * R, 0.18, 4, 0.05), corM, false); // sidewalk + kerb
    for(const [a,b] of [[0,bays[0].a],[bays[0].b,bays[1].a],[bays[1].b,L]]){
      add(ribbon(s*(Wk+.25),.3,s*(Wk+.25),-.45,4,1,a,b),corM);
      add(ribbon(s*Wk,.3,s*(Wk+.25),.3,4,.1,a,b),corM,false);
    }
    add(ribbon(s * (Wk - 0.05), -0.45, s * (Wk - 0.05), -GD, 6, 1), girM); // orange plate girder fascia
    add(ribbon(s * 5.8, -0.45, s * 5.8, -GD + 0.2, 6, 1), girM); }); // inner girder
  add(ribbon(Wk+.24,-.44,-Wk-.24,-.44,4,1),darkM);
  const batch=castleParts(grp);
  // Rails, tower blocks, bolts and treads reuse one unit cube and per-material transforms.
  const boxes=new Map();
  function box(m,u,v,y,l,w,h){
    if(!boxes.has(m))boxes.set(m,[]);
    const [x,z]=W(u,v);
    boxes.get(m).push(new THREE.Matrix4().makeRotationY(Math.atan2(-dz,dx))
      .scale(new THREE.Vector3(l,h,w)).setPosition(x,y,z));
  }
  const beam=(m,a,b,w,h=w)=>{
    const point=([u,v,y])=>{const [x,z]=W(u,v);return new THREE.Vector3(x,y,z);};
    const p=point(a),q=point(b),mid=p.clone().lerp(q,.5);
    const g=new THREE.BoxGeometry(w,h,p.distanceTo(q));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),q.sub(p).normalize()));
    batch(m,g.translate(mid.x,mid.y,mid.z));
  };
  const strip=(m,a,b,v,y,w,h)=>{
    const ya=Y(a),yb=Y(b);
    batch(m,at(new THREE.BoxGeometry(Math.hypot(b-a,yb-ya),h,w).rotateZ(Math.atan2(yb-ya,b-a)),(a+b)/2,v,(ya+yb)/2+y));
  };
  const steel=new THREE.MeshStandardMaterial({color:0x9a381d,metalness:.39,roughness:.48});
  const bronze=new THREE.MeshStandardMaterial({color:0x76513a,metalness:.48,roughness:.54});
  const lens=new THREE.MeshStandardMaterial({color:0xfff3d9,emissive:0xffd69a,emissiveIntensity:.1});
  window.__glow.push(lens);
  // Light pools follow the camber on the asphalt and the raised pavement separately.
  const pool=VBR.pool=new THREE.MeshBasicMaterial({
    map:brCanvasTex(128,128,(g,w,h)=>{
      const light=g.createRadialGradient(64,64,0,64,64,64);
      light.addColorStop(0,'#ffdea4');light.addColorStop(.52,'#816445');light.addColorStop(1,'#000000');
      g.fillStyle=light;g.fillRect(0,0,w,h);
    }),transparent:true,opacity:0,depthWrite:false,...ADDLIGHT
  });

  VBR.coords=(x,z)=>[(x-ax)*dx+(z-az)*dz,Math.abs((x-ax)*nx+(z-az)*nz)];
  VBR.deck=Y; VBR.point=W;
  grp.userData.flagSite={x:86,z:379};
  // Edge flanges, stiffeners, rivets and transverse beams follow the deck camber.
  for(let u=0;u<L;u+=2.5){
    const y=Y(u),end=Math.min(u+2.5,L);
    two(s=>{
      const v=s*(Wk-.05);
      for(const h of [-.51,-GD+.07])strip(steel,u,end,v,h,.48,.14);
      strip(steel,u,end,s*5.8,-GD+.25,.32,.11);
      box(girM,u,v+s*.1,y-1.6,.105,.25,2.1);
      for(const h of [-.74,-2.46])batch(steel,at(new THREE.CylinderGeometry(.047,.047,.045,6).rotateX(Math.PI/2),u,v+s*.235,y+h));
    });
    if(u%5===0){
      box(steel,u,0,y-1.28,.22,18.42,1.56);
      box(girM,u,0,y-2.09,.46,18.43,.1);
      if(u+5<L)two(s=>beam(steel,[u,0,y-2.18],[u+5,s*5.8,Y(u+5)-2.18],.16));
    }
  }
  two(s=>{
    // Repeating panels with square posts, footplates, handrails and crash barriers.
    for(let i=0,n=Math.ceil(L/2);i<n;i++){
      const a=i*L/n,b=(i+1)*L/n,u=(a+b)/2;
      for(const outer of [true,false]){
        if(outer&&s===1&&Math.abs(u-stair)<1.9)continue;
        if(outer&&bays.some(q=>u>q.a&&u<q.b))continue;
        // Clip the traffic barrier to the stone ends, including partial panels.
        if(!outer){
          const q=bays.find(q=>a<q.u+2.48&&b>q.u-2.48);
          if(q){
            const left=a<q.u-2.48,lo=left?a:q.u+2.48,hi=left?q.u-2.48:b;
            if(hi>lo){
              const side=s*(R+.15);
              for(const h of [.67,1.09])strip(railM,lo,hi,side,h,.16,.135);
              for(const x of left?[lo,hi-.09]:[lo+.09]){
                box(railM,x,side,Y(x)+.7,.118,.135,1.04);
                box(ironM,x,side,Y(x)+.23,.22,.21,.1);
              }
            }
            continue;
          }
        }
        const v=s*(outer?Wk+.05:R+.15),y=Y(a)+(outer?.3:.18);
        box(railM,a,v,y+.52,.118,.135,1.04);
        box(ironM,a,v,y+.05,.22,.21,.1);
        for(const h of outer?[.45,.69,.94,1.19,1.39]:[.67,1.09])
          strip(railM,a,b,v,h,outer?.105:.16,outer?.076:.135);
        if(outer&&i%2===0)strip(poleM,a+.18,b-.18,v,.93,.068,.8);
      }
    }
    for(let u=9;u<L-6;u+=16){
      if(piers.slice(1,3).some(q=>Math.abs(q-u)<4))continue;
      const v=s*(R+.15),y=Y(u)+.18;
      for(const [a,b,h] of [[-R,R,.03],[s*R,s*Wk,.205]]){
        const g=ribbon(Math.min(a,b),h,Math.max(a,b),h,1,1,u-8,u+8);
        const uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++){
          const side=i%2?Math.max(a,b):Math.min(a,b);
          uv.setXY(i,(uv.getX(i)-u)/16+.5,clamp(.5+(side-s*5.25)/16,.001,.999));
        }
        batch(pool,g);
      }
      box(poleM,u,v,y+4.4,.28,.28,8.8);
      box(railM,u,v,y+.52,.36,.36,1.04);
      for(let j=0;j<4;j++)for(const d of [-1,1]){
        box(blueM,u+d*.143,v,y+3.1+j*1.52,.012,.16,1.37);
        box(blueM,u,v+d*.143,y+3.1+j*1.52,.16,.012,1.37);
      }
      box(poleM,u,v,y+8.8,1.34,.99,.14);
      box(poleM,u,v,y+8.67,1.12,.8,.14);
      two(d=>box(lens,u+d*.345,v,y+8.59,.37,.69,.035));
    }
  });
  // Dressed granite and cast metal on the four former drawbridge pylons.
  const stoneMap=brCanvasTex(256,128,(g,w,h)=>brNoise(g,w,h,'#bab8b1',18500,.16));
  const stone=[0xbfb5ac,0xc7bdb1,0xbfb7af,0xc7bcae,0x9b938a].map(color=>
    new THREE.MeshStandardMaterial({color,map:stoneMap,roughness:.89}));
  const casting=new THREE.MeshStandardMaterial({color:0x514f4b,roughness:.65,metalness:.28});
  const edgeMetal=new THREE.MeshStandardMaterial({color:0x958f83,roughness:.54,metalness:.29});
  const recess=new THREE.MeshStandardMaterial({color:0x191b1d,roughness:.92});
  const graniteRand=rng(784);
  function pylon(u,v,y,s){
    const block=(m,x,z,h,l,w,t)=>box(m,u+x,v+z*depthScale,y+h,l,w*depthScale,t);
    block(corM,0,0,-.085,4.96,1.56,.43);
    // The slot continues through the plinth to the pavement.
    block(stone[4],0,s*.08,.59,4.04,1.4,.98);
    for(const d of [-1,1])for(const side of [-1,1])
      block(stone[4],d*2.25,side*.475,.59,.46,.51,.98);
    for(const d of [-1,1])block(stone[4],d*1.585,-s*.7,.59,1.79,.16,.98);
    // Stagger the vertical joints. The dark core is visible in the mortar gaps.
    block(casting,0,0,4.1,4.02,1.376,6.08);
    for(const d of [-1,1]){
      block(casting,d*2.20,0,6.89,.38,1.376,.50);
      for(const side of [-1,1])block(casting,d*2.20,side*.461,3.86,.38,.45,5.56);
    }
    for(let j=0;j<12;j++){
      const h=1.08+(j+.5)*.505;
      for(let x=-2.4;x<2.39;){
        const w=Math.min(2.4-x,j%2&&x===-2.4?.6:1.2);
        for(const d of [-1,1])block(stone[Math.floor(graniteRand()*4)],x+w/2,d*.68,h,w-.01,.04,.493);
        x+=w;
      }
      for(const d of [-1,1]){
        if(j===11){
          block(stone[j%4],d*2.38,0,h,.04,1.32,.493);
          block(stone[4],d*2.20,0,h-.245,.4,.46,.04);
          continue;
        }
        block(stone[4],d*2.022,0,h,.028,.47,.493);
        for(const side of [-1,1]){
          block(stone[j%4],d*2.38,side*.44,h,.04,.44,.493);
          block(stone[4],d*2.198,side*.229,h,.324,.018,.493);
        }
      }
    }
    for(const [h,l,w,t,m] of [
      [7.17,4.84,1.44,.07,stone[1]],[7.24,4.9,1.5,.07,stone[4]],
      [7.32,4.96,1.56,.09,stone[2]],[7.41,4.83,1.43,.09,ironM],
      [8.14,4.8,1.4,1.38,recess],[8.87,4.93,1.53,.1,ironM],
      [8.97,5.05,1.65,.11,casting],[9.09,5.29,1.89,.15,stone[4]],
      [9.205,5.37,1.97,.085,stone[2]],[9.27,5.4,2,.055,ironM],
      [9.6,4.8,1.4,.62,stone[0]],[9.94,4.94,1.54,.09,casting],
      [10.02,5.02,1.62,.08,ironM]
    ])block(m,0,0,h,l,w,t);
    // Recessed squares with a stepped perimeter and raised Columns of Gediminas.
    function panel(end,d,c){
      const relief=(m,x,h,z,w,t,depth)=>{
        const a=c+x,b=d*((end?2.4:.7)+z);
        block(m,end?b:a,end?a:b,8.14+h,end?depth:w,end?w:depth,t);
      };
      relief(casting,0,0,.022,1.18,1.345,.052);
      relief(recess,0,0,.052,1.06,1.2,.018);
      for(const k of [-1,1]){
        for(const [r,z,w,m] of [[.556,.07,.044,ironM],[.51,.094,.035,edgeMetal],[.468,.111,.044,casting]]){
          relief(m,k*r,0,z,w,2*r+.11,.062);
          relief(m,0,k*(r+.07),z,2*r+w,w,.062);
        }
        relief(edgeMetal,k*.323,-.065,.134,.093,.69,.129);
        relief(edgeMetal,k*.14,-.143,.134,.08,.51,.129);
        relief(edgeMetal,k*.323,.32,.134,.162,.083,.129);
      }
      relief(edgeMetal,0,-.405,.134,.74,.09,.13);
      relief(edgeMetal,0,.11,.134,.36,.086,.13);
      relief(edgeMetal,0,.28,.134,.092,.29,.13);
      // Faceted shoulders above the two outer uprights.
      for(const k of [-1,1]){
        const sh=new THREE.Shape();
        sh.moveTo(k*.408,.37);sh.lineTo(k*.112,.45);sh.lineTo(k*.112,.196);sh.closePath();
        const g=new THREE.ExtrudeGeometry(sh,{depth:.095,bevelEnabled:false});
        if(end)g.rotateY(d*Math.PI/2);else if(d<0)g.rotateY(Math.PI);
        batch(casting,at(g,u+(end?d*2.47:c),v+(end?c:d*.77)*depthScale,y+8.14));
      }
    }
    for(const d of [-1,1]){
      for(const c of [-1.8,-.6,.6,1.8])panel(false,d,c);
      for(const c of [-.32,.32])panel(true,d,c);
      // Bracket-mounted lights projecting past each end of the cornice.
      beam(ironM,[u+d*2.48,v,y+9.1],[u+d*3.03,v,y+9.32],.057);
      const tilt=-d*.56;
      for(const [m,h] of [[poleM,9.34],[lens,9.302]])
        batch(m,at(new THREE.BoxGeometry(.61,m===lens?.018:.052,.22).rotateZ(tilt),u+d*3.03,v,y+h));
      for(const x of [-1.51,1.51]){
        block(ironM,x,d*.845,9.008,.25,.23,.09);
        block(lens,x,d*.845,8.954,.195,.16,.026);
      }
    }
    for(let k=0;k<4;k++){
      const x=u-2.1+k*.72;
      batch(ironM,at(new THREE.CylinderGeometry(.021,.028,1.07,8),x,v,y+10.59));
      batch(casting,at(new THREE.CylinderGeometry(.05,.06,.12,8),x,v,y+10.12));
    }
    // Sidewalk grille. The plinth frames a dark inset, with a bronze kickplate.
    const gate=(m,x,h,z,w,t,depth)=>block(m,x,-s*(z-.085),h,w,depth,t);
    const bar=(x,h,X,H,w=.019,z=.874)=>beam(edgeMetal,[u+x,v-s*(z-.085)*depthScale,y+h],[u+X,v-s*(z-.085)*depthScale,y+H],w);
    gate(recess,0,1.85,.796,1.23,3.32,.051);
    for(const [r,z,m] of [[.686,.795,stone[4]],[.629,.843,casting],[.576,.858,ironM]]){
      for(const d of [-1,1])gate(m,d*r,1.86,z,.062,3.34,.113);
      gate(m,0,2.905+r,z,2*r+.062,.065,.114);
    }
    gate(stone[4],0,3.62,.822,1.54,.113,.255);
    gate(stone[1],0,3.699,.814,1.59,.05,.27);
    for(const x of [-.365,0,.365])gate(bronze,x,.361,.846,.343,.315,.04);
    for(const x of [-.54,-.208,-.139,0,.139,.208,.54])gate(edgeMetal,x,1.929,.852,.023,2.8,.031);
    for(let j=0;j<=8;j++){
      const h=.535+j*.315;
      for(const d of [-1,1]){
        const x=d*.374;
        gate(edgeMetal,x,h,.85,.317,.022,.03);
        for(const k of [-1,1]){
          bar(x,h+.041,x+k*.061,h+.112);
          bar(x+k*.061,h+.112,x+k*.061,h+.209);
          bar(x+k*.061,h+.209,x+k*.119,h+.255);
          bar(x+k*.119,h+.255,x+k*.072,h+.277);
        }
        bar(x,h+.046,x,h+.236);
      }
      if(j%2===0)gate(casting,0,h,.849,.29,.019,.027);
    }
    for(const x of [-.36,0,.36])for(const d of [-1,1]){
      bar(x,3.089,x+d*.141,3.226,.025);
      bar(x+d*.141,3.226,x,3.311,.025);
    }
    for(const d of [-1,1]){
      bar(0,2.75,d*.18,2.966,.028);
      bar(d*.18,2.966,0,3.123,.028);
    }
  }
  // Rounded cutwaters, plinths and bearings. The central two pairs carry granite towers.
  for(const [i,u] of piers.entries()){
    const y=Y(u),base=Math.min(Hraw(...W(u,0))-5,y-14),tower=i===1||i===2;
    const length=tower?19.9:15.6;
    function pierCourse(bottom,top,r,m){
      const shape=new THREE.Shape(),a=length/2-r;
      shape.absarc(0,-a,r,Math.PI,2*Math.PI,false);shape.lineTo(r,a);
      shape.absarc(0,a,r,0,Math.PI,false);shape.closePath();
      batch(m,at(new THREE.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false,curveSegments:12}).rotateX(-Math.PI/2),u,0,bottom));
    }
    pierCourse(base,y-3.54,2.48,pierM);pierCourse(y-3.54,y-3.07,2.67,gran);
    two(s=>{
      for(const v of [5.8,8.77])box(ironM,u,s*v,y-2.89,1.52,.94,.46);
      if(!tower)return;
      const v=s*towerAxis;
      box(pierM,u,s*9.5,(base+y-2.7)/2,4.52,4.45,y-2.7-base);
      box(gran,u,s*9.5,y-1.45,4.96,3.14,2.62);
      pylon(u,v,y,s);
      // Square returns along the roadway face beside the gate.
      for(const d of [-1,1]){
        const end=u+d*2.48,corner=u+d*2.83;
        for(const h of [.67,1.09]){
          box(railM,corner,s*(R+.345),Y(end)+h,.105,.41,.092);
          strip(railM,Math.min(end,corner),Math.max(end,corner),s*(R+.55),h,.10,.092);
        }
      }
      const {a,b}=bays.find(q=>q.u===u);
      const pavement=(m,z0,h0,z1,h1,cast=true)=>add(ribbon(s*z0,h0,s*z1,h1,T.tiles.scale,Math.abs(z1-z0)/T.tiles.scale,a,b),m,cast);
      pavement(bayConcrete,s>0?R:lip,.18,s>0?lip:R,.18,false);
      pavement(corM,Wk,-.46,lip,-.46);
      pavement(corM,lip,-.46,lip,.18);
      strip(corM,a,b,s*outerRail,.239,.28,.118);
      for(const x of [a,b]){
        box(corM,x,s*(lip+Wk)/2,Y(x)-.14,.055,lip-Wk,.64);
        box(corM,x,s*(lip+Wk)/2,Y(x)+.237,.22,lip-Wk,.114);
      }
      for(const x of [u-2,u+2])beam(steel,[x,s*9.32,y-2.5],[x,s*(outerRail-.12),Y(x)-.5],.26);
      // The three sides of the bypass meet the last full railing panels.
      function railing(x0,z0,x1,z1,n){
        const point=(t,h)=>{
          const x=x0+(x1-x0)*t;
          return [x,s*(z0+(z1-z0)*t),Y(x)+h];
        };
        for(let j=0;j<n;j++){
          const [x,z,h]=point(j/n,.82);
          box(railM,x,z,h,.122,.122,1.08);
          box(ironM,x,z,h-.477,.21,.21,.095);
          for(const level of [.43,.57,.72,.90,1.06,1.22,1.39]){
            const primary=level===1.39||level===.90||level===.43;
            beam(railM,point(j/n,level),point((j+1)/n,level),primary?.117:.027,primary?.095:.027);
          }
        }
      }
      railing(a,9.35,a,outerRail,2);
      railing(a,outerRail,b,outerRail,Math.round((b-a)/2));
      railing(b,outerRail,b,9.35,2);
      const [flagX,flagZ]=W(u-2.1,v);
      flyingFlag(grp,true,flagX,y+10.98,flagZ,.7,i+s*.56);
    });
    for(const d of [-1,1])box(ironM,u+d*.13,0,y+.018,.062,R*2,.021);
  }
  // Continuous quay over the mapped 1.8 m trail. Taper into the old path at both ends.
  const foot=MINK.h+.21, top=Y(stair)+.18, rise=(top-foot)/6;
  const local=(x,z)=>[(x-ax)*dx+(z-az)*dz-stair,(x-ax)*nx+(z-az)*nz];
  VBR.stairs={local,foot,top,rise};
  // Offset concrete setts with one continuous course of red bricks.
  const pavingMap=brCanvasTex(512,1024,(g,w,h)=>{
    const rand=rng(754);
    g.fillStyle='#726859';g.fillRect(0,0,w,h);
    for(let j=0;j<50;j++)for(let i=-1;i<12;i++){
      const x=(i+(j%2)*.5)*w/12,y=j*h/50,c=Math.floor(rand()*20);
      g.fillStyle=j===27?'rgb('+(155+c)+',91,73)':'rgb('+(169+c)+','+(159+c)+','+(139+c)+')';
      g.fillRect(x+.6,y+.6,w/12-1.2,h/50-1.2);
      g.fillStyle='rgba(255,244,218,.35)';g.fillRect(x+1,y+1,w/12-2,1);
    }
    for(let i=0;i<72000;i++){
      g.fillStyle=rand()<.5?'rgba(75,63,42,.14)':'rgba(255,250,231,.17)';
      g.fillRect(rand()*w,rand()*h,1.8,1.8);
    }
  });
  const quay=new THREE.MeshStandardMaterial({map:pavingMap,roughness:.96});
  const concrete=new THREE.MeshStandardMaterial({roughness:.98,map:brCanvasTex(512,256,(g,w,h)=>{
    brNoise(g,w,h,'#9b9485',52000,.44);
    const rand=rng(251);
    for(let i=0;i<1100;i++){
      g.fillStyle='rgba(56,51,31,'+rand()*.16+')';
      g.fillRect(rand()*w,rand()*h,rand()*9,rand()*14);
    }
    const fade=g.createLinearGradient(0,0,0,h);
    fade.addColorStop(0,'#38321f88');fade.addColorStop(.4,'#61563611');fade.addColorStop(1,'#fcf4da33');
    g.fillStyle=fade;g.fillRect(0,0,w,h);
  }),side:THREE.DoubleSide});
  const section=x=>{
    const z=quayZ(x),t=clamp(Math.min(x-30,145-x)/22,0,1);
    return [z,.9+1.6*t,THREE.MathUtils.lerp(roadCentreY(x,z)+.11,foot,t)];
  };
  VBR.quay=section;
  function paving(a,b,mat){
    const pos=[],uv=[],idx=[];
    for(let x=a;x<=b;x++){
      const [z,w,h]=section(x),i=pos.length/3;
      for(const [side,down] of [[-1,4],[-1,0],[1,0],[1,4]]){
        pos.push(x,h-down,z+side*w);
        uv.push(x/2.4,side<0?-down:1+down);
      }
      if(i)for(let k=i;k<i+3;k++)idx.push(k-4,k-3,k,k,k-3,k+1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    const sorted=[];
    for(const k of [6,0,12])for(let i=k;i<idx.length;i+=18)sorted.push(...idx.slice(i,i+6));
    g.setIndex(sorted);g.addGroup(0,idx.length/3,0);g.addGroup(idx.length/3,idx.length*2/3,1);
    add(g,[mat,concrete],false);
  }
  paving(30,145,quay);
  // Low precast parapet, with a battered face, chamfered crown and recessed joints.
  const profile=[[0,-.16],[0,.44],[.055,.51],[.23,.51],[.33,.33],[.33,.02],[.56,.02],[.56,-.16]];
  for(let x=30;x<145;){
    const end=Math.min(145,x+2.5),pos=[],uv=[],idx=[];
    for(const t of [x,end]){
      const [z,w,h]=section(t);
      for(const [offset,height] of profile){
        const inset=t===x?.012:-.012;
        pos.push(t+inset,h+height,z-w+offset);
        uv.push((t-x)/2.5,height+.22+offset*.36);
      }
    }
    const n=profile.length;
    for(let k=0;k<n;k++){
      const b=(k+1)%n;idx.push(k,b,k+n,b,b+n,k+n);
    }
    for(let k=1;k<n-1;k++)idx.push(0,k,k+1,n,n+k+1,n+k);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx);const flat=g.toNonIndexed();flat.computeVertexNormals();batch(concrete,flat);
    x=end;
  }
  const tread=new THREE.MeshStandardMaterial({color:0x899093,metalness:.38,roughness:.62});
  const wire=new THREE.MeshStandardMaterial({color:0x40474a,metalness:.36,roughness:.68,side:THREE.DoubleSide,
    map:brCanvasTex(64,64,g=>{
      g.fillStyle='#fff';
      for(let j=0;j<64;j+=16){g.fillRect(j,0,2,64);g.fillRect(0,j,64,2);}
    }),alphaTest:.025,transparent:true,depthWrite:false,forceSinglePass:true});
  // Screen panels are cut out between wires, with open doorways at both levels.
  function screen(u,v,y,w,h,across=false){
    const g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*3,uv.getY(i)*h*3);
    if(across)g.rotateY(Math.PI/2);
    batch(wire,at(g,u,v,y+h/2));
  }
  const cap=top+2.35;
  box(corM,stair,16,foot-1.6,4.1,6.6,3.2);
  box(railM,stair,11.15,top-.15,3.6,3.7,.3);
  for(const s of [-1,1]){
    const u=stair+s*1.8;
    for(const v of [13,16,19])box(poleM,u,v,(foot+cap)/2,.145,.145,cap-foot);
    for(const v of [9.44,11.22,13])box(poleM,u,v,top+1.17,.13,.13,2.34);
    for(const h of [.07,1.05,2.35])box(poleM,u,11.2,top+h,.12,3.6,.12);
    screen(u,11.2,top,3.6,2.35,true);
    beam(poleM,[u,9.44,top+.08],[u,13,cap],.09);
    beam(poleM,[u,13,top+.08],[u,9.44,cap],.09);
    // The riverside door opens directly onto the shared path.
    screen(u,16.75,foot,4.5,cap-foot,true);
    screen(u,13.75,foot+(s<0?2.36:0),1.5,cap-foot-(s<0?2.36:0),true);
    box(poleM,u,14.5,(foot+cap)/2,.09,.09,cap-foot);
  }
  for(const [side,y] of [[-1,top],[1,foot]]){
    for(const h of [.48,1.04])box(railM,stair+side*.9,14.5,y+h,1.72,.065,.065);
    for(const a of [.07,.9,1.72])box(poleM,stair+side*a,14.5,y+.51,.06,.06,1.04);
  }
  screen(stair,13,foot,3.6,top-foot);
  screen(stair,19,foot,3.6,cap-foot);
  for(let j=0;j<=6;j++){
    const y=foot+j*rise, v=j%2?18.25:13.75;
    if(j)box(tread,stair,v,y-.075,3.54,1.5,.15);
    for(const s of [-1,1]){
      const u=stair+s*1.8;
      box(poleM,u,16,y,.13,6,.135);
      box(poleM,stair,16+s*3,y,3.6,.13,.135);
      if(j<6){
        const a=j%2?19:14.5,b=j%2?14.5:19;
        beam(poleM,[u,a,y],[u,b,y+rise],.085);
        beam(poleM,[stair-1.8,16+s*3,y],[stair+1.8,16+s*3,y+rise],.085);
      }
    }
    if(j===6)break;
    const sign=j%2?-1:1, u=stair-sign*.89, start=16-sign*1.5;
    for(let k=1;k<=11;k++){
      const z=start+sign*(k-.5)*3/11,h=y+rise*k/11;
      box(tread,u,z,h-.044,1.67,3/11,.088);
      box(ironM,u,z-sign*.122,h-.01,1.67,.028,.026);
    }
    for(const side of [-.79,.79]){
      const x=u+side;
      for(const h of [-.07,.58,1.02])beam(railM,[x,start,y+h],[x,start+3*sign,y+rise+h],h<0?.12:.049);
      for(const f of [0,.5,1])box(poleM,x,start+sign*f*3,y+rise*f+.49,.05,.05,1.07);
    }
  }
  for(const s of [-1,1]){
    box(poleM,stair+1.8*s,16,cap,.15,6,.15);
    box(poleM,stair,16+3*s,cap,3.6,.15,.15);
  }
  const unitCube=new THREE.BoxGeometry();
  for(const [m,transforms] of boxes){
    const mesh=new THREE.InstancedMesh(unitCube,m,transforms.length);
    transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.castShadow=mesh.receiveShadow=true;
    grp.add(mesh);
  }
  boxes.clear();
  batch.finish();
  grp.children.forEach(o=>{if(o.material===wire||o.material===pool)o.castShadow=false;});
  // --- south approach (photos + aerial): the deck runs on past the bridge end between retaining walls to a T-junction with Veiverių g.;
  // the walls end in round granite posts, the corners flare with wide curved sidewalks, dark rock slopes fall away on both sides, a sign gantry spans the road
  const UC = L + 0.75, rockT = brCanvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2f3134'; g.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const x = Math.random() * w, y = Math.random() * h, rr = 4 + Math.random() * 9, c = 40 + Math.random() * 45; g.fillStyle = `rgb(${c},${c + 2},${c + 6})`; g.beginPath(); g.ellipse(x, y, rr, rr * (0.6 + Math.random() * 0.4), Math.random() * 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.stroke(); } }, 1, 1);
  const rockM = new THREE.MeshStandardMaterial({ map: rockT, roughness: 0.95 });
  add(ribbon(-R, 0, R, 0, T.asphalt.scale, 2 * R / T.asphalt.scale, L, UC), roadM, false);
  two(s => { add(ribbon(Math.min(s * R, s * Wk), 0.18, Math.max(s * R, s * Wk), 0.18, T.tiles.scale, (Wk - R) / T.tiles.scale, L, UC), tileM, false);
    add(ribbon(s * (Wk + 0.25), 0.3, s * (Wk + 0.25), -9, 4, 1, L - 0.5, UC), corM); add(ribbon(Math.min(s * Wk, s * (Wk + 0.25)), 0.3, Math.max(s * Wk, s * (Wk + 0.25)), 0.3, 4, 0.1, L, UC), corM, false);
    // parapet continues to the end post
    const pp = []; for (let u = L + 1; u < UC; u += 2) pp.push(at(new THREE.BoxGeometry(0.08, 1.15, 0.1), u, s * (Wk + 0.05), Y(u) + 0.3 + 0.58)); for (const hy of [1.15, 0.63, 0.12]) pp.push(at(new THREE.BoxGeometry(UC - L, 0.07, 0.09), (L + UC) / 2, s * (Wk + 0.05), (Y(L) + Y(UC)) / 2 + 0.3 + hy)); add(mergeGeometries(pp.map(g => g.toNonIndexed())), railM);
    add(at(new THREE.CylinderGeometry(0.55, 0.62, 1.5, 16), UC, s * (Wk + 0.05), Y(UC) + 0.75), gran); add(at(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16), UC, s * (Wk + 0.05), Y(UC) + 1.55), gran);
    // corner: asphalt fillet + curved sidewalk ring between the bridge road edge and the kerb of Veiverių g.
    // Two tangent curves meet different streets. Fan each half of the
    // carriageway back to the mapped node so there is no diagonal seam.
    const fil = [], ring = [], kerb = [], N = 20;
    const endX = s > 0 ? VBR.west : VBR.east;
    const Q = [83, y1, 520.5];
    function corner(t, outer) {
      const [x0, z0] = W(UC, s * (outer ? Wk : R));
      const x1 = endX - s * 0.55;
      const z1 = vytCurb(x1) - (outer ? 2.75 : -0.22);
      const m = s > 0 ? 2.6 / 16 : 0;
      const a = 1 - t, h = 0.55;
      const x = x0 + (x1 - x0) * t * t * (3 * a * (1 - h) + t);
      const z = z0 + (z1 - z0) * (3 * a * a * t * h + t * t * (3 * a + t)) - 3 * a * t * t * h * (x1 - x0) * m;
      return [x, y1, z];
    }
    const [cx, cz] = W(UC, 0);
    fil.push(cx, y1, cz, ...corner(0,false), ...Q);
    for (let k = 0; k < N; k++) {
      const A = corner(k/N,false), B = corner((k+1)/N,false);
      const C = corner(k/N,true), D = corner((k+1)/N,true);
      fil.push(...A,...B,...Q);
      // Ease down from the bridge pavement to the street tiles.
      const walk = ([x,y,z], t) => [x,y + 0.18 - 0.235 * t * t,z];
      const a = walk(A,k/N), b = walk(B,(k+1)/N);
      const c = walk(C,k/N), d = walk(D,(k+1)/N);
      ring.push(...a,...c,...b,...b,...c,...d);
      const base = ([x,y,z]) => [x,y-0.18,z];
      kerb.push(...base(A),...base(B),...a,...a,...base(B),...b);
      kerb.push(...base(C),...c,...base(D),...c,...d,...base(D));
    }
    const mk3 = (arr, lift, uvs) => { const g = new THREE.BufferGeometry(); const p = arr.slice(); for (let i = 1; i < p.length; i += 3) p[i] += lift; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const uv = []; for (let i = 0; i < p.length; i += 3) uv.push(p[i] / uvs, p[i + 2] / uvs); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
    const fm = roadM.clone(); fm.side = THREE.DoubleSide; const tm = tileM.clone(); tm.side = THREE.DoubleSide;
    for (const [arr, lift] of [[fil, .005], [ring, 0]]) for (let i = 0; i < arr.length; i += 9) { const t = arr.slice(i, i + 9); t[1] += lift; t[4] += lift; t[7] += lift; const d = (t[3] - t[0]) * (t[8] - t[2]) - (t[6] - t[0]) * (t[5] - t[2]); if (Math.abs(d) > 1e-6) (VBR.tri ||= []).push([...t, d]); }
    add(mk3(kerb, 0, 2), corM, false);
    add(mk3(fil, 0.005, T.asphalt.scale), fm, false);
    add(mk3(ring, 0, T.tiles.scale), tm, false);
    // dark rock slope falling away from the wall line toward Minkovskių g., with a black fence along its top
    // rock fill on the bank: from its top (the pavement edge of Veiverių g.; the wing wall right beside the approach) down to Minkovskių's pavement
    const span = s > 0 ? 60 : 70, NA = 30, NB = 12, pos = [], uv = [], idx = [], top = [];
    for (let k = 0; k <= NA; k++) { const t = k / NA, vv = s * (Wk + 0.3 + t * span), [x, zw] = W(UC - 1, vv), ze = veivS(x) + 0.1 * x - 0.4, near = clamp((Math.abs(vv) - Wk - 10) / 8, 0, 1), zt = zw + (ze - zw) * near, zb = 483.4 + 0.1 * x;
      top.push([x, zt]); for (let j = 0; j <= NB; j++) { const z = zt + (zb - zt) * j / NB; pos.push(x, H(x, z) + 0.1, z); uv.push(t * span / 6, (zt - z) / 6 * 1.25); if (k && j) { const o = k * (NB + 1) + j; idx.push(o - NB - 2, o - 1, o - NB - 1, o - NB - 1, o - 1, o); } } }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); rockM.side = THREE.DoubleSide; rockM.polygonOffset = true; rockM.polygonOffsetFactor = -2; rockM.polygonOffsetUnits = -4; add(g, rockM, false); }
    // iron fence along the top of the bank
    for (let k = 0; k < top.length - 1; k++) { const [x0, z0] = top[k], [x1, z1] = top[k + 1]; add(lmIronRail([[x0, z0 + 0.25], [x1, z1 + 0.25]], Math.min(H(x0, z0 + 0.25), H(x1, z1 + 0.25)) + 0.05, false, 1.2), railM); }
  });
  add(at(new THREE.BoxGeometry(1.6, 9, 2 * Wk + 0.5), L + 0.3, 0, Y(L) - 0.45 - 4.5), pierM); // abutment wall under the deck end
  // Stop line on the outbound lane before the western kerb.
  { const sl = [...[-.12, .12].map(o => ribbon(LD + o - .064, 0.02, LD + o + .064, 0.02, 4, 1, L, UC + 4.2)), ribbon(LD + 0.15, 0.02, R - 0.2, 0.02, 4, 1, UC + 3.8, UC + 4.2)]; add(mergeGeometries(sl), markM, false); }
  // overhead sign gantry: lattice posts and truss with two blue signs, both over the one lane that leaves the bridge here (left of it run the two lanes towards the town)
  { const ug = L - 4, yb = Y(ug), tr = []; for (const s of [-1, 1]) { const vv = s * (R + 0.45); for (const dv of [-0.25, 0.25]) for (const du of [-0.25, 0.25]) tr.push(at(new THREE.BoxGeometry(0.06, 6.6, 0.06), ug + du, vv + dv, yb + 3.3)); for (let y = 0.5; y < 6.5; y += 0.6) { tr.push(at(new THREE.BoxGeometry(0.5, 0.04, 0.04), ug, vv - 0.25, yb + y)); tr.push(at(new THREE.BoxGeometry(0.5, 0.04, 0.04), ug, vv + 0.25, yb + y)); } }
    for (const dy of [5.9, 6.5]) for (const du of [-0.3, 0.3]) tr.push(at(new THREE.BoxGeometry(0.06, 0.06, 2 * R + 1.4), ug + du, 0, yb + dy));
    for (let vv = -R - 0.6; vv < R + 0.6; vv += 0.6) { tr.push(at(new THREE.BoxGeometry(0.6, 0.04, 0.04), ug, vv, yb + 5.9)); tr.push(at(new THREE.BoxGeometry(0.04, 0.62, 0.04).rotateX(0.75), ug + 0.3, vv + 0.3, yb + 6.2)); tr.push(at(new THREE.BoxGeometry(0.04, 0.62, 0.04).rotateX(0.75), ug - 0.3, vv + 0.3, yb + 6.2)); }
    add(mergeGeometries(tr.map(g => g.toNonIndexed())), new THREE.MeshStandardMaterial({ color: 0xb9bcbf, metalness: 0.7, roughness: 0.4 }));
    const back = new THREE.MeshStandardMaterial({ color: 0x8d9194, metalness: .5, roughness: .5 }), mid = (LD + R) / 2;
    for (const e of [-1, 1]) { const sc = cv(128, 128), sg = sc.getContext('2d'); sg.scale(2, 2); sg.fillStyle = '#1f5fb8'; sg.fillRect(0, 0, 64, 64); sg.strokeStyle = '#fff'; sg.lineWidth = 3; sg.strokeRect(3, 3, 58, 58); sg.lineWidth = 6; sg.beginPath(); sg.moveTo(32 - e * 12, 54); sg.lineTo(32 - e * 12, 27); sg.lineTo(32 + e * 15, 27); sg.moveTo(32 + e * 6, 15); sg.lineTo(32 + e * 18, 27); sg.lineTo(32 + e * 6, 39); sg.stroke();
      const signM = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(sc), roughness: 0.5 }); signM.map.colorSpace = THREE.SRGBColorSpace; add(at(new THREE.BoxGeometry(0.06, 1.1, 1.1), ug - 0.4, mid + e * .75, yb + 5.2), [back, signM, back, back, back, back]); } }
  // walkable deck
  VBR.floor = [UC, R, Wk];
  grp.traverse(o => { if (o.geometry) o.geometry.userData.keep = true; }); insStatic(grp); scene.add(grp);
}
// Aleksotas hill. The arc follows the northern loop of the mapped path.
const AVP={x:27.8,z:628,r:10.7};
function aleksotasClear(x,z){
  if(z>432&&z<461&&x>62&&x<99)return true;
  if(z<526||z>638)return false;
  const d=AVP.z-z;
  return Math.abs(x-AVP.x-.21*Math.max(0,d))<15+Math.max(0,d)*.15;
}
function plantAleksotas(pts){
  if(AVP.x<G.x0||AVP.x>=G.x1||AVP.z<G.z0||AVP.z>=G.z1)return;
  for(const s of [-1,1])for(const [d,offset] of [[3,15],[11,14],[17,14.4],[24,15.8],[29,19.5],[35,19],[41,22],[49,23],[55,25],[62,26]]){
    const x=AVP.x+d*.21+s*offset,z=AVP.z-d;
    if(!blocked(x,z,1.6))pts.push(x,z);
  }
}
// Mapped river trail through (57.1,453.9) and (96,456.9).
function quayZ(x){
  if(x<57.1)return 453.9+(x-57.1)*7.4/51;
  return 456.9+(x-96)*(x<96?3/38.9:8.2/105.1);
}
function onQuay(x,z){
  return x>=30&&x<=145&&z>440&&z<470&&VBR.quay&&Math.abs(z-quayZ(x))<=VBR.quay(x)[1];
}
function aleksotasFloor(x,z){
  const u=x-AVP.x,d=AVP.z-z;
  if(d>=-3.4&&Math.hypot(u,Math.max(0,d))<=AVP.r)return AVP.y;
  if(d< -3.4&&d> -9.4&&Math.abs(u)<9.8)return AVP.y+(H(x,AVP.z+9.4)+.1-AVP.y)*(-d-3.4)/6;
  if(z>330&&z<400&&VBR.coords){
    const [along,side]=VBR.coords(x,z);
    if(side>6.4&&side<=VBR.bypass+.14&&VBR.bays.some(q=>along>=q.a&&along<=q.b)&&player.feet>VBR.deck(along)-1.8)return VBR.deck(along)+.18;
  }
  if(z>440&&z<470&&VBR.stairs){
    const {local,top,foot,rise}=VBR.stairs,[a,v]=local(x,z);
    if(v>=9&&v<13&&Math.abs(a)<=1.8&&player.feet>top-1.8)return top;
    if(v>=13&&v<=19&&Math.abs(a)<=1.8){
      // Each lane repeats every two flights. Select the level nearest the feet.
      const t=clamp((v-14.5)/3,0,1),phase=a<0?t:2-t;
      const level=Math.round(((player.feet-foot)/rise-phase)/2);
      return foot+rise*clamp(phase+2*level,0,6);
    }
    if(x>=30&&x<=145){
      const [centre,w,y]=VBR.quay(x);
      if(Math.abs(z-centre)<=w&&player.feet<top-1.8)return y;
    }
  }
  return -Infinity;
}
function aleksotasBlocked(x,z,r){
  const u=x-AVP.x,d=AVP.z-z;
  if(Math.abs(u)<12&&d>=-3.4&&d<12){
    if(Math.abs(Math.hypot(u,Math.max(0,d))-10.46)<r+.08)return true;
    if(Math.abs(d+1.84)<.4+r&&Math.abs(Math.abs(u)-5.25)<1.36+r)return true;
    if(Math.hypot(u-4.1,d-8.45)<.23+r)return true;
  }
  if(x>=30&&x<=145&&z>440&&z<470&&VBR.quay&&player.feet<MINK.h+1){
    const [centre,w]=VBR.quay(x);
    if(Math.abs(z-centre+w-.16)<r+.17)return true;
  }
  if(z>250&&z<507&&VBR.stairs){
    const {local,top,foot}=VBR.stairs,[a,v]=local(x,z),above=player.feet>top-1.8;
    if(player.feet>VBR.deck(z-249.5)-1.8){
      const [along,side]=VBR.coords(x,z);
      // Continuous roadside barrier. Only the river side passes the pylons.
      if(along>0&&along<257.55&&Math.abs(side-VBR.road-.15)<r+.08)return true;
      const bay=VBR.bays.find(q=>along>=q.a-r-.06&&along<=q.b+r+.06);
      if(bay){
        if(Math.abs(along-bay.u)<2.49+r&&side>VBR.road-r&&side<VBR.road+VBR.towerDepth+r)return true;
        if(Math.abs(side-VBR.bypass)<r+.06)return true;
        if(side>9.35-r-.06&&side<VBR.bypass+.06+r&&(along<bay.a+r+.06||along>bay.b-r-.06))return true;
      }else if(Math.abs(side-9.35)<r+.06&&!(v>0&&Math.abs(a)<1.8-r))return true;
    }
    if(above&&v>9.33&&v<13&&Math.abs(Math.abs(a)-1.8)<r+.06)return true;
    if(v>13-r&&v<19+r&&Math.abs(a)<1.8+r){
      if(Math.abs(v-14.5)<r+.04&&(a<0?player.feet>top-.5:player.feet<foot+.5))return true;
      const door=player.feet<foot+1&&a<0&&v>13+r&&v<14.5-r;
      if(Math.abs(a)>1.8-r&&!door||v>19-r||v<13+r&&!above)return true;
      if(Math.abs(a)<r+.06&&v>14.5-r&&v<17.5+r)return true;
    }
  }
  return false;
}
function updateAleksotasView(dt){
  const distance=Math.hypot(camera.position.x-AVP.x,camera.position.z-AVP.z);
  const clear=clamp((50-distance)/36,0,1);
  scene.fog.density=fogBase*(1-.48*clear*clear*(3-2*clear));
  const target=distance<14&&!mapOpen&&keys.KeyV?2.8:1;
  if(camera.zoom!==target){
    camera.zoom+=(target-camera.zoom)*(1-Math.exp(-13*dt));
    if(Math.abs(camera.zoom-target)<.002)camera.zoom=target;
    camera.updateProjectionMatrix();
  }
}
function visitAleksotas(target){
  const air=target.endsWith('-air'),hill=target.startsWith('aleksotas');
  if(flying!==air)toggleFly();
  const [x,z,y,tx,tz,pitch]=hill?
    air?[47,605,AVP.y+12,27.8,625,-.45]:[29.55,618.35,AVP.y,85,354,-.15]:
    target==="vbridge-path"?[56,454,VBR.stairs.foot,70,455,-.06]:
    air?[3,453,53,86,387,-.26]:[76.72,416.81,VBR.deck(167.5)+.18,78.25,338,.045];
  travel(x,z);player.feet=y;player.ground=!air;
  player.yaw=Math.atan2(x-tx,z-tz);player.pitch=pitch;
}
function buildAleksotasVP(){
  const {x:X,z:Z,r:R}=AVP,pi=Math.PI,random=rng(6217);
  const grp=new THREE.Group(),part=castleParts(grp);
  const top=AVP.y=Math.max(...[-10,-5,0,5,10].map(x=>Hraw(X+x,Z+3.4)))+.26;
  grp.position.set(X,top,Z);
  const mat=(color,opt={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...opt});
  const stone=mat(0xb7b0a2),iron=mat(0x303437,{metalness:.48,roughness:.41});
  const brass=mat(0xba9051,{metalness:.48,roughness:.36}),trim=mat(0x655f57);
  const lamp=mat(0xfff4df,{emissive:0xffda98}),glass=mat(0x284552,{metalness:.58,roughness:.09});
  window.__glow.push(lamp);
  const box=(m,x,y,z,w,h,b,a=0)=>part(m,new THREE.BoxGeometry(w,h,b).rotateY(a).translate(x,y,z));
  const cyl=(m,x,y,z,r,h,n=12)=>part(m,new THREE.CylinderGeometry(r,r,h,n).translate(x,y,z));
  const rod=(m,a,b,r)=>{
    const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),mid=p.clone().lerp(q,.5);
    const g=new THREE.CylinderGeometry(r,r,p.distanceTo(q),10);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),q.sub(p).normalize()));
    part(m,g.translate(...mid.toArray()));
  };
  const pave=mat(0xffffff,{map:brCanvasTex(1024,1024,(g,w,h)=>{
    brNoise(g,w,h,'#77746f',30000,.2);
    for(let i=0;i<32;i++)for(let j=-1;j<16;j++){
      const n=155+random()*34|0;
      g.fillStyle='rgb('+n+','+(n-4)+','+(n-13)+')';
      g.fillRect(j*64+(i%2)*32+1,i*32+1,62,30);
      g.fillStyle='rgba(255,255,255,.32)';g.fillRect(j*64+(i%2)*32+1,i*32+1,62,1);
    }
    for(let i=0;i<85000;i++){g.fillStyle=random()<.5?'#412f241a':'#ffffff21';g.fillRect(random()*w,random()*h,2,2);}
  },.106,.106)});
  const sh=new THREE.Shape();sh.moveTo(-R,-3.4);sh.lineTo(R,-3.4);sh.lineTo(R,0);sh.absarc(0,0,R,0,pi,false);sh.closePath();
  part(pave,new THREE.ExtrudeGeometry(sh,{depth:.38,bevelEnabled:false,curveSegments:48}).rotateX(-pi/2).translate(0,-.38,0));
  // Fan of radial stone courses below the promenade and a continuous cap.
  const courses=[0xbab1a1,0xaaa090,0xa69b8c,0xafa695,0xb6ab99].map(c=>mat(c));
  const path=(a,r)=>[Math.cos(a)*r,-Math.sin(a)*r];
  for(let i=0;i<48;i++){
    const a=pi*(i+.5)/48,[x,z]=path(a,R-.17),len=2*(R-.17)*Math.tan(pi/96);
    const depth=Math.max(1.1,top-H(X+x,Z+z)+1.4);
    box(trim,x,-depth/2-.38,z,len+.03,depth,.36,a+pi/2);
    for(let k=0;k<depth/.46;k++)box(courses[Math.floor(random()*courses.length)],x,-.62-k*.46,z,len-.008,.444,.45,a+pi/2);
  }
  for(const s of [-1,1])box(trim,s*(R-.17),-2.37,1.7,.34,4,3.4);
  for(const [r,w,m] of [[9.84,.18,trim],[9.62,.038,brass],[8.95,.055,trim]]){
    part(m,new THREE.RingGeometry(r,r+w,96,1,0,pi).rotateX(-pi/2).translate(0,.009,0));
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(R-.17);
      box(courses[i],x,-.65-i*.54,1.7,.45,.53,3.4);
    }
  }
  const ramp=new THREE.PlaneGeometry(19.6,6,24,1).rotateX(-pi/2).translate(0,0,6.4);
  const {position:p,uv}=ramp.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    p.setY(i,(z-3.4)/6*(H(X+x,Z+9.4)+.1-top));
    uv.setXY(i,x,z);
  }
  ramp.computeVertexNormals();part(pave,ramp);
  const matHedge=mat(0x47632e),matLeaf=mat(0x58783b);
  for(const s of [-1,1]){
    for(let i=0;i<13;i++){
      const x=s*(10.88+random()*.32),z=3.55+i*.44;
      const y=H(X+x,Z+z)-top;
      part(i%2?matHedge:matLeaf,new THREE.IcosahedronGeometry(.55,1).scale(1,.86,1).translate(x,y+.31,z));
    }
  }
  const railPts=[[10.46,3.4],[10.46,1.7]];
  for(let i=0;i<=24;i++)railPts.push(path(pi*i/24,10.46));
  railPts.push([-10.46,1.7],[-10.46,3.4]);
  railPts.forEach(([x,z],i)=>{
    box(iron,x,.55,z,.082,1.1,.082);box(iron,x,.035,z,.18,.07,.18);
    if(!i)return;
    const [u,v]=railPts[i-1];
    for(const y of [.12,.94,1.06])rod(iron,[x,y,z],[u,y,v],y>1?.048:.024);
    for(let j=1;j<10;j++)cyl(iron,x+(u-x)*j/10,.53,z+(v-z)*j/10,.014,.82,6);
    rod(brass,[x,1.102,z],[u,1.102,v],.015);
  });
  const wood=[0x93542b,0xb17141,0x9c6036].map(c=>mat(c));
  for(const s of [-1,1]){
    const x=s*5.25,z=1.84;
    for(let k=0;k<6;k++)box(wood[k%3],x,.48,z-.25+k*.1,2.7,.061,.087);
    for(let k=0;k<4;k++)box(wood[k%3],x,.6+.11*k,z+.28+.021*k,2.7,.087,.054);
    for(const off of [-1.04,1.04]){
      box(iron,x+off,.23,z,.09,.46,.54);
      rod(iron,[x+off,.4,z+.28],[x+off,1,z+.41],.041);
      rod(iron,[x+off,.72,z-.21],[x+off,.72,z+.29],.034);
      rod(iron,[x+off,.48,z-.21],[x+off,.72,z-.21],.034);
    }
    const lx=s*9.3;
    cyl(iron,lx,1.95,.6,.066,3.9);cyl(iron,lx,.34,.6,.12,.68);
    cyl(lamp,lx,4.03,.6,.22,.33,24);cyl(iron,lx,4.24,.6,.34,.09,24);
    for(let j=0;j<4;j++)cyl(iron,lx+.22*Math.cos(j*pi/2),4.03,.6+.22*Math.sin(j*pi/2),.019,.36);
  }
  // Coin-operated binocular viewer, aligned with the Old Town.
  cyl(iron,4.1,.69,-8.45,.079,1.38);cyl(iron,4.1,.08,-8.45,.26,.16,24);
  cyl(brass,4.1,1.31,-8.45,.155,.16);
  for(const s of [-1,1]){
    const x=4.1+s*.105;
    rod(iron,[x-.05,1.49,-8.2],[x+.07,1.39,-8.78],.095);
    rod(brass,[x+.06,1.4,-8.72],[x+.073,1.39,-8.795],.102);
    rod(glass,[x+.073,1.39,-8.795],[x+.076,1.389,-8.807],.083);
    rod(iron,[x-.05,1.49,-8.2],[x-.063,1.5,-8.13],.058);
  }
  // Compass rose set in the pavement.
  cyl(trim,0,.006,-2.8,2.16,.018,80);
  part(brass,new THREE.RingGeometry(1.98,2.06,80).rotateX(-pi/2).translate(0,.019,-2.8));
  for(let j=0;j<16;j++){
    const h=j%4===0?1.92:j%2?1:1.46;
    for(const d of [-1,1]){
      const t=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(.166*d,.45),new THREE.Vector2(0,h)]);
      part(d===1?stone:brass,new THREE.ShapeGeometry(t).rotateX(-pi/2).rotateY(j*pi/8).translate(0,.021,-2.8));
    }
  }
  const board=mat(0xffffff,{map:brCanvasTex(1536,512,(g,w,h)=>{
    g.fillStyle='#153338';g.fillRect(0,0,w,h);g.fillStyle='#ffdfa8';g.font='600 74px Georgia';
    g.fillText('ALEKSOTO PANORAMA',56,98);
    g.strokeStyle='#d5b16a';g.lineWidth=5;g.beginPath();g.moveTo(50,134);g.lineTo(w-50,134);g.stroke();
    g.fillStyle='#eee8d7';g.font='44px Arial';
    ['01   Vytauto Didžiojo bažnyčia','02   Rotušė','03   Arkikatedra bazilika'].forEach((t,i)=>g.fillText(t,62,222+i*92));
    g.strokeStyle='#a1d2d3';g.lineWidth=50;g.beginPath();g.moveTo(745,338);g.quadraticCurveTo(1040,427,1490,300);g.stroke();
    g.fillStyle='#ffffff';g.font='34px Arial';g.fillText('Nemunas',1190,426);
    g.strokeStyle='#ead7b7';g.lineWidth=13;g.beginPath();g.moveTo(1010,282);g.lineTo(936,468);g.stroke();
    for(const [x,y,t] of [[940,290,'01'],[890,218,'02'],[1140,195,'03']]){g.fillStyle='#ffdfa8';g.fillText(t,x,y);}
  })});
  for(const x of [-5.9,-4.1])box(iron,x,.47,-7.42,.09,.94,.09);
  part(iron,new THREE.BoxGeometry(2.56,.91,.086).rotateX(-.92).translate(-5,1.06,-7.42));
  part(board,new THREE.PlaneGeometry(2.46,.82).rotateX(-.92).translate(-5,1.103,-7.389));
  // Massed foliage and blossoms on the falling bank, with a central diamond motif.
  const palette=[0x593449,0xb12440,0xe56438,0xe8c24e,0x698739].map(c=>mat(c));
  for(let i=-29;i<=29;i++)for(let j=-13;j<=13;j++){
    const u=i/29,v=j/13,k=Math.abs(u)+Math.abs(v);
    if(k>1.03&&Math.abs(v)>.64-.35*Math.cos(2*pi*u))continue;
    const z=-19+j*.34+random()*.14,x=-z*.23+i*.34+random()*.13;
    const y=H(X+x,Z+z)-top;
    const color=k<.25?3:k<.49?0:k<.74?2:k<1?1:4;
    part(palette[color],new THREE.IcosahedronGeometry(.23+random()*.08,0).scale(1,.84,1).translate(x,y+.17,z));
  }
  part.finish();insStatic(grp);scene.add(grp);
}
