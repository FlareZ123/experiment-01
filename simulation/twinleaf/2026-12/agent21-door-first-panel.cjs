'use strict';
const fs=require('node:fs'),path=require('node:path');
const BLOCKS=[{"rank":14,"seed":2064042417,"source":"v3","cohort":"diagnostic"},{"rank":14,"seed":2103273569,"source":"v5","cohort":"diagnostic"},{"rank":14,"seed":3262215781,"source":"v5","cohort":"fresh"},{"rank":32,"seed":1967642580,"source":"v5","cohort":"fresh"},{"rank":10,"seed":3790217821,"source":"v5","cohort":"fresh"},{"rank":21,"seed":2943019162,"source":"v3","cohort":"fresh"},{"rank":6,"seed":4102671680,"source":"thorns4","cohort":"fresh"}];
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const [r,s,source,cohort,out='artifacts/agent21-door-first']=process.argv.slice(2),rank=Number(r),seed=Number(s);
 if(!BLOCKS.some(x=>x.rank===rank&&x.seed===seed&&x.source===source&&x.cohort===cohort))throw Error('unregistered block');
 const rows=[],arms=cohort==='diagnostic'?['trolleyIncense']:['trolley','trolleyIncense'];
 for(const seat of [0,1])for(const doorFirstFunding of [false,true]){
  const dir=path.join(out,'seat-'+seat,doorFirstFunding?'on':'off');
  const result=runPanel({rank,seed,seat,arms,outDir:dir,maxActions:950,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,regidragoPilot:source==='thorns4'?false:source,thornsPilot:source==='thorns4'?'v4':false,energyPromptRepair:cohort==='fresh',captureTrace:true,quiet:true,doorFirstFunding});
  for(const o of result.outcomes){
   const f=path.join(dir,o.label+'.game.json'),g=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;
   const tempo=g?.tempoAudit??[];
   rows.push({cohort,rank,seed,source,seat,arm:o.arm,doorFirstFunding,finished:o.finished===true,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,doorProposals:tempo.filter(x=>x.why==='tempo-door-before-manual'),doorTargets:tempo.filter(x=>x.why==='tempo-door-target'),manual:tempo.filter(x=>x.why==='tempo-manual').length,researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink});
  }
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify(rows));
}
if(require.main===module)main();
module.exports={BLOCKS};
