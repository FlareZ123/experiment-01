'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const seeds={diagnostic:{21:[80036308],32:[1642549835]},fresh:{21:[70122019,3062610542],32:[159637322,2298657905]},control:{1:[4128971347],10:[2197610853],22:[4099267833]}};
const variants={base:{arm:'labLean',mode:false},priority:{arm:'labLean',mode:'core'},tm:{arm:'leanTM',mode:'tm'},bridge:{arm:'leanTMBridge',mode:'tm'}};
const [cohort,out]=process.argv.slice(2);
if(!seeds[cohort]||!out)throw Error('usage: diagnostic|fresh|control output');
const rows=[];
for(const [rankString,ss] of Object.entries(seeds[cohort]))for(const seed of ss)for(const seat of [0,1])for(const [variant,{arm,mode}] of Object.entries(variants)){
 const rank=Number(rankString),dir=path.join(out,String(rank),String(seed),'seat-'+seat,variant);
 const panel=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:[10,21,32].includes(rank)?(cohort==='diagnostic'?'v3':'v6'):false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',alignCandidateTo:'labLean',maxActions:950,outDir:dir,captureTrace:cohort==='diagnostic',quiet:true,earlyCoreTM:mode});
 const o=panel.outcomes[0],status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
 rows.push({cohort,rank,seed,seat,arm:variant,deckArm:arm,status,sourcePolicy:panel.regidragoPilot,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,turns:o.turns??null,error:o.error??null,traceComplete:o.traceComplete??false,audit:o.earlyCoreTMAudit??[],candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[]});
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(cohort,rank,seed,seat,variant,status,JSON.stringify(o.earlyCoreTMAudit??[]));
}
