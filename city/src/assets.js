const io={hits:0,misses:0,active:0,queue:[],pending:new Map(),serial:0,grids:new Map()};
const versions=__CITY_VERSIONS__;
const cacheStore=Promise.resolve().then(async()=>{
  if(location.protocol==='file:'||!globalThis.caches)return;
  const name='kaunas-geo-'+versions.id;
  const c=await caches.open(name);
  for(const k of await caches.keys())if(k.startsWith('kaunas-geo-')&&k!==name)await caches.delete(k);
  return c;
}).catch(()=>null);
async function cityAsset(path,version=versions[path]){
  const cache=await cacheStore;
  const key=path+'?v='+version;
  if(cache){
    const hit=await cache.match(key).catch(()=>null);
    if(hit){io.hits++;return hit}
  }
  io.misses++;
  const r=await fetch(key);
  if(!r.ok)throw Error(path+' '+r.status);
  if(cache)cache.put(key,r.clone()).catch(()=>{});
  return r;
}
function decodeAsset(text,kind,size){
  const data=JSON.parse(text);
  if(kind==='grid')return data.map(n=>[n,terrainIndices(n)]);
  return kind==='pack'?partitionPack(data,size):data;
}
let geoWorker;
function fallbackWorker(){
  geoWorker?.terminate();geoWorker=null;
  for(const job of io.pending.values())job.retry();
  io.pending.clear();
}
try{
  const code=[partitionPack,terrainIndices,decodeAsset].join('\n')+
    '\nonmessage=({data:{id,text,kind,size}})=>{try{const result=decodeAsset(text,kind,size);postMessage({id,result},kind==="grid"?result.map(v=>v[1].buffer):[])}catch(e){postMessage({id,error:e.message})}}';
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  geoWorker=new Worker(url);URL.revokeObjectURL(url);
  geoWorker.onerror=fallbackWorker;
  geoWorker.onmessage=({data:{id,result,error}})=>{
    const job=io.pending.get(id);if(!job)return;
    io.pending.delete(id);if(error)job.reject(Error(error));else job.resolve(result);
  };
}catch{fallbackWorker()}
function prepareAsset(text,kind){
  return new Promise((resolve,reject)=>{
    const retry=()=>{try{resolve(decodeAsset(text,kind,CH))}catch(e){reject(e)}};
    if(!geoWorker)return retry();
    const id=++io.serial;io.pending.set(id,{resolve,reject,retry});
    try{geoWorker.postMessage({id,text,kind,size:CH})}catch{fallbackWorker()}
  });
}
async function geoJSON(path,kind){return prepareAsset(await (await cityAsset(path)).text(),kind)}
const gridSteps=[2,4,8,16].map(m=>Math.ceil(CH/m));
const gridsReady=prepareAsset(JSON.stringify(gridSteps),'grid').then(a=>io.grids=new Map(a));
const chunks=new Map(),packs=new Map();
let CK=null,LITE=false;
const packIndex=new Map();
function dependencies(key){
  if(!packIndex.has(key))packIndex.set(key,sourceKeys(key,CH).filter(pk=>versions['packs/'+pk+'.json']));
  return packIndex.get(key);
}
function pumpPacks(){
  while(io.active<3&&io.queue.length){
    const job=io.queue.shift();
    if(packs.get(job.pk)!==job){job.done();continue}
    io.active++;
    geoJSON('packs/'+job.pk+'.json','pack').then(data=>job.j=data).catch(e=>{
      console.warn('Pack retry',job.pk,e);job.failed=performance.now()+3000;
    }).finally(()=>{io.active--;job.done();pumpPacks()});
  }
}
function loadPack(pk){
  const old=packs.get(pk);
  if(old&&(!old.failed||performance.now()<old.failed))return old;
  const job={pk};job.p=new Promise(resolve=>job.done=resolve);
  packs.set(pk,job);io.queue.push(job);pumpPacks();return job;
}
function chunkData(key){
  const data={b:[],a:[],r:[],t:[],w:[]};
  for(const pk of dependencies(key)){
    const c=packs.get(pk).j[key];
    if(c)for(const k in data)data[k]=data[k].concat(c[k]);
  }
  return data;
}
