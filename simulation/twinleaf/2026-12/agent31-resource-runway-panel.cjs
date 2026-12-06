'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,cohort,out='artifacts/runway']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
const drago=[10,12,13,14,18,20,21,27,32];
if(![2,3,6,7,10,12,15,32].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||!['diagnostic','fresh'].includes(cohort))throw Error('invalid experiment block');
const rows=[];
for(const seat of [0,1])for(const [arm,runwayPolicy] of [['labLean',false],['labLean',true],['leanKaren',false],['leanKaren',true],['leanBrock',true]]){
 const name=arm+(runwayPolicy?'+runway':'');
 const folder=path.join(out,'seat-'+seat,name);
 // Historical baseline uses v6; fresh source v7 is held fixed across arms.
 const pilot=drago.includes(rank)?'v7':false;
 const r=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:[6,24,29].includes(rank)?'v4':false,stallOpponent:[3,7].includes(rank),energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,firstAttackDenial:false,heldDrawPassRescue:true,wallExitRescue:'escape',valleyBridgePilot:false,supportEvolution:false,alignCandidateTo:'labLean',maxActions:950,outDir:folder,captureTrace:cohort==='diagnostic',quiet:true,runwayPolicy});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(folder,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort,rank,seed,seat,pilot,arm:name,finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:game?classifyTerminal(game):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,runwayAudit:o.runwayAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks,traceComplete:o.traceComplete});
 }
 fs.writeFileSync(path.join(out,'runway-rows.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,runway:r.runwayAudit}))));
