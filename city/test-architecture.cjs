const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const source=name=>fs.readFileSync(__dirname+'/src/'+name+'.js','utf8');
const sandbox={quality:{arch:3,rooms:3,wear:3},districtAt:()=> 'Šilainiai',detailSeed:(x,z,f)=>.5,
  detailFrame:(x,y,z,tx,tz,nx,nz)=>({pos:(u,h,d)=>[x+tx*u+nx*d,y+h,z+tz*u+nz*d]}), CK:{}};
vm.createContext(sandbox);
vm.runInContext(['architecture','rooms','bays','arena'].map(source).join('\n')+
  '\nthis.Batch=RoomBatch;this.overrides=archOverrides;',sandbox);
const {archRecord,registerBays,detailBay,CK}=sandbox;
for(const f of [5,9,12,16]){
  const rec=archRecord(-1200,100,2,'panel',3.1*f,false,.86);
  assert.equal(rec.floors,f);assert.equal(rec.era,'estate');assert.equal(rec.condition,'aged');
}
const cfg=archRecord(0,0,2,'panel',15.5,false,.3);
sandbox.ih=()=>.3;
sandbox.overrides.set(cfg.id,{condition:'new'});
assert.equal(archRecord(0,0,2,'panel',15.5,false,.3).wear,.02);
for(const sign of [-1,1]){
  CK.archCells=null;
  registerBays(cfg,0,0,0,12.8,1,0,0,-sign,sign,0,15.5,false);
  const c=[...CK.archCells.values()][0],w=c.walls[0],boxes=[];
  const panes=new sandbox.Batch();
  const sample=new sandbox.Batch();sample.add(()=>[0,0,0],0,0,1,1,0,1,1,0,.5);assert.equal(sample.data[1],3);
  detailBay(w,{box:(...args)=>boxes.push(args)},panes);
  assert.equal(panes.indices.length,4*5*6);
  assert.ok(boxes.every(b=>b.every(Number.isFinite)));
  const [x,y,z,x1,y1,z1,x2,y2,z2]=panes.p;
  assert.ok((x1-x)*(y2-y)*(-sign)>0);assert.ok(Math.abs((x+x1)/2-1.6)<1e-6);
  assert.ok(Math.abs(z+sign*.024)<1e-6);
  const again=new sandbox.Batch();detailBay(w,{box(){}},again);
  assert.deepEqual(again.p,panes.p);assert.deepEqual(again.data,panes.data);
  const shops=new sandbox.Batch();detailBay({...w,shop:true},{box(){}},shops);
  assert.equal(shops.indices.length,(4*4+4)*6);
}
vm.runInContext(source('ridge'),sandbox);
const roof=sandbox.fitRidge([0,0,20,0,20,8,0,8],6,4);
assert.ok(roof[4][0]<roof[5][0]&&roof[4][1]===10);
assert.equal(sandbox.fitRidge([0,0,2,0,10,3],0,4),null);
sandbox.qualityParams=new URLSearchParams();
sandbox.addressIndex=require('./address-index.cjs')();
vm.runInContext(source('perkunas')+'\n'+source('plates'),sandbox);
assert.equal(Object.keys(sandbox.addressIndex).length,7400);
assert.equal(sandbox.addressIndex['-3681,59457,-3651,59316,14'],'Vytauto g. 198');
let arenas=0,houses=0;
for(const name of fs.readdirSync(__dirname+'/packs'))for(const d of Object.values(require('./packs/'+name)))
  for(const rec of d.b){
    const [[o],h]=rec;
    const ring=o[0]===o.at(-2)&&o[1]===o.at(-1)?o.slice(0,-2):o;
    if(sandbox.isArenaFootprint(ring.map(x=>x/10))){assert.equal(h,160);arenas++}
    if(sandbox.isThunderHouse(rec,ring.map(x=>x/10))){assert.equal(h,100);houses++}
  }
assert.equal(arenas,1);
assert.equal(houses,1);
function settings(search,benchMode=false){
  return vm.runInNewContext(source('graphics')+'\nquality',{
    location:{search},localStorage:{getItem:()=>JSON.stringify({frames:0,rooms:1})},URLSearchParams,benchMode,THREE:{}
  });
}
assert.equal(settings('').frames,0);
assert.equal(settings('?quality=High').frames,2);
assert.equal(settings('?quality=Ultra&ao=0').ao,0);
assert.equal(settings('?quality=Low&opacity=90').opacity,46);
assert.equal(settings('?quality=Low&rooms=2').rooms,2);
assert.equal(settings('?quality=Low&rooms=0',true).rooms,3);
const radar=fs.readFileSync(__dirname+'/index.html','utf8').match(/const radarCache=[\s\S]*?(?=const c = \$\('radar'\))/);
assert.ok(radar);
const radarTest={player:{x:1,z:2,yaw:3},waypoint:null};
vm.runInNewContext(radar[0]+'return true;}this.draw=drawRadar;this.cache=radarCache;',radarTest);
assert.ok(radarTest.draw());
assert.equal(radarTest.draw(),undefined);
radarTest.player.yaw++;
assert.ok(radarTest.draw());
radarTest.waypoint=[5,3];
assert.ok(radarTest.draw());
radarTest.cache.dirty=true;
assert.ok(radarTest.draw());
console.log('Graphics overrides, benchmark defaults and radar invalidation OK');
console.log('Verified Perkūno namas and 7400 unambiguous addresses');
console.log('Architecture OK. Two wall orientations, bay layout, shop exclusion, deterministic LOD, estate floors, overrides, unique arena.');
