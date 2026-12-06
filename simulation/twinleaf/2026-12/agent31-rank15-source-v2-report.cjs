'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [dir,out]=process.argv.slice(2),rows=[];
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.name==='rank15-v2-rows.json')rows.push(...JSON.parse(fs.readFileSync(f)));}}
walk(dir);
const expectedSeeds={1943501529:'diagnostic',382197601:'diagnostic',2274931101:'fresh',314865710:'fresh',1870359014:'fresh'},arms=['labLean','leanGlasses','espathraCompact'],sources=['dual-lock','dual-lock-v2'];
const status=r=>!r.finished?'unresolved':r.winner===r.seat?'candidate-win':r.winner===1-r.seat?'source-win':'other-terminal';
const ix=new Map(),totals={},pairs={},missing=[],mismatches=[];
for(const r of rows){
 assert.equal(r.rank,15);assert.equal(r.cohort,expectedSeeds[r.seed]);assert.ok(arms.includes(r.arm)&&sources.includes(r.source)&&[0,1].includes(r.seat));
 const k=[r.seed,r.seat,r.arm,r.source].join('/');assert.ok(!ix.has(k),'duplicate '+k);ix.set(k,r);
 const g=((totals[r.cohort]??={})[r.arm]??={})[r.source]??={'candidate-win':0,'source-win':0,unresolved:0,'other-terminal':0,aor:0,bus:0,dualBoard:0,dualActive:0,megaActive:0,megaBoard:0,megaEnergy:0,pidgeot:0,megaAttacks:0,evolutionAttacks:0,dispatched:0,traceIncomplete:0};
 g[status(r)]++;
 for(const [a,b] of [['aor','firstAor'],['bus','firstBus'],['dualBoard','firstDualBoard'],['dualActive','firstDualActive'],['megaActive','firstMegaActive'],['megaBoard','firstMegaBoard'],['megaEnergy','firstMegaEnergy'],['pidgeot','firstPidgeot']])if(r.sourcePublic?.[b])g[a]++;
 g.megaAttacks+=(r.sourceAttacks??[]).filter(a=>a.activePokemon==='Mega Lopunny ex').length;g.evolutionAttacks+=(r.sourceAttacks??[]).filter(a=>a.attack==='Evolution').length;g.dispatched+=(r.sourceAudit??[]).filter(x=>x.dispatched===true).length;
 if(!r.traceComplete||r.traceErrors.length)g.traceIncomplete++;
}
for(const [seed,cohort] of Object.entries(expectedSeeds))for(const seat of [0,1])for(const arm of arms)for(const source of sources){
 const key=[seed,seat,arm,source].join('/'),r=ix.get(key),b=ix.get([seed,seat,arm,'dual-lock'].join('/'));
 if(!r){missing.push(key);continue;}
 if(!b||source==='dual-lock')continue;
 if(r.finished&&b.finished&&(JSON.stringify(r.deckHashes)!==JSON.stringify(b.deckHashes)||r.firstTurnSlot!==b.firstTurnSlot||(r.initialBoard&&b.initialBoard&&JSON.stringify(r.initialBoard)!==JSON.stringify(b.initialBoard))))mismatches.push(key);
 const p=((pairs[cohort]??={})[arm]??={})[source]??={};
 const k=status(b)+'->'+status(r);p[k]=(p[k]??0)+1;
}
const summary={expected:60,actual:rows.length,missing,mismatches,totals,pairs,scope:'Developmental native source comparisons; board presence is not proof of effective locks, no qualified win rate',rows};
fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({...summary,rows:undefined},null,2));
if(missing.length||mismatches.length||rows.length!==60)process.exitCode=1;
