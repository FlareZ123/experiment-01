'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const rank=Number(process.argv[2]),out=process.argv[3];
const seeds={"1":3569411220,"2":1989766727,"3":2421289014,"4":841645025,"7":427020018,"11":2257954750,"12":544090473,"13":1109831896,"14":3992926859,"15":263699578,"16":2843739701,"17":3411577316,"18":1427182423,"19":4108948742,"20":379722993,"24":2680485309,"26":1532348127,"27":3845015694,"29":2797556776,"30":3229081499,"31":1648369994};
if(!seeds[rank]||!out)throw Error('usage: rank out');
const seed=seeds[rank],results=[];
for(const seat of [0,1]){
 const options={rank,seed,seat,arms:['leanGlasses','espathraCompact'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:path.join(out,'seat-'+seat),captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
 const p=runPanel(options);
 for(const r of p.outcomes){
  const events=r.taxPublicAudit??[],placed=events.find(e=>e.public.tax>0),lock=events.find(e=>e.public.tax>0&&(r.arm.startsWith('ariados')||e.public.active==='Espathra ex PAF')),firstApex=r.opponentAttacks?.find(a=>a.attack==='Apex Dragon');
  results.push({rank,seed,seat,arm:r.arm,finished:r.finished,winner:r.winnerRaw??null,error:r.error??null,reason:r.endReason,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,traceComplete:r.traceComplete,deckHashes:r.deckHashes,taxAudit:r.taxAudit??[],placed:placed?{turnBefore:placed.turnBefore,turnAfter:placed.turnAfter,ordinal:placed.ordinal}:null,lock:lock?{turnBefore:lock.turnBefore,turnAfter:lock.turnAfter,ordinal:lock.ordinal}:null,sourceApex:firstApex?.turn??null,sourceFirst:r.opponentAttacks?.[0]?.turn??null,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink});
 }
 fs.writeFileSync(path.join(out,'compact-field-summary.json'),JSON.stringify(results,null,2));
}
