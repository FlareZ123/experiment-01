'use strict';
const fs=require('node:fs'),path=require('node:path');
const {arms,blocks}=require('./agent31-dimension-breach-design.cjs');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const [block,out]=process.argv.slice(2),b=blocks[block];
if(!b||!out)throw Error('usage: block out');
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(const seed of b.seeds)for(const seat of [0,1]){
 const dir=path.join(out,String(seed),'seat-'+seat);
 const panel=runPanel({rank:b.rank,seed,seat,arms,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:b.source.startsWith('v')?b.source:false,thornsPilot:b.source==='thorns-v4'?'v4':false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',alignCandidateTo:'labLean',maxActions:950,outDir:dir,captureTrace:true,quiet:true});
 for(const o of panel.outcomes){
  const status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
  const file=path.join(dir,o.label+'.game.json');
  const g=o.finished&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  rows.push({block,rank:b.rank,source:b.source,seed,seat,arm:o.arm,status,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,turns:o.turns??null,error:o.error??null,traceComplete:o.traceComplete??false,audit:o.breachAudit??[],candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[],candidatePrizes:g?.prizesRemaining?.[seat]??null,opponentPrizes:g?.prizesRemaining?.[1-seat]??null});
  console.log(block,b.rank,b.source,seed,seat,o.arm,status,JSON.stringify(o.breachAudit??[]));
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
