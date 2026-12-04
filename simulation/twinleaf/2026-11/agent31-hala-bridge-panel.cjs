'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('./agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('./agent48-crossed-native-panel.cjs');
const [rs,ss,cohort,out='artifacts/hala-bridge']=process.argv.slice(2),rank=Number(rs),seed=Number(ss);
if(![1,6,10,24,29,32].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||!['diagnostic','fresh'].includes(cohort))throw Error('invalid block');
const rows=[];
for(const seat of [0,1])for(const mode of ['base','density','hala','tag']){
 const dir=path.join(out,'seat-'+seat,mode);
 const r=runPanel({rank,seed,seat,arms:[mode==='hala'?'halaDensity':mode==='tag'?'tagBridge':mode==='density'?'valleyDensity':'labLean'],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:[10,32].includes(rank)?'v3':false,thornsPilot:[6,24,29].includes(rank)?'v4':false,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,valleyBridgePilot:mode==='density',halaBridgePilot:mode==='hala'||mode==='tag',championPilot:rank===1?'wall':false,maxActions:950,outDir:dir,captureTrace:cohort==='diagnostic',quiet:true});
 const o=r.outcomes[0],g=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
 rows.push({cohort,rank,seed,seat,arm:o.arm,mode,finished:o.finished,winner:o.winnerRaw,firstTurnSlot:o.firstTurnSlot,terminal:g?classifyTerminal(g):null,turns:o.turns,actions:o.actions,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:g?.prizesRemaining,initialBoard:g?.initialBoardAtFirstTurn,halaBridgeAudit:o.halaBridgeAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seed:r.seed,seat:r.seat,mode:r.mode,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,rescues:r.halaBridgeAudit}))));
