'use strict';
const fs=require('node:fs'),path=require('node:path');
const MATRIX=[
  {
    "rank": 10,
    "sourcePolicy": "regidrago-v6",
    "options": {
      "regidragoPilot": "v6"
    },
    "seeds": [
      2510704623,
      1954823071
    ]
  },
  {
    "rank": 32,
    "sourcePolicy": "regidrago-v6",
    "options": {
      "regidragoPilot": "v6"
    },
    "seeds": [
      366503601,
      2817118549
    ]
  },
  {
    "rank": 30,
    "sourcePolicy": "rank30-engine2",
    "options": {
      "rank30Tactics": "engine2"
    },
    "seeds": [
      3469810727,
      947367121
    ]
  },
  {
    "rank": 29,
    "sourcePolicy": "thorns-v4",
    "options": {
      "thornsPilot": "v4"
    },
    "seeds": [
      1711005923,
      421291735
    ]
  }
];
const ARMS=['labLean','parityBoulderGeneric','parityBoulder'];
const SHADOW_RIDER_POLICY = {
  pressurePolicy: 'v15',
  connectorV16: true,
  regidragoTempoV17: true,
  regidragoTempoV19: true,
  wallRecursionV18: true,
  wallEscapeV20: true,
  wallFirstV23: true,
  thinOpeningRescue: true,
  exitToolPriority: true,
  thinDenial: true,
  drawAccess: true,
  labPilot: true,
  wallResponse: true,
  rondoPassRescue: true,
  terminalGust: true,
  weaknessKit: 'defended',
  strandedEngine: 'combined'
};


function options(rank,seed,seat,arm,outDir){
 const block=MATRIX.find(b=>b.rank===rank&&b.seeds.includes(seed));
 if(!block||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 return {rank,seed,seat,arms:[arm],crossArchitecture:true,energyPromptRepair:true,maxActions:950,outDir,captureTrace:false,quiet:true,...SHADOW_RIDER_POLICY,...block.options,...(arm==='labLean'?{}:{alignCandidateTo:'labLean'})};
}
function attackSummary(xs){return (xs||[]).map(x=>Object.fromEntries(['turn','attack','attackName','name','seat','damage','prizes','prizesTaken','target','attacker'].filter(k=>['string','number','boolean'].includes(typeof x[k])).map(k=>[k,x[k]])));}
function safeError(message,stack=''){
 const m=String(message||'');
 const prefix=m.match(/^(?:Unresolved [^:]{1,60}:|Invalid bounded panel parameters|Unknown policy|Unknown arm [A-Za-z0-9]+|No authenticated source list for rank \d+|Submodule does not match research gitlink|Cannot read properties of (?:undefined|null) \(reading '[A-Za-z0-9_$]+'\)|[A-Za-z0-9_$.]+ is not a function|[A-Za-z0-9_$]+ is not defined|Cannot find module '[A-Za-z0-9_./-]+'|[A-Za-z0-9_$]+ overlay requires [A-Za-z0-9_$ -]+|[A-Za-z0-9_$]+ requires [A-Za-z0-9_$ -]+)/);
 const frames=String(stack).split('\n').flatMap(x=>x.match(/(?:simulation|vendor\/twinleaf)\/[A-Za-z0-9_./-]+\.(?:js|cjs|ts):\d+:\d+/g)||[]).slice(0,8);
 return {category:prefix?.[0]||'other',frames};
}
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const rank=Number(process.argv[2]),seed=Number(process.argv[3]),root=process.argv[4]||'artifacts/parity';
 const block=MATRIX.find(b=>b.rank===rank&&b.seeds.includes(seed));if(!block)throw Error('unregistered block');
 const dir=path.join(root,String(rank),String(seed));fs.mkdirSync(dir,{recursive:true});
 const rows=[],save=()=>fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify({schema:'agent17-parity-boulder-native-v1',rank,seed,sourcePolicy:block.sourcePolicy,workflowRunId:process.env.GITHUB_RUN_ID||null,dispatchedCommit:process.env.GITHUB_SHA||null,rows},null,2)+'\n');
 save();
 for(const seat of [0,1])for(const arm of ARMS){
  let row={rank,seed,seat,arm,status:'unresolved',fullStateTraceCapturedAtRuntime:false};
  try{
   const r=runPanel(options(rank,seed,seat,arm,path.join(dir,'seat-'+seat,arm))),o=r.outcomes?.[0];if(!o)throw Error('missing outcome');
   const audit=o.parityBoulderAudit||[];
   row={...row,status:o.finished?(o.winnerRaw===seat?'win':o.winnerRaw===1-seat?'loss':'terminal-other'):'unresolved',finished:!!o.finished,winnerRaw:o.winnerRaw??null,turns:o.turns??null,actions:o.actions??null,firstTurnSlot:o.firstTurnSlot??null,deckHashes:o.deckHashes??null,researchSha:r.researchSha??null,twinleafGitlink:r.twinleafGitlink??null,candidateAttacks:attackSummary(o.candidateAttacks),opponentAttacks:attackSummary(o.opponentAttacks),parityAudit:audit.map(a=>Object.fromEntries(['turn','why','damage','remaining','handCount','kind'].filter(k=>['string','number'].includes(typeof a[k])).map(k=>[k,a[k]]))),errorPresent:!!o.error,...(o.error?{diagnostic:safeError(o.error,fs.existsSync(path.join(dir,'seat-'+seat,arm,o.label+'.error.txt'))?fs.readFileSync(path.join(dir,'seat-'+seat,arm,o.label+'.error.txt'),'utf8'):'')}: {})};
  }catch(e){row.errorPresent=true;row.errorType=e?.name||'Error';row.diagnostic=safeError(e?.message,e?.stack);}
  rows.push(row);save();console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns,parityActions:row.parityAudit?.length||0,diagnostic:row.diagnostic}));
 }
 if(rows.some(r=>!['win','loss'].includes(r.status)))process.exitCode=1;
}
if(require.main===module)main();
module.exports={MATRIX,ARMS,options,attackSummary};
