'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const rank=Number(process.argv[2]),out=process.argv[3];
const seeds={10:128547301,21:3680014757,32:2177798439,6:1823375186,22:917360411,5:372208125,9:2130742051};
if(!seeds[rank]||!out)throw Error('usage: rank out');
const results=[];
for(const seed of [seeds[rank],(seeds[rank]^0x9e3779b9)>>>0]){
for(const seat of [0,1]){
 const options={rank,seed,seat,arms:['labLean','espathraTax','espathraActiveTax'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:path.join(out,'seed-'+seed,'seat-'+seat),captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
 const p=runPanel(options);
 for(const r of p.outcomes){
  const events=r.taxPublicAudit??[],placed=events.find(e=>e.public.tax>0),lock=events.find(e=>e.public.tax>0&&(r.arm.startsWith('ariados')||e.public.active==='Espathra ex PAF')),firstApex=r.opponentAttacks?.find(a=>a.attack==='Apex Dragon');
  results.push({rank,seed,seat,arm:r.arm,finished:r.finished,winner:r.winnerRaw??null,error:r.error??null,reason:r.endReason,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,traceComplete:r.traceComplete,deckHashes:r.deckHashes,taxAudit:r.taxAudit??[],placed:placed?{turnBefore:placed.turnBefore,turnAfter:placed.turnAfter,ordinal:placed.ordinal}:null,lock:lock?{turnBefore:lock.turnBefore,turnAfter:lock.turnAfter,ordinal:lock.ordinal}:null,sourceApex:firstApex?.turn??null,sourceFirst:r.opponentAttacks?.[0]?.turn??null,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink});
 }
 fs.writeFileSync(path.join(out,'active-tax-summary.json'),JSON.stringify(results,null,2));
}

}
