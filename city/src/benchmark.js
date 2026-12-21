// Controlled 1440p run. The same harness is injected into the archived baseline.
const benchMode=new URLSearchParams(location.search).has('benchmark');
const benchViews=[[85,48,425,0,-.24],[35,64,100,.32,-.44]];
let benchView=0, benchStart=0, benchLast=0, benchFrames=[], benchResults=[];
function benchSetup(){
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
  camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');
}
function benchFrame(){
  if(!benchMode||benchView>=benchViews.length)return;
  const now=performance.now(),p=$('benchReport');
  if(!benchStart){
    p.textContent='Streaming '+chunks.size+' / '+want.length;
    if(want.some(([,key])=>!chunks.has(key)))return;
    benchStart=now;
  }
  if(now-benchStart<3500){p.textContent='Warming view '+(benchView+1);return;}
  if(benchLast)benchFrames.push(now-benchLast);
  else p.textContent='Measuring view '+(benchView+1);
  benchLast=now;
  if(now-benchStart<11500||benchFrames.length<3)return;
  if(!WEBGPU){
    const gl=renderer.getContext(),pixel=new Uint8Array(4);
    gl.readPixels(1280,720,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(gl.isContextLost()||!pixel[3]){p.textContent='Invalid run - blank framebuffer';benchView=99;return;}
  }
  const n=benchFrames.length,ms=benchFrames.reduce((a,b)=>a+b)/n,I=renderer.info;
  benchFrames.sort((a,b)=>a-b);
  benchResults.push([BACKEND,renderer.domElement.width+'x'+renderer.domElement.height,benchView+1,n+' frames',(1000/ms).toFixed(2)+' fps',ms.toFixed(2)+' ms','p95 '+benchFrames[Math.floor(n*.95)].toFixed(2), (I.render.drawCalls??I.render.calls)+' draws',I.render.triangles+' triangles',I.memory.textures+' textures',I.memory.geometries+' geometries',chunks.size+' chunks',I.memory.total?mib(I.memory.total)+' tracked GPU':'',typeof sceneFootprint==='function'?sceneFootprint(now)+' scene estimate':''].join(' | '));
  benchView++;benchStart=benchLast=0;benchFrames=[];
  if(benchView===benchViews.length)p.textContent='Benchmark complete\n'+benchResults.join('\n');
}
