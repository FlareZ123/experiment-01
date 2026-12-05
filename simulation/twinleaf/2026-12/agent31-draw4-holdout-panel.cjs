'use strict';
const fs=require('node:fs'),path=require('node:path');
const {blocks,arms,key:blockKey}=require('./agent31-draw4-holdout-design.cjs');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const [key,rawOut]=process.argv.slice(2),b=blocks.find(b=>blockKey(b)===key);
const out=rawOut?.replaceAll(':','_');
if(!b||!out)throw Error('unregistered block '+key);
const {rank,seed,source}=b;
const rows=[];fs.mkdirSync(out,{recursive:true});
for(const seat of [0,1]){
 const dir=path.join(out,'seat-'+seat);
 const p=runPanel({rank,seed,seat,arms,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:source==='v6'||source==='v2'?source:false,thornsPilot:source==='thorns-v4'?'v4':false,stallOpponent:source==='stall-v1',energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,heldDrawPassRescue:true,wallExitRescue:'escape',alignCandidateTo:'labLean',championPilot:source==='champion-wall'?'wall':false,rank26Pilot:source==='rank26-native',rank30Tactics:source==='rank30-engine'?'engine':false,maxActions:950,outDir:dir,beachLastChance:true,captureTrace:false,quiet:true});
 for(const o of p.outcomes){
  const status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
  const file=path.join(dir,o.label+'.game.json');
  const g=o.finished&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  rows.push({...b,seat,arm:o.arm,status,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink,turns:o.turns??null,actions:o.actions??null,error:o.error??null,audit:o.beachAudit??[],settledBeach:(g?.decisionTrace??[]).filter(x=>x.action==='UseStadiumAction'&&x.turnAfter>x.turnBefore).map(x=>({seat:x.playerSlot,turn:x.turnBefore,hand:x.decisionHandBefore?.ownHandPrintings?.length,stadium:x.stadium??null})),candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[],prizes:g?.prizesRemaining??null,initialBoard:g?.initialBoardAtFirstTurn??null});
  console.log('DRAW4_HOLDOUT_ROW '+JSON.stringify(rows.at(-1)));
 }
 fs.writeFileSync(path.join(out,'registration.json'),JSON.stringify(rows,null,2)+'\n');
}
