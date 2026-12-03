'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,cohort,out='artifacts/goal-arven']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
if(![10,13,21,32].includes(rank)||!Number.isSafeInteger(seed)||!['diagnostic','fresh'].includes(cohort))throw Error('Invalid experiment block');
const rows=[];
for(const seat of [0,1])for(const pilot of ['v2','v3'])for(const mode of [false,'engine','engineRetreat']){
 const dir=path.join(out,'seat-'+seat,pilot,mode||'baseline');
 const r=runPanel({rank,seed,seat,arms:['labLean'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,goalArven:mode,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort,rank,seed,seat,pilot,mode:mode||'baseline',finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:game?classifyTerminal(game):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,goalArvenAudit:o.goalArvenAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({cohort:r.cohort,rank:r.rank,seed:r.seed,seat:r.seat,pilot:r.pilot,mode:r.mode,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,audit:r.goalArvenAudit}))));
