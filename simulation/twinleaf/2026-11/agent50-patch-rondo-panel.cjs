'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const [rs,ss,cohort,out]=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
const blocks={diagnostic:{10:[2850703325],32:[1642549835]},fresh:{10:[3116547775,2602843626],13:[189672604],18:[1177753386],32:[4240384695,3119004550],30:[231699666,4031408201]},control:{24:[2864966809],29:[1871460712]}};
if(!out||!blocks[cohort]?.[rank]?.includes(seed))throw Error('unregistered block');
const source=[10,13,18,32].includes(rank)?'v6':rank===30?'engine2':'thorns-v4';
const rows=[];
for(const seat of [0,1]){
 const r=runPanel({rank,seed,seat,arms:['leanGlasses','patchRondo','patchRondoNative'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:source==='v6'?'v6':false,thornsPilot:source==='thorns-v4'?'v4':false,rank30Tactics:source==='engine2'?'engine2':false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,alignCandidateTo:'leanGlasses',maxActions:950,outDir:path.join(out,'seat-'+seat),captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const publicAttack=a=>({turn:a.turn,activePokemon:a.activePokemon,attack:a.attack});
  rows.push({cohort,source,rank,seed,seat,arm:o.arm,finished:o.finished,status:!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal',winner:o.winnerRaw??null,firstTurnSlot:o.firstTurnSlot??null,endReason:o.endReason,turns:o.turns??null,actions:o.actions??null,error:o.error?'native-exception':null,deckHashes:o.deckHashes??null,alignment:o.candidateSlotAlignment??null,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,patchAudit:o.patchRondoAudit??[],candidateAttacks:(o.candidateAttacks??[]).map(publicAttack),opponentAttacks:(o.opponentAttacks??[]).map(publicAttack)});
 }
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'patch-public-summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,source:r.source,seat:r.seat,arm:r.arm,status:r.status,turns:r.turns,error:r.error,patchActions:r.patchAudit.length}))));
