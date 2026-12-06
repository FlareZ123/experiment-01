'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const MATRIX=[{"rank":1,"seed":3278545097},{"rank":2,"seed":956672919},{"rank":3,"seed":1514402798},{"rank":4,"seed":2629822191},{"rank":5,"seed":1899491066},{"rank":6,"seed":1609446253},{"rank":7,"seed":2772102865},{"rank":8,"seed":1026022105},{"rank":9,"seed":3856358191},{"rank":10,"seed":2806936066},{"rank":11,"seed":2785363721},{"rank":12,"seed":1071682048},{"rank":13,"seed":2493659756},{"rank":14,"seed":603278335},{"rank":15,"seed":4269994376},{"rank":16,"seed":3193663773},{"rank":17,"seed":3810483829},{"rank":18,"seed":689420918},{"rank":19,"seed":3639561528},{"rank":20,"seed":2475264055},{"rank":21,"seed":701380077},{"rank":22,"seed":2951820618},{"rank":24,"seed":2337155844},{"rank":26,"seed":1309442682},{"rank":27,"seed":3404609293},{"rank":29,"seed":532440585},{"rank":30,"seed":112266581},{"rank":31,"seed":1088457013},{"rank":32,"seed":982966181},{"rank":10,"seed":1308766788,"extra":true},{"rank":21,"seed":4077949797,"extra":true},{"rank":31,"seed":3851263810,"extra":true},{"rank":32,"seed":803201539,"extra":true}];
const ARMS=['labLean-base','labLean-composite','leanGlasses-base','leanGlasses-composite'];
const sourceOptions=rank=>({
 ...(rank===1?{championPilot:'wall'}:{}),
 ...(rank===2?{rank2Pilot:'native-lock-v2'}:{}),
 ...([3,7].includes(rank)?{stallOpponent:true}:{}),
 ...([6,24,29].includes(rank)?{thornsPilot:'v4'}:{}),
 ...([10,12,13,14,18,20,21,27].includes(rank)?{regidragoPilot:'v6'}:{}),
 ...(rank===32?{regidragoPilot:'v2'}:{}),
 ...(rank===15?{rank15Pilot:'dual-lock-v2'}:{}),
 ...(rank===26?{rank26Pilot:true}:{}),
 ...(rank===30?{rank30Tactics:'engine2'}:{}),
 ...(rank===31?{rank31Pilot:'lock-bomb-v5',rank31Defense:'reserve'}:{})
});
function buildOptions(rank,seed,seat,arm,outDir){
 if(!MATRIX.some(x=>x.rank===rank&&x.seed===seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const deck=arm.split('-')[0],composite=arm.endsWith('-composite');
 const opts=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...opts,regidragoPilot:false,...sourceOptions(rank),rank,seed,arms:[deck],
  ...(deck==='leanGlasses'?{alignCandidateTo:'labLean'}:{}),requireMatchedWeaknessKit:true,
  wallExitRescue:'escape',captureTrace:false,
  compositePolicy:composite,firstAttackDenialV2:composite,heldDrawPassRescue:composite,doorFirstFunding:composite};
}
function summary(b,seat,arm,result){
 const o=result.outcomes?.[0]??{};
 return {...b,seat,arm,status:o.finished&&o.winnerRaw===seat?'win':o.finished&&o.winnerRaw===1-seat?'loss':'unresolved',
  finished:!!o.finished,endReason:o.endReason??null,turns:o.turns??null,actions:o.actions??null,firstTurnSlot:o.firstTurnSlot??null,
  deckHashes:o.deckHashes??null,sourceMods:o.resolvedOpponentMods??[],candidateMods:o.resolvedCandidateMods??[],
  candidateAttacks:(o.candidateAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  opponentAttacks:(o.opponentAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  economy:o.earlyEconomyAudit??[],healthyHost:o.compositeEvolutionAudit??[],firstAttack:o.firstAttackAudit??[],heldDraw:o.heldDrawPassAudit??[],
  door:(o.tempoAudit??[]).filter(x=>/door.first|door.first.fund|fund.before/i.test(String(x.why??x.kind??x.type??''))),
  researchSha:result.researchSha??null,twinleafGitlink:result.twinleafGitlink??null};
}
function main(){
 const shard=Number(process.argv[2]);if(!Number.isInteger(shard)||shard<0||shard>=6)throw Error('shard 0..5 required');
 const root=process.argv[3]??'artifacts/composite';
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 for(const b of MATRIX.filter((_,i)=>i%6===shard)){
  const dir=path.join(root,String(b.rank),String(b.seed));fs.mkdirSync(dir,{recursive:true});
  const rows=[];const save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:'agent37-composite-v1',workflowRunId:process.env.GITHUB_RUN_ID??null,dispatchedCommit:process.env.GITHUB_SHA??null,expected:8,rows},null,2)+'\n');save();
  for(const seat of [0,1])for(const arm of ARMS){
   let row;try{row=summary(b,seat,arm,runPanel(buildOptions(b.rank,b.seed,seat,arm,path.join(dir,'private-ephemeral',String(seat),arm))))}
   catch(e){row={...b,seat,arm,status:'unresolved',endReason:/^[A-Z0-9_]{3,80}$/.test(String(e?.message??''))?e.message:'exception'};}
   rows.push(row);save();console.log(JSON.stringify({rank:b.rank,seed:b.seed,seat,arm,status:row.status,turns:row.turns??null}));
  }
  if(rows.some(x=>x.status==='unresolved'))process.exitCode=1;
 }
}
if(require.main===module)main();
module.exports={ARMS,MATRIX,sourceOptions,buildOptions,summary};
