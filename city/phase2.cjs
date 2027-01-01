const fs=require('fs'),path=require('path'),crypto=require('crypto');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex').slice(0,20);
function assets(){
  const files=fs.readdirSync(__dirname).filter(n=>n.endsWith('.json')||n==='terrain.png')
    .concat(fs.readdirSync(path.join(__dirname,'packs')).filter(n=>n.endsWith('.json')).map(n=>'packs/'+n))
    .concat(fs.readdirSync(path.join(__dirname,'sky')).filter(n=>n.endsWith('.webp')).map(n=>'sky/'+n))
    .concat(fs.readdirSync(path.join(__dirname,'scan')).filter(n=>n.endsWith('.webp')).map(n=>'scan/'+n));
  return Object.fromEntries(files.sort().map(f=>[f,hash(fs.readFileSync(path.join(__dirname,f)))]));
}
module.exports=function phase2(s){
  const files=assets();
  function patch(a,b){
    if(s.split(a).length!==2)throw Error('Missing or ambiguous Phase 2 marker '+a);
    s=s.replace(a,()=>b);
  }
  patch('__CITY_VERSIONS__',JSON.stringify({...files,id:hash(JSON.stringify(files))}));
  patch('roadHash.get(key).push(x, z, ni, k, w);','(roadHash.get(key).owners||=[]).push(CK.key); roadHash.get(key).push(x, z, ni, k, w);');
  patch('const TILE = 400,','const TILE = CH,');
  patch('left: -110, right: 110, top: 110, bottom: -110','left: -quality.shadowRange, right: quality.shadowRange, top: quality.shadowRange, bottom: -quality.shadowRange');
  patch('if (now - lastAdapt > 1500)', 'if (quality.auto && now - lastAdapt > 1500)');
  patch('const prev = PR; if (quality.ao','const prev = PR; if (fps<46 && PR<=.85) viewScale=Math.max(.55,viewScale-.08); else if(fps>58 && PR>=MAXPR) viewScale=Math.min(1,viewScale+.04); if (quality.ao');
  patch('plantAleksotas(pts); plantTrees(pts);',`plantAleksotas(pts);
  if(quality.density<100){
    let j=0;
    for(let i=0;i<pts.length;i+=2)if(ih(Math.round(pts[i]),Math.round(pts[i+1]),17)*100<quality.density){
      pts[j++]=pts[i];pts[j++]=pts[i+1];
    }
    pts.length=j;
  }
  plantTrees(pts);`);
  patch('mesh.castShadow=j!==2;mesh.receiveShadow=true;TGT.add(mesh);',
    'if(j===2 && CK && TGT===CK.group){mesh.computeBoundingSphere();(CK.twigs||=[]).push(mesh)} mesh.castShadow=j!==2;mesh.receiveShadow=true;TGT.add(mesh);');
  patch('function plantTrees(pts){',`function plantTrees(pts){
  if(CK?.level===2&&pts.length){
    const [g,m]=mat('medium-crown',()=>{
      const geo=new THREE.IcosahedronGeometry(1,0);geo.userData.keep=true;
      return [geo,new THREE.MeshStandardMaterial({roughness:1})];
    });
    const batch=new THREE.InstancedMesh(g,m,pts.length/2),obj=new THREE.Object3D(),color=new THREE.Color();
    for(let i=0;i<pts.length;i+=2){
      const x=pts[i],z=pts[i+1],ix=Math.round(x*3),iz=Math.round(z*3);
      const h=7+9*ih(ix,iz,7),w=.35*h*(.84+.33*ih(ix,iz,21));
      obj.scale.set(w,.42*h,w);obj.position.set(x,H(x,z)+h*.6,z);obj.updateMatrix();
      batch.setMatrixAt(i/2,obj.matrix);batch.setColorAt(i/2,color.setHex(0x56733e).multiplyScalar(.7+ih(ix,iz,55)*.6));
    }
    TGT.add(batch);return;
  }`);
  patch('const STEP = 14, nx','const STEP = 10, nx');
  patch('envMapIntensity: 1.1, ior: 1.33, specularIntensity: 1 }); waterDetail(waterMat);',
    'envMapIntensity: [0,.55,1.1][quality.reflections], ior: 1.33, specularIntensity: quality.reflections?1:0 }); if(quality.reflections===2)waterDetail(waterMat);');
  return s;
};
module.exports.assets=assets;
