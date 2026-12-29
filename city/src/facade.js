// Facades with real openings, shared by the hand-modelled buildings: a wall is a plate with holes, each hole gets its reveal, frame, panes and sill.
// add(material, geometry) collects the parts; plan points are [x, z] and, seen from outside, a wall runs from its left end a to its right end b.
function facadeKit(add){
  const M=new THREE.Matrix4(),up=new THREE.Vector3(0,1,0);
  const frameOf=(a,b,y=0,out=0)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=new THREE.Vector3((b[0]-a[0])/L,0,(b[1]-a[1])/L),n=new THREE.Vector3(-d.z,0,d.x);return [new THREE.Matrix4().makeBasis(d,up,n).setPosition(a[0]+n.x*out,y,a[1]+n.z*out),L];};
  const metres=(g,s)=>{const p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<p.count;i++){const X=Math.abs(n.getX(i)),Y=Math.abs(n.getY(i));Y>.7?uv.setXY(i,p.getX(i)/s,p.getZ(i)/s):X>.7?uv.setXY(i,p.getZ(i)/s,p.getY(i)/s):uv.setXY(i,p.getX(i)/s,p.getY(i)/s);}return g;};
  // o: {u centre, y sill, w, h, top:'flat'|'arch'|'round', r corner radius, pts own outline}
  function outline(o,path,g=0){
    const x0=o.u-o.w/2+g,x1=o.u+o.w/2-g,y0=o.y+g,y1=o.y+o.h-g;
    if(o.pts){const P=o.pts;const cx=o.u,cy=o.y+o.h/2,k=1-g*2/Math.min(o.w,o.h);P.forEach(([x,y],i)=>path[i?'lineTo':'moveTo'](cx+(o.u+x-cx)*k,cy+(o.y+y-cy)*k));path.closePath();return path;}
    if(o.top==='arch'){const r=(x1-x0)/2;path.moveTo(x0,y0);path.lineTo(x1,y0);path.lineTo(x1,y1-r);path.absarc(o.u,y1-r,r,0,Math.PI,false);path.closePath();return path;}
    const r=Math.max(0,(o.r||0)-g);
    if(r){path.moveTo(x0+r,y0);path.lineTo(x1-r,y0);path.absarc(x1-r,y0+r,r,-Math.PI/2,0);path.lineTo(x1,y1-r);path.absarc(x1-r,y1-r,r,0,Math.PI/2);path.lineTo(x0+r,y1);path.absarc(x0+r,y1-r,r,Math.PI/2,Math.PI);path.lineTo(x0,y0+r);path.absarc(x0+r,y0+r,r,Math.PI,Math.PI*1.5);}
    else{path.moveTo(x0,y0);path.lineTo(x1,y0);path.lineTo(x1,y1);path.lineTo(x0,y1);}
    path.closePath();return path;
  }
  const put=(m,g,F)=>add(m,g.applyMatrix4(F));
  // plate with openings; holes: list of openings, o.depth reveal, o.reveal material, o.scale metres per texture tile
  function wall(m,a,b,y0,y1,holes=[],o={}){
    const [F,L]=frameOf(a,b,0,o.out||0),s=new THREE.Shape(),scale=o.scale||6,dep=o.depth??.2;
    if(o.top)o.top.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y));else{s.moveTo(0,y0);s.lineTo(L,y0);s.lineTo(L,y1);s.lineTo(0,y1);}s.closePath();
    for(const h of holes)s.holes.push(outline(h,new THREE.Path()));
    put(m,metres(new THREE.ShapeGeometry(s,o.seg||14),scale),F);
    if(dep)for(const h of holes){
      const P=outline(h,new THREE.Path()).getPoints(o.seg||14),pos=[],uv=[],idx=[];let run=0;
      for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],l=Math.hypot(q.x-p.x,q.y-p.y);if(l<1e-4)continue;const k=pos.length/3;pos.push(p.x,p.y,0,q.x,q.y,0,q.x,q.y,-dep,p.x,p.y,-dep);uv.push(run/scale,0,(run+l)/scale,0,(run+l)/scale,dep/scale,run/scale,dep/scale);idx.push(k,k+1,k+2,k,k+2,k+3);run+=l;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();put(o.reveal||m,g,F);
    }
    return F;
  }
  // window in an opening: frame ring, bars, pane, sill. bars: list of ['h',fraction] / ['v',fraction]
  function win(F,h,{frame,glass,sill,depth=.2,f=.055,bars=[],t=.05,out=.05}){
    const z=-depth+.02,ring=outline(h,new THREE.Shape());ring.holes.push(outline(h,new THREE.Path(),f));
    if(frame)put(frame,new THREE.ExtrudeGeometry(ring,{depth:t,bevelEnabled:false,curveSegments:14}).translate(0,0,z),F);
    const G=new THREE.ShapeGeometry(outline(h,new THREE.Shape(),f*.8),14),uv=G.attributes.uv,p=G.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-h.u)/h.w+.5,(p.getY(i)-h.y)/h.h);
    put(glass,G.translate(0,0,z+.012),F);
    if(frame)for(const [k,q,w=f*.9] of bars)put(frame,k==='h'?new THREE.BoxGeometry(h.w-f,w,t*.9).translate(h.u,h.y+h.h*q,z+t/2):new THREE.BoxGeometry(w,h.h-f,t*.9).translate(h.u-h.w/2+h.w*q,h.y+h.h/2,z+t/2),F);
    if(sill)put(sill,new THREE.BoxGeometry(h.w+.12,.045,depth+out).translate(h.u,h.y-.02,-depth/2+out/2),F);
  }
  const block=(m,F,u,y,w,h,d,z=0,s=6)=>put(m,metres(new THREE.BoxGeometry(w,h,d).translate(u,y+h/2,z+d/2),s),F);
  // moulding: a profile [[out, y]...] run along the wall
  function mould(m,a,b,prof,o={}){const [F,L]=frameOf(a,b,o.y||0),e=o.ext||0,s=new THREE.Shape();prof.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y));s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:L+2*e,bevelEnabled:false}).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),up,new THREE.Vector3(1,0,0)).setPosition(-e,0,0));
    const ix=g.index?g.toNonIndexed():g,p=ix.attributes.position,uv=ix.attributes.uv;for(let i=0;i<p.count;i+=3){for(const A of [p])for(let c=0;c<3;c++){const t=A.array[(i+1)*3+c];A.array[(i+1)*3+c]=A.array[(i+2)*3+c];A.array[(i+2)*3+c]=t;}for(let j=0;j<3;j++)uv.setXY(i+j,p.getX(i+j)/6,(p.getY(i+j)+p.getZ(i+j))/6);}ix.computeVertexNormals();put(m,ix,F);}
  return {frameOf,wall,win,block,mould,put,outline,metres};
}
