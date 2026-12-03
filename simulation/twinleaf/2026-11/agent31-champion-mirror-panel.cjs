'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const SEEDS=[1213548177,3694551840,889713235,3018465583];
const seed=Number(process.argv[2]),out=process.argv[3]||'artifacts/champion-mirror';
if(!SEEDS.includes(seed))throw Error('Unregistered seed');
const rows=[];
for(const seat of [0,1])for(const pilot of [false,'transfer','wall']){
 const dir=path.join(out,'seat-'+seat,pilot||'generic');
 const r=runPanel({rank:1,seed,seat,arms:['labLean','dualClef'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,championPilot:pilot,maxActions:950,outDir:dir,captureTrace:seed===SEEDS[0],quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  const row={rank:1,seed,seat,pilot:pilot||'generic',arm:o.arm,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:game?classifyTerminal(game):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,sourceAudit:o.championPilotAudit,candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks};
  rows.push(row);
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({seed:r.seed,seat:r.seat,pilot:r.pilot,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,sourceAttacks:r.opponentAttacks?.map(a=>a.attack),sourceEngine:r.sourceAudit?.engine?.filter(a=>/climactic|underworld/.test(a.why)),sourceWall:r.sourceAudit?.wall}))));
