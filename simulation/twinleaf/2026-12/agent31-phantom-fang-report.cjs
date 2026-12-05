'use strict';
const fs=require('node:fs'),path=require('node:path');
const [dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='summary.json'){const v=JSON.parse(fs.readFileSync(f));if(Array.isArray(v))rows.push(...v);}}}walk(dir);
const groups={},keys=new Set(),totals={},attacks={},errors={};
for(const r of rows){
 const k=[r.rank,r.seed,r.seat,r.arm].join('/');if(keys.has(k))throw Error('duplicate '+k);keys.add(k);
 for(const g of [groups[[r.cohort,r.rank,r.arm].join('/')]??={games:0,win:0,loss:0,unresolved:0,other:0,transforms:0,settled:0},totals[r.arm]??={games:0,win:0,loss:0,unresolved:0,other:0,transforms:0,settled:0}]){
   g.games++;g[r.status==='other-terminal'?'other':r.status]++;g.transforms+=r.paper.length;g.settled+=r.paper.filter(x=>x.settled).length;
 }
 for(const a of r.candidateAttacks){const k=r.arm+'/'+a.attack;attacks[k]=(attacks[k]??0)+1;}
 if(r.error)errors[r.error]=(errors[r.error]??0)+1;
}
const summary={expected:108,actual:rows.length,groups,totals,attacks,errors};
console.log(JSON.stringify(summary,null,2));fs.writeFileSync(out,JSON.stringify({...summary,rows},null,2));if(rows.length!==108)process.exitCode=1;
