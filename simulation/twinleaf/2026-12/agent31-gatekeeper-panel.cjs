'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [rs,ss,cohort,out]=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
if(!out||!Number.isSafeInteger(seed)||!['diagnostic','fresh','control'].includes(cohort))throw Error('bad gatekeeper block');
const rows=[];
for(const seat of [0,1])for(const arm of ['labLean','labLeanGatekeeper','espathraCompact','espathraGatekeeperGeneric','espathraGatekeeper']){
 const folder=path.join(out,'seat-'+seat,arm);
 const r=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,energyPromptRepair:true,labPilot:'electrike',wallResponse:'electrikeReserve',rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,heldDrawPassRescue:true,wallExitRescue:'escape',alignCandidateTo:'leanGlasses',maxActions:950,outDir:folder,captureTrace:true,quiet:true,rank15Pilot:rank===15?'dual-lock-v2':false,regidragoPilot:[10,21,32].includes(rank)?'v7':false,thornsPilot:rank===24?'v4':false});
 const o=r.outcomes[0],file=path.join(folder,o.label+'.game.json');
 const g=o.finished&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 rows.push({cohort,rank,seed,seat,arm,finished:o.finished,winner:o.winnerRaw??null,terminal:g?classifyTerminal(g):null,error:o.error??null,turns:o.turns,actions:o.actions,deckHashes:o.deckHashes,firstTurnSlot:o.firstTurnSlot,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,initialBoard:g?.initialBoardAtFirstTurn,gatekeeperAudit:o.gatekeeperAudit??[],sourcePublic:o.rank15Public??{},sourceAudit:o.rank15Audit??[],sourceAttacks:o.opponentAttacks??[],candidateAttacks:o.candidateAttacks??[],candidateCardsPlayed:g?.cardsPlayedBySeat?.[seat]??{},traceComplete:o.traceComplete,traceErrors:o.traceErrors??[]});
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'gatekeeper-rows.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify({rank,cohort,seed,seat,arm,winner:o.winnerRaw,finished:o.finished,error:o.error,interventions:(o.gatekeeperAudit??[]).filter(x=>x.dispatched).map(x=>x.why)}));
}
