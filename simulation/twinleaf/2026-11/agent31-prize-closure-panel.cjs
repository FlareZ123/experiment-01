'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const historical=[1213548177,3694551840,889713235,3018465583];
const [rs,ss,out='artifacts/prize-closure']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
if(![1,6,10,21,29].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid block');
const rows=[];
for(const seat of [0,1])for(const mode of ['baseline','seal','closure','combined']){
 const dir=path.join(out,'seat-'+seat,mode);
 const r=runPanel({rank,seed,seat,arms:['labLean'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:[10,21].includes(rank)?'v3':false,thornsPilot:[6,29].includes(rank)?'v4':false,championPilot:rank===1?'wall':false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,prizeClosure:mode==='baseline'?false:mode,maxActions:950,outDir:dir,captureTrace:rank===1&&historical.includes(seed)&&seat===1,quiet:true});
 for(const o of r.outcomes){
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort:rank===1&&historical.includes(seed)?'historical':'fresh',rank,seed,seat,mode,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,prizeClosureAudit:o.prizeClosureAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,mode:r.mode,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,audit:r.prizeClosureAudit}))));
