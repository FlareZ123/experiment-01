'use strict';
/* Candidate bundles, not deck-only effects: common source policies and engine
 * flags, no forced slot alignment across distinct architectures. */
const fs=require('node:fs'),path=require('node:path');
const ARMS=['labLean','leanGlasses','leanElixir','catchPenny','fangV16e'];
const DRAGO=[10,32],THORNS=[6,24,29];
const BLOCKS={10:[1429823487,941815583,4034982565],32:[3779546410,1402238485,3395202433],6:[1234143983],24:[3490595381],29:[3763981171]};
function options(rank,seed,seat,arm,outDir){
 if(!Object.hasOwn(BLOCKS,rank)||!BLOCKS[rank].includes(seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('Unregistered cross-architecture cell');
 const common={rank,seed,seat,arms:[arm],crossArchitecture:true,regidragoPilot:DRAGO.includes(rank)?'v3':false,thornsPilot:THORNS.includes(rank)?'v4':false,energyPromptRepair:true,maxActions:950,outDir,captureTrace:false,quiet:true};
 if(arm==='fangV16e')return common;
 const v21={pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true};
 if(arm==='catchPenny')return {...common,...v21};
 return {...common,...v21,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',...(arm==='leanElixir'?{elixirPilot:true,resourceReservation:'host'}:{})};
}
function main(){
 const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
 const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
 const [rs,ss,out='artifacts/cross-bundle']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
 const rows=[];
 for(const seat of [0,1])for(const arm of ARMS){
  const dir=path.join(out,'seat-'+seat,arm),opts=options(rank,seed,seat,arm,dir);
  const r=runPanel(opts),o=r.outcomes[0];
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort:'fresh',rank,seed,seat,arm,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,sourcePolicy:opts.regidragoPilot||opts.thornsPilot,candidatePolicy:opts,fangAudit:o.fangAudit??[],sourceAudit:o.regidragoAudit?.length?o.regidragoAudit:o.thornsAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error}))));
}
if(require.main===module)main();
module.exports={ARMS,DRAGO,THORNS,BLOCKS,options};
