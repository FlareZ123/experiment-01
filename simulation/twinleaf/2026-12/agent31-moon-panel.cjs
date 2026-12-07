'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const ARMS=process.env.MOON_V2==='1'?['labLean','moon1V2','moon2V2']:['labLean','moon1Generic','moon1Pilot','moon2Generic','moon2Pilot'];
const MATRIX=[{"rank":10,"seed":1057979033,"diagnostic":true},{"rank":10,"seed":1231340873,"diagnostic":true},{"rank":10,"seed":1218966914},{"rank":10,"seed":1933700865},{"rank":18,"seed":1527752863},{"rank":30,"seed":1021291124},{"rank":29,"seed":2018265179},{"rank":31,"seed":1174772327},{"rank":32,"seed":1604686376}];
function buildOptions(rank,seed,seat,arm,outDir){
 if(!MATRIX.some(x=>x.rank===rank&&x.seed===seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const b=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...b,rank,seed,arms:[arm],regidragoPilot:[10,18].includes(rank)?'v6':rank===32?'v2':false,thornsPilot:rank===29?'v4':false,rank30Tactics:rank===30?'engine2':false,rank31Pilot:rank===31?'lock-bomb-v5':false,rank31Defense:rank===31?'reserve':false,alignCandidateTo:arm==='labLean'?false:'labLean',captureTrace:false,requireMatchedWeaknessKit:true};
}
function summarize(block,seat,arm,result){
 const o=result.outcomes?.[0]??{};
 return {...block,seat,arm,status:o.finished&&o.winnerRaw===seat?'win':o.finished&&o.winnerRaw===1-seat?'loss':'unresolved',finished:!!o.finished,endReason:o.endReason??null,turns:o.turns??null,actions:o.actions??null,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,sourceMods:o.resolvedOpponentMods??[],candidateMods:o.resolvedCandidateMods??[],candidateAttacks:(o.candidateAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),opponentAttacks:(o.opponentAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),moonPaper:o.moonPaperAudit??[],moonIntent:o.moonAudit??[],researchSha:result.researchSha??null,twinleafGitlink:result.twinleafGitlink??null,error:o.error?(/^[A-Z0-9_]{3,80}$/.test(o.error)?o.error:'exception'):null};
}
function main(){
 const rank=Number(process.argv[2]),seed=Number(process.argv[3]),block=MATRIX.find(x=>x.rank===rank&&x.seed===seed);
 if(!block)throw Error('unregistered block');
 const dir=path.join(process.argv[4]??'artifacts/moon',String(rank),String(seed));fs.mkdirSync(dir,{recursive:true});
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs'),rows=[];
 const save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:process.env.MOON_V2==='1'?'agent31-moon-v2':'agent31-moon-v1',workflowRunId:process.env.GITHUB_RUN_ID??null,dispatchedCommit:process.env.GITHUB_SHA??null,expected:ARMS.length*2,rows},null,2)+'\n');
 save();
 for(const seat of [0,1])for(const arm of ARMS){
  let row;const tmp=path.join(dir,'private-ephemeral',String(seat),arm);
  try{row=summarize(block,seat,arm,runPanel(buildOptions(rank,seed,seat,arm,tmp)))}
  catch(e){row={...block,seat,arm,status:'unresolved',endReason:/^[A-Z0-9_]{3,80}$/.test(String(e?.message??''))?e.message:'exception'}}
  finally{fs.rmSync(tmp,{recursive:true,force:true});}
  rows.push(row);save();console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,moonSettled:row.moonPaper??[],interventions:row.moonIntent?.length??0}));
 }
 if(rows.some(x=>x.status==='unresolved'))process.exitCode=1;
}
if(require.main===module)main();
module.exports={ARMS,MATRIX,buildOptions,summarize};
