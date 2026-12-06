'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const MATRIX=[{"rank":10,"seed":1057979033,"diagnostic":true},{"rank":10,"seed":1231340873,"diagnostic":true},{"rank":1,"seed":1831069535},{"rank":2,"seed":3464517242},{"rank":6,"seed":2978312073},{"rank":10,"seed":1178168215},{"rank":10,"seed":1983445643},{"rank":15,"seed":3064728391},{"rank":21,"seed":2241533748},{"rank":24,"seed":4161254419},{"rank":30,"seed":4254053653},{"rank":31,"seed":4262058907},{"rank":32,"seed":2513297611},{"rank":32,"seed":2370284251}];
const ARMS=['labLean','leanHilda','leanMasterBall','leanHildaMaster'];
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
 const deck=arm,composite=false;
 const opts=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...opts,regidragoPilot:false,...sourceOptions(rank),rank,seed,arms:[deck],
  ...(deck!=='labLean'?{alignCandidateTo:'labLean'}:{}),requireMatchedWeaknessKit:true,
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
  directEngine:o.directEngineAudit??[],
  researchSha:result.researchSha??null,twinleafGitlink:result.twinleafGitlink??null};
}
function main(){
 const shard=Number(process.argv[2]);if(!Number.isInteger(shard)||shard<0||shard>=6)throw Error('shard 0..5 required');
 const root=process.argv[3]??'artifacts/direct-engine';
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 for(const b of MATRIX.filter((_,i)=>i%6===shard)){
  const dir=path.join(root,String(b.rank),String(b.seed));fs.mkdirSync(dir,{recursive:true});
  const rows=[];const save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:'agent37-direct-engine-v1',workflowRunId:process.env.GITHUB_RUN_ID??null,dispatchedCommit:process.env.GITHUB_SHA??null,expected:8,rows},null,2)+'\n');save();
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
