// Strict spatial join against the subset of original OSM ways retained in tools/data.
// Only publish street, number and matching local key. Ignore contact and occupant fields.
const fs=require('node:fs'),path=require('node:path');
module.exports=function addresses(){
  const raw=path.join(__dirname,'../tools/data/osm/tiles'),packs=path.join(__dirname,'packs');
  const ways=new Map(),output={},mx=111320*Math.cos(54.8972*Math.PI/180);
  for(const name of fs.readdirSync(raw).filter(n=>n.endsWith('.json')).sort()){
    for(const {type,tags,geometry} of JSON.parse(fs.readFileSync(path.join(raw,name))).elements){
      if(type!=='way'||!tags?.building||!geometry?.length)continue;
      const street=tags['addr:street'],number=tags['addr:housenumber'];
      if(!street||!number||!/^\d{1,4}[A-Za-z]?$/.test(number)||!/^[-\p{L} .0-9]+$/u.test(street))continue;
      const ring=geometry.flatMap(({lon,lat})=>[Math.round((lon-23.8861)*mx*10),Math.round((54.8972-lat)*1105740)]);
      const key=ring.join(),value=street+' '+number;
      ways.set(key,ways.has(key)&&ways.get(key)!==value?null:value);
    }
  }
  for(const file of fs.readdirSync(packs).filter(n=>n.endsWith('.json')).sort()){
    for(const {b} of Object.values(JSON.parse(fs.readFileSync(path.join(packs,file)))))for(const [[ring]] of b){
      const label=ways.get(ring.join()),key=ring.slice(0,4).join()+','+ring.length;
      if(Object.hasOwn(output,key))output[key]=null;
      else output[key]=label||null;
    }
  }
  return Object.fromEntries(Object.entries(output).filter(([,label])=>label));
};
if(require.main===module)console.log('Exact address matches',Object.keys(module.exports()).length);
