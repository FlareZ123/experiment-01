'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,seatStr,traceStr,mode='v24',outDir='artifacts/ranger-break']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr),seat=Number(seatStr);
if(!Number.isInteger(rank)||rank<1||rank>32||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||![0,1].includes(seat)||!['0','1'].includes(traceStr)||!['v21','v24'].includes(mode))throw Error('invalid registered Ranger panel');
fs.mkdirSync(outDir,{recursive:true});
const result=runPanel({rank,seed,seat,arms:['dualClef','dualClefRanger'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,openingDenialV22:mode==='v24',openingEngineV24:mode==='v24',regidragoPilot:'v2',thornsPilot:'v4',stallOpponent:true,energyPromptRepair:true,maxActions:950,outDir,captureTrace:traceStr==='1',quiet:true});
const rows=result.outcomes.map(r=>{
 const game=r.finished?JSON.parse(fs.readFileSync(path.join(outDir,r.label+'.game.json'),'utf8')):null;
 return {rank,seed,seat,mode,arm:r.arm,finished:r.finished,winner:r.winnerRaw,turns:r.turns,actions:r.actions,firstTurnSlot:r.firstTurnSlot,terminal:game?classifyTerminal(game):null,error:r.error??null,deckHashes:r.deckHashes,researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink,prizes:game?.prizesRemaining,rangerBreakAudit:r.rangerBreakAudit??[],candidateAttacks:r.candidateAttacks,opponentAttacks:r.opponentAttacks,regidragoAudit:r.regidragoAudit,traceComplete:r.traceComplete};
});
fs.writeFileSync(path.join(outDir,'paired-summary.json'),JSON.stringify(rows,null,2)+'\n');
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,mode:r.mode,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,ranger:r.rangerBreakAudit}))));
