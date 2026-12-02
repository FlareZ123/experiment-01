'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,seatStr,outDir='artifacts/mobility-package',source='generic']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr),seat=Number(seatStr);
if(![2,3,6,7,10,15].includes(rank)||!Number.isSafeInteger(seed)||![0,1].includes(seat)||!['generic','specialized'].includes(source))throw Error('invalid package panel');
fs.mkdirSync(outDir,{recursive:true});
const rows=[];
for(const [policy,arms] of [['v14',['wall2']],['v15',['wall2','catchPenny','catchSwitch']]]){
 const dir=path.join(outDir,policy);
 const run=runPanel({rank,seed,seat,arms,pressurePolicy:policy,stallOpponent:source==='specialized'&&[3,7].includes(rank),thornsPilot:rank===6?'v4':false,regidragoPilot:rank===10,energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const r of run.outcomes){
  const game=r.finished?JSON.parse(fs.readFileSync(path.join(dir,r.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,source,policy,arm:r.arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,actions:r.actions,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,sourceAuditCount:r.stallOpponentAudit?.length??0,mobilityAudit:r.mobilityAudit,prizes:game?.prizesRemaining});
 }
 fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({arm:r.arm,policy:r.policy,winner:r.winner,terminal:r.terminal,turns:r.turns,error:r.error}))));
