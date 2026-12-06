'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const rank=Number(process.argv[2]),seed=Number(process.argv[3]),cohort=process.argv[4],out=process.argv[5];
if(!Number.isInteger(seed)||!out||!['diagnostic','fresh'].includes(cohort))throw Error('usage seed diagnostic|fresh out');
fs.mkdirSync(out,{recursive:true});
const results=[];
for(const seat of [0,1]){
 const options={rank,seed,seat,arms:['espathraCompact','curse3','curse3Safe'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:path.join(out,'seat-'+seat),captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',rank31Pilot:rank===31?'lock-bomb-v5':false};
 const p=runPanel(options);
 for(const r of p.outcomes)results.push({cohort,rank,seed,seat,arm:r.arm,finished:r.finished,winner:r.winnerRaw??null,error:r.error??null,reason:r.endReason,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,traceComplete:r.traceComplete,deckHashes:r.deckHashes,sourceAttacks:r.opponentAttacks??[],sourceAudit:r.rank31Audit??[],curseAudit:r.curseBridgeAudit??[],researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink});
 fs.writeFileSync(path.join(out,'curse-safe-summary.json'),JSON.stringify(results,null,2));
}
console.log(JSON.stringify(results.map(r=>({seed:r.seed,seat:r.seat,rank:r.rank,arm:r.arm,finished:r.finished,winner:r.winner,error:r.error,turns:r.turns,attacks:r.sourceAttacks.map(a=>[a.turn,a.attack]),audit:r.sourceAudit.length,curse:r.curseAudit}))));
