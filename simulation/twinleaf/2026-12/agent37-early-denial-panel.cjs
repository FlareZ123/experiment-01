'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const ARMS=['labLean','leanGoomy','leanShuppet','leanGhostly'];
const MATRIX=[{"rank":10,"seed":1057979033,"diagnostic":true},{"rank":10,"seed":1231340873,"diagnostic":true},{"rank":10,"seed":1010747527},{"rank":10,"seed":3959385372},{"rank":10,"seed":3022291394},{"rank":32,"seed":1334215045},{"rank":32,"seed":3777695916},{"rank":21,"seed":4157510511},{"rank":6,"seed":2164040781},{"rank":30,"seed":601220308}];
const sourceOptions=rank=>[6,24,29].includes(rank)?{thornsPilot:'v4'}:rank===30?{rank30Tactics:'engine2'}:{regidragoPilot:'v6'};
function buildOptions(rank,seed,seat,arm,outDir){
 if(!MATRIX.some(x=>x.rank===rank&&x.seed===seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const opts=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...opts,...sourceOptions(rank),regidragoPilot:[10,21].includes(rank)?'v6':rank===32?'v2':false,rank,seed,arms:[arm],...(arm==='labLean'?{}:{alignCandidateTo:'labLean'}),captureTrace:false,stockTelemetry:false,earlyDenialPanel:true,requireMatchedWeaknessKit:true};
}
function summary(r,seat,arm,result){
 const o=result.outcomes?.[0]??{};
 return {...r,seat,arm,status:o.finished&&o.winnerRaw===seat?'win':o.finished&&o.winnerRaw===1-seat?'loss':'unresolved',
  finished:!!o.finished,endReason:o.endReason??null,turns:o.turns??null,actions:o.actions??null,firstTurnSlot:o.firstTurnSlot??null,
  deckHashes:o.deckHashes??null,sourceMods:o.resolvedOpponentMods??[],candidateMods:o.resolvedCandidateMods??[],
  candidateAttacks:(o.candidateAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  opponentAttacks:(o.opponentAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  shieldIntents:o.parasolAudit??[],shieldPublic:o.parasolPublicAudit??[],thresholdIntents:o.thresholdAudit??[],thresholdPublic:o.thresholdPublic??[],stockIntents:o.stockAudit??[],stockPublic:o.stockPublic??[],earlyDenialAudit:o.earlyDenialAudit??[],earlyDenialPublic:o.earlyDenialPublic??[],researchSha:result.researchSha??null,twinleafGitlink:result.twinleafGitlink??null};
}
function main(){
 const rank=Number(process.argv[2]),seed=Number(process.argv[3]),r=MATRIX.find(x=>x.rank===rank&&x.seed===seed);
 if(!r)throw Error('unregistered block');
 const dir=path.join(process.argv[4]??'artifacts/early-denial',String(rank),String(seed));fs.mkdirSync(dir,{recursive:true});
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs'),rows=[];
 const save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:'agent37-early-denial-v1',workflowRunId:process.env.GITHUB_RUN_ID??null,dispatchedCommit:process.env.GITHUB_SHA??null,expected:8,rows},null,2)+'\n');
 save();
 for(const seat of [0,1])for(const arm of ARMS){
  let row;try{row=summary(r,seat,arm,runPanel(buildOptions(rank,seed,seat,arm,path.join(dir,'private-ephemeral',String(seat),arm))))}
  catch(e){row={...r,seat,arm,status:'unresolved',endReason:/^[A-Z0-9_]{3,80}$/.test(String(e?.message??''))?e.message:'exception'}}
  rows.push(row);save();console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,interventions:row.earlyDenialAudit?.length??0}));
 }
 if(rows.some(x=>x.status==='unresolved'))process.exitCode=1;
}
if(require.main===module)main();
module.exports={ARMS,MATRIX,buildOptions,summary};
