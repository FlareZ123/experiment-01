'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {MATRIX,sourceOptions,summary}=require('./agent37-composite-panel.cjs');
const {buildOptions:baselineOptions}=require('./agent31-source-shock-cross-architecture.cjs');
const ARMS=['leanHilda'];
function buildOptions(b,seat,arm,outDir){
 if(!MATRIX.some(x=>x.rank===b.rank&&x.seed===b.seed)||![0,1].includes(seat)||!ARMS.includes(arm))throw Error('unregistered cell');
 const opts=baselineOptions({rank:10,seed:1057979033,seat,arm:'labLean',outDir});
 const source=sourceOptions(b.rank);
 // Reserve is a candidate-side Shadow Rider policy, not an opponent source modification.
 if(arm==='fangV16e')delete source.rank31Defense;
 return {...opts,regidragoPilot:false,...source,rank:b.rank,seed:b.seed,arms:[arm],captureTrace:false,
 alignCandidateTo:'labLean',wallExitRescue:'escape',requireMatchedWeaknessKit:true};
}
function runCell(b,seat,arm,dir){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 let row;
 try{const res=runPanel(buildOptions(b,seat,arm,path.join(dir,'private-ephemeral')));row=summary(b,seat,arm,res);row.directEngine=res.outcomes?.[0]?.directEngineAudit??[];}
 catch(e){row={...b,seat,arm,status:'unresolved',endReason:/^[A-Z0-9_]{3,80}$/.test(String(e?.message??''))?e.message:'exception'};}
 // Persist only public attacks, hashes, counts and outcome, not full-state snapshots.
 delete row.economy;delete row.healthyHost;delete row.firstAttack;delete row.heldDraw;delete row.door;
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(row,null,2)+'\n');
 console.log(JSON.stringify({rank:b.rank,seed:b.seed,seat,arm,status:row.status,turns:row.turns??null}));
}
function main(){
 if(process.argv[2]==='--cell'){const [r,s,t,a,d]=process.argv.slice(3);const b=MATRIX.find(x=>x.rank===+r&&x.seed===+s);return runCell(b,+t,a,d);}
 const shard=+process.argv[2];if(!Number.isInteger(shard)||shard<0||shard>=8)throw Error('shard 0..7 required');
 const root=process.argv[3]??'artifacts/hilda-field';
 for(const b of MATRIX.filter((_,i)=>i%8===shard))for(const seat of [0,1])for(const arm of ARMS){
  const dir=path.join(root,String(b.rank),String(b.seed),String(seat),arm);
  const c=spawnSync(process.execPath,[__filename,'--cell',String(b.rank),String(b.seed),String(seat),arm,dir],{stdio:'inherit'});
  if(c.status!==0)process.exitCode=1;
 }
}
if(require.main===module)main();
module.exports={ARMS,MATRIX,buildOptions};
