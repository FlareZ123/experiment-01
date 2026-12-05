'use strict';
const fs=require('node:fs'),path=require('node:path');
const BLOCKS=[{"rank":14,"seed":2064042417,"source":"v3","cohort":"diagnostic"},{"rank":10,"seed":4166910766,"source":"v5","cohort":"fresh"},{"rank":14,"seed":2190431260,"source":"v5","cohort":"fresh"},{"rank":21,"seed":91417937,"source":"v3","cohort":"fresh"},{"rank":32,"seed":819086962,"source":"v5","cohort":"fresh"},{"rank":6,"seed":2074730792,"source":"thorns4","cohort":"fresh"},{"rank":27,"seed":899107078,"source":"v3","cohort":"fresh"}];
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const [r,s,source,cohort,out='artifacts/agent21-seal-draw-pass']=process.argv.slice(2),rank=Number(r),seed=Number(s);
 if(!BLOCKS.some(x=>x.rank===rank&&x.seed===seed&&x.source===source&&x.cohort===cohort))throw Error('unregistered block');
 const rows=[],arms=cohort==='diagnostic'?['trolleyIncense']:['labLean','trolleyIncense'];
 for(const seat of [0,1])for(const sealDrawPass of [false,true]){
  const dir=path.join(out,'seat-'+seat,sealDrawPass?'on':'off');
  const result=runPanel({rank,seed,seat,arms,outDir:dir,maxActions:950,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,regidragoPilot:source==='thorns4'?false:source,thornsPilot:source==='thorns4'?'v4':false,energyPromptRepair:cohort==='fresh',captureTrace:cohort==='diagnostic',quiet:true,sealDrawPass});
  for(const o of result.outcomes)rows.push({cohort,rank,seed,source,seat,arm:o.arm,sealDrawPass,finished:o.finished===true,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,seal:o.sealDrawPassAudit??[],researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink});
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify(rows));
}
if(require.main===module)main();
module.exports={BLOCKS};
