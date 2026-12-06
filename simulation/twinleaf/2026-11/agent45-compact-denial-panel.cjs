'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const seeds={"1":1409790156,"2":1422795786,"3":990738335,"4":4082931613,"5":133959091,"6":1706757504,"7":936098085,"8":2435109246,"9":3826883470,"10":2485929941,"11":3378997263,"12":1198120449,"13":2236235777,"14":1048353804,"15":3091916536,"16":1931454359,"17":942465805,"18":1758403561,"19":3091268129,"20":1257068248,"21":3711216312,"22":602263097,"24":711706206,"26":630687387,"27":3390974307,"29":4075638470,"30":3609951943,"31":258235492,"32":4083127949};
const rank=Number(process.argv[2]),out=process.argv[3],seed=seeds[rank];
if(!seed||!out)throw Error('usage: rank out');
const results=[];fs.mkdirSync(out,{recursive:true});
for(const seat of [0,1]){
 const options={rank,seed,seat,arms:['espathraCompact','compactDrawBridge','compactFaba'],alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir:path.join(out,'seat-'+seat),captureTrace:false,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',getLostPilot:'active',commonLossRescue:'girafarigPromotion'};
 const p=runPanel(options);
 for(const o of p.outcomes){
  const g=o.finished?JSON.parse(fs.readFileSync(path.join(options.outDir,o.label+'.game.json'),'utf8')):null;
  results.push({rank,seed,seat,arm:o.arm,finished:o.finished,winner:o.winnerRaw??null,error:o.error??null,turns:o.turns,actions:o.actions,deckHashes:o.deckHashes,firstTurnSlot:o.firstTurnSlot,researchSha:p.researchSha,twinleafGitlink:p.twinleafGitlink,prizes:g?.prizesRemaining,terminal:g?.terminalTransition,resourceDenialAudit:o.resourceDenialAudit??[],promotionAudit:o.commonLossAudit??[],getLostAudit:o.getLostAudit??[],taxAudit:o.taxAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2));
}
