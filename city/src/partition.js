// Pure so the worker, synchronous fallback and geographic regression tests share ownership rules.
function partitionPack(pack, size) {
  const cells = {}, step = size * 10;
  function cell(x,z) {
    const key = Math.floor(x/step)+'_'+Math.floor(z/step);
    return cells[key] ||= {b:[],a:[],r:[],t:[],w:[]};
  }
  for(const [key,src] of Object.entries(pack)){
    const [sx,sz]=key.split('_').map(v=>Number(v)*5000);
    for(let i=0;i<src.t.length;i+=2){
      const x=src.t[i], z=src.t[i+1];
      cell(x,z).t.push(x,z);
    }
    for(const k of ['b','a','r','w'])for(const rec of src[k]){
      const ring=k==='b'||k==='a'?rec[0][0]:rec[0];
      let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
      for(let i=0;i<ring.length;i+=2){
        l=Math.min(l,ring[i]);r=Math.max(r,ring[i]);
        t=Math.min(t,ring[i+1]);b=Math.max(b,ring[i+1]);
      }
      if(k==='b'){cell((l+r)/2,(t+b)/2).b.push(rec);continue}
      // A crossing feature is repeated in all overlapping source tiles.
      // Only the source owning the first point of the new bbox intersection contributes it.
      for(let x=Math.floor(Math.max(sx,l)/step)*step;x<=r&&x<sx+5000;x+=step)
        for(let z=Math.floor(Math.max(sz,t)/step)*step;z<=b&&z<sz+5000;z+=step)
          if(Math.max(l,x)>=sx&&Math.max(t,z)>=sz)cell(x,z)[k].push(rec);
    }
  }
  return cells;
}
function sourceKeys(key,size){
  const [x,z]=key.split('_').map(v=>Number(v)*size), out=[];
  for(let i=Math.floor(x/2000);i*2000<x+size;i++)
    for(let j=Math.floor(z/2000);j*2000<z+size;j++)out.push(i+'_'+j);
  return out;
}
function terrainIndices(n){
  const a=new Uint32Array(6*n*n);
  for(let z=0,i=0;z<n;z++)for(let x=0;x<n;x++){
    const p=z*(n+1)+x;
    a[i++]=p;a[i++]=p+n+1;a[i++]=p+1;
    a[i++]=p+1;a[i++]=p+n+1;a[i++]=p+n+2;
  }
  return a;
}
function lodFor(d,previous,scale=1){
  const limits=[100,300,800,2000].map(x=>x*scale);
  let i=limits.findIndex(x=>d<x);
  if(i<0)i=4;
  if(previous!=null&&i>previous&&d<limits[previous]*1.09)return previous;
  return i;
}
