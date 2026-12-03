'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const RANKS=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,24,26,27,29,30,31,32];
const DRAGO=[10,12,13,14,18,20,21,27,32],THORNS=[6,24,29],STALL=[3,7];
const [rankStr,seedStr,outDir='artifacts/restart']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
if(!RANKS.includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid Restart panel');
fs.mkdirSync(outDir,{recursive:true});
const rows=[];
for(const seat of [0,1])for(const pilot of DRAGO.includes(rank)?['v2','v3']:[false]){
 const dir=path.join(outDir,'seat-'+seat,pilot||'standard');
 const sourcePolicy=pilot?'Regidrago '+pilot:THORNS.includes(rank)?'Thorns v4':STALL.includes(rank)?'stall v1':'generic development';
 const r=runPanel({rank,seed,seat,arms:['dualClef','dualRestart'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:THORNS.includes(rank)?'v4':false,stallOpponent:STALL.includes(rank),energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,sourcePolicy,arm:o.arm,finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:game?classifyTerminal(game):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,restartAudit:o.restartAudit??[],drawAudit:o.regidragoTempoV17Audit?.filter(a=>a.why?.startsWith('draw-access-')||a.why?.startsWith('thin-opening-'))??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(outDir,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,sourcePolicy:r.sourcePolicy,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,restartAudit:r.restartAudit}))));
