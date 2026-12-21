const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const lib=read('src/partition.js');
const {partitionPack,sourceKeys,lodFor,terrainIndices}=vm.runInNewContext(lib+';({partitionPack,sourceKeys,lodFor,terrainIndices})');
const files=fs.readdirSync(__dirname+'/packs');
let before=0,after=0,trees=0;
const sizes=[192,256,384,500,512];
for(const f of files){
  const pack=JSON.parse(read('packs/'+f));
  const src=Object.values(pack),count=(rows,k)=>rows.reduce((n,c)=>n+c[k].length,0);
  before+=count(src,'b');trees+=count(src,'t')/2;
  for(const size of sizes){
    const tiles=partitionPack(pack,size),rows=Object.values(tiles);
    if(size===256)after+=count(rows,'b');
    for(const k of ['b','t'])assert.equal(count(rows,k),count(src,k));
    for(const key in tiles)assert(sourceKeys(key,size).includes(f.slice(0,-5)),f+' '+key+' '+size);
    if(size===500)for(const key in pack)for(const k of ['a','w','r'])assert.equal(tiles[key]?.[k].length||0,pack[key][k].length);
  }
}
assert.equal(before,after);
console.log('Packs',files.length,'buildings',before,after,'mapped trees',trees);
const road=[[-15000,0,20000,0],80,0],cross={};
for(let i=-3;i<=4;i++)cross[i+'_0']={b:[],t:[],r:[road],a:[],w:[]};
for(const size of sizes){
  const tiles=partitionPack(cross,size);
  for(let i=Math.floor(-1500/size);i<=Math.floor(2000/size);i++)assert.equal(tiles[i+'_0'].r.length,1);
  for(const step of [2,4,8,16]){
    const n=Math.ceil(size/step),indices=terrainIndices(n);
    assert.equal(indices.length,n*n*6);
    assert(indices.every(i=>i<(n+1)**2));
  }
}
assert.deepEqual([0,100,300,800,2000].map(d=>lodFor(d)),[0,1,2,3,4]);
assert.equal(lodFor(310,1),1);assert.equal(lodFor(330,1),2);assert.equal(lodFor(380,null,1.6),1);
const base=read('phase1-test.html'),next=read('index.html');
const views=vm.runInNewContext(read('src/benchmark.js').split('let benchView')[0]+';benchViews',{URLSearchParams,location:{search:''}});
function simulate(html,old,distance=1300){
  const start=html.indexOf('let want = []'),end=html.indexOf('function stream(now',start);
  assert(start>0&&end>start);
  const scope={CH:old?500:256,player:{x:0,z:0},BX0:-9160,BZ0:-9560,BX1:12960,BZ1:8160,
    flying:false,quality:{distance},chunks:new Map(),packs:new Map(),residentKeys:null,dependencies:vm.runInNewContext(lib+';const cache=new Map();key=>{if(!cache.has(key))cache.set(key,sourceKeys(key,256));return cache.get(key)}'),loadPack:()=>{},packKey:k=>k,performance};
  if(!old){
    const schedule=html.slice(start,end);
    assert(schedule.includes('function computeWant'));
  }
  const get=vm.runInNewContext(lib+'\n'+html.slice(start,end)+'\n()=>{computeWant();return want}',scope);
  function run(x,z){Object.assign(scope.player,{x,z});return get()}
  return views.map(([x,y,z,,,label],i)=>{
    const samples=[];
    for(let j=0;j<110;j++){
      const t=performance.now(),w=run(x+(i===7?j*6.4:0),z);
      if(j>=10)samples.push([performance.now()-t,w.length,w.filter(v=>v[2]).length]);
    }
    const avg=i=>samples.reduce((a,v)=>a+v[i],0)/samples.length;
    return [label,+avg(0).toFixed(3),avg(1),avg(2),+(avg(2)*scope.CH**2/1e6).toFixed(3)];
  });
}
console.log('Scheduler CPU ms, requested tiles, full tiles, full km2');
console.log('Phase 1',simulate(base,true));console.log('Phase 2',simulate(next,false));
console.log('Phase 2, 2 km',simulate(next,false,2000));console.log('All checks passed');
