// GPU-independent quality settings. Recreate attachments only when applying settings.
const presets={
  Low:{scale:.8,shadow:0,aa:0},
  Medium:{scale:1,shadow:1024,aa:0},
  High:{scale:1.5,shadow:2048,aa:4},
  Ultra:{scale:2,shadow:4096,aa:4}
};
const archFields={
  frames:['Window geometry',[0,1,2,3]],ao:['AO samples',[0,8,12,16]],
  arch:['Architecture',[0,1,2,3]],rooms:['Interiors',[0,1,2,3]],wear:['Weathering',[0,1,2,3]],
  facadeSize:['Façade px',[512,1024,2048,4096]],glass:['Glass reflection %',[8,14,20,28]],
  furniture:['Street detail %',[30,60,85,100]],filtering:['Anisotropy',[2,4,8,16]]
};
// Phase 4. [label, [Low, Medium, High, Ultra], names shown for the values, unit]
const envFields={
  treeQ:['Tree quality',[0,1,2,3],['Basic','Medium','Detailed','Maximum']],
  density:['Tree density',[40,65,90,100],,'%'],
  grass:['Grass density',[15,40,75,100],,'%'],
  grassDist:['Grass distance',[15,30,60,100],,' m'],
  treeDist:['Tree distance',[250,500,1000,1500],,' m'],
  wind:['Wind',[0,1,2,3],['Basic','Medium','Advanced','Full']],
  waterQ:['Water quality',[0,1,2,3],['Basic','Normal maps','Advanced','Maximum']],
  reflections:['Water reflections',[0,1,2,3],['Sky','Planar low','Planar','Planar high']],
  mirror:['Street reflections',[0,1,2,3],['Off','Planar low','Planar','Planar high']],
  volLight:['Volumetric light',[0,1,2,3],['Off','Street lamps','Lamps and sun','Lamps and sun, fine']],
  ripples:['Ripple simulation',[0,1,2,3],['Off','Coarse','Fine','Finest']],
  refraction:['Water refraction',[0,1,2,3],['Off','Basic','Enabled','Advanced']],
  terrainQ:['Terrain quality',[0,1,2,3],['Low','Medium','High','Ultra']],
  terrainTex:['Terrain textures',[256,512,1024,2048],['256','512','1K','2K']],
  noise:['Surface noise',[0,1,2,3],['Off','Broad patches','Photographed grain','Photographed, finest']],
  softShadow:['Soft shadows',[0,1,2,3],['Off','Basic','High','Ultra']],
  vegShadow:['Vegetation shadows',[0,1,2,3],['Off','Limited','Enabled','Enhanced']],
  scatter:['Atmosphere quality',[0,1,2,3],['Basic','Medium','High','Ultra']],
  volFog:['Volumetric fog',[0,0,1,2],['Off','Off','Limited','Enabled']],
  particles:['Particles',[0,1,2,3],['Off','Low','Medium','High']],
  leafTrans:['Leaf transmission',[0,1,2,3],['Off','Basic','Enabled','Enhanced']],
  interact:['Ground interaction',[0,1,2,3],['Off','Basic','Enabled','Enhanced']]
};
const allFields={...archFields,...envFields};
Object.values(presets).forEach((p,i)=>{for(const [k,[,v]] of Object.entries(allFields))p[k]=v[i]});
const tones={ACES:THREE.ACESFilmicToneMapping,Neutral:THREE.NeutralToneMapping,Reinhard:THREE.ReinhardToneMapping};
const qualityParams=new URLSearchParams(location.search);
if(!benchMode)try{
  const saved=JSON.parse(localStorage.getItem('kaunas.graphics.2')||'{}');
  for(const [key,value] of Object.entries(saved))if(!qualityParams.has(key)&&
    !(new URLSearchParams(location.search).has('quality')&&['shadow','aa',...Object.keys(allFields)].includes(key)))qualityParams.set(key,value);
}catch{}
const presetName=benchMode?(presets[qualityParams.get('benchquality')]?qualityParams.get('benchquality'):'Ultra'):Object.hasOwn(presets,qualityParams.get('quality'))?qualityParams.get('quality'):'High';
const quality={...presets[presetName],tone:'ACES'};
for(const [key,[,values]] of Object.entries(allFields))if(!benchMode&&qualityParams.has(key)&&values.includes(+qualityParams.get(key)))quality[key]=+qualityParams.get(key);
for(const [key,allowed] of Object.entries({shadow:[0,1024,2048,4096],aa:[0,4],tone:Object.keys(tones)})){
  const value=allowed.find(x=>String(x)===qualityParams.get(key));
  if(value!==undefined&&!benchMode)quality[key]=value;
}
for(const [k,values,def] of [
  ['distance',[800,1300,1600,2000],2000],['shadowRange',[60,110,180,250],110],
  ['auto',[0,1],1],
  ['exposure',[70,85,100,115,130],100],['opacity',[25,35,46,60,75],46]
])quality[k]=benchMode?(k==='distance'?1300:def):(values.find(v=>String(v)===qualityParams.get(k))??def);
function graphicsMenu(panel){
  const form=document.createElement('form');
  form.id='gfx';panel.appendChild(form);
  const fields={};
  function field(key,label,values,current){
    const row=document.createElement('label');row.textContent=label;
    const input=fields[key]=document.createElement('select');
    for(const [value,name] of Object.entries(values))input.add(new Option(name,value));
    input.value=String(current); row.append(input); form.append(row);
  }
  field('quality','Quality',Object.fromEntries(Object.keys(presets).map(x=>[x,x])),presetName);
  field('shadow','Shadows',{0:'Off',1024:'1024',2048:'2048',4096:'4096'},quality.shadow);
  field('aa','Anti-aliasing',{0:'Off',4:'4× MSAA'},quality.aa);
  field('tone','Tone mapping',{ACES:'ACES',Neutral:'Neutral',Reinhard:'Reinhard'},quality.tone);
  field('auto','Performance',{0:'Manual',1:'Adaptive'},quality.auto);
  field('distance','View distance',{800:'800 m',1300:'1300 m',1600:'1600 m',2000:'2 km'},quality.distance);
  field('shadowRange','Shadow radius',{60:'60 m',110:'110 m',180:'180 m',250:'250 m'},quality.shadowRange);
  field('exposure','Exposure',{70:'70%',85:'85%',100:'100%',115:'115%',130:'130%'},quality.exposure);
  field('opacity','New glazing opacity',{25:'25%',35:'35%',46:'46%',60:'60%',75:'75%'},quality.opacity);
  for(const [k,[label,values]] of Object.entries(archFields))
    field(k,label,Object.fromEntries(values.map(v=>[v,values[0]===0&&k!=='ao'?['Off','Basic','High','Full'][v]:String(v||'Off')])),quality[k]);
  const head=document.createElement('div');head.className='h';head.textContent='Environment';form.append(head);
  environmentMenu(form);
  for(const [k,[label,values,names,unit]] of Object.entries(envFields))
    field(k,label,Object.fromEntries(values.map((v,i)=>[v,names?names[i]:v+unit])),quality[k]);
  fields.quality.onchange=()=>{for(const k of ['shadow','aa',...Object.keys(allFields)])fields[k].value=presets[fields.quality.value][k]};
  const apply=document.createElement('button');apply.textContent='Apply and reload';form.append(apply);
  form.onsubmit=e=>{
    e.preventDefault();
    const u=new URL(location.href);
    for(const [k,f] of Object.entries(fields))u.searchParams.set(k,f.value);
    try{localStorage.setItem('kaunas.graphics.2',JSON.stringify(Object.fromEntries(Object.keys(fields).map(k=>[k,fields[k].value]))))}catch{}
    reloadView(u);
  };
  form.addEventListener('keydown',e=>{if(e.code!=='KeyP')e.stopPropagation()});
}
// The browser's graphics process can die (driver crash, driver reset). The canvas then stays white for good, so the game says what happened and starts again at the same place.
// Twice within ten minutes by itself (the second time WebGPU gives way to WebGL); after that it waits for a click, so that it can never end in a loop.
function graphicsLost(why){
  if(graphicsLost.on||benchMode)return;graphicsLost.on=true;const now=Date.now();let L=[];
  try{L=JSON.parse(sessionStorage.getItem('city.lost')||'[]').filter(t=>now-t<6e5)}catch{}
  L.push(now);try{sessionStorage.setItem('city.lost',JSON.stringify(L))}catch{}
  console.warn('Graphics context lost ('+L.length+')',why||'');
  const u=new URL(location.href),stop=L.length>2;if(WEBGPU&&L.length>1)u.searchParams.set('gpu','webgl');
  const go=()=>{if(window.cityReady)reloadView(u);else location.replace(u.href)};
  document.exitPointerLock?.();const o=document.createElement('div');o.id='lost';o.setAttribute('role','alert');
  o.style.cssText='position:fixed;inset:0;z-index:20;display:grid;place-items:center;background:#15171b;color:#eee;text-align:center;font:18px/1.5 Barlow,sans-serif';
  o.innerHTML='<div style="max-width:34em;padding:24px"><h1 style="font:700 34px/1.1 Barlow Condensed,sans-serif;margin:0 0 10px">The graphics driver stopped</h1><p>'+(stop?'It has now stopped '+L.length+' times in a few minutes. The fault lies in the graphics driver or the computer, not in your settings. Restarting the browser often helps.':'The game is starting again and will take you back to the same place.')+'</p></div>';
  if(stop){const b=document.createElement('button');b.type='button';b.textContent='Start again';b.style.cssText='font:inherit;padding:10px 22px;border:0;border-radius:8px;background:#f2b843;color:#15171b;cursor:pointer';b.onclick=go;o.firstChild.append(b)}else setTimeout(go,1800);
  document.body.append(o);
}
// Browsers keep a page one has left for some minutes, with all its graphics memory (4 to 6 GB here); a few reloads could fill the card. The memory is given back at once, and a page called back from that store starts anew.
globalThis.addEventListener?.('pagehide',()=>{graphicsLost.on=true;try{if(WEBGPU)renderer.backend.device.destroy();else renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext()}catch{}});
globalThis.addEventListener?.('pageshow',e=>{if(e.persisted)location.reload()});
function reloadView(url){
  try{sessionStorage.setItem('city.graphics.resume',JSON.stringify({player,flying,hour:$('hour').value,waypoint}))}catch{}
  location.replace(url.href);
}
function resumeView(){
  if(benchMode)return;
  try{
    const state=JSON.parse(sessionStorage.getItem('city.graphics.resume'));
    if(!state)return;
    sessionStorage.removeItem('city.graphics.resume');
    if(state.flying!==flying)toggleFly();
    Object.assign(player,state.player);waypoint=state.waypoint;
    $('hour').value=state.hour;setHour(+state.hour);
  }catch(e){console.warn('Cannot restore viewpoint',e)}
}
