'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='gatekeeper-rows.json')rows.push(...JSON.parse(fs.readFileSync(f)));}}
walk(dir);
const blocks=[[15,1943501529,'diagnostic'],[15,2274931101,'diagnostic'],[15,314865710,'diagnostic'],[15,1870359014,'diagnostic'],[15,2578231091,'fresh'],[15,998472631,'fresh'],[2,2187849921,'fresh'],[2,301178346,'fresh'],[21,1702239431,'control'],[22,193674093,'control'],[10,2917462251,'control'],[24,1594753331,'control']];
const arms=['labLean','labLeanGatekeeper','espathraCompact','espathraGatekeeperGeneric','espathraGatekeeper'];
const reference={labLeanGatekeeper:'labLean',espathraGatekeeperGeneric:'espathraCompact',espathraGatekeeper:'espathraGatekeeperGeneric'};
const status=r=>!r.finished?'unresolved':r.winner===r.seat?'candidate-win':r.winner===1-r.seat?'source-win':'other-terminal';
const ix=new Map(),totals={},pairs={},missing=[],mismatches=[];
for(const r of rows){
 assert.ok(blocks.some(b=>b[0]===r.rank&&b[1]===r.seed&&b[2]===r.cohort));assert.ok(arms.includes(r.arm)&&[0,1].includes(r.seat));
 const k=[r.rank,r.seed,r.seat,r.arm].join('/');assert.ok(!ix.has(k),'duplicate '+k);ix.set(k,r);
 const g=(((totals[r.cohort]??={})[r.rank]??={})[r.arm]??={'candidate-win':0,'source-win':0,unresolved:0,'other-terminal':0,dispatched:0,actions:{},traceIncomplete:0});
 g[status(r)]++;
 for(const a of r.gatekeeperAudit.filter(x=>x.dispatched)){g.dispatched++;g.actions[a.why]=(g.actions[a.why]??0)+1;}
 if(!r.traceComplete||r.traceErrors.length)g.traceIncomplete++;
}
for(const [rank,seed,cohort] of blocks)for(const seat of [0,1])for(const arm of arms){
 const k=[rank,seed,seat,arm].join('/'),r=ix.get(k);if(!r){missing.push(k);continue;}
 if(!reference[arm])continue;const b=ix.get([rank,seed,seat,reference[arm]].join('/'));if(!b)continue;
 if(r.finished&&b.finished&&(r.firstTurnSlot!==b.firstTurnSlot||r.deckHashes?.[1-seat]!==b.deckHashes?.[1-seat]||((arm!=='espathraGatekeeperGeneric')&&JSON.stringify(r.deckHashes)!==JSON.stringify(b.deckHashes))))mismatches.push(k);
 const p=(((pairs[cohort]??={})[rank]??={})[arm]??={});const q=status(b)+'->'+status(r);p[q]=(p[q]??0)+1;
}
const summary={expected:blocks.length*2*arms.length,actual:rows.length,missing,mismatches,totals,pairs,scope:'Developmental actual games, exact source and paired diagnostic/fresh/control; no qualified rate',rows};
fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({...summary,rows:undefined},null,2));
if(missing.length||mismatches.length||rows.length!==summary.expected)process.exitCode=1;
