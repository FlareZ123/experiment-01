'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const rank=Number(process.argv[2]),seed=Number(process.argv[3]),seat=Number(process.argv[4]);
const outDir=process.argv[5]||'artifacts/stall-opponent',pilot=process.argv[6]||'specialized';
if(![3,7].includes(rank)||!Number.isSafeInteger(seed)||![0,1].includes(seat)||!['generic','specialized'].includes(pilot))throw Error('bad stall panel arguments');
fs.mkdirSync(outDir,{recursive:true});
const all=[];
for(const pressurePolicy of ['v13','v14']){
 const dir=path.join(outDir,pressurePolicy);
 const run=runPanel({rank,seed,seat,arms:['wall2'],pressurePolicy,stallOpponent:pilot==='specialized',energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:true,quiet:true});
 for(const r of run.outcomes){const game=r.finished?JSON.parse(fs.readFileSync(path.join(dir,r.label+'.game.json'),'utf8')):null;all.push({rank,seed,seat,pressurePolicy,pilot,finished:r.finished,winner:r.winnerRaw,turns:r.turns,actions:r.actions,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,sourceAuditCount:r.stallOpponentAudit?.length??0,attacks:r.opponentAttacks?.length??0});}
}
fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(all,null,2)+'\n');
console.log(JSON.stringify(all));
