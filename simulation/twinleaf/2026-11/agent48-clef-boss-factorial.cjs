'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [r,s,t,mode,outDir='artifacts/clef-boss-factorial']=process.argv.slice(2);
const rank=Number(r),seed=Number(s),seat=Number(t);
const drago=[14,21,32].includes(rank),thorns=[6,24,29].includes(rank),control=[1,3].includes(rank);
if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||![0,1].includes(seat)||
 !(drago&&['v2','v3'].includes(mode)||thorns&&['wall21','wall23'].includes(mode)||control&&mode==='control'))throw Error('invalid factorial block');
fs.mkdirSync(outDir,{recursive:true});
const run=runPanel({rank,seed,seat,arms:['catchPenny','factorClef','factorBoss','dualClef'],
 pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,
 wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:mode==='wall23',
 regidragoPilot:drago?mode:false,thornsPilot:thorns?'v4':false,stallOpponent:rank===3,
 energyPromptRepair:true,maxActions:950,outDir,captureTrace:true,quiet:true});
const rows=run.outcomes.map(r=>{
 const game=r.finished?JSON.parse(fs.readFileSync(path.join(outDir,r.label+'.game.json'),'utf8')):null;
 return {rank,seed,seat,mode,arm:r.arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,
 actions:r.actions,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,
 error:r.error??null,deckHashes:r.deckHashes,prizes:game?.prizesRemaining,
 candidateAttacks:r.candidateAttacks?.length,opponentAttacks:r.opponentAttacks?.length,
 wallFirstV23Audit:r.wallFirstV23Audit,regidragoTempoV17Audit:r.regidragoTempoV17Audit};
});
fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
console.log(JSON.stringify(rows));
