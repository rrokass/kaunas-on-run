// Controlled 1440p run. The same harness is injected into the archived baseline.
const benchMode=new URLSearchParams(location.search).has('benchmark');
const benchViews=[
  [85,48,425,0,-.24,'Bridge'],[35,64,100,.32,-.44,'Old Town'],
  [1750,45,58,-1.48,-.22,'Laisves'],[2040,100,-588,.3,-.38,'Zaliakalnis'],
  [-1350,110,-3980,.32,-.35,'Silainiai'],[27,100,704,0,-.4,'Aleksotas trees'],
  [-185,80,-82,-.6,-.4,'Historic architecture'],[950,62,70,-1.57,-.28,'Fast traversal']
];
// Identical harness for the archived and current portable files.
const archParams=new URLSearchParams(location.search);
const archShots=[], archSites=[
 [56,65,1.18,'Rotušės aikštė'],[122.2,14.8,-1.92,'Vilniaus g.'],
 [1750,58,-1.48,'Laisvės al.'],[-45,-145,.18,'Kauno pilis'],
 [2784,-1193,-2.14,'Žaliakalnis'],[-1279,-2052,-1.23,'Šilainiai'],
 [5461,-2419,-.68,'Dainava'],[3182,2621,.33,'Šančiai'],
 [1840,675,Math.PI-.28,'Žalgiris Arena'],[2897,1136,-2.33,'Geležinkelio stotis']
];
const archTest=archParams.has('architectureTest');
const stability=archTest&&archParams.has('soak');
const archErrors=new Set(),stabilityRows=[];
let stabilityStart=0,stabilityPass=0;
if(benchMode&&archTest){
  const record=msg=>{if(archErrors.size<20)archErrors.add(String(msg).slice(0,320))};
  addEventListener('error',event=>record(event.message||event.target?.src||'Resource error'),true);
  addEventListener('unhandledrejection',event=>record(event.reason));
  const log=console.error;
  console.error=(...args)=>{record(args.join(' '));log.apply(console,args)};
}
function finishStability(panel,elapsed){
  const data={backend:BACKEND,elapsed,errors:[...archErrors],samples:stabilityRows};
  const a=document.createElement('a');
  a.download='Kaunas-stability.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.textContent='Save stability report';a.style.color='yellow';
  panel.textContent='Stability complete '+Math.round(elapsed/1000)+' seconds, '+archErrors.size+' errors. ';
  panel.append(a);a.click();
}
if(archTest){
  const full=archParams.has('full');
  const supplemental=archParams.has('house');
  if(supplemental)archSites.splice(0,archSites.length,[33.6,194,.32,'Perkūno namas'],[-139,5219,2.18,'Lygumų g.']);
  benchViews.length=0;
  for(const [x,z,yaw,label] of archSites){
    for(const hour of full?[14,22]:[14])for(const [height,pitch] of full?[[1.7,.1],[1.22,.04],[65,-.59]]:[[1.7,.1]])
      benchViews.push([x,height,z,yaw,supplemental&&height<2?(x>0?.37:.16):pitch,label+' '+height+'m '+hour+'h',hour]);
  }
}
function captureArch(){
  const c=document.createElement('canvas');c.width=1280;c.height=720;
  c.getContext('2d').drawImage(renderer.domElement,0,0,1280,720);
  archShots.push(c.toDataURL('image/jpeg',.9));
}
function reportArch(panel){
  const id=archParams.get('architectureTest')==='before'?'before':'after';
  const data=benchResults.map((r,i)=>'<p>'+r+'</p><img width="100%" src="'+archShots[i]+'">').join('');
  const a=document.createElement('a');a.textContent='Save comparison frames';
  a.href=URL.createObjectURL(new Blob(['<!doctype html><meta charset="utf-8"><title>Kaunas '+id+'</title><h1>Kaunas '+id+'</h1>',data],{type:'text/html'}));
  a.download='Kaunas-'+id+(archParams.has('house')?'-house':archParams.has('full')?'-full':'')+(archParams.has('release')?'-release':'')+'.html';a.style.color='yellow';panel.prepend(a);
  panel.style.maxHeight='72vh';panel.style.overflow='auto';
  a.click();
}

