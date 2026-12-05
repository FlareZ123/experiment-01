'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const ARMS=['labLean','fabaLoop','megatonFabaLoop'];
const SEEDS={6:1559872159,8:1681143466,10:2031307946,11:2558838654,13:4135598379,16:1914172117,22:2977019458,24:2252506508,29:2083808489,32:2078876929};
function options(rank,seed,seat,arm,outDir){
 if(SEEDS[rank]!==seed||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('invalid registered denial cell');
 return {rank,seed,seat,arms:[arm],crossArchitecture:true,regidragoPilot:'v3',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir,captureTrace:false,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',alignCandidateTo:'labLean'};
}
function main(){
 const [rs,ss,out='artifacts/resource-denial']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
 fs.mkdirSync(out,{recursive:true});
 const rows=[];
 for(const seat of [0,1])for(const arm of ARMS){
  const dir=path.join(out,'seat-'+seat,arm),r=runPanel(options(rank,seed,seat,arm,dir)),o=r.outcomes[0];
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort:'fresh',rank,seed,seat,arm,finished:o.finished,winner:o.winnerRaw,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,sourceAttacks:o.opponentAttacks,candidateAttacks:o.candidateAttacks,candidateCards:g?.cardsPlayedBySeat?.[seat],denialAudit:o.resourceDenialAudit??[]});
  fs.writeFileSync(path.join(out,'paired-summary.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,arm:r.arm,winner:r.winner,finished:r.finished,turns:r.turns,error:r.error,denial:r.denialAudit}))));
}
if(require.main===module)main();
module.exports={ARMS,SEEDS,options};
