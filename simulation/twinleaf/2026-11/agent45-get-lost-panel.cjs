'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const MODES=['control','active','aggressive'];
const SEEDS={1:3351462217,6:709565637,7:3142401729,8:877885013,10:196989427,11:3151919218,12:3130352100,13:3477971848,14:203797697,18:3695942167,20:3279833547,21:1405533029,27:1076896323,32:1911712574};
function options(rank,seed,seat,mode,outDir){
 if(SEEDS[rank]!==seed||![0,1].includes(seat)||!MODES.includes(mode))throw Error('invalid registered Get Lost cell');
 return {rank,seed,seat,arms:['labLean'],crossArchitecture:true,regidragoPilot:'v3',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir,captureTrace:false,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',getLostPilot:mode};
}
function main(){
 const [rs,ss,out='artifacts/get-lost']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
 fs.mkdirSync(out,{recursive:true});
 const rows=[];
 for(const seat of [0,1])for(const mode of MODES){
  const dir=path.join(out,'seat-'+seat,mode),r=runPanel(options(rank,seed,seat,mode,dir)),o=r.outcomes[0];
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort:'fresh',rank,seed,seat,mode,finished:o.finished,winner:o.winnerRaw,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,sourceAttacks:o.opponentAttacks,candidateAttacks:o.candidateAttacks,getLostAudit:o.getLostAudit??[]});
  fs.writeFileSync(path.join(out,'paired-summary.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,mode:r.mode,winner:r.winner,finished:r.finished,turns:r.turns,error:r.error,cut:r.getLostAudit}))));
}
if(require.main===module)main();
module.exports={MODES,SEEDS,options};
