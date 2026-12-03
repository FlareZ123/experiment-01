'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,seatStr,outDir='artifacts/treasure']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr),seat=Number(seatStr);
if(![10,12,13,14,18,20,21,27,32].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||![0,1].includes(seat))throw Error('invalid Treasure panel');
fs.mkdirSync(outDir,{recursive:true});
const rows=[];
for(const pilot of ['v2','v3'])for(const treasure of [false,true]){
 const dir=path.join(outDir,pilot,treasure?'treasure':'fog');
 const r=runPanel({rank,seed,seat,arms:['dualClef'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,drawAccess:true,drawAccessTreasure:treasure,regidragoPilot:pilot,energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,sourcePilot:pilot,treasure,arm:o.arm,finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:game?classifyTerminal(game):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,drawAudit:o.regidragoTempoV17Audit?.filter(a=>a.why?.startsWith('draw-access-'))??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,sourcePilot:r.sourcePilot,treasure:r.treasure,finished:r.finished,winner:r.winner,turns:r.turns,drawAudit:r.drawAudit,error:r.error}))));
