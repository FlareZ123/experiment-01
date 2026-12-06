'use strict';
const fs=require('node:fs'),path=require('node:path');
const {MATRIX,ARMS}=require('../simulation/twinleaf/2026-12/agent37-hilda-field-panel.cjs');
function scan(dir){return fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?scan(path.join(dir,x.name)):x.name==='summary.json'?[path.join(dir,x.name)]:[]):[];}
const raw=scan(process.argv[2]||'collected').filter(x=>!x.includes('private-ephemeral')).map(x=>JSON.parse(fs.readFileSync(x,'utf8'))).filter(x=>Number.isInteger(x.seat)&&ARMS.includes(x.arm));
const key=x=>[x.rank,x.seed,x.seat,x.arm].join('/');
const by=new Map();for(const x of raw){if(by.has(key(x)))throw Error('duplicate '+key(x));by.set(key(x),x);}
const rows=MATRIX.flatMap(b=>[0,1].flatMap(seat=>ARMS.map(arm=>by.get(key({...b,seat,arm}))??{...b,seat,arm,status:'unresolved',endReason:'missing-artifact'})));
const counts=rs=>({win:rs.filter(x=>x.status==='win').length,loss:rs.filter(x=>x.status==='loss').length,unresolved:rs.filter(x=>!['win','loss'].includes(x.status)).length});
const arms=Object.fromEntries(ARMS.map(a=>[a,{field:counts(rows.filter(x=>x.arm===a&&!x.extra)),extra:counts(rows.filter(x=>x.arm===a&&x.extra)),interventionGames:rows.filter(x=>x.arm===a&&x.directEngine?.length).length,paidDoorGames:rows.filter(x=>x.arm===a&&x.directEngine?.some(y=>y.why==='direct-engine-door-attach')).length,ranks:Object.fromEntries(MATRIX.filter(b=>!b.extra).map(b=>[b.rank,counts(rows.filter(x=>x.arm===a&&x.rank===b.rank&&!x.extra))]))}]));
const out={schema:'agent37-hilda-field-v1',expected:66,arms,rows};
fs.writeFileSync('results/aichi-2026/2026-12/agent37-hilda-field-readout.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify(arms));