let benchView=0, benchStart=0, benchLast=0, benchFrames=[], benchResults=[];
function benchSetup(){
  stabilityStart=performance.now();
  renderer.domElement.addEventListener('webglcontextlost',()=>{document.getElementById('benchReport').textContent='Invalid run - context lost';benchView=99;});
  PR=1;
  renderer.setPixelRatio(1);renderer.setSize(2560,1440,false);
  composer.setPixelRatio(1);composer.setSize(2560,1440);
  camera.aspect=16/9;camera.updateProjectionMatrix();
  const panel=document.createElement('pre');panel.id='benchReport';
  panel.style.cssText='position:fixed;bottom:0;left:0;z-index:1000;background:#111e;color:white;padding:12px;white-space:pre-wrap';
  document.body.appendChild(panel);
  $('load')?.remove();
}
function benchCamera(){
  if(!benchMode||benchView>=benchViews.length)return;
  const [x,y,z,yaw,pitch]=benchViews[benchView];
  const offset=!archTest&&benchView===7&&benchStart?Math.max(0,performance.now()-benchStart-3500)*.08:0;
  if(!benchStart&&(player.x!==x||player.z!==z)){
    lastWant=-Infinity;pendingFree=false;
    // Keep speed prediction from treating a camera cut as driving.
    if(typeof motion!=='undefined')motion.time=0;
  }
  player.x=x+offset;player.z=z;
  if(archTest&&+document.getElementById('hour').value!==benchViews[benchView][6]){document.getElementById('hour').value=benchViews[benchView][6];setHour(benchViews[benchView][6]);}
  camera.position.set(player.x,archTest?groundAt(x,z)+y:y,z);camera.rotation.set(pitch,yaw,0,'YXZ');
}
function benchFrame(){
  if(!benchMode||benchView>=benchViews.length)return;
  const now=performance.now(),p=$('benchReport');
  if(!benchStart){
    p.textContent='Streaming '+chunks.size+' / '+want.length+' view '+(benchView+1);
    if(want.some(([,key,,level])=>!chunks.has(key)||(level!==undefined&&chunks.get(key).level!==level)))return;
    benchStart=now;
  }
  if(now-benchStart<(archTest&&archParams.has('quick')?1200:3500)){p.textContent='Warming view '+(benchView+1);return;}
  if(benchLast)benchFrames.push(now-benchLast);
  else p.textContent='Measuring view '+(benchView+1);
  benchLast=now;
  if(now-benchStart<(archTest&&archParams.has('quick')?3400:11500)||benchFrames.length<3)return;
  if(!WEBGPU){
    const gl=renderer.getContext(),pixel=new Uint8Array(4);
    gl.readPixels(1280,720,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(gl.isContextLost()||!pixel[3]){p.textContent='Invalid run - blank framebuffer';benchView=99;return;}
  }
  const n=benchFrames.length,ms=benchFrames.reduce((a,b)=>a+b)/n,I=renderer.info;
  benchFrames.sort((a,b)=>a-b);
  const slow=benchFrames.slice(-Math.ceil(n/100));
  benchResults.push([BACKEND,renderer.domElement.width+'x'+renderer.domElement.height,benchViews[benchView][5],n+' frames','low '+(1000*slow.length/slow.reduce((a,b)=>a+b)).toFixed(1),'p99 '+benchFrames[Math.floor(n*.99)].toFixed(2),(1000/ms).toFixed(2)+' fps',ms.toFixed(2)+' ms','p95 '+benchFrames[Math.floor(n*.95)].toFixed(2), (I.render.drawCalls??I.render.calls)+' draws',I.render.triangles+' triangles',I.memory.textures+' textures',I.memory.geometries+' geometries',chunks.size+' chunks',I.memory.total?mib(I.memory.total)+' tracked GPU':'',typeof sceneFootprint==='function'?sceneFootprint(now)+' scene estimate':''].join(' | '));
  if(archTest&&!stabilityPass)captureArch();
  if(stability)stabilityRows.push({elapsed:Math.round(now-stabilityStart),view:benchView,pass:stabilityPass,heap:performance.memory?.usedJSHeapSize,summary:benchResults.at(-1)});
  benchView++;benchStart=benchLast=0;benchFrames=[];
  if(stability&&now-stabilityStart>=1800000&&stabilityPass){
    benchView=benchViews.length;finishStability(p,now-stabilityStart);return;
  }
  if(benchView===benchViews.length)p.textContent='Benchmark complete\n'+benchResults.join('\n');
  if(archTest&&benchView===benchViews.length&&!stabilityPass)reportArch(p);
  if(stability&&benchView===benchViews.length){
    stabilityPass++;benchView=0;benchResults=[];
    archShots.length=0;
  }
}
