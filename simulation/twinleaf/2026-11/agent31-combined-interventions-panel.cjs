'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,seatStr,outDir='artifacts/combined']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr),seat=Number(seatStr);
if(![10,12,13,14,18,20,21,27,32].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||![0,1].includes(seat))throw Error('invalid combined panel');
fs.mkdirSync(outDir,{recursive:true});
const rows=[];
for(const pilot of ['v2','v3'])for(const combined of [false,true]){
 const dir=path.join(outDir,pilot,combined?'combined':'baseline');
 const result=runPanel({rank,seed,seat,arms:['catchPenny','dualClef'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,thinOpeningRescue:combined,exitToolPriority:combined,thinDenial:combined,regidragoPilot:pilot,energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const r of result.outcomes){
  const game=r.finished?JSON.parse(fs.readFileSync(path.join(dir,r.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,sourcePilot:pilot,combined,arm:r.arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,interventionAudit:r.regidragoTempoV17Audit?.filter(a=>/^(thin-opening|exit-tool|thin-denial)-/.test(a.why??''))??[],candidateAttacks:r.candidateAttacks,opponentAttacks:r.opponentAttacks});
 }
 fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,sourcePilot:r.sourcePilot,combined:r.combined,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,interventionAudit:r.interventionAudit}))));
