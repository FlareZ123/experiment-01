'use strict';
const fs=require('node:fs'),path=require('node:path');
const {ARMS,MATRIX}=require('../simulation/twinleaf/2026-12/agent37-spread-guard-panel.cjs');
const dir=process.argv[2],files=[];
function walk(p){for(const x of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,x.name);if(x.isDirectory())walk(f);else if(x.name==='summary.json')files.push(f)}}
if(fs.existsSync(dir))walk(dir);
const rows=files.flatMap(f=>{const a=JSON.parse(fs.readFileSync(f));return a.schema==='agent37-spread-guard-v1'?a.rows:[]});
const seen=new Set(),key=x=>[x.rank,x.seed,x.seat,x.arm].join('/');
for(const r of rows){if(seen.has(key(r)))throw Error('duplicate '+key(r));seen.add(key(r));}
for(const b of MATRIX)for(const seat of [0,1])for(const arm of ARMS)if(!seen.has(key({...b,seat,arm})))rows.push({...b,seat,arm,status:'unresolved',endReason:'missing-artifact'});
rows.sort((a,b)=>a.rank-b.rank||a.seed-b.seed||a.seat-b.seat||a.arm.localeCompare(b.arm));
const summarize=rs=>Object.fromEntries(ARMS.map(a=>{const r=rs.filter(x=>x.arm===a);return [a,{accelerationGames:r.filter(x=>x.candidateAttacks?.some(y=>['Legendary Guidance','Crescent Glow','Cheerful Charge'].includes(y.attack))).length,earlyAccelerationGames:r.filter(x=>x.candidateAttacks?.some(y=>y.turn<=3&&['Legendary Guidance','Crescent Glow','Cheerful Charge'].includes(y.attack))).length,spreadPrompts:r.flatMap(x=>x.spreadIntents??[]).filter(y=>y.why==='accel-prompt').length,wins:r.filter(x=>x.status==='win').length,losses:r.filter(x=>x.status==='loss').length,unresolved:r.filter(x=>x.status==='unresolved').length,shieldGames:r.filter(x=>x.shieldPublic?.some(y=>y.public.live)||x.thresholdPublic?.some(y=>y.public.parasol)).length,beltGames:r.filter(x=>x.thresholdPublic?.some(y=>y.public.belt)).length,earlyBeltGames:r.filter(x=>x.thresholdPublic?.some(y=>y.public.belt&&y.public.turn<=4)).length,wallShieldGames:r.filter(x=>x.shieldPublic?.some(y=>y.public.live&&y.public.active==='Mimikyu PAL')||x.thresholdPublic?.some(y=>y.public.parasol&&y.public.active==='Mimikyu PAL')).length,intents:r.reduce((s,x)=>s+(x.shieldIntents?.length??0)+(x.thresholdIntents?.length??0),0)}]}));
const fresh=rows.filter(x=>!x.diagnostic),diagnostic=rows.filter(x=>x.diagnostic),byRank=Object.fromEntries([...new Set(fresh.map(x=>x.rank))].map(r=>[r,summarize(fresh.filter(x=>x.rank===r))]));
const paired=Object.fromEntries(ARMS.slice(1).map(arm=>{let gain=0,loss=0,unresolved=0;for(const b of fresh.filter(x=>x.arm==='labLean')){const a=fresh.find(x=>x.rank===b.rank&&x.seed===b.seed&&x.seat===b.seat&&x.arm===arm);if(!a||[a.status,b.status].includes('unresolved'))unresolved++;else if(a.status==='win'&&b.status==='loss')gain++;else if(a.status==='loss'&&b.status==='win')loss++;}return [arm,{gain,loss,unresolved}]}));
const out={schema:'agent37-spread-guard-readout-v1',expected:MATRIX.length*2*ARMS.length,fresh:summarize(fresh),diagnostic:summarize(diagnostic),byRank,paired,rows};
const dest='results/aichi-2026/2026-12/agent37-spread-guard-readout.json';
fs.writeFileSync(dest,JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({fresh:out.fresh,byRank,paired,diagnostic:out.diagnostic},null,2));
