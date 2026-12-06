'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const seed=Number(process.argv[2]),cohort=process.argv[3],out=process.argv[4];
if(!Number.isInteger(seed)||!out||!['diagnostic','fresh'].includes(cohort))throw Error('usage seed diagnostic|fresh out');
fs.mkdirSync(out,{recursive:true});
const results=[];
for(const mode of ['reserve','reserve-engine'])for(const seat of [0,1]){
 const options={rank:31,seed,seat,arms:['leanGlasses','espathraCompact'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:path.join(out,mode,'seat-'+seat),captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',rank31Pilot:'lock-bomb-v5',rank31Defense:mode};
 const p=runPanel(options);
 for(const r of p.outcomes)results.push({cohort,seed,seat,mode,arm:r.arm,finished:r.finished,winner:r.winnerRaw??null,error:r.error??null,reason:r.endReason,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,traceComplete:r.traceComplete,deckHashes:r.deckHashes,sourceAttacks:r.opponentAttacks??[],sourceAudit:r.rank31Audit??[],defenseAudit:r.rank31DefenseAudit??[],researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink});
 fs.writeFileSync(path.join(out,'rank31-engine-summary.json'),JSON.stringify(results,null,2));
}
console.log(JSON.stringify(results.map(r=>({seed:r.seed,seat:r.seat,mode:r.mode,arm:r.arm,finished:r.finished,winner:r.winner,error:r.error,turns:r.turns,attacks:r.sourceAttacks.map(a=>[a.turn,a.attack]),audit:r.sourceAudit.length,defense:r.defenseAudit}))));
