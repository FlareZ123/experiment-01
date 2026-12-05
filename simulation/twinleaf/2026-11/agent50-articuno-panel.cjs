'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rs,ss,cohort,out]=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
const blocks={diagnostic:{10:[2850703325],32:[1642549835]},fresh:{10:[2058807412,3134459185],32:[1246077497,206346939],21:[3429540111]},control:{22:[8838725],24:[48726200],29:[11642167]}};
if(!out||!blocks[cohort]?.[rank]?.includes(seed))throw Error('unregistered block');
fs.mkdirSync(out,{recursive:true});
const rows=[];
for(const seat of [0,1]){
 const dir=path.join(out,'seat-'+seat);
 const r=runPanel({rank,seed,seat,arms:['labLean','articunoBridge'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:[10,21,32].includes(rank)?'v6':false,thornsPilot:[24,29].includes(rank)?'v4':false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,alignCandidateTo:'labLean',maxActions:950,outDir:dir,captureTrace:true,quiet:true});
 for(const o of r.outcomes){
  const file=path.join(dir,o.label+'.game.json'),g=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  rows.push({cohort,rank,seed,seat,arm:o.arm,finished:o.finished,status:!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal',winner:o.winnerRaw??null,firstTurnSlot:o.firstTurnSlot??null,terminal:g?classifyTerminal(g):null,turns:o.turns??null,actions:o.actions??null,error:o.error??null,deckHashes:o.deckHashes??null,alignment:o.candidateSlotAlignment??null,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining??null,traceComplete:o.traceComplete??false,articunoAudit:o.articunoAudit??[],candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[]});
 }
 fs.writeFileSync(path.join(out,'articuno-summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,arm:r.arm,status:r.status,turns:r.turns,error:r.error,articuno:r.articunoAudit}))));
