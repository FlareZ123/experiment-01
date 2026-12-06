'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const ARMS=['labLean','leanSpreadMewGeneric','leanSpreadMew','leanSpreadCresselia','leanSpreadVoltorbGeneric','leanSpreadVoltorb'];
const MATRIX=[{"rank":10,"seed":1846535630},{"rank":10,"seed":4034295736},{"rank":32,"seed":3635893216},{"rank":32,"seed":3643558532},{"rank":30,"seed":2604375212},{"rank":29,"seed":1371848235},{"rank":21,"seed":3473229331},{"rank":6,"seed":1735388196}];
const sourceOptions=rank=>rank===29?{thornsPilot:'v4'}:rank===30?{rank30Tactics:'engine2'}:{regidragoPilot:'v6'};
function buildOptions(rank,seed,seat,arm,outDir){
 if(!MATRIX.some(x=>x.rank===rank&&x.seed===seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const opts=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...opts,...sourceOptions(rank),regidragoPilot:rank===10?'v6':[21,32].includes(rank)?'v2':false,rank,seed,arms:[arm],...(arm==='labLean'?{}:{alignCandidateTo:'labLean'}),captureTrace:false};
}
function summary(r,seat,arm,result){
 const o=result.outcomes?.[0]??{};
 return {...r,seat,arm,status:o.finished&&o.winnerRaw===seat?'win':o.finished&&o.winnerRaw===1-seat?'loss':'unresolved',
  finished:!!o.finished,endReason:o.endReason??null,turns:o.turns??null,actions:o.actions??null,firstTurnSlot:o.firstTurnSlot??null,
  deckHashes:o.deckHashes??null,sourceMods:o.resolvedOpponentMods??[],candidateMods:o.resolvedCandidateMods??[],
  candidateAttacks:(o.candidateAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  opponentAttacks:(o.opponentAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  shieldIntents:o.parasolAudit??[],shieldPublic:o.parasolPublicAudit??[],thresholdIntents:o.thresholdAudit??[],thresholdPublic:o.thresholdPublic??[],spreadIntents:o.spreadAudit??[],spreadPublic:o.spreadPublic??[],researchSha:result.researchSha??null,twinleafGitlink:result.twinleafGitlink??null};
}
function main(){
 const rank=Number(process.argv[2]),seed=Number(process.argv[3]),r=MATRIX.find(x=>x.rank===rank&&x.seed===seed);
 if(!r)throw Error('unregistered block');
 const dir=path.join(process.argv[4]??'artifacts/spread',String(rank),String(seed));fs.mkdirSync(dir,{recursive:true});
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs'),rows=[];
 const save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:'agent37-spread-v1',workflowRunId:process.env.GITHUB_RUN_ID??null,dispatchedCommit:process.env.GITHUB_SHA??null,expected:12,rows},null,2)+'\n');
 save();
 for(const seat of [0,1])for(const arm of ARMS){
  let row;try{row=summary(r,seat,arm,runPanel(buildOptions(rank,seed,seat,arm,path.join(dir,'private-ephemeral',String(seat),arm))))}
  catch(e){row={...r,seat,arm,status:'unresolved',endReason:/^[A-Z0-9_]{3,80}$/.test(String(e?.message??''))?e.message:'exception'}}
  rows.push(row);save();console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,shieldLive:row.shieldPublic?.some(x=>x.public.live)??false}));
 }
 if(rows.some(x=>x.status==='unresolved'))process.exitCode=1;
}
if(require.main===module)main();
module.exports={ARMS,MATRIX,buildOptions,summary};
