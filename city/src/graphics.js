// GPU-independent quality settings. Recreate attachments only when applying settings.
const presets={
  Low:{scale:.8,shadow:0,aa:0,ao:0},
  Medium:{scale:1,shadow:1024,aa:0,ao:8},
  High:{scale:1.5,shadow:2048,aa:4,ao:8},
  Ultra:{scale:2,shadow:4096,aa:4,ao:16}
};
const tones={ACES:THREE.ACESFilmicToneMapping,Neutral:THREE.NeutralToneMapping,Reinhard:THREE.ReinhardToneMapping};
const qualityParams=new URLSearchParams(location.search);
const presetName=benchMode?'Ultra':Object.hasOwn(presets,qualityParams.get('quality'))?qualityParams.get('quality'):'High';
const quality={...presets[presetName],tone:'ACES'};
for(const [key,allowed] of Object.entries({shadow:[0,1024,2048,4096],aa:[0,4],tone:Object.keys(tones)})){
  const value=allowed.find(x=>String(x)===qualityParams.get(key));
  if(value!==undefined&&!benchMode)quality[key]=value;
}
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
  fields.quality.onchange=()=>{for(const k of ['shadow','aa'])fields[k].value=presets[fields.quality.value][k]};
  const apply=document.createElement('button');apply.textContent='Apply and reload';form.append(apply);
  form.onsubmit=e=>{
    e.preventDefault();
    const u=new URL(location.href);
    for(const [k,f] of Object.entries(fields))u.searchParams.set(k,f.value);
    reloadView(u);
  };
  form.addEventListener('keydown',e=>{if(e.code!=='KeyP')e.stopPropagation()});
}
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
