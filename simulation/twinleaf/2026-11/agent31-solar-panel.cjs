'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,out='artifacts/lab-package']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
const drago=[10,13,14,21,27,32];
if(![2,3,5,6,7,8,19,24,29,...drago].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid experiment block');
const rows=[];
for(const seat of [0,1])for(const pilot of drago.includes(rank)?['v2','v3']:[false]){
 const dir=path.join(out,'seat-'+seat,pilot||'standard');
 const r=runPanel({rank,seed,seat,arms:['dualClef','leanNoLab','solarLine','solarGate'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:[6,24,29].includes(rank)?'v4':false,stallOpponent:[3,7].includes(rank),energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort:'fresh',rank,seed,seat,pilot,arm:o.arm,finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:game?classifyTerminal(game):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,labPilotAudit:o.labPilotAudit??[],solarAudit:o.solarAudit??[],solarRevelationAudit:o.solarRevelationAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,pilot:r.pilot,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,audit:r.labPilotAudit}))));
