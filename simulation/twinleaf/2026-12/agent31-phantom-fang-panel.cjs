'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const ranks={dragon:[10,21,32],mixed:[1,22,29],stall:[3,7,26]};
const [cohort,out]=process.argv.slice(2);
if(!ranks[cohort]||!out)throw Error('usage: dragon|mixed|stall output');
const rows=[];
for(const rank of ranks[cohort])for(let i=0;i<2;i++)for(const seat of [0,1])for(const arm of ['labLean','phantomFangBase','phantomFang']){
 const seed=(Math.imul(rank+313,0x9e3779b1)+Math.imul(i+29,0x85ebca77))>>>0,baseline=arm==='labLean';
 const dir=path.join(out,String(rank),String(seed),'seat-'+seat,arm);
 const r=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:baseline?'v15':false,connectorV16:baseline,regidragoTempoV17:baseline,regidragoTempoV19:baseline,wallRecursionV18:baseline,wallEscapeV20:baseline,wallFirstV23:baseline,thinOpeningRescue:baseline,exitToolPriority:baseline,thinDenial:baseline,drawAccess:baseline,regidragoPilot:[10,21,32].includes(rank)?'v6':false,thornsPilot:rank===29?'v4':false,stallOpponent:[3,7].includes(rank),energyPromptRepair:true,labPilot:baseline,wallResponse:baseline,rondoPassRescue:baseline,terminalGust:baseline,weaknessKit:baseline?'defended':false,strandedEngine:baseline?'combined':false,championPilot:rank===1?'wall':false,rank26Pilot:rank===26,crossArchitecture:true,maxActions:950,outDir:dir,captureTrace:false,quiet:true});
 const o=r.outcomes[0],status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
 rows.push({cohort,rank,seed,seat,arm,status,sourcePolicy:r.regidragoPilot,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,turns:o.turns??null,error:o.error??null,paper:o.phantomPaperAudit??[],audit:o.phantomAudit??[],candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[]});
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(cohort,rank,seed,seat,arm,status,o.error??'',JSON.stringify(o.phantomPaperAudit??[]),JSON.stringify((o.phantomAudit??[]).filter(a=>['transform','payload-attack','banette-counters'].includes(a.why))));
}
