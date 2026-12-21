// Instrument the exact pre-upgrade game with the same camera path as the current build.
const fs=require('fs'),cp=require('child_process');
const before=cp.execFileSync('git',['show','d7029aaa4375c76e1bec2f6acceaae3dd84600c6:city/index.html'],{cwd:__dirname,encoding:'utf8',maxBuffer:4000000});
const a=before.indexOf('// Controlled 1440p run.'),b=before.indexOf('if(benchMode){let seed=',a);
if(a<0||b<=a)throw Error('Missing archived benchmark markers');
fs.writeFileSync(__dirname+'/phase1-test.html',before.slice(0,a)+fs.readFileSync(__dirname+'/src/benchmark.js','utf8')+'\n'+before.slice(b));
