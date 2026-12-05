'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const ARMS=['labLean','leanGlasses','fangV16e'],PILOTS=['v3','v4'];
const DIAGNOSTIC={10:[1429823487],32:[3395202433,1402238485]};
const FRESH={10:[2850703325],13:[633009972],14:[2642472125],20:[3531587475],32:[1777728283]};
function cohort(rank,seed){
 if(DIAGNOSTIC[rank]?.includes(seed))return 'diagnostic';
 if(FRESH[rank]?.includes(seed))return 'fresh';
 throw Error('unregistered rank/seed');
}
function options(rank,seed,seat,arm,pilot,outDir){
 if(![0,1].includes(seat)||!ARMS.includes(arm)||![...PILOTS,'v5'].includes(pilot))throw Error('invalid source v4 cell');
 const common={rank,seed,seat,arms:[arm],crossArchitecture:true,regidragoPilot:pilot,energyPromptRepair:true,maxActions:950,outDir,captureTrace:cohort(rank,seed)==='diagnostic'&&arm==='labLean',quiet:true};
 if(arm==='fangV16e')return common;
 return {...common,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
}
function main(){
 const [rs,ss,out='artifacts/drago-v4',variant='v4']=process.argv.slice(2),rank=Number(rs),seed=Number(ss),label=cohort(rank,seed);
 fs.mkdirSync(out,{recursive:true});
 const rows=[];
 if(!['v4','v5'].includes(variant))throw Error('unknown crossover variant');
 const pilots=variant==='v5'?['v4','v5']:PILOTS;
 for(const seat of [0,1])for(const arm of ARMS)for(const pilot of pilots){
  const dir=path.join(out,'seat-'+seat,arm,pilot),opts=options(rank,seed,seat,arm,pilot,dir);
  const r=runPanel(opts),o=r.outcomes[0];
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort:label,rank,seed,seat,arm,pilot,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,
   terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,
   prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,sourceCards:g?.cardsPlayedBySeat?.[1-seat],sourceAbilities:g?.abilityTrace?.filter(a=>a.seat===1-seat),
   sourceAudit:o.regidragoAudit??[],sourceAttacks:o.opponentAttacks,candidateAttacks:o.candidateAttacks,traceComplete:o.traceComplete});
  fs.writeFileSync(path.join(out,'paired-summary.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({cohort:r.cohort,rank:r.rank,seat:r.seat,arm:r.arm,pilot:r.pilot,winner:r.winner,finished:r.finished,turns:r.turns,error:r.error,sourceApex:r.sourceAttacks?.filter(a=>a.attack==='Apex Dragon').length??0,v4:r.sourceAudit.filter(a=>a.why?.startsWith('drago-v4-'))}))));
}
if(require.main===module)main();
module.exports={ARMS,PILOTS,DIAGNOSTIC,FRESH,cohort,options};
