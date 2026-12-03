'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [r,s,t,source,outDir]=process.argv.slice(2);
const rank=Number(r),seed=Number(s),seat=Number(t);
if(![14,21,32].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||![0,1].includes(seat)||!['v2','v3'].includes(source)||!outDir)throw Error('invalid Wonder panel block');
const rows=[];
for(const mode of [false,'reserve','prefetch']){
 const dest=path.join(outDir,mode||'baseline');fs.mkdirSync(dest,{recursive:true});
 const run=runPanel({rank,seed,seat,arms:['catchPenny','dualClef'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,drawAccess:true,openingWonder:mode,regidragoPilot:source,energyPromptRepair:true,maxActions:950,outDir:dest,captureTrace:true,quiet:true});
 for(const r of run.outcomes){
  const game=r.finished?JSON.parse(fs.readFileSync(path.join(dest,r.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,source,mode:mode||'baseline',arm:r.arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,prizes:game?.prizesRemaining,audit:r.regidragoTempoV17Audit});
 }
}
fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
console.log(JSON.stringify(rows));
