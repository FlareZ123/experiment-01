'use strict';
const fs=require('node:fs'),path=require('node:path');
const {MATRIX,buildOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const {counts,safeAttacks}=require('./agent8-rank30-carrier-panel.cjs');
const SEEDS={10:[7589299,1445419211],29:[3137232009,1377562742],30:[475084638,3188138959],31:[940845844,242900554]};
const ARMS=['labLean','budewThin','budewBridge'];
function options(rank,seed,seat,arm,outDir){
 if(!SEEDS[rank]?.includes(seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const ref=MATRIX.find(x=>x.rank===rank).seeds[0];
 return {...buildOptions({rank,seed:ref,seat,arm:'labLean',outDir}),seed,arms:[arm],...(arm==='labLean'?{}:{alignCandidateTo:'labLean'}),captureTrace:false,quiet:true};
}
function errorCode(e){const s=String(e||'');const m=s.match(/\b([A-Za-z_$][\w$]*) is not defined\b/);if(m)return 'undefined-symbol:'+m[1];const q=s.match(/Cannot find module ['"]([^'"]+)['"]/);if(q&&/^[.\/\w-]+$/.test(q[1]))return 'missing-module:'+q[1];return s?'other-redacted-error':'none';}
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs'),rank=Number(process.argv[2]),seed=Number(process.argv[3]),dir=process.argv[4]||'artifacts/budew-bridge';
 if(!SEEDS[rank]?.includes(seed))throw Error('unregistered seed');
 const root=path.join(dir,String(rank),String(seed));fs.mkdirSync(root,{recursive:true});
 const rows=[],registration={schema:'agent8-budew-bridge-v1',rank,seed,expected:6,arms:ARMS,workflowRun:process.env.GITHUB_RUN_ID||null,dispatchedCommit:process.env.GITHUB_SHA||null,fullStateTrace:false};
 const write=()=>fs.writeFileSync(path.join(root,'summary.json'),JSON.stringify({registration,rows},null,2)+'\n');write();
 for(const seat of [0,1])for(const arm of ARMS){
  const local=path.join(root,'local',String(seat),arm);let row={rank,seed,seat,arm,status:'unresolved'};
  try{
   const result=runPanel(options(rank,seed,seat,arm,local)),x=result.outcomes?.[0];if(!x)throw Error('missing outcome');
   const status=x.finished?(x.winnerRaw===seat?'candidate-win':x.winnerRaw===1-seat?'source-win':'terminal-other'):'unresolved';
   row={...row,status,errorCode:errorCode(x.error),endReason:x.endReason??null,turns:x.turns??null,firstTurnSlot:x.firstTurnSlot??null,deckHashes:x.deckHashes??null,sourceAttacks:safeAttacks(x.opponentAttacks),candidateAttacks:safeAttacks(x.candidateAttacks),budewCounts:counts(x.budewAudit),researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink};
  }catch(e){row.errorCode=errorCode(e?.message)}finally{fs.rmSync(local,{recursive:true,force:true})}
  rows.push(row);write();console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,errorCode:row.errorCode??null,budewLocks:row.budewCounts?.['budew-item-lock']??0}));
 }
 if(rows.length!==6||rows.some(r=>!['candidate-win','source-win'].includes(r.status)))process.exitCode=1;
}
if(require.main===module)main();
module.exports={SEEDS,ARMS,options};
