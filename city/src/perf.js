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
    row('Cache hits / reads',io.hits+' / '+(io.hits+io.misses))+envStats(row)+row('GPU timer',PERF.gpuMs==null?'Unavailable':PERF.gpuMs.toFixed(2)+' ms');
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
  if(window.__W)Object.defineProperty(window,"__BXZ",{get:()=>[BX0,BZ0]});window.__carsAt=(x,z)=>{const L=[];for(const C of chunks.values())if(C.cars)for(const c of C.cars)L.push([CARS[c.m][0],+c.x.toFixed(1),+c.z.toFixed(1),+Math.hypot(c.x-x,c.z-z).toFixed(1)]);return L.sort((a,b)=>a[3]-b[3]);};window.__car=(m,x,z,tx,tz,c)=>{for(const C of chunks.values())if(Math.floor(x/CH)===C.cx&&Math.floor(z/CH)===C.cz){CK=C;parkedCar(x,groundAt(x,z),z,tx,tz,c,m);}};
if (window.__W) { window.__holes = () => { const d = FARMASK.d; let cut = 0, bare = 0; for (let o = 0; o < 25600; o++) if (d[o * 4]) { cut++; const C = chunks.get((o % 160 - 80) + '_' + ((o / 160 | 0) - 80)); if (!C || !C.ground.visible) bare++; } return [cut, bare, chunks.size]; }; window.__S = scene; Object.defineProperty(window, '__kvn', { get: () => KVN }); Object.defineProperty(window, '__dn', { get: () => ({ xz: dnXZ, sd: dnSD, level: dnLevel, H, Hraw, roadY: roadCentreY }) }); Object.defineProperty(window, '__INS', { get: () => INS }); Object.defineProperty(window, '__ns', { get: () => ({ nsB, MS: MS_, MQ: MQ_, mpAt, mpKS, mpY, mpPt, data: k => chunkData(k), H, H0, surf: mpSurf }) }); window.__fx = { get HDRI() { return HDRI; }, get PLM() { return PLM; }, WG, indoors: () => mirrorIndoors(), get night() { return night; }, MIR, VOL, FXS, get WATER() { return WATER; }, EXP, hour: setHour, bloom: bloomHour, r: updateRender }; window.__C = camera; window.__R = renderer; Object.defineProperty(window, '__MC', { get: () => MC }); window.__gc = (x, z) => groundCover(x, z)[0]; window.__ground = (x, z) => groundAt(x, z); window.__blk = (x, z) => [blocked(x, z), wet(x, z), nsBlocked(x, z, .32), mpBlocked(x, z, .32), vBlocked(x, z, .32)]; window.__pd = (s, d) => pdXZ(s, d); window.__tn = { xz: (s, d) => MT_.xz(s, d), Y: s => tnY(s), sd: (x, z) => MT_.q(x, z) ? [MT_.s, MT_.d, MT_.out] : null, surf: (x, z) => tnSurf(x, z), dn: () => typeof dsApi === "function" ? dsApi() : null }; window.__rw = { xz: (u, v) => rwXZ(u, v), uv: (x, z) => rwUV(x, z), st: () => rwStairs() }; window.__mp = { xz: (s, d) => MS_.xz(s, d), qz: (q, e) => MQ_.xz(q, e), Y: s => mpY(s), py: q => mpPt('py', q), H: (x, z) => H(x, z), top: (s, d) => mpTop(s, d), lawn: (s, d) => lawnAt(...MS_.xz(s, d)), carve: (x, z) => carveAt(x, z), travel: (x, z) => travel(x, z), sd: (x, z) => (MS_.q(x, z), [MS_.s, MS_.d]), blocked: (x, z) => blocked(x, z, .32) }; window.__env = { EU, ENV, setAtmosphere, setSeason, quality }; setTimeout(() => { window.__veg = VEG; window.__water = WATER; window.__chunks = chunks; window.__scene = scene; }, 0); } /* ?gpudebug=1 */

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

// Phase 4 rows. "est." marks sizes computed from array and texture dimensions; the rest is counted or timed on the CPU.
function envStats(row){
  const S=VEG.stats;let inst=0,tex=0,terr=0,gr=0;
  for(const q of [...VEG.pools.values(),VEG.far])inst+=q.cap*32;
  const tx=t=>t?.image?t.image.width*t.image.height*(t.image.depth||1)*(t.format===THREE.RedFormat?1:4)*(t.generateMipmaps?4/3:1):0;
  tex=tx(VEG.leaf)+tx(VEG.bark)+VEG.imp.width*VEG.imp.height*16/3;
  for(const c of chunks.values())terr+=(c.ground?.geometry.index?.count||0)/3;
  for(const q of GRASS.rings)gr+=q.N*16;
  let water=0;for(const m of WATER.tiles)water+=m.geometry.attributes.position.count*24;
  const rt=WATER.rt?WATER.rt.width*WATER.rt.height*12:0,n=v=>Math.round(v).toLocaleString('en');
  return row('Trees drawn / loaded',n(S.visible)+' / '+n(S.total))+row('Plants LOD 0/1/2/far',S.lod.map(n).join(' / '))+row('Plant sorting (CPU)',S.ms.toFixed(2)+' ms')+
    row('Grass clumps',n(S.grass||0))+row('Vegetation draws',S.draws+(S.grass?GRASS.rings.length:0))+row('Vegetation triangles',n(S.tris+(S.grassTris||0)))+
    row('Terrain triangles',n(terr))+row('Terrain chunks',chunks.size)+row('Reflection (CPU)',WATER.vis?WATER.ms.toFixed(2)+' ms, every '+[0,5,3,2][quality.reflections]:'idle')+
    row('Particles',MOTES.mesh?.visible?MOTES.n:0)+row('Vegetation GPU est.',mib(inst+tex+gr))+row('Terrain GPU est.',mib(terr*28+tx(GRASS.layers)))+row('Water GPU est.',mib(water+rt+tx(WM.tex)+tx(WATER.flow)))+
    row('Season / atmosphere',ENV.season+' / '+ENV.atmo);
}
