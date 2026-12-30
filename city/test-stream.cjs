// Run the actual inline worker and scheduler with in-memory browser APIs and no renderer.
const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const slices=fs.readFileSync(__dirname+'/src/slices.js','utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)};
async function exercise(withWorker){
  let script,requests=0,now=1000;
  const cache=new Map();
  class Worker{
    constructor(){
      this.context={postMessage:data=>setImmediate(()=>this.onmessage({data}))};
      vm.runInNewContext(script,this.context);
    }
    postMessage(data){setImmediate(()=>this.context.onmessage({data}))}
  }
  const env={console,assert,performance:{now:()=>now},player:{x:90,z:33},CH:256,quality:{distance:1300},BX0:-9160,BZ0:-9560,BX1:12960,BZ1:8160,
    location:{protocol:'http:'},URL:{createObjectURL:()=>'',revokeObjectURL(){}},
    Blob:class{constructor(parts){script=parts.join('')}},
    Worker:withWorker?Worker:undefined,
    caches:{open:async()=>({match:async k=>cache.get(k)?.clone(),put:async(k,v)=>cache.set(k,v)}),keys:async()=>[]},
    fetch:async key=>{requests++;return new Response(fs.readFileSync(__dirname+'/'+key.split('?')[0]))}};
  await vm.runInNewContext(slice('function partitionPack(','const MAPCOL =')+
    slice('let residentKeys=', 'function skyline()')+`
    // The real step by step builder (src/slices.js) around a stand-in for the block itself.
    var window={},D={},scene={},TGT=scene,G={},held=0;const idle={job:null,jobs:[]},MT=idle,BL=idle,MDB=idle,ST=idle,NSG=idle,PAINT={q:[]},setG=()=>{},dsWarm=()=>{};
    const TURN={n:0,used:false,wait:false};
    function streamTurn(near) { if (!near && TURN.wait && TURN.n & 1) { TURN.wait = false; return false; } return TURN.used = true; } // as in src/speed.js
    function* groundSteps(){yield;return{geometry:{dispose(){}}}}
    function* chunkSteps(key,lite,level){
      const [cx,cz]=key.split('_').map(Number);CK={key};TGT=CK;const b=chunkData(key).b.length;D={key};
      for(let i=0;i<4;i++){yield;assert.equal(CK.key,key);assert.equal(D.key,key);assert.equal(TGT,CK)}
      chunks.set(key,{cx,cz,key,level,b,ground:{geometry:{dispose(){}}}});TGT=scene;
    }
    `+slices+`
    function changeNearTerrain(c,level){c.level=level}
    function unloadChunk(c){unloadBook(c);unloadBody(c)}
    function unloadBook(c,swap){if(swap)held++;else chunks.delete(c.key)}
    function unloadBody(c,swap){if(swap){held--;assert.notEqual(chunks.get(c.key),c)}}
    pendingFree=false;
    (async()=>{
      await gridsReady;assert.equal(io.grids.size,4);
      assert.equal(Boolean(geoWorker),${withWorker});
      for(const x of [90,110,130,2200,-1350,90]){
        player.x=x;computeWant();
        if(x===110)assert(want.some(w=>w[0]>1300));
        await Promise.all([...packs.values()].map(job=>job.p));
        for(let i=0;i<(x===130||x===-1350?4000:200);i++){if(x===130||x===-1350){SLICE.ms=0;const had=chunks.size;stream(performance.now(),1,true);assert.equal(TGT,scene);if(chunks.has(Math.floor(x/CH)+'_0'))assert(chunks.size-had<=1)}else stream(performance.now())}
        assert.equal(SLICE.job,null);assert.equal(held,0);
        assert(want.every(w=>chunks.get(w[1])?.level===w[3]));
        assert(chunks.size<155);assert([...chunks.values()].some(c=>c.b>0));
        assert.equal(io.pending.size,0);
        performance.tick();
      }
      assert(io.hits>0);
      console.log('Worker',!!geoWorker,'cache hits',io.hits,'resident tiles',chunks.size);
    })()`,Object.assign(env,{performance:{now:()=>now,tick:()=>now+=260}}));
}
exercise(true).then(()=>exercise(false)).catch(e=>{console.error(e);process.exitCode=1});
