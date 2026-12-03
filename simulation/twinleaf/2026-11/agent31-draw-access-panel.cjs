'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,seatStr,outDir='artifacts/draw-access']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr),seat=Number(seatStr);
if(![3,6,9,14,21,32].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||![0,1].includes(seat))throw Error('invalid draw access panel');
fs.mkdirSync(outDir,{recursive:true});
const rows=[];
for(const pilot of ([14,21,32].includes(rank)?['v2','v3']:[false]))for(const drawAccess of [false,true]){
 const dir=path.join(outDir,pilot||'standard',drawAccess?'access':'baseline');
 const result=runPanel({rank,seed,seat,arms:['dualClef','dualLele'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,drawAccess,regidragoPilot:pilot,thornsPilot:rank===6?'v4':false,stallOpponent:rank===3,energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const r of result.outcomes){
  const game=r.finished?JSON.parse(fs.readFileSync(path.join(dir,r.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,sourcePilot:pilot,drawAccess,arm:r.arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,drawAudit:r.regidragoTempoV17Audit?.filter(a=>a.why?.startsWith('draw-access-'))??[],candidateAttacks:r.candidateAttacks,opponentAttacks:r.opponentAttacks});
 }
 fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,sourcePilot:r.sourcePilot,drawAccess:r.drawAccess,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,drawAudit:r.drawAudit}))));
