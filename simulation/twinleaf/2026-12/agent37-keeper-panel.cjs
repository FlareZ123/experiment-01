'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const ARMS=['labLean','leanRecyclerGeneric','leanKeeperGeneric','leanKeeperPilot'];
const MATRIX=[{"rank":29,"seed":3407391029,"diagnostic":true},{"rank":6,"seed":264234097},{"rank":6,"seed":3193594788},{"rank":24,"seed":947645830},{"rank":24,"seed":3435891928},{"rank":29,"seed":2371266546},{"rank":29,"seed":418406215},{"rank":10,"seed":1781095414},{"rank":32,"seed":2157148788}];
const sourceOptions=rank=>[6,24,29].includes(rank)?{thornsPilot:'v4'}:rank===30?{rank30Tactics:'engine2'}:{regidragoPilot:'v6'};
function buildOptions(rank,seed,seat,arm,outDir){
 if(!MATRIX.some(x=>x.rank===rank&&x.seed===seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const opts=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...opts,...sourceOptions(rank),regidragoPilot:rank===10?'v6':rank===32?'v2':false,rank,seed,arms:[arm],...(arm==='labLean'?{}:{alignCandidateTo:'labLean'}),captureTrace:false,stockTelemetry:true,keeperPanel:true,requireMatchedWeaknessKit:true};
}
function summary(r,seat,arm,result){
 const o=result.outcomes?.[0]??{};
 return {...r,seat,arm,status:o.finished&&o.winnerRaw===seat?'win':o.finished&&o.winnerRaw===1-seat?'loss':'unresolved',
  finished:!!o.finished,endReason:o.endReason??null,turns:o.turns??null,actions:o.actions??null,firstTurnSlot:o.firstTurnSlot??null,
  deckHashes:o.deckHashes??null,sourceMods:o.resolvedOpponentMods??[],candidateMods:o.resolvedCandidateMods??[],
  candidateAttacks:(o.candidateAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  opponentAttacks:(o.opponentAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),
  shieldIntents:o.parasolAudit??[],shieldPublic:o.parasolPublicAudit??[],thresholdIntents:o.thresholdAudit??[],thresholdPublic:o.thresholdPublic??[],stockIntents:o.stockAudit??[],stockPublic:o.stockPublic??[],keeperProtection:o.keeperPaperAudit??[],keeperCandidate:o.keeperCandidateAudit??[],keeperSource:o.keeperSourceAudit??[],keeperPublic:o.keeperPublic??[],researchSha:result.researchSha??null,twinleafGitlink:result.twinleafGitlink??null};
}
function main(){
 const rank=Number(process.argv[2]),seed=Number(process.argv[3]),r=MATRIX.find(x=>x.rank===rank&&x.seed===seed);
 if(!r)throw Error('unregistered block');
 const dir=path.join(process.argv[4]??'artifacts/keeper',String(rank),String(seed));fs.mkdirSync(dir,{recursive:true});
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs'),rows=[];
 const save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:'agent37-keeper-v1',workflowRunId:process.env.GITHUB_RUN_ID??null,dispatchedCommit:process.env.GITHUB_SHA??null,expected:8,rows},null,2)+'\n');
 save();
 for(const seat of [0,1])for(const arm of ARMS){
  let row;try{row=summary(r,seat,arm,runPanel(buildOptions(rank,seed,seat,arm,path.join(dir,'private-ephemeral',String(seat),arm))))}
  catch(e){row={...r,seat,arm,status:'unresolved',endReason:/^[A-Z0-9_]{3,80}$/.test(String(e?.message??''))?e.message:'exception'}}
  rows.push(row);save();console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,keeperLive:row.keeperPublic?.some(x=>x.public.live)??false,protection:row.keeperProtection?.length??0}));
 }
 if(rows.some(x=>x.status==='unresolved'))process.exitCode=1;
}
if(require.main===module)main();
module.exports={ARMS,MATRIX,buildOptions,summary};
