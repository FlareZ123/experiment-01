'use strict';
const fs=require('node:fs'),path=require('node:path');
const BLOCKS=[{"rank":10,"seed":995454194,"source":"v6"},{"rank":14,"seed":30165473,"source":"v3"},{"rank":21,"seed":2745824644,"source":"v6"},{"rank":32,"seed":2238818702,"source":"v3"},{"rank":27,"seed":1353033555,"source":"v6"},{"rank":13,"seed":1214579928,"source":"v3"},{"rank":6,"seed":4022490385,"source":"none"},{"rank":29,"seed":845132103,"source":"none"},{"rank":1,"seed":1116608087,"source":"none"},{"rank":3,"seed":2389318870,"source":"none"}];
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const [r,s,out='artifacts/agent21-wob-lock']=process.argv.slice(2),rank=Number(r),seed=Number(s);
 const b=BLOCKS.find(x=>x.rank===rank&&x.seed===seed);if(!b)throw Error('unregistered block');
 const rows=[];
 for(const seat of [0,1])for(const wobOpening of [false,true]){
  const dir=path.join(out,'seat'+seat,wobOpening?'wob':'baseline');
  const result=runPanel({rank,seed,seat,arms:['labLean','wobLock'],outDir:dir,maxActions:950,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,regidragoPilot:b.source==='none'?false:b.source,thornsPilot:rank===6||rank===29?'v4':false,energyPromptRepair:true,captureTrace:false,quiet:true,wobOpening,alignCandidateTo:'labLean'});
  for(const o of result.outcomes){const f=path.join(dir,o.label+'.game.json'),g=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;rows.push({cohort:'fresh',rank,seed,seat,source:b.source,wobOpening,arm:o.arm,finished:o.finished===true,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,starter:o.engineAudit?.find(x=>x.why==='engine-start')??null,sourceAbilities:g?.abilityTrace?.filter(x=>x.seat===1-seat&&['Squawk and Seize','Legacy Star','Dedechange','Dark Asset'].includes(x.name))??[],researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink});}
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');console.log(JSON.stringify(rows));
}
if(require.main===module)main();module.exports={BLOCKS};
