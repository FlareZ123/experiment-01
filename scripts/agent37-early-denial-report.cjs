'use strict';
const fs=require('node:fs'),path=require('node:path');
const {ARMS,MATRIX}=require('../simulation/twinleaf/2026-12/agent37-early-denial-panel.cjs');
const dir=process.argv[2],files=[];
function walk(p){for(const x of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,x.name);if(x.isDirectory())walk(f);else if(x.name==='summary.json')files.push(f)}}
if(fs.existsSync(dir))walk(dir);
const reports=files.map(f=>JSON.parse(fs.readFileSync(f))).filter(x=>x.schema==='agent37-early-denial-v1');
const rows=reports.flatMap(x=>x.rows);
const expected=MATRIX.flatMap(b=>[0,1].flatMap(seat=>ARMS.map(arm=>({...b,seat,arm}))));
const key=x=>[x.rank,x.seed,x.seat,x.arm].join('/'),valid=new Set(expected.map(key)),seen=new Set();
for(const row of rows){const k=key(row);if(!valid.has(k)||seen.has(k))throw Error('unexpected or duplicate '+k);seen.add(k);}
for(const b of expected)if(!seen.has(key(b)))rows.push({...b,status:'unresolved',endReason:'missing-artifact'});
rows.sort((a,b)=>a.rank-b.rank||a.seed-b.seed||a.seat-b.seat||a.arm.localeCompare(b.arm));
const summarize=rs=>Object.fromEntries(ARMS.map(a=>{const x=rs.filter(r=>r.arm===a);return [a,{wins:x.filter(r=>r.status==='win').length,losses:x.filter(r=>r.status==='loss').length,unresolved:x.filter(r=>r.status==='unresolved').length,interventionGames:x.filter(r=>r.earlyDenialAudit?.length).length,denialAttacks:x.filter(r=>r.candidateAttacks?.some(y=>['Bleh','Ghostly Cries'].includes(y.attack))).length,goomyEarlyActive:x.filter(r=>r.earlyDenialPublic?.some(y=>y.public.active==='Goomy FLI 91'&&y.public.turn<=4)).length,sourceApexByT3:x.filter(r=>r.opponentAttacks?.some(y=>y.attack==='Apex Dragon'&&y.turn<=3)).length,interventions:x.reduce((s,r)=>s+(r.earlyDenialAudit?.length??0),0)}]}));
const fresh=rows.filter(x=>!x.diagnostic),diagnostic=rows.filter(x=>x.diagnostic);
const byRank=Object.fromEntries([...new Set(fresh.map(x=>x.rank))].map(r=>[r,summarize(fresh.filter(x=>x.rank===r))]));
const paired=Object.fromEntries(ARMS.slice(1).map(arm=>{let gain=0,loss=0,unresolved=0;for(const b of fresh.filter(x=>x.arm==='labLean')){const a=fresh.find(x=>x.rank===b.rank&&x.seed===b.seed&&x.seat===b.seat&&x.arm===arm);if(!a||[a.status,b.status].includes('unresolved'))unresolved++;else if(a.status==='win'&&b.status==='loss')gain++;else if(a.status==='loss'&&b.status==='win')loss++;}return [arm,{gain,loss,unresolved}]}));
const out={schema:'agent37-early-denial-readout-v1',expected:expected.length,workflowRunIds:[...new Set(reports.map(x=>x.workflowRunId))],dispatchedCommits:[...new Set(reports.map(x=>x.dispatchedCommit))],fresh:summarize(fresh),diagnostic:summarize(diagnostic),byRank,paired,rows};
fs.writeFileSync('results/aichi-2026/2026-12/agent37-early-denial-readout.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({fresh:out.fresh,byRank,paired,diagnostic:out.diagnostic},null,2));
