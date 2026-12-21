// Instrument any generated city build without changing its normal rendering code.
const fs=require('fs');
module.exports=function instrument(s){
  const harness=fs.readFileSync(__dirname+'/src/benchmark.js','utf8');
  return s.replace('const MAXPR =',harness+'\nif(benchMode){let seed=312;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}\nconst MAXPR =')
    .replace('function resize() {','function resize() { if(benchMode)return;')
    .replace('if (!mapOpen) updatePlayer(dt, t);','if(benchMode) benchCamera();else if (!mapOpen) updatePlayer(dt, t);')
    .replace('composer.render(dt); perfEnd();','composer.render(dt); perfEnd(); if(benchMode){benchFrame();if(benchView<=benchViews.length)requestAnimationFrame(frame);return;}')
    .replace('$('+ "'start'" +').onclick =', "if(benchMode)benchSetup();else $('start').onclick =");
};
if(require.main===module){
  const perf=fs.readFileSync(__dirname+'/src/perf.js','utf8');
  const input=fs.readFileSync(process.argv[2],'utf8').replace('const MAXPR =',perf.slice(perf.indexOf('function mib('))+'\nconst MAXPR =');
  fs.writeFileSync(__dirname+'/baseline-test.html',module.exports(input));
}
