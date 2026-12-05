'use strict';
const fs=require('node:fs'),path=require('node:path');
const {arms,blocks,key}=require('./agent31-draw4-holdout-design.cjs');
const dir=process.argv[2],out=process.argv[3];if(!dir||!out)throw Error('usage: report dir output');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):e.name==='registration.json'?[path.join(d,e.name)]:[]);
const rows=walk(dir).flatMap(f=>JSON.parse(fs.readFileSync(f)));
const id=r=>[key(r),r.seat,r.arm].join(':');
const expected=blocks.flatMap(b=>[0,1].flatMap(seat=>arms.map(arm=>({...b,seat,arm}))));
const allowed=new Set(expected.map(id)),ix=new Map(),sha=new Set(),pins=new Set();
for(const r of rows){const k=id(r);if(!allowed.has(k)||ix.has(k))throw Error('invalid/duplicate '+k);ix.set(k,r);sha.add(r.researchSha);pins.add(r.twinleafGitlink);}
if(sha.size!==1||pins.size!==1)throw Error('mixed version');
const cohorts={},pairs={};
for(const r of rows){const g=(cohorts[r.cohort]??={})[r.arm]??={win:0,loss:0,unresolved:0,'other-terminal':0,activated:0,actions:0};g[r.status]++;g.activated+=Number((r.audit[r.seat]??[]).some(x=>x.why==='use-tropical-beach'));g.actions+=(r.audit[r.seat]??[]).filter(x=>x.why==='use-tropical-beach').length;g.opponentUses=(g.opponentUses??0)+(r.audit[1-r.seat]??[]).filter(x=>x.why==='use-tropical-beach').length;g.nativeEndTurnUses=(g.nativeEndTurnUses??0)+(r.settledBeach??[]).filter(x=>x.seat===r.seat).length;
 const base=r.arm==='labLean'?null:'labLean';
 if(base){const b=ix.get(id({...r,arm:base}));if(!b)continue;if(b.deckHashes?.[1-r.seat]!==r.deckHashes?.[1-r.seat]||b.firstTurnSlot!==r.firstTurnSlot)throw Error('pair mismatch '+id(r));const q=(pairs[r.cohort]??={})[r.arm]??={};const k=b.status+'>'+r.status;q[k]=(q[k]??0)+1;}}
const missing=expected.filter(r=>!ix.has(id(r))).map(id);
const result={expected:expected.length,observed:rows.length,missing,researchSha:[...sha][0],twinleafGitlink:[...pins][0],cohorts,pairs,rows};fs.writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rows:undefined}));if(missing.length)process.exitCode=1;
