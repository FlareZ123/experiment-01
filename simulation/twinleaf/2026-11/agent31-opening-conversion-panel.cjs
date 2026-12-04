'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const historical=[1213548177,3694551840,889713235,3018465583];
const fresh={1:[3780097795,780462480,3768299649,2157918645],10:[3589645254],21:[4191279637],29:[2375739079],3:[1016547449]};
const [rank,seed]=process.argv.slice(2,4).map(Number),out=process.argv[4]||'artifacts/opening-conversion';
const cohort=rank===1&&historical.includes(seed)?'historical':fresh[rank]?.includes(seed)?'fresh':null;
if(!cohort)throw Error('Unregistered block');
const modes=['baseline','prefetch','conversion'],rows=[];
for(const seat of [0,1])for(const pilot of rank===1?['wall']:[10,21].includes(rank)?['v2','v3']:[rank===29?'v4':'stall'])for(const mode of modes){
 const dir=path.join(out,'seat-'+seat,pilot,mode);
 const r=runPanel({rank,seed,seat,arms:['labLean'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,openingWonder:mode==='baseline'?false:'prefetch',openingConversion:mode==='conversion',championPilot:rank===1?'wall':false,regidragoPilot:[10,21].includes(rank)?pilot:false,thornsPilot:rank===29?'v4':false,stallOpponent:rank===3,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort,rank,seed,seat,pilot,mode,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:game?classifyTerminal(game):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,conversionAudit:o.openingConversionAudit??[],wonderAudit:game?.regidragoTempoV17Audit?.filter(a=>String(a.why).startsWith('first-wonder'))??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({cohort:r.cohort,rank:r.rank,seed:r.seed,seat:r.seat,pilot:r.pilot,mode:r.mode,finished:r.finished,winner:r.winner,first:r.firstTurnSlot,error:r.error,conversion:r.conversionAudit,wonder:r.wonderAudit}))));
