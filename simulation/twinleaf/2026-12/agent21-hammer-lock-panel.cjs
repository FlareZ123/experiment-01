'use strict';
const fs=require('node:fs'),path=require('node:path');
const BLOCKS=[{"rank":10,"seed":696819660,"source":"v6"},{"rank":14,"seed":1194327718,"source":"v3"},{"rank":21,"seed":2687749730,"source":"v6"},{"rank":32,"seed":2914222979,"source":"v3"},{"rank":12,"seed":3097874497,"source":"v6"},{"rank":18,"seed":1564231898,"source":"v3"},{"rank":6,"seed":73750299,"source":"none"},{"rank":24,"seed":1353167485,"source":"none"},{"rank":29,"seed":4148728439,"source":"none"},{"rank":8,"seed":1034038503,"source":"none"}];
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const [r,s,out='artifacts/agent21-hammer-lock']=process.argv.slice(2),rank=Number(r),seed=Number(s);
 const b=BLOCKS.find(x=>x.rank===rank&&x.seed===seed);if(!b)throw Error('unregistered block');
 const rows=[];
 for(const seat of [0,1]){
  const dir=path.join(out,'seat'+seat);
  const result=runPanel({rank,seed,seat,arms:['labLean','fabaLoop','hammerLock'],outDir:dir,maxActions:950,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,regidragoPilot:b.source==='none'?false:b.source,thornsPilot:[6,24,29].includes(rank)?'v4':false,energyPromptRepair:true,captureTrace:false,quiet:true,alignCandidateTo:'labLean'});
  for(const o of result.outcomes){const f=path.join(dir,o.label+'.game.json'),g=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;rows.push({cohort:'fresh',rank,seed,seat,source:b.source,arm:o.arm,finished:o.finished===true,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,hammer:g?.hammerLockAudit??[],faba:g?.resourceDenialAudit??[],candidateCards:g?.cardsPlayedBySeat?.[seat]??null,sourceAttacks:o.opponentAttacks?.filter(x=>['Apex Dragon','Volt Cyclone'].includes(x.attack))??[],researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink});}
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');console.log(JSON.stringify(rows.map(({candidateCards,sourceAttacks,...r})=>({...r,sourceAttacks:sourceAttacks.length}))));
}
if(require.main===module)main();module.exports={BLOCKS};
