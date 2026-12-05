'use strict';
const fs=require('node:fs'),path=require('node:path');
const BLOCKS=[{"rank":10,"seed":3790217821,"seat":1,"cohort":"failed-door-cell"},{"rank":14,"seed":3262215781,"seat":0,"cohort":"failed-door-cell"},{"rank":10,"seed":3367078254,"seat":0,"cohort":"fresh"},{"rank":10,"seed":3367078254,"seat":1,"cohort":"fresh"},{"rank":14,"seed":2354988780,"seat":0,"cohort":"fresh"},{"rank":14,"seed":2354988780,"seat":1,"cohort":"fresh"}];
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const [r,s,t,cohort,out='artifacts/agent21-drago-squawk-v6']=process.argv.slice(2),rank=Number(r),seed=Number(s),seat=Number(t);
 if(!BLOCKS.some(x=>x.rank===rank&&x.seed===seed&&x.seat===seat&&x.cohort===cohort))throw Error('unregistered block');
 const rows=[],arms=cohort==='failed-door-cell'?['trolley','trolleyIncense']:['labLean','trolleyIncense'];
 const conditions=cohort==='failed-door-cell'?[['v6',false],['v6',true]]:[['v5',false],['v6',false]];
 for(const [source,doorFirstFunding] of conditions){
  const dir=path.join(out,source,doorFirstFunding?'door-on':'door-off');
  const result=runPanel({rank,seed,seat,arms,outDir:dir,maxActions:950,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,regidragoPilot:source,energyPromptRepair:true,captureTrace:cohort==='failed-door-cell',quiet:true,doorFirstFunding});
  for(const o of result.outcomes){
   const f=path.join(dir,o.label+'.game.json'),g=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;
   rows.push({cohort,rank,seed,seat,source,doorFirstFunding,arm:o.arm,finished:o.finished===true,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,squawk:g?.abilityTrace?.filter(x=>x.seat===1-seat&&x.name==='Squawk and Seize')??[],veto:g?.regidragoAudit?.filter(x=>x.why==='drago-v6-spent-squawk-veto')??[],door:g?.tempoAudit?.filter(x=>x.why==='tempo-door-before-manual'||x.why==='tempo-door-target')??[],researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink});
  }
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify(rows));
}
if(require.main===module)main();
module.exports={BLOCKS};
