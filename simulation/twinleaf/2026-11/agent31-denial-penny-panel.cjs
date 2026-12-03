'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,cohort,out='artifacts/wall-response']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
if(![2,3,6,7,14].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||!['diagnostic','fresh'].includes(cohort))throw Error('invalid experiment block');
const rows=[];
for(const seat of [0,1])for(const pilot of rank===14?['v2','v3']:[false])for(const response of [false,true]){
 const dir=path.join(out,'seat-'+seat,pilot||'standard',response?'response':'baseline');
 const r=runPanel({rank,seed,seat,arms:['dualClef','catchPenny'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:rank===6?'v4':false,stallOpponent:[3,7].includes(rank),energyPromptRepair:true,wallResponse:true,denialPenny:response,maxActions:950,outDir:dir,captureTrace:cohort==='diagnostic',quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort,rank,seed,seat,pilot,response,arm:o.arm,finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:game?classifyTerminal(game):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,wallResponseAudit:o.wallResponseAudit??[],controlAudit:o.controlAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,pilot:r.pilot,response:r.response,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,audit:r.wallResponseAudit}))));
