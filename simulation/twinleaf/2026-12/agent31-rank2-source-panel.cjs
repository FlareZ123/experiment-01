'use strict';
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {classifyTerminal}=require('../2026-11/agent48-crossed-native-panel.cjs');
const [rankStr,seedStr,cohort,out='artifacts/rank2source',childSeat,childArm,childMode]=process.argv.slice(2);
const rank=Number(rankStr),seed=Number(seedStr);
const drago=[10,12,13,14,18,20,21,27,32];
if(![2].includes(rank)||!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||!['diagnostic','fresh'].includes(cohort))throw Error('invalid experiment block');
const rows=[];
// The native V3 initializer refuses a registry populated by the generic
// headless path. Run each cell in a separate process, including controls.
// This also avoids global hook state and RNG leaking between cells.
if(childSeat===undefined){
 fs.mkdirSync(out,{recursive:true});
 for(const seat of [0,1])for(const arm of ['labLean','leanGlasses'])for(const mode of ['generic','root','hybrid']){
  const cell=path.join(out,'seat-'+seat,arm+'+'+mode,'cell.json');
  const child=spawnSync(process.execPath,[__filename,String(rank),String(seed),cohort,out,String(seat),arm,mode],{stdio:'inherit',timeout:15*60*1000});
  if(child.status!==0||!fs.existsSync(cell)){
   rows.push({cohort,rank,seed,seat,arm:arm+'+'+mode,sourceMode:mode,finished:false,error:child.error?.message??'child exited '+child.status,sourceAudit:[]});
  }else rows.push(JSON.parse(fs.readFileSync(cell,'utf8')));
  fs.writeFileSync(path.join(out,'rank2source-rows.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,error:r.error,sourceRoots:r.sourceAudit.filter(x=>x.kind==='root'&&x.source==='v2'&&x.dispatched).length}))));
 process.exit(0);
}
const seat=Number(childSeat),arm=childArm,rank2Pilot=childMode==='generic'?false:childMode;
if(![0,1].includes(seat)||!['labLean','leanGlasses'].includes(arm)||!['generic','root','hybrid'].includes(childMode))throw Error('invalid cell');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
{
 const name=arm+'+'+(rank2Pilot||'generic');
 const folder=path.join(out,'seat-'+seat,name);
 // Historical baseline uses v6; fresh source v7 is held fixed across arms.
 const pilot=drago.includes(rank)?'v7':false;
 const r=runPanel({rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,regidragoPilot:pilot,thornsPilot:[6,24,29].includes(rank)?'v4':false,stallOpponent:[3,7].includes(rank),energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',crossArchitecture:true,firstAttackDenial:false,heldDrawPassRescue:true,wallExitRescue:'escape',valleyBridgePilot:false,supportEvolution:false,alignCandidateTo:'labLean',maxActions:950,outDir:folder,captureTrace:cohort==='diagnostic',quiet:true,rank2Pilot});
 for(const o of r.outcomes){
  const game=o.finished?JSON.parse(fs.readFileSync(path.join(folder,o.label+'.game.json'),'utf8')):null;
  rows.push({cohort,rank,seed,seat,pilot,arm:name,finished:o.finished,winner:o.winnerRaw,turns:o.turns,actions:o.actions,terminal:game?classifyTerminal(game):null,error:o.error??null,deckHashes:o.deckHashes,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,prizes:game?.prizesRemaining,initialBoard:game?.initialBoardAtFirstTurn,sourceMode:rank2Pilot||'generic',sourceAudit:o.rank2Audit??[],sourcePlayed:game?.cardsPlayedBySeat?.[1-seat],sourceAbilities:game?.abilityTrace?.filter(x=>x.seat===1-seat),sourceLockSnapshots:game?.publicAttackTransitions?.flatMap(x=>[x.before?.[1-seat],x.after?.[1-seat]]).filter(Boolean).map(b=>({vileplume:[b.active,...b.bench].filter(Boolean).some(x=>x.printing==='Vileplume AOR'),stoutland:b.active?.printing==='Stoutland BCR'})).filter(x=>x.vileplume||x.stoutland),candidateAttacks:o.candidateAttacks,opponentAttacks:o.opponentAttacks,traceComplete:o.traceComplete});
 }
 fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'cell.json'),JSON.stringify(rows[0],null,2)+'\n');
}
console.log(JSON.stringify(rows.map(r=>({rank:r.rank,seat:r.seat,arm:r.arm,finished:r.finished,winner:r.winner,turns:r.turns,error:r.error,sourceRoots:r.sourceAudit.filter(x=>x.kind==='root'&&x.source==='v2'&&x.dispatched).length}))));
