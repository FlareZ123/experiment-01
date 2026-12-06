'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const blocks=[["diagnostic",18,1427182423,"v7"],["diagnostic",18,1238416919,"v7"],["fresh",18,345576943,"v7"],["fresh",18,1726508017,"v2"],["fresh",10,2829057130,"v7"],["fresh",14,380179308,"v7"],["fresh",32,932748089,"v2"],["control",29,1938471998,"v7"]];
const b=blocks[Number(process.argv[2])],out=process.argv[3];
if(!b||!out)throw Error('usage: block out');
const [cohort,rank,seed,source]=b,rows=[];
fs.mkdirSync(out,{recursive:true});
for(const seat of [0,1])for(const arm of ['espathraCompact'])for(const mode of ['control','active','promotion']){
 const dir=path.join(out,'seat-'+seat,arm,mode);
 const options={rank,seed,seat,arms:[arm],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:source,thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,getLostPilot:mode==='control'?'control':'active',commonLossRescue:mode==='promotion'?'girafarigPromotion':false,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
 const p=runPanel(options),o=p.outcomes[0],g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
 rows.push({cohort,rank,seed,seat,arm,mode,source,finished:o.finished,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,traceComplete:o.traceComplete,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink,deckHashes:o.deckHashes,firstTurnSlot:o.firstTurnSlot,promotionAudit:o.commonLossAudit??[],getLostAudit:o.getLostAudit??[],sourceAudit:o.regidragoAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks,prizes:g?.prizesRemaining,terminal:g?.terminalTransition,finalBoard:g?.finalPublicBoard});
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(cohort,rank,seed,seat,arm,mode,o.finished,o.winnerRaw);
}
