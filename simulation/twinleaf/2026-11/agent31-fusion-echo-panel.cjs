'use strict';
const fs=require('node:fs'),path=require('node:path');
const ARMS=['fusionEchoBase','fusionEcho','labLean'];
const BLOCKS={10:[2948803611,127361590],32:[3150890187,856510473],6:[3041132408],24:[1833801145],29:[749023910],1:[4013258001],3:[71044891],5:[982114003]};
function options(rank,seed,seat,arm,outDir){
 if(!BLOCKS[rank]?.includes(seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('Unregistered cell');
 const common={rank,seed,seat,arms:[arm],crossArchitecture:true,regidragoPilot:[10,32].includes(rank)?'v3':false,thornsPilot:[6,24,29].includes(rank)?'v4':false,energyPromptRepair:true,maxActions:950,outDir,captureTrace:true,quiet:true,championPilot:rank===1?'wall':false,stallOpponent:rank===3};
 return arm!=='labLean'?common:{...common,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
}
function main(){
 const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
 const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
 const [rs,ss,out='artifacts/fusion-echo']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
 fs.mkdirSync(out,{recursive:true});const rows=[];
 for(const seat of [0,1])for(const arm of ARMS){
  const dir=path.join(out,'seat-'+seat,arm),opts=options(rank,seed,seat,arm,dir);
  try{
   const r=runPanel(opts),o=r.outcomes[0],g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
   rows.push({cohort:'fresh',rank,seed,seat,arm,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,sourcePolicy:opts.regidragoPilot||opts.thornsPilot||opts.championPilot||opts.stallOpponent,candidatePolicy:opts,fusionAudit:o.fusionEchoAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
  }catch(e){rows.push({rank,seed,seat,arm,finished:false,error:String(e.stack??e)});}
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error}))));
}
if(require.main===module)main();
module.exports={ARMS,BLOCKS,options};
