'use strict';
const fs=require('node:fs'),path=require('node:path');
const [dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='rank2source-rows.json')rows.push(...JSON.parse(fs.readFileSync(f)));}}
walk(dir);
const status=r=>!r.finished?'unresolved':r.winner===r.seat?'candidate-win':r.winner===1-r.seat?'source-win':'other';
const totals={},pairs={},byKey=new Map();
for(const r of rows){
 const k=[r.cohort,r.seed,r.seat,r.arm].join('/');if(byKey.has(k))throw Error('duplicate '+k);byKey.set(k,r);
 const a=(totals[r.cohort]??={})[r.arm]??={'candidate-win':0,'source-win':0,unresolved:0,other:0,v2Root:0,v2Prompt:0,fallbackRoot:0,fallbackPrompt:0,rewritten:0,fallbackReasons:{},vileplume:0,stoutland:0,evolution:0,burrow:0,fanCall:0};
 a[status(r)]++;
 for(const x of r.sourceAudit){
  if(!x.dispatched){a.rewritten++;continue}
  if(x.source==='v2')a[x.kind==='root'?'v2Root':'v2Prompt']++;
  else{a[x.kind==='root'?'fallbackRoot':'fallbackPrompt']++;a.fallbackReasons[x.reason]=(a.fallbackReasons[x.reason]??0)+1;}
 }
 a.vileplume+=Number(r.sourceLockSnapshots?.some(x=>x.vileplume)||false);a.stoutland+=Number(r.sourceLockSnapshots?.some(x=>x.stoutland)||false);
 a.evolution+=r.opponentAttacks?.filter(x=>x.attack==='Evolution').length??0;a.burrow+=r.opponentAttacks?.filter(x=>x.attack==='Burrow').length??0;
 a.fanCall+=r.sourceAbilities?.filter(x=>x.name==='Fan Call').length??0;
}
for(const r of rows.filter(r=>r.sourceMode!=='generic')){
 const base=byKey.get([r.cohort,r.seed,r.seat,r.arm.split('+')[0]+'+generic'].join('/'));if(!base)continue;
 const p=(pairs[r.cohort]??={})[r.arm]??={};const k=status(base)+'->'+status(r);p[k]=(p[k]??0)+1;
}
const summary={expected:60,actual:rows.length,totals,pairs};console.log(JSON.stringify(summary,null,2));fs.writeFileSync(out,JSON.stringify({...summary,rows},null,2)+'\n');if(rows.length!==60)process.exitCode=1;
