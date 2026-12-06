'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,out='artifacts/lab-package']=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
const drago=[10,12,13,14,18,20,21,27,32];
if(![1,2,3,4,5,6,7,8,9,11,15,16,17,19,22,24,26,29,30,31,...drago].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid experiment block');
const rows=[];
for(const seat of [0,1])for(const pilot of drago.includes(rank)?['v7']:[false])for(const [arm,mode] of [['labLean','fixed'],['labLeanGatekeeperV2','fixed'],['espathraGatekeeperGeneric','fixed'],['espathraGatekeeperV2','fixed']]){
 const dir=path.join(out,'seat-'+seat,pilot||'standard',arm+'-'+mode);
 const r=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:[6,24,29].includes(rank)?'v4':false,stallOpponent:[3,7].includes(rank),energyPromptRepair:true,labPilot:'electrike',wallResponse:'electrikeReserve',rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,firstAttackDenial:false,heldDrawPassRescue:true,wallExitRescue:'escape',valleyBridgePilot:false,supportEvolution:false,alignCandidateTo:'labLean',championPilot:rank===1?'wall':false,rank26Pilot:rank===26,rank15Pilot:rank===15?'dual-lock-v2':false,rank2Pilot:rank===2?'native-lock':false,rank30Tactics:rank===30?'engine':false,maxActions:950,outDir:dir,captureTrace:[2,15].includes(rank),quiet:true});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(dir,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort:'fresh-field',rank,seed,seat,pilot,arm:o.arm,mode,firstTurnSlot:o.firstTurnSlot??game?.firstTurnSlot,heldDrawPassAudit:o.heldDrawPassAudit??[],firstAttackAudit:o.firstAttackAudit??[],wallExitRescueAudit:o.wallExitRescueAudit??[],valleyBridgeAudit:o.valleyBridgeAudit??[],finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:game?classifyTerminal(game):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,weaknessAudit:o.weaknessAudit??[],strandedEngineAudit:o.strandedEngineAudit??[],gatekeeperAudit:o.gatekeeperAudit??[],sourcePublic:o.rank15Public??o.rank2Public??{},sourceAudit:o.rank15Audit??o.rank2Audit??[],rondoDefenseAudit:o.rondoDefenseAudit??[],supportEvolutionAudit:o.supportEvolutionAudit??[],labPilotAudit:o.labPilotAudit??[],wallResponseAudit:o.wallResponseAudit??[],rondoPassRescueAudit:o.rondoPassRescueAudit??[],candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks});
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(rows,null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,pilot:r.pilot,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,defense:r.rondoDefenseAudit}))));
