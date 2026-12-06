'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const [rs,ss,cohort,source,out]=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
const blocks={diagnostic:{10:[2850703325,3116547775],32:[4240384695],30:[231699666]},fresh:{10:[3457368958,494122127],13:[218423088],18:[2148539004],12:[2228282329],21:[1300702276],32:[2716503487,1639586959],30:[2992020462,668508602]},control:{6:[2976020547],24:[391845012],29:[182047315],22:[315330812]}};
if(!out||!blocks[cohort]?.[rank]?.includes(seed))throw Error('unregistered block');
const validSource=[10,12,13,18,21,32].includes(rank)?['v6','v7']:rank===30?['engine2','engine4copycat']:[6,24,29].includes(rank)?['thorns-v4']:['generic'];
if(!validSource.includes(source))throw Error('unregistered source');
const rows=[];
for(const seat of [0,1]){
 const r=runPanel({rank,seed,seat,arms:['leanGlasses','patchRondoNative','patchRondoDeferred','patchRondoConnector','patchRondo4'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:['v6','v7'].includes(source)?source:false,thornsPilot:source==='thorns-v4'?'v4':false,rank30Tactics:source.startsWith('engine')?source:false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,alignCandidateTo:'leanGlasses',maxActions:950,outDir:path.join(out,'seat-'+seat),captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const publicAttack=a=>({turn:a.turn,activePokemon:a.activePokemon,attack:a.attack});
  rows.push({cohort,source,rank,seed,seat,arm:o.arm,finished:o.finished,status:!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal',winner:o.winnerRaw??null,firstTurnSlot:o.firstTurnSlot??null,endReason:o.endReason,turns:o.turns??null,actions:o.actions??null,error:o.error?'native-exception':null,deckHashes:o.deckHashes??null,alignment:o.candidateSlotAlignment??null,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,patchAudit:o.patchRondoAudit??[],candidateAttacks:(o.candidateAttacks??[]).map(publicAttack),opponentAttacks:(o.opponentAttacks??[]).map(publicAttack)});
 }
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'patch-v2-public-summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,source:r.source,seat:r.seat,arm:r.arm,status:r.status,turns:r.turns,error:r.error,patchActions:r.patchAudit.length}))));
