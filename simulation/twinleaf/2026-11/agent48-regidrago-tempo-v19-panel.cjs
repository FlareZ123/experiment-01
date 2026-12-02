'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,seatStr,outDir='artifacts/regidrago-v19']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr),seat=Number(seatStr);
if(![3,6,7,10,12,13,14,18,20,21,24,27,29,32].includes(rank)||!Number.isSafeInteger(seed)||![0,1].includes(seat))throw Error('invalid v19 panel');
fs.mkdirSync(outDir,{recursive:true});
const rows=[];
for(const regidragoTempoV19 of [false,true]){
 const policy=regidragoTempoV19?'v19':'v17',dir=path.join(outDir,policy);
 const run=runPanel({rank,seed,seat,arms:regidragoTempoV19?['catchPenny','dualClef']:['catchPenny'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19,stallOpponent:[3,7].includes(rank),thornsPilot:[6,24,29].includes(rank)?'v4':false,regidragoPilot:[10,12,13,14,18,20,21,27,32].includes(rank),energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const r of run.outcomes){
  const game=r.finished?JSON.parse(fs.readFileSync(path.join(dir,r.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,policy,arm:r.arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,regidragoTempoV17Audit:r.regidragoTempoV17Audit,prizes:game?.prizesRemaining,candidateAttacks:r.candidateAttacks?.length,opponentAttacks:r.opponentAttacks?.length});
 }
 fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows));
