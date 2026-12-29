// Fit a short hip ridge to an existing four-corner pitched footprint.
// Keep the original apex construction on irregular, concave or religious plans.
function fitRidge(o,top,rise){
  if(o.length!==8)return null;
  const p=Array.from({length:4},(_,i)=>[o[2*i],top,o[2*i+1]]);
  const side=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
  if(side(p[0],p[1])<side(p[1],p[2]))p.push(p.shift());
  const [a,b,c,d]=p,L=side(a,b),W=side(a,d);
  if(W<3||L<1.22*W||Math.abs(side(c,d)-L)>.08*L||Math.abs(side(b,c)-W)>.08*W||
     Math.abs(side(a,c)-side(b,d))>.08*W||side(a,c)<L)return null;
  const h=top+Math.min(rise,.53*W),f=.38*W/L;
  const mid=(u,v)=>[(u[0]+v[0])/2,h,(u[2]+v[2])/2];
  const l=mid(a,d),r=mid(b,c),mix=(u,v,k)=>u.map((e,i)=>e+(v[i]-e)*k);
  return [a,b,c,d,mix(l,r,f),mix(r,l,f)];
}
function roofRidge(out,o,top,rise,col,scale){
  const pts=fitRidge(o,top,rise);
  if(!pts)return false;
  const [a,b,c,d,l,r]=pts;
  for(const tri of [[a,b,r],[a,r,l],[b,c,r],[c,d,l],[c,l,r],[d,a,l]])
    upTri(out,...tri,col,scale);
  if(!LITE&&quality.arch>0){
    CK.detail.beam(l,r,.17,0x904930);
    const x=l[0]*.73+r[0]*.27,z=l[2]*.73+r[2]*.27;
    if(detailSeed(x,z,24)<.62){
      CK.detail.box(x,l[1]+.28,z,.62,1.58,.59,0,0x804332);
      CK.detail.box(x,l[1]+1.11,z,.75,.14,.72,0,0x5c5148);
      CK.detail.box(x,l[1]+1.22,z,.44,.12,.43,0,0x303133);
    }
  }
  return true;
}
