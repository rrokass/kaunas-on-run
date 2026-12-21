// Optional self-contained GLBs. Existing landmarks are procedural and stay in their builders.
let modelLoader;
async function loadCityModel(variants,level=0){
  const choice=variants[level===0?4096:level===1?2048:1024]||variants[1024];
  if(!choice)throw Error('No model variant');
  if(!modelLoader)modelLoader=(async()=>{
    const [{GLTFLoader},{KTX2Loader},{MeshoptDecoder}]=await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),import('three/addons/loaders/KTX2Loader.js'),
      import('three/addons/libs/meshopt_decoder.module.js')]);
    const ktx=new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/basis/');
    if(ktx.detectSupportAsync)await ktx.detectSupportAsync(renderer);else ktx.detectSupport(renderer);
    return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
  })();
  const [loader,res]=await Promise.all([modelLoader,cityAsset(choice.path,choice.hash)]);
  return (await loader.parseAsync(await res.arrayBuffer(),'')).scene;
}
