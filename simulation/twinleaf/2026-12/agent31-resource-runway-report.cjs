'use strict';
const fs=require('node:fs'),path=require('node:path');
const [dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='runway-rows.json')rows.push(...JSON.parse(fs.readFileSync(f)));}}
walk(dir);
const status=r=>!r.finished?'unresolved':r.winner===r.seat?'win':r.winner===1-r.seat?'loss':'other';
const ix=new Map(),totals={},pairs={},ranks={};
for(const r of rows){
 const k=[r.cohort,r.rank,r.seed,r.seat,r.arm].join('/');if(ix.has(k))throw Error('duplicate '+k);ix.set(k,r);
 for(const g of [(totals[r.cohort]??={})[r.arm]??={win:0,loss:0,unresolved:0,other:0,intents:0,observed:0,payloadReset:0,runway:0,attacksPreserved:0},(ranks[r.cohort+':'+r.rank]??={})[r.arm]??={win:0,loss:0,unresolved:0,other:0,intents:0,observed:0,payloadReset:0,runway:0,attacksPreserved:0}]){
  g[status(r)]++;
  g.intents+=r.runwayAudit.filter(a=>a.why==='runway-intent').length;
  g.observed+=r.runwayAudit.filter(a=>a.why==='runway-observed-settlement'&&a.observed).length;
  g.payloadReset+=r.runwayAudit.filter(a=>a.why==='runway-observed-settlement'&&a.reason==='payload-reset'&&a.afterPayloads<a.beforePayloads).length;
  g.runway+=r.runwayAudit.filter(a=>a.why==='runway-observed-settlement'&&a.reason==='runway'&&a.afterDeck>a.beforeDeck).length;
  g.attacksPreserved+=r.runwayAudit.filter(a=>a.why==='runway-preserved-attack').length;
 }
}
for(const r of rows.filter(r=>r.arm!=='labLean')){
 const b=ix.get([r.cohort,r.rank,r.seed,r.seat,'labLean'].join('/'));if(!b)continue;
 const p=(pairs[r.cohort]??={})[r.arm]??={};const k=status(b)+'->'+status(r);p[k]=(p[k]??0)+1;
}
const summary={expected:90,actual:rows.length,totals,pairs,ranks};
console.log(JSON.stringify(summary,null,2));fs.writeFileSync(out,JSON.stringify({...summary,rows},null,2)+'\n');if(rows.length!==90)process.exitCode=1;
