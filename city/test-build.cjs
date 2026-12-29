const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),z=require('zlib');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
for(const f of ['index.html','Kaunas-3D.html','phase1-test.html']){
  const script=read(f).split('<script type="module">')[1].split('</script>')[0];
  require('child_process').execFileSync(process.execPath,['--input-type=module','--check'],{input:script});
  if(f==='Kaunas-3D.html'){
    const assets=JSON.parse(script.split('const cityAssets=')[1].split(';')[0]);
    for(const k of Object.keys(require('./phase2.cjs').assets())){
      assert.deepEqual(z.gunzipSync(Buffer.from(assets[k],'base64')),fs.readFileSync(__dirname+'/'+k));
    }
  }
  console.log(f,'OK');
}
const terrain=read('src/ground.js').split('function groundMesh')[1].split('function buildGround')[0];
const context={THREE:{
  BufferGeometry:class{attributes={};setAttribute(k,v){this[k]=this.attributes[k]=v}setIndex(i){this.index=i}computeVertexNormals(){this.setAttribute('normal',{array:new Float32Array(this.position.array.length),setXYZ(i,x,y,z){this.array.set([x,y,z],i*3)}})}},
  BufferAttribute:class{constructor(a){this.array=a}},Mesh:class{constructor(g){this.geometry=g}}
},io:{grids:new Map()},H:(x,z)=>Math.sin(x/30)+Math.cos(z/20)};
const {grid,make}=vm.runInNewContext(read('src/partition.js')+'\nfunction groundMesh'+terrain+';({grid:terrainIndices,make:groundMesh})',context);
function mesh(x,n){
  context.G={x0:x,z0:-256,w:256,d:256};context.io.grids.set(n,grid(n));
  const g=make(n,{}).geometry;
  assert(g.position.array.every(Number.isFinite));
  assert.equal(g.index.length,6*n*n+24*n);
  assert(g.index.every(i=>i<g.position.array.length/3));
  g.position.array.normals=g.normal.array;return g.position.array;
}
for(const n of [128,64,32]){
  const a=mesh(-256,n),b=mesh(0,n/2);
  for(let j=0;j<=n/2;j++){
    const i=3*(j*2*(n+1)+n),k=3*j*(n/2+1);
    assert.deepEqual(a.slice(i,i+3),b.slice(k,k+3));
    assert.deepEqual(a.normals.slice(i,i+3),b.normals.slice(k,k+3)); // equal light on both sides of a chunk border
    assert(Math.abs(Math.hypot(...a.normals.slice(i,i+3))-1)<1e-5);
  }
}
console.log('Mixed LOD shared edge samples and skirt indices OK');
