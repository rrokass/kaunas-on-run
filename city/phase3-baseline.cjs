// Leave the working tree and the archived Phase 2 code untouched apart from the benchmark.
const {execFileSync}=require('node:child_process'),fs=require('node:fs');
const b=execFileSync('git',['show','6de8ae1:city/Kaunas-3D.html'],{cwd:__dirname,encoding:'utf8',maxBuffer:64000000});
const start=b.indexOf('// Controlled 1440p'),end=b.indexOf('if(benchMode){let seed=',start);
if(start<0||end<=start)throw Error('Missing archived benchmark markers');
fs.writeFileSync(__dirname+'/phase2-test.html',b.slice(0,start)+fs.readFileSync(__dirname+'/src/benchmark.js','utf8')+'\n'+b.slice(end));
