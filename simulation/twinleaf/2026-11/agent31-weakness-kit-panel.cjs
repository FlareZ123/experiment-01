'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rs,ss,out='artifacts/weakness-kit']=process.argv.slice(2);
const rank=Number(rs),seed=Number(ss);
if(![1,3,6,7,8,10,13,21,24,29,32].includes(rank)||!Number.isSafeInteger(seed))throw Error('invalid block');
const rows=[];
for(const seat of [0,1])for(const pilot of [10,13,21,32].includes(rank)?['v2','v3']:[false]){
 const dir=path.join(out,'seat-'+seat,String(pilot||'standard'));
 const r=runPanel({rank,seed,seat,arms:['labLean','leanGlasses','leanHoopa'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:[6,24,29].includes(rank)?'v4':false,stallOpponent:[3,7].includes(rank),championPilot:rank===1?'wall':false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({rank,seed,seat,pilot,arm:o.arm,finished:o.finished,winner:o.winnerRaw,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,weaknessKitAudit:o.weaknessKitAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,pilot:r.pilot,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,audit:r.weaknessKitAudit}))));
