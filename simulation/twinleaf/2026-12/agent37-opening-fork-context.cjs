'use strict';
const fs=require('node:fs'),path=require('node:path');
const {createRunner,summarize}=require('./agent37-opening-fork-panel.cjs');
const design=require('../../../results/aichi-2026/2026-12/agent37-opening-fork-design.json');
const readout=require('../../../results/aichi-2026/2026-12/agent37-opening-fork-readout.json');
const shard=Number(process.argv[2]),dir=process.argv[3]??'artifacts/fork-context';
if(!Number.isInteger(shard)||shard<0||shard>=4)throw Error('registered shard required');
const runner=createRunner(),rows=[];
try{
 for(const b of design.blocks.filter((_,i)=>i%4===shard))for(const seat of [0,1]){
  const prior=readout.rows.find(r=>r.rank===b.rank&&r.seed===b.seed&&r.seat===seat);
  if(!prior?.branches?.some(x=>['fund','wall'].includes(x.category)))continue;
  const scan=runner.replay(b,seat,'scan');
  const current=summarize(scan,seat);
  const controlMatch=['status','turns','actions','firstTurnSlot','firstCandidateAttack','firstEngineAttack','firstSourceAttack'].every(k=>current[k]===prior.control[k])&&JSON.stringify(current.deckHashes)===JSON.stringify(prior.control.deckHashes);
  for(const category of ['fund','wall']){
   const x=prior.branches.find(x=>x.category===category),op=scan.opportunities.get(category);
   if(x)rows.push({...b,seat,category,control:prior.control.status,branch:x.status,turn:x.turn,ordinal:x.ordinal,matched:controlMatch&&op?.turn===x.turn&&op?.ordinal===x.ordinal,context:controlMatch&&op?.ordinal===x.ordinal?op.context:null});
  }
 }
}finally{runner.restore()}
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({shard,rows},null,2)+'\n');
console.log(JSON.stringify({shard,rows:rows.map(r=>({category:r.category,matched:r.matched,control:r.control,branch:r.branch,context:r.context}))}));
