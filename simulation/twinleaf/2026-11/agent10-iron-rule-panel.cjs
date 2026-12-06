'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const rank=Number(process.argv[2]),seed=Number(process.argv[3]),cohort=process.argv[4],out=process.argv[5];
if(!Number.isInteger(seed)||!out||!['diagnostic','fresh'].includes(cohort))throw Error('usage rank seed diagnostic|fresh out');
fs.mkdirSync(out,{recursive:true});
const results=[];
const publicAttack=a=>({turn:a.turn??null,seat:a.seat??null,attack:a.attack??a.attackName??a.name??null,attacker:a.attacker??a.pokemon??null});
for(const seat of [0,1]){
 const options={rank,seed,seat,arms:['leanGlasses','leanIronRuleStock','leanIronRule'],alignCandidateTo:'leanGlasses',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:path.join(out,'seat-'+seat),captureTrace:false,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',requireMatchedWeaknessKit:true,strandedEngine:'combined',elixirPilot:true,costlessOpening:true,rank31Pilot:rank===31?'lock-bomb-v6':false,rank30Tactics:rank===30?'engine2':false,ironRulePanel:true};
 const p=runPanel(options);
 for(const r of p.outcomes)results.push({cohort,rank,seed,seat,arm:r.arm,finished:r.finished,winner:r.winnerRaw??null,error:r.error??null,reason:r.endReason,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,deckHashes:r.deckHashes,weaknessKitInstalled:r.weaknessKitInstalled,candidateAttacks:(r.candidateAttacks??[]).map(publicAttack),sourceAttacks:(r.opponentAttacks??[]).map(publicAttack),ironRuleAudit:r.ironRuleAudit??[],researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink});
 fs.writeFileSync(path.join(out,'iron-rule-summary.json'),JSON.stringify(results,null,2));
}
console.log(JSON.stringify(results.map(r=>({rank:r.rank,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,error:r.error,turns:r.turns,rule:r.ironRuleAudit.filter(x=>x.why==='iron-rule-attack').length}))));
if(results.length!==6||results.some(r=>!r.finished||r.error))process.exitCode=1;
