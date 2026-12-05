'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const seeds={"diagnostic":{"21":[80036308],"22":[3637844700]},"fresh":{"21":[3153847119,1910664007],"22":[2586630914,1230021775]},"control":{"10":[2038256473],"32":[3578551914]}};
const [cohort,out]=process.argv.slice(2);
if(!seeds[cohort]||!out)throw Error('usage: diagnostic|fresh|control output');
const rows=[];
for(const [rankString,ss] of Object.entries(seeds[cohort]))for(const seed of ss)for(const seat of [0,1])for(const arm of ['labLean','leanGlasses'])for(const mode of ['off',...(Number(rankString)===21?['engine']:Number(rankString)===22?['pressure']:['engine','pressure']),'combined']){
 const rank=Number(rankString),dir=path.join(out,String(rank),String(seed),'seat-'+seat,arm,mode);
 const panel=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:rank===22?false:(cohort==='diagnostic'?'v3':'v6'),energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',alignCandidateTo:'labLean',maxActions:950,outDir:dir,captureTrace:true,quiet:true,commonLossRescue:mode==='off'?false:mode});
 const o=panel.outcomes[0],status=!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal';
 rows.push({cohort,rank,seed,seat,arm,mode,status,sourcePolicy:panel.regidragoPilot,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,researchSha:panel.researchSha,twinleafGitlink:panel.twinleafGitlink,turns:o.turns??null,error:o.error??null,traceComplete:o.traceComplete??false,audit:o.commonLossAudit??[],candidateAttacks:o.candidateAttacks??[],opponentAttacks:o.opponentAttacks??[]});
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(cohort,rank,seed,seat,arm,mode,status,JSON.stringify(o.commonLossAudit??[]));
}
