'use strict';
const MATRIX=[[1,3475191064],[2,221131824],[3,1911720441],[4,4139367590],[5,2207340282],[6,3905356397],[7,2229104375],[8,1303731505],[9,434873393],[10,1578109904],[11,1551084323],[12,1619372608],[13,1043017257],[14,1303270600],[15,3316350098],[16,658688122],[17,2603513669],[18,4089125951],[19,278754603],[20,3012536269],[21,764460932],[22,2329326037],[24,503893792],[26,3089536390],[27,2894599353],[29,2494057652],[30,122585440],[31,3065864086],[32,3661571863]];

const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const ARMS=['leanGlasses','patchRondoConnector','patchRondo4','rondoDensityControl','patchRondoValley2','patchRondoFront'];
const sourceOptions=rank=>({
 ...(rank===1?{championPilot:'wall'}:{}),
 ...(rank===2?{rank2Pilot:'native-lock-v2'}:{}),
 ...([3,7].includes(rank)?{stallOpponent:true}:{}),
 ...([4,17].includes(rank)?{raichuPilot:'setup2'}:{}),
 ...([6,24,29].includes(rank)?{thornsPilot:'v4'}:{}),
 ...([10,12,13,14,18,20,21,27].includes(rank)?{regidragoPilot:'v6'}:{}),
 ...(rank===32?{regidragoPilot:'v2'}:{}),
 ...(rank===15?{rank15Pilot:'dual-lock-v2'}:{}),
 ...(rank===26?{rank26Pilot:true}:{}),
 ...(rank===30?{rank30Tactics:'engine2'}:{}),
 ...(rank===31?{rank31Pilot:'lock-bomb-v5',rank31Defense:'reserve'}:{})
});
function options(rank,seed,seat,arm,outDir){
 return {rank,seed,seat,arms:[arm],pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,energyPromptRepair:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined',wallExitRescue:'escape',requireMatchedWeaknessKit:true,crossArchitecture:true,alignCandidateTo:'leanGlasses',maxActions:950,outDir,captureTrace:false,quiet:true,...sourceOptions(rank)};
}
function runCell(rank,seed,seat,arm,dir){
 if(!MATRIX.some(([r,s])=>r===rank&&s===seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const root=path.join(dir,'private-ephemeral'),row={rank,seed,seat,arm,source:sourceOptions(rank),status:'unresolved'};
 try{
  const {runPanel}=require('./agent48-mew-relay-native-panel.cjs'),r=runPanel(options(rank,seed,seat,arm,root)),o=r.outcomes[0];
  const file=path.join(root,o.label+'.game.json'),g=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  const attack=a=>({turn:a.turn,activePokemon:a.activePokemon,attack:a.attack});
  const transitions=(g?.publicAttackTransitions??[]).map(e=>({turn:e.turnBefore,seat:e.triggerPlayerSlot,attacks:(e.declarations??[]).map(d=>d.attackName),before:e.beforePrizesRemaining??null,settled:e.settled?.prizesRemaining??null}));
  Object.assign(row,{status:!o.finished?'unresolved':o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'other-terminal',endReason:o.endReason,turns:o.turns??null,actions:o.actions??null,error:o.error?'native-exception':null,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,alignment:o.candidateSlotAlignment??null,researchSha:r.researchSha,twinleafGitlink:r.twinleafGitlink,patchAudit:o.patchRondoAudit??[],candidateAttacks:(o.candidateAttacks??[]).map(attack),opponentAttacks:(o.opponentAttacks??[]).map(attack),publicPrizes:transitions});
 }catch(e){row.error='native-exception'}
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'patch-field-public.json'),JSON.stringify(row,null,2)+'\n');
 console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,error:row.error??null}));
}
function main(){
 if(process.argv[2]==='--cell'){const [r,s,t,a,d]=process.argv.slice(3);return runCell(+r,+s,+t,a,d)}
 const shard=+process.argv[2],root=process.argv[3]??'artifacts/patch-field';
 if(!Number.isInteger(shard)||shard<0||shard>=8)throw Error('shard 0..7');
 for(const [rank,seed] of MATRIX.filter((_,i)=>i%8===shard))for(const seat of [0,1])for(const arm of ARMS){
  const dir=path.join(root,String(rank),String(seed),String(seat),arm),c=spawnSync(process.execPath,[__filename,'--cell',String(rank),String(seed),String(seat),arm,dir],{stdio:'inherit'});
  if(c.status!==0)process.exitCode=1;
 }
}
if(require.main===module)main();
module.exports={MATRIX,ARMS,sourceOptions,options};
