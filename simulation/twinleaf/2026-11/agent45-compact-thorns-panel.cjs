'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const blocks=[["diagnostic",29,2797556776],["fresh",29,3270100127],["fresh",29,144678906],["fresh",6,2098720146],["fresh",6,1769654063],["fresh",24,1385697301],["fresh",24,2545766149],["control",14,2345691837]];
const modes=['baseline','clockExit','frontier'];
const b=blocks[Number(process.argv[2])],out=process.argv[3];
if(!b||!out)throw Error('usage: block out');
const [cohort,rank,seed]=b,rows=[];
fs.mkdirSync(out,{recursive:true});
for(const seat of [0,1])for(const mode of modes){
 const dir=path.join(out,'seat-'+seat,mode);
 const options={rank,seed,seat,arms:['espathraCompact'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:dir,captureTrace:true,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,thornsWallClock:mode!=='baseline',wallExitRescue:mode==='baseline'?false:'combined',commonLossRescue:mode==='frontier'?'wallFrontier':false,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
 const p=runPanel(options),o=p.outcomes[0],g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
 rows.push({cohort,rank,seed,seat,mode,finished:o.finished,winner:o.winnerRaw??null,turns:o.turns,actions:o.actions,error:o.error??null,traceComplete:o.traceComplete,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink,deckHashes:o.deckHashes,frontierAudit:o.commonLossAudit??[],clockAudit:o.thornsWallClockAudit??[],exitAudit:o.wallExitRescueAudit??[],labAudit:o.labPilotAudit??[],wallAudit:o.wallResponseAudit??[],taxAudit:o.taxAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks,prizes:g?.prizesRemaining,terminal:g?.terminalTransition,finalBoard:g?.finalPublicBoard});
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
