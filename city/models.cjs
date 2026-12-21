// Optional authoring tool. The game itself only needs a browser.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const {createHash}=require('crypto');
function validate(file){
  const b=fs.readFileSync(file);
  if(b.length<20||b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(4)!==2||
    b.readUInt32LE(8)!==b.length||b.toString('ascii',16,20)!=='JSON')throw Error('Invalid GLB: '+file);
  const doc=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  if(doc.asset?.version!=='2.0'||!doc.meshes?.length||[...(doc.buffers||[]),...(doc.images||[])].some(a=>a.uri&&!a.uri.startsWith('data:')))
    throw Error('Expected self-contained glTF 2.0 geometry: '+file);
  return {bytes:b.length,hash:createHash('sha256').update(b).digest('hex').slice(0,20),extensions:doc.extensionsUsed||[]};
}
function run(...args){
  const cli=process.env.GLTF_TRANSFORM_JS;
  execFileSync(cli?process.execPath:'gltf-transform',cli?[cli,...args]:args,{stdio:'inherit'});
}
function build(src){
  const out=path.join(__dirname,'models'),manifest={};
  if(!src)throw Error('Specify source directory');
  if(path.resolve(src)===out)throw Error('Keep sources outside the delivery directory');
  fs.mkdirSync(out,{recursive:true});
  for(const name of fs.readdirSync(src).filter(n=>/\.(glb|gltf)$/i.test(n))){
    const input=path.resolve(src,name),id=path.parse(name).name;
    if(!/^[a-zA-Z0-9_-]+$/.test(id)||Object.hasOwn(manifest,id))throw Error('Use unique simple names');
    run('validate',input);
    const variants=manifest[id]={};
    for(const size of [1024,2048,4096]){
      const stage=path.join(out,id+'.stage.glb'),final=path.join(out,id+'-'+size+'.glb');
      run('optimize',input,stage,'--compress','meshopt','--texture-compress','false','--texture-size',String(size),'--simplify','false');
      run('uastc',stage,final,'--level','2');
      run('validate',final);
      const info=validate(final);
      variants[size]={...info,path:'models/'+path.basename(final)};
      fs.unlinkSync(stage);
    }
  }
  if(!Object.keys(manifest).length)throw Error('No glTF sources');
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));
}
if(require.main===module)build(process.argv[2]);
module.exports={validate};
