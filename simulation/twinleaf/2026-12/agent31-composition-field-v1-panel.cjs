'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const {sourceOptions}=require('./agent37-composite-panel.cjs');
const ARMS=['labLean','leanGlasses','moon1Generic','compressorRondo'];
const MATRIX=[{"rank":1,"seed":3638507161},{"rank":2,"seed":2043392505},{"rank":3,"seed":1210598366},{"rank":4,"seed":1097584900},{"rank":5,"seed":2081160342},{"rank":6,"seed":3024367709},{"rank":7,"seed":2988505610},{"rank":8,"seed":2484088996},{"rank":9,"seed":2235790783},{"rank":10,"seed":378532068},{"rank":11,"seed":712055812},{"rank":12,"seed":2164546305},{"rank":13,"seed":1456347944},{"rank":14,"seed":3267548528},{"rank":15,"seed":910296017},{"rank":16,"seed":204711696},{"rank":17,"seed":175036294},{"rank":18,"seed":994032990},{"rank":19,"seed":4086050168},{"rank":20,"seed":242400191},{"rank":21,"seed":3214270146},{"rank":22,"seed":391428952},{"rank":24,"seed":494395121},{"rank":26,"seed":675895957},{"rank":27,"seed":1596823779},{"rank":29,"seed":351084550},{"rank":30,"seed":2398858250},{"rank":31,"seed":1629526067},{"rank":32,"seed":3819460978}];
function buildOptions(rank,seed,seat,arm,outDir){
 if(!MATRIX.some(x=>x.rank===rank&&x.seed===seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const b=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 return {...b,rank,seed,arms:[arm],regidragoPilot:false,...sourceOptions(rank),alignCandidateTo:arm==='labLean'?false:'labLean',captureTrace:false,requireMatchedWeaknessKit:true};
}
function summarize(block,seat,arm,result){
 const o=result.outcomes?.[0]??{};
 return {...block,seat,arm,status:o.finished&&o.winnerRaw===seat?'win':o.finished&&o.winnerRaw===1-seat?'loss':'unresolved',finished:!!o.finished,endReason:o.endReason??null,turns:o.turns??null,actions:o.actions??null,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,sourceMods:o.resolvedOpponentMods??[],candidateMods:o.resolvedCandidateMods??[],candidateAttacks:(o.candidateAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),opponentAttacks:(o.opponentAttacks??[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon})),moonPaper:o.moonPaperAudit??[],moonIntent:o.moonAudit??[],researchSha:result.researchSha??null,twinleafGitlink:result.twinleafGitlink??null,error:o.error?(/^[A-Z0-9_]{3,80}$/.test(o.error)?o.error:'exception'):null};
}
function main(){
 const rank=Number(process.argv[2]),seed=Number(process.argv[3]),block=MATRIX.find(x=>x.rank===rank&&x.seed===seed);
 if(!block)throw Error('unregistered block');
 const dir=path.join(process.argv[4]??'artifacts/composition-field-v1',String(rank),String(seed));fs.mkdirSync(dir,{recursive:true});
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs'),rows=[];
 const save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:'agent31-composition-field-v1',workflowRunId:process.env.GITHUB_RUN_ID??null,dispatchedCommit:process.env.GITHUB_SHA??null,expected:ARMS.length*2,rows},null,2)+'\n');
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
