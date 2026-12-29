const fs=require('fs'),z=require('zlib'),path=require('path');
const files=require('./phase2.cjs').assets(),assets={};
for(const name of Object.keys(files)){
  assets[name]=z.gzipSync(fs.readFileSync(path.join(__dirname,name))).toString('base64');
}
const html=fs.readFileSync(__dirname+'/index.html','utf8');
if(!html.includes('await fetch(key)'))throw Error('Missing asset entry');
const prelude='const cityAssets='+JSON.stringify(assets)+';\n'+`
async function cityFetch(path){
  const data=cityAssets[path];
  if(!data)return fetch(path);
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':path.endsWith('.png')?'image/png':path.endsWith('.webp')?'image/webp':'application/json'}});
}`;
fs.writeFileSync(__dirname+'/Kaunas-3D.html',html.replace('await fetch(key)','await cityFetch(path)').replace('<script type="module">',()=>'<script type="module">\n'+prelude));
