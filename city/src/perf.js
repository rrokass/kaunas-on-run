// --- performance monitor: a small badge with the backend and frame rate; P (or a click) opens the panel with frame and
// GPU times, draw calls, triangles, memory, render scale and a frame-time graph. Works for both backends.
const PERF = { open: false, hist: new Float32Array(120), hi: 0, t0: 0, last: 0, acc: 0, n: 0, cpu: 0, cpuN: 0, gpu: null, gpuT: 0, ui: 0 };
renderer.info.autoReset = false;
{
  const css = document.createElement('style');
  css.textContent = '#perfb{position:absolute;left:16px;top:34px;font:600 12px Barlow,sans-serif;color:var(--ink);background:var(--panel);backdrop-filter:blur(6px);border:1px solid #ffffff26;border-radius:999px;padding:4px 10px;cursor:pointer;z-index:5}' +
    '#perfb i{font-style:normal;color:var(--acc)}#perfp{position:absolute;left:16px;top:64px;width:min(310px,92vw);max-height:calc(100vh - 80px);overflow:auto;font:500 12px/1.5 Barlow,sans-serif;color:var(--ink);background:var(--panel);backdrop-filter:blur(6px);border-radius:10px;padding:10px 12px;display:none;z-index:5}' +
    '#perfp b{font-weight:600;color:var(--dim);display:inline-block;width:118px}#perfp canvas{display:block;width:100%;height:46px;margin-top:6px;border-radius:4px;background:#0006}#perfp .h{font-weight:700;font-size:13px;margin-bottom:4px}#perfsw{margin-top:8px;width:100%;min-height:30px;font:600 12px Barlow,sans-serif;color:var(--ink);background:#ffffff1f;border:1px solid #ffffff40;border-radius:999px;cursor:pointer}#perfsw:hover{background:#ffffff33}';
  css.textContent+='#gfx{display:grid;gap:6px;border-top:1px solid #fff3;padding-top:10px;margin-top:10px}#gfx label{display:flex;align-items:center;justify-content:space-between}#gfx select,#gfx button{font:inherit;color:inherit;background:#262d34;border:1px solid #ffffff36;padding:4px 8px;border-radius:6px;min-width:118px}#gfx button{color:#121519;background:var(--acc);cursor:pointer;font-weight:700}';
  document.head.appendChild(css);
  const b = document.createElement('button'); b.id = 'perfb'; b.type = 'button'; b.title = 'Performance (P)'; b.setAttribute('aria-expanded', 'false');
  const p = document.createElement('div'); p.id = 'perfp'; p.setAttribute('role', 'status');
  p.innerHTML = '<div class="h">Rendering</div><div id="perft"></div><div style="color:#72cfcb">FPS 0-120 &nbsp; <span style="color:#f2c14e">Frame ms</span></div><canvas id="perfc" width="452" height="92" aria-label="Frame time graph, last 120 frames"></canvas><button id="perfsw" type="button"></button>';
  graphicsMenu(p); $('hud').appendChild(b); $('hud').appendChild(p);
  const toggle = () => { PERF.open = !PERF.open; p.style.display = PERF.open ? 'block' : 'none'; b.setAttribute('aria-expanded', PERF.open); };
  b.onclick = e => { e.stopPropagation(); toggle(); };
  // switch renderer: reloads the page with the other backend (WebGPU is offered only where the browser has it)
  const sw = p.querySelector('#perfsw'); sw.textContent = WEBGPU ? 'Switch to WebGL 2' : 'Switch to WebGPU'; sw.hidden = !WEBGPU && !navigator.gpu;
  sw.onclick = e => { e.stopPropagation(); const u = new URL(location.href); u.searchParams.set('gpu', WEBGPU ? 'webgl' : 'webgpu'); reloadView(u); };
  addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && e.target.tagName !== 'INPUT') toggle(); });
}
const BACKEND = WEBGPU ? (renderer.backend && renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGPU (WebGL 2 backend)') : 'WebGL 2';
function perfBegin() {
  PERF.t0=performance.now();renderer.info.reset();
  if(WEBGPU||!PERF.open)return;
  const gl=renderer.getContext();
  if(PERF.timer===undefined)PERF.timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const ext=PERF.timer;if(!ext)return;
  if(PERF.query&&gl.getQueryParameter(PERF.query,gl.QUERY_RESULT_AVAILABLE)){
    PERF.gpuMs=gl.getParameter(ext.GPU_DISJOINT_EXT)?null:gl.getQueryParameter(PERF.query,gl.QUERY_RESULT)/1e6;
    gl.deleteQuery(PERF.query);PERF.query=null;
  }
  if(!PERF.query&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
    PERF.query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,PERF.query);PERF.timing=true;
  }
}
function cityStats(row){
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem);
  const levels=[0,0,0,0];let visible=0;
  for(const c of chunks.values()){
    levels[c.level]++;
    c.bounds??=new THREE.Box3(new THREE.Vector3(c.cx*CH,-30,c.cz*CH),new THREE.Vector3((c.cx+1)*CH,230,(c.cz+1)*CH));
    if(frustum.intersectsBox(c.bounds))visible++;
  }
  return row('Chunks / in frustum',chunks.size+' / '+visible)+row('LOD 0 / 1 / 2 / 3',levels.join(' / '))+
    row('View range',Math.round(quality.distance*viewScale)+' m')+row('Meshes',PERF.meshes)+
    row('Batches / instances',PERF.batches+' / '+PERF.instances)+row('Geometry est.',mib(PERF.geoBytes))+
    row('Textures est.',mib(PERF.textureBytes))+row('Queued / active packs',io.queue.length+' / '+io.active)+
    row('Pending tiles',want.filter(w=>chunks.get(w[1])?.level!==w[3]).length)+row('Last build',lastBuild.toFixed(1)+' ms')+
    row('Cache hits / reads',io.hits+' / '+(io.hits+io.misses))+row('GPU timer',PERF.gpuMs==null?'Unavailable':PERF.gpuMs.toFixed(2)+' ms');
}
function perfEnd() {
  if(PERF.timing){renderer.getContext().endQuery(PERF.timer.TIME_ELAPSED_EXT);PERF.timing=false}
  const now = performance.now(), cpu = now - PERF.t0, dt = PERF.last ? now - PERF.last : 16.7; PERF.last = now;
  PERF.hist[PERF.hi = (PERF.hi + 1) % PERF.hist.length] = dt; PERF.acc += dt; PERF.n++; PERF.cpu += cpu; PERF.cpuN++;
  // GPU time: how long after this frame's submit the queue drains (WebGPU only; close to the GPU frame time when the GPU is the limit)
  const dev = WEBGPU && renderer.backend.device; if (dev && now - PERF.gpuT > 500) { PERF.gpuT = now; const t0 = performance.now(); dev.queue.onSubmittedWorkDone().then(() => { PERF.gpu = performance.now() - t0; }).catch(() => {}); }
  if (now - PERF.ui < 400) return; PERF.ui = now;
  const fps = 1000 / (PERF.acc / PERF.n), cpuMs = PERF.cpu / PERF.cpuN; PERF.acc = PERF.n = PERF.cpu = PERF.cpuN = 0;
  $('perfb').innerHTML = `${BACKEND.split(' ')[0]} · <i>${fps.toFixed(0)}</i> fps`;
  if (!PERF.open) return;
  const I = renderer.info, w=renderer.domElement.width, h=renderer.domElement.height;
  let worst = 0; for (const v of PERF.hist) worst = Math.max(worst, v);
  const row = (k, v) => `<b>${k}</b>${v}<br>`;
  $('perft').innerHTML = row('Backend', BACKEND) + row('Frame rate', `${fps.toFixed(0)} fps (${(1000 / fps).toFixed(1)} ms)`) + row('Worst of 120', `${worst.toFixed(1)} ms`) +
    row('CPU per frame', `${cpuMs.toFixed(1)} ms`) + row('GPU queue latency', PERF.gpu != null ? `${PERF.gpu.toFixed(1)} ms` : (WEBGPU ? 'measuring…' : 'WebGPU only')) +
    row('Draw calls', (WEBGPU ? I.render.drawCalls : I.render.calls).toLocaleString('en')) + row('Triangles', I.render.triangles.toLocaleString('en')) +
    row('Geometries / textures', `${I.memory.geometries} / ${I.memory.textures}`) + row('Render size', `${w} × ${h} (scale ${PR.toFixed(2)})`) +
    row('Tracked GPU', I.memory.total ? mib(I.memory.total) : 'Unavailable') + row('Scene estimate', sceneFootprint(now)) + cityStats(row) + row('JS heap',performance.memory ? mib(performance.memory.usedJSHeapSize) : 'Unavailable') + row('Shadows', !quality.shadow ? 'Off' : `${sun.shadow.mapSize.x} px, ±${sun.shadow.camera.right} m`) + row('Ambient occlusion', !quality.ao ? 'Off' : AO.cheap ? 'reduced (8 samples)' : 'full (16 samples)');
  const c = $('perfc'), g = c.getContext('2d'), W = c.width, Hc = c.height, top = Math.max(50, worst * 1.1);
  g.clearRect(0, 0, W, Hc); g.strokeStyle = '#ffffff30'; g.lineWidth = 1;
  for (const ms of [16.7, 33.3]) { const y = Hc - ms / top * Hc; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = '#f2c14e'; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i < PERF.hist.length; i++) { const v = PERF.hist[(PERF.hi + 1 + i) % PERF.hist.length], x = i / (PERF.hist.length - 1) * W, y = Hc - Math.min(v, top) / top * Hc; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  g.strokeStyle='#72cfcb';g.beginPath();
  for(let i=0;i<PERF.hist.length;i++){
    const ms=PERF.hist[(PERF.hi+1+i)%PERF.hist.length];
    const x=i/(PERF.hist.length-1)*W,y=Hc*(1-Math.min(1,ms?1000/ms/120:0));
    if(i)g.lineTo(x,y);else g.moveTo(x,y);
  }
  g.stroke();
}
if (window.__W) { window.__S = scene; window.__C = camera; window.__R = renderer; } /* ?gpudebug=1 */

function mib(n){return (n/1048576).toFixed(1)+' MiB'}
// Unique geometry arrays and material maps, excluding driver overhead and render targets.
function sceneFootprint(now){
  if(PERF.bytes && now-PERF.scanned<3000)return PERF.bytes;
  const arrays=new Set(),textures=new Set(),materials=new Set();
  let bytes=0,textureBytes=0,meshes=0,batches=0,instances=0;
  function attr(a){
    const data=a?.array;
    if(data&&!arrays.has(data)){arrays.add(data);bytes+=data.byteLength}
  }
  scene.traverse(o=>{
    if(!o.geometry)return;meshes++;if(o.isInstancedMesh){batches++;instances+=o.count}
    for(const a of Object.values(o.geometry.attributes))attr(a);
    attr(o.geometry.index);attr(o.instanceMatrix);attr(o.instanceColor);
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m||materials.has(m))continue;materials.add(m);
      for(const t of Object.values(m)){
        if(!t?.isTexture||t.isRenderTargetTexture||textures.has(t.source)||!t.image?.width)continue;
        textures.add(t.source);
        textureBytes+=t.image.width*t.image.height*(t.type===THREE.HalfFloatType?8:4)*(t.generateMipmaps?4/3:1);
      }
    }
  });
  Object.assign(PERF,{scanned:now,geoBytes:bytes,textureBytes,meshes,batches,instances});return PERF.bytes=mib(bytes+textureBytes);
}
