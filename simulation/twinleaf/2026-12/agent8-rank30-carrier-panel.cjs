'use strict';
const fs=require('node:fs'),path=require('node:path');
const {MATRIX,ARMS,CANDIDATES,buildOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const SEEDS=[1551316479,520301469,1853123948,3069666357];
const MODES=['engine2','engine3'];
const safeAttacks=a=>(a||[]).map(x=>({turn:x.turn,activePokemon:x.activePokemon,attack:x.attack}));
const counts=a=>Object.fromEntries(Object.entries((a||[]).reduce((m,x)=>(m[x.why||'unspecified']=(m[x.why||'unspecified']||0)+1,m),{})).sort());
function errorCode(e){
 const s=String(e||'');
 const m=s.match(/\b([A-Za-z_$][\w$]*) is not defined\b/);if(m)return 'undefined-symbol:'+m[1];
 const q=s.match(/Cannot find module ['"]([^'"]+)['"]/);if(q&&/^[.\/\w-]+$/.test(q[1]))return 'missing-module:'+q[1];
 const t=s.match(/\b([A-Za-z_$][\w$.]*) is not a function\b/);if(t)return 'missing-function:'+t[1];
 const v=s.match(/Cannot read properties of (undefined|null) \(reading ['"]([\w$]+)['"]\)/);if(v)return 'missing-property:'+v[1]+':'+v[2];
 return s?'other-redacted-error':'none';
}
function options(seed,seat,arm,mode,outDir){
 if(!SEEDS.includes(seed)||![0,1].includes(seat)||!ARMS.includes(arm)||!MODES.includes(mode))throw Error('unregistered cell');
 const reference=MATRIX.find(x=>x.rank===30).seeds[0];
 return {...buildOptions({rank:30,seed:reference,seat,arm,outDir}),seed,rank30Tactics:mode,captureTrace:false,quiet:true};
}
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const seed=Number(process.argv[2]),dir=process.argv[3]||'artifacts/rank30-carrier-v3';
 if(!SEEDS.includes(seed))throw Error('unregistered seed');
 const root=path.join(dir,String(seed));fs.mkdirSync(root,{recursive:true});
 const rows=[],registration={schema:'agent8-rank30-carrier-v3',seed,rank:30,expected:12,modes:MODES,candidates:CANDIDATES,workflowRun:process.env.GITHUB_RUN_ID||null,dispatchedCommit:process.env.GITHUB_SHA||null,fullStateTrace:false};
 const write=()=>fs.writeFileSync(path.join(root,'summary.json'),JSON.stringify({registration,rows},null,2)+'\n');
 write();
 for(const seat of [0,1])for(const arm of ARMS)for(const mode of MODES){
  const gameDir=path.join(root,'local',String(seat),arm,mode);let row={seed,seat,arm,mode,status:'unresolved'};
  try{
   const result=runPanel(options(seed,seat,arm,mode,gameDir));
   const x=result.outcomes?.[0];if(!x)throw Error('missing outcome');
   const status=x.finished?(x.winnerRaw===seat?'candidate-win':x.winnerRaw===1-seat?'source-win':'terminal-other'):'unresolved';
   row={...row,status,errorCode:errorCode(x.error),endReason:x.endReason??null,finished:!!x.finished,turns:x.turns??null,actions:x.actions??null,firstTurnSlot:x.firstTurnSlot??null,deckHashes:x.deckHashes??null,sourceAttacks:safeAttacks(x.opponentAttacks),candidateAttacks:safeAttacks(x.candidateAttacks),engineCounts:counts(x.rank30EngineAudit),tacticsCounts:counts(x.rank30TacticsAudit),researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink};
  }catch(e){row.error=errorCode(e?.message);}
  finally{fs.rmSync(gameDir,{recursive:true,force:true})}
  rows.push(row);write();console.log(JSON.stringify({seed,seat,arm,mode,status:row.status,turns:row.turns??null,errorCode:row.errorCode??row.error??null,endReason:row.endReason??null,carrierKO:row.tacticsCounts?.['r30-v3-carrier-ko']||0,carrierDraw:row.engineCounts?.['r30-engine-carrier-draw']||0}));
 }
 if(rows.length!==12||rows.some(r=>!['candidate-win','source-win'].includes(r.status)))process.exitCode=1;
}
if(require.main===module)main();
module.exports={SEEDS,MODES,options,safeAttacks,counts};
