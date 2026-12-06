'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [seedStr,cohort,out]=process.argv.slice(2),seed=Number(seedStr);
if(!out||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||!['diagnostic','fresh'].includes(cohort))throw Error('bad rank2 block');
const rows=[];
for(const seat of [0,1])for(const arm of ['labLean','espathraCompact','espathraGatekeeper'])for(const rank2Pilot of ['native-lock','native-lock-v2']){
 const folder=path.join(out,'seat-'+seat,arm,rank2Pilot||'generic');
 const r=runPanel({rank:2,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,energyPromptRepair:true,labPilot:'electrike',wallResponse:'electrikeReserve',rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,heldDrawPassRescue:true,wallExitRescue:'escape',alignCandidateTo:'leanGlasses',maxActions:950,outDir:folder,captureTrace:true,quiet:true,rank2Pilot});
 const o=r.outcomes[0],file=path.join(folder,o.label+'.game.json');
 const game=o.finished&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 rows.push({cohort,rank:2,seed,seat,arm,source:rank2Pilot||'generic',finished:o.finished,winner:o.winnerRaw??null,terminal:game?classifyTerminal(game):null,error:o.error??null,turns:o.turns,actions:o.actions,deckHashes:o.deckHashes,firstTurnSlot:o.firstTurnSlot,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,initialBoard:game?.initialBoardAtFirstTurn,sourcePublic:o.rank2Public??{},sourceAudit:o.rank2Audit??[],sourceAttacks:o.opponentAttacks??[],candidateAttacks:o.candidateAttacks??[],sourceCardsPlayed:game?.cardsPlayedBySeat?.[1-seat]??{},traceComplete:o.traceComplete,traceErrors:o.traceErrors??[]});
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'rank2-runway-rows.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify({cohort,seed,seat,arm,source:rank2Pilot,winner:o.winnerRaw,finished:o.finished,error:o.error,public:o.rank2Public,interventions:(o.rank2Audit??[]).filter(x=>x.dispatched).map(x=>x.why)}));
}
