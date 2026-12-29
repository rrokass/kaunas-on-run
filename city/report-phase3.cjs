// Usage: node city/report-phase3.cjs BEFORE.html AFTER.html [stability.json]
const fs=require('node:fs'),path=require('node:path');
const [before,after,soak]=process.argv.slice(2);
const destination=path.join(__dirname,'phase3-results',after.includes('-house')?'details':'');
fs.mkdirSync(destination,{recursive:true});
function read(file){
  const html=fs.readFileSync(file,'utf8');
  return [...html.matchAll(/<p>([^<]*)<\/p><img width="100%" src="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)">/g)].map(([,row,data])=>{
    const f=row.split(' | '),number=i=>Number(f[i].replace(/^p(95|99) /,'').match(/[0-9.]+/)[0]);
    const img=Buffer.from(data,'base64');
    if(img.length<8000||img[0]!==255||img[1]!==216)throw Error('Missing or blank frame '+f[2]);
    return {f,img,metrics:[6,4,7,8,5,9,10,11,12,15].map(number)};
  });
}
const a=read(before),b=read(after);
if(!(after.includes('-house')?[2,12]:[10,60]).includes(a.length)||a.length!==b.length)throw Error('Incomplete run');
const title='Kaunas | Phase 2 and Phase 3';
const metrics=['FPS','1% low FPS','Mean ms','P95 ms','P99 ms','Draws','Triangles','Textures','Geometries','Scene MiB est.'];
const rows=[],csv=[['Build','Camera',...metrics].join(',')];
for(let i=0;i<a.length;i++){
  const pair=[a[i],b[i]],label=a[i].f[2];
  if(a[i].f.slice(0,3).join()!==b[i].f.slice(0,3).join()||!/^[\p{L} 0-9.]+$/u.test(label))throw Error('Unmatched camera '+i);
  const pictures=pair.map(({img,metrics},j)=>{
    csv.push([j+2,label,...metrics].join(','));
    const name=String(i).padStart(2,'0')+'-phase'+(2+j)+'.jpg';
    fs.writeFileSync(path.join(destination,name),img);
    return '<figure><a href="'+name+'"><img loading="lazy" src="'+name+'" alt="'+label+'"></a><figcaption>Phase '+(2+j)+' &nbsp; '+metrics[0]+' FPS &nbsp; '+metrics[1]+' low &nbsp; '+metrics[3]+' ms P95 &nbsp; '+metrics[5]+' draws</figcaption></figure>';
  });
  const [site,height,time]=label.match(/^(.+) ([\d.]+m) (\d+h)$/).slice(1);
  rows.push('<section data-site="'+site+'" data-height="'+height+'" data-time="'+time+'"><h2>'+label+'</h2><div>'+pictures.join('')+'</div></section>');
}
const avg=(p,j)=>p.reduce((s,v)=>s+v.metrics[j],0)/p.length;
const table=metrics.map((m,i)=>[m,avg(a,i).toFixed(2),avg(b,i).toFixed(2)]);
let report='# Kaunas architectural rendering tests\n\n'+a.length+' paired camera samples in Chrome. '+a[0].f[0]+', Ultra, 2560 × 1440 at pixel ratio 1, 1,300 m. JPEG captures reduced to 1280 × 720 after measurement.\n\n';
report+='Unweighted mean across views. Each low is the reciprocal of the average duration of the slowest 1% of frames in that view. Draw calls and geometry counters are final-frame snapshots. Scene MiB estimates count geometry buffers and material textures and exclude GPU driver allocations, shader-only textures and render targets.\n\n| Metric | Phase 2 | Phase 3 |\n|---|---:|---:|\n'+table.map(row=>'| '+row.join(' | ')+' |').join('\n');
report+='\n\nTarget counts for Phase 3\n\n'+[[0,60],[1,45],[2,16.7],[5,1000]].map(([j,n])=>'- '+metrics[j]+' met in '+b.filter(x=>j<2?x.metrics[j]>=n:j===5?x.metrics[j]<n:x.metrics[j]<=n).length+' of '+b.length+' views').join('\n')+'\n';
if(soak){
  const data=JSON.parse(fs.readFileSync(soak,'utf8'));
  if(data.elapsed<1800000)throw Error('Short run');
  report+='\n## Stability\n\nThe 3C/D snapshot predates the Perkūno namas and address-plate additions. '+(data.elapsed/60000).toFixed(2)+' minutes, '+data.samples.length+' timed views, '+data.errors.length+' captured errors.\n\n';
  const byPass=Object.groupBy(data.samples,s=>s.pass);
  for(const [k,v] of Object.entries(byPass)){
    const size=v.map(s=>parseFloat(s.summary.split(' | ').at(-1)));
    const heap=v.filter(s=>s.heap).map(s=>Math.round(s.heap/1048576));
    report+='- Pass '+(+k+1)+' covered '+size.length+' samples with '+Math.min(...size)+' to '+Math.max(...size)+' MiB estimated in scene.'+(heap.length?' Heap ranged from '+Math.min(...heap)+' to '+Math.max(...heap)+' MiB.':'')+'\n';
  }
  report+='\nThe camera sequence waits for requested chunks before timing each view. Heap samples can include garbage awaiting collection. Scene estimates and heap do not establish peak VRAM use or rule out leaks.\n';
  fs.copyFileSync(soak,path.join(destination,'stability.json'));
}
fs.writeFileSync(path.join(destination,'timings.csv'),csv.join('\n')+'\n');
fs.writeFileSync(path.join(destination,'results.md'),report);
const dashboard=`<details open><summary>Mean across ${a.length} paired views</summary>
<table><thead><tr><th>Metric</th><th>Phase 2</th><th>Phase 3</th></tr></thead><tbody>
${table.map(([name,x,y])=>'<tr><td>'+name+'</td><td>'+x+'</td><td>'+y+'</td></tr>').join('')}</tbody></table>
<p>Measured after streaming. The 1% low uses the slowest frames. Scene size estimates exclude driver allocations and render targets.</p></details>
<nav><select aria-label="Location" id="site"><option value="">All locations</option></select>
<select aria-label="Camera" id="height"><option value="">All cameras</option><option value="1.7m">On foot</option><option value="1.22m">Vehicle height</option><option value="65m">Aerial</option></select>
<select aria-label="Lighting" id="time"><option value="">Day and night</option><option value="14h">14:00</option><option value="22h">22:00</option></select>
<output></output></nav>
<style>table{width:min(600px,100%);border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;border-bottom:1px solid #354449;padding:3px 6px}th:first-child,td:first-child{text-align:left}summary{cursor:pointer;color:#a6e2ce;margin:18px 0 8px}nav{background:#111719fa;position:sticky;top:0;padding:10px 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center}select{font:inherit;background:#203036;color:white;border:1px solid #536468;border-radius:4px;padding:5px}output{color:#a6e2ce;margin-left:auto}</style>
<script>addEventListener("DOMContentLoaded",()=>{
const pairs=[...document.querySelectorAll('section')], filters=[...document.querySelectorAll('select')];
for(const name of new Set(pairs.map(p=>p.dataset.site)))filters[0].add(new Option(name,name));
function filter(){
  for(const p of pairs)p.hidden=filters.some(f=>f.value&&p.dataset[f.id]!==f.value);
  document.querySelector('output').value=pairs.filter(p=>!p.hidden).length+' pairs';
}
filters.forEach(f=>f.onchange=filter);filter();
});</script>`;
fs.writeFileSync(path.join(destination,'index.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{margin:3vw;background:#111719;color:#f5f3ed;font:16px/1.5 system-ui}h1{font-size:clamp(24px,4vw,48px);letter-spacing:-.04em;margin-bottom:0}h2{font-size:19px;margin:2.2em 0 .65em}a{color:#8edbc3}figure{margin:0}div{display:grid;grid-template-columns:1fr 1fr;gap:14px}img{width:100%;aspect-ratio:16/9}figcaption,p{font-size:14px;color:#c2cacc}figcaption{font-variant-numeric:tabular-nums}@media(max-width:820px){div{grid-template-columns:1fr}}</style>
<h1>${title}</h1><p>Chrome · WebGL 2 · 1440p · Ultra &nbsp; <a href="timings.csv">All timings</a> &nbsp; <a href="results.md">Summary</a> &nbsp; ${after.includes('-house')?'<a href="../index.html">City views</a>':'<a href="details/index.html">Perkūno namas and Lygumų g.</a>'}</p><p>Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ODbL</p>${dashboard}${rows.join('')}`);
console.log(report);
