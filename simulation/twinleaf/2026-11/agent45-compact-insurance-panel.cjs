'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const blocks=[["diagnostic",14,3992926859],["diagnostic",18,1427182423],["fresh",14,2962355101],["fresh",18,1238416919],["fresh",10,3999912311],["fresh",21,773369111],["fresh",7,961352983],["fresh",29,1432382991]];
const modes=['baseline','insurance'];
const b=blocks[Number(process.argv[2])],out=process.argv[3];
if(!b||!out)throw Error('usage: block out');
const [cohort,rank,seed]=b,rows=[];
fs.mkdirSync(out,{recursive:true});
for(const seat of [0,1])for(const mode of modes){
 const dir=path.join(out,'seat-'+seat,mode);
 const options={rank,seed,seat,arms:['espathraCompact'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,commonLossRescue:mode==='insurance'?'boardInsurance':false,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
 const p=runPanel(options),o=p.outcomes[0],g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
 rows.push({cohort,rank,seed,seat,mode,finished:o.finished,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,traceComplete:o.traceComplete,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink,deckHashes:o.deckHashes,insuranceAudit:o.commonLossAudit??[],labAudit:o.labPilotAudit??[],wallAudit:o.wallResponseAudit??[],taxAudit:o.taxAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks,prizes:g?.prizesRemaining,terminal:g?.terminalTransition,finalBoard:g?.finalPublicBoard});
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
