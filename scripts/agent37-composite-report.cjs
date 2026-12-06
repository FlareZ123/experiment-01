'use strict';
const fs=require('node:fs'),path=require('node:path');
const {ARMS,MATRIX}=require('../simulation/twinleaf/2026-12/agent37-composite-panel.cjs');
const dir=process.argv[2],files=[];
function walk(p){for(const x of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,x.name);if(x.isDirectory())walk(f);else if(x.name==='summary.json')files.push(f)}}
if(fs.existsSync(dir))walk(dir);
const reports=files.map(f=>JSON.parse(fs.readFileSync(f))).filter(x=>x.schema==='agent37-composite-v1');
const rows=reports.flatMap(x=>x.rows);
const expected=MATRIX.flatMap(b=>[0,1].flatMap(seat=>ARMS.map(arm=>({...b,seat,arm}))));
const key=x=>[x.rank,x.seed,x.seat,x.arm].join('/'),valid=new Set(expected.map(key)),seen=new Set();
for(const row of rows){const k=key(row);if(!valid.has(k)||seen.has(k))throw Error('unexpected or duplicate '+k);seen.add(k);}
for(const b of expected)if(!seen.has(key(b)))rows.push({...b,status:'unresolved',endReason:'missing-artifact'});
rows.sort((a,b)=>a.rank-b.rank||a.seed-b.seed||a.seat-b.seat||a.arm.localeCompare(b.arm));
const summarize=rs=>Object.fromEntries(ARMS.map(a=>{const x=rs.filter(r=>r.arm===a);return [a,{wins:x.filter(r=>r.status==='win').length,losses:x.filter(r=>r.status==='loss').length,unresolved:x.filter(r=>r.status==='unresolved').length,
 ...Object.fromEntries(['economy','healthyHost','firstAttack','heldDraw','door'].map(k=>[k,x.filter(r=>r[k]?.length).length]))}]}));
const field=rows.filter(x=>!x.extra),hard=rows.filter(x=>x.extra);
const paired=rs=>Object.fromEntries(['labLean','leanGlasses'].map(deck=>{let gain=0,loss=0,unchanged=0,unresolved=0,mismatch=0;for(const b of rs.filter(x=>x.arm===deck+'-base')){const a=rs.find(x=>x.rank===b.rank&&x.seed===b.seed&&x.seat===b.seat&&x.arm===deck+'-composite');if(!a||[a.status,b.status].includes('unresolved'))unresolved++;else if(!a.deckHashes||!b.deckHashes||JSON.stringify(a.deckHashes)!==JSON.stringify(b.deckHashes)||a.firstTurnSlot!==b.firstTurnSlot)mismatch++;else if(a.status==='win'&&b.status==='loss')gain++;else if(a.status==='loss'&&b.status==='win')loss++;else unchanged++;}return [deck,{gain,loss,unchanged,unresolved,mismatch}]}));
const byRank=Object.fromEntries([...new Set(rows.map(x=>x.rank))].map(r=>[r,summarize(rows.filter(x=>x.rank===r))]));
const out={schema:'agent37-composite-readout-v1',expected:expected.length,workflowRunIds:[...new Set(reports.map(x=>x.workflowRunId))],dispatchedCommits:[...new Set(reports.map(x=>x.dispatchedCommit))],field:summarize(field),hard:summarize(hard),byRank,pairedField:paired(field),pairedHard:paired(hard),rows};
fs.writeFileSync('results/aichi-2026/2026-12/agent37-composite-readout.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({field:out.field,hard:out.hard,pairedField:out.pairedField,pairedHard:out.pairedHard},null,2));
