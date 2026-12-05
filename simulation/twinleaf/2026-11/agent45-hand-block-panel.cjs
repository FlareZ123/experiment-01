'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const rank=Number(process.argv[2]),out=process.argv[3];
const seeds={10:2389127401,21:3095638107,32:1918435273,6:415307681,22:3659012837,5:728401539};
if(!seeds[rank]||!out)throw Error('usage: rank out');
const seed=seeds[rank],results=[];
for(const seat of [0,1]){
 const options={rank,seed,seat,arms:['labLean','barbGeneric','barbLock'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v6',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:path.join(out,'seat-'+seat),captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
 const p=runPanel(options);
 for(const r of p.outcomes)results.push({rank,seed,seat,arm:r.arm,finished:r.finished,winner:r.winnerRaw??null,error:r.error??null,reason:r.endReason,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,traceComplete:r.traceComplete,deckHashes:r.deckHashes,barbAudit:r.barbAudit??[],sourceAttacks:r.opponentAttacks?.map(a=>[a.turn,a.activePokemon,a.attack]),candidateAttacks:r.candidateAttacks?.map(a=>[a.turn,a.activePokemon,a.attack]),researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink});
 fs.writeFileSync(path.join(out,'hand-block-summary.json'),JSON.stringify(results,null,2));
}
