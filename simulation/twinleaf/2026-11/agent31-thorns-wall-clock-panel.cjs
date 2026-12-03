'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,cohort,out='artifacts/wallclock']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
if(![3,6,14,24,29].includes(rank)||!['diagnostic','fresh'].includes(cohort))throw Error('invalid experiment');
const rows=[];
for(const seat of [0,1])for(const pilot of rank===14?['v2','v3']:[false])for(const response of ['base','v23','clock']){
 const dir=path.join(out,'seat-'+seat,pilot||'standard',response);
 const r=runPanel({rank,seed,seat,arms:['labLean','leanNoLab'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:[6,24,29].includes(rank)?'v4':false,stallOpponent:rank===3,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,wallFirstV23:response!=='base',thornsWallClock:response==='clock',maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
 const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
 rows.push({cohort,rank,seed,seat,pilot,response,arm:o.arm,finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:g?classifyTerminal(g):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,wallFirstV23Audit:o.wallFirstV23Audit??[],thornsWallClockAudit:o.thornsWallClockAudit??[],candidateAttacks:o.candidateAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,response:r.response,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,audit:r.thornsWallClockAudit}))));
