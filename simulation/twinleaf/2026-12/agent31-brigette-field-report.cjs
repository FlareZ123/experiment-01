'use strict';
const fs=require('node:fs'),path=require('node:path');
const [dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='summary.json'){const value=JSON.parse(fs.readFileSync(f));if(Array.isArray(value)&&value.every(r=>r&&Number.isInteger(r.rank)&&Number.isInteger(r.seed)&&Number.isInteger(r.seat)&&typeof r.arm==='string'))rows.push(...value);};}}
walk(dir);
const status=r=>!r.finished?'unresolved':r.winner===r.seat?'win':r.winner===1-r.seat?'loss':'other';
const keys=new Set(),ranks={},totals={},pairs={};
for(const r of rows){
 const key=[r.rank,r.seed,r.seat,r.arm].join('/');if(keys.has(key))throw Error('duplicate '+key);keys.add(key);
 for(const g of [(ranks[r.rank]??={})[r.arm]??=( {win:0,loss:0,unresolved:0,other:0,plays:0,cards:0}),totals[r.arm]??={win:0,loss:0,unresolved:0,other:0,plays:0,cards:0}]){
  g[status(r)]++;g.plays+=r.supportEvolutionAudit.filter(a=>a.why==='setup-support-play'&&a.card==='Brigette').length;g.cards+=r.supportEvolutionAudit.filter(a=>a.why==='brigette-search').reduce((n,a)=>n+a.selected.length,0);
 }
}
const ix=new Map(rows.map(r=>[[r.rank,r.seed,r.seat,r.arm].join('/'),r]));
for(const r of rows.filter(r=>r.arm==='leanBrigette'))for(const arm of ['labLean','leanGlasses']){const b=ix.get([r.rank,r.seed,r.seat,arm].join('/'));if(!b)continue;const k=status(b)+'->'+status(r);const p=pairs[arm]??={};p[k]=(p[k]??0)+1;}
const summary={expected:348,actual:rows.length,missingRanks:[23,25,28],totals,pairs,ranks};
console.log(JSON.stringify({expected:348,actual:rows.length,totals,pairs,byRank:Object.fromEntries(Object.entries(ranks).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([arm,g])=>[arm,[g.win,g.loss,g.unresolved,g.other,g.plays]]))]))},null,2));
fs.writeFileSync(out,JSON.stringify({...summary,rows},null,2)+'\n');if(rows.length!==348)process.exitCode=1;
