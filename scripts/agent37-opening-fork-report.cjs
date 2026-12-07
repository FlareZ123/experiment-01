'use strict';
const fs=require('node:fs'),path=require('node:path');
const design=require('../results/aichi-2026/2026-12/agent37-opening-fork-design.json');
const root=process.argv[2]??'collected';
const files=fs.existsSync(root)?fs.readdirSync(root,{recursive:true}).map(x=>path.join(root,x)).filter(x=>path.basename(x)==='summary.json'&&fs.statSync(x).isFile()):[];
const rows=[],seen=new Set();
for(const f of files){const j=JSON.parse(fs.readFileSync(f,'utf8'));if(j.schema!==design.schema)continue;for(const r of j.rows??[]){
 const b=design.blocks[j.block];if(!b||r.rank!==b.rank||r.seed!==b.seed||r.cohort!==b.cohort||!design.seats.includes(r.seat))throw Error('unregistered row');
 const key=[r.rank,r.seed,r.seat].join('/');if(seen.has(key))throw Error('duplicate '+key);seen.add(key);rows.push(r);
}}
rows.sort((a,b)=>a.cohort.localeCompare(b.cohort)||a.rank-b.rank||a.seed-b.seed||a.seat-b.seat);
const summary={};
for(const cohort of ['diagnostic','fresh']){
 const rr=rows.filter(r=>r.cohort===cohort),matched=rr.filter(r=>r.scanMatched),valid=x=>x.matched&&x.settled&&['win','loss'].includes(x.status);
 summary[cohort]={expected:design.blocks.filter(b=>b.cohort===cohort).length*2,returned:rr.length,scanMatched:matched.length,controlWins:rr.filter(r=>r.control.status==='win').length,controlLosses:rr.filter(r=>r.control.status==='loss').length,controlUnresolved:rr.filter(r=>r.control.status==='unresolved').length,categories:{}};
 for(const c of design.categories){
  const bb=matched.flatMap(r=>r.branches.filter(b=>b.category===c).map(b=>({...b,baseline:r.control.status}))),usable=bb.filter(b=>valid(b)&&['win','loss'].includes(b.baseline));
  summary[cohort].categories[c]={opportunities:matched.filter(r=>r.opportunities.some(o=>o.category===c)).length,attempted:bb.length,matchedSettledTerminal:usable.length,gains:usable.filter(b=>b.baseline==='loss'&&b.status==='win').length,regressions:usable.filter(b=>b.baseline==='win'&&b.status==='loss').length,same:usable.filter(b=>b.baseline===b.status).length,unresolvedOrUnmatched:bb.length-usable.length};
 }
}
const target='results/aichi-2026/2026-12/agent37-opening-fork-readout.json';
fs.writeFileSync(target,JSON.stringify({schema:design.schema,workflowRunId:process.env.GITHUB_RUN_ID??null,workflowSha:process.env.GITHUB_SHA??null,summary,rows},null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
