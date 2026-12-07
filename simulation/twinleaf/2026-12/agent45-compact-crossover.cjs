'use strict';
/* Cross the historical seeds without changing either candidate list. No full-state capture. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const CASES=[
 {rank:1,seat:1,a:3569411220,b:3278545097},
 {rank:3,seat:0,a:2421289014,b:1514402798},
 {rank:13,seat:0,a:1109831896,b:2493659756},
 {rank:14,seat:0,a:3992926859,b:603278335},
 {rank:32,seat:0,a:1394173659,b:982966181},
 {rank:32,seat:1,a:1394173659,b:982966181}
];
const PINS={aExtension:'50ddfab4cf7eca02376018e6b0570dac7cab0cb0',aInitial:'0500e9ba18cca08247cf5d6bd7ef270b0e98b213',bLean:'a64166e98614c248d9495ce7050d03592366d68f',bCompact:'47bfa4387eb8ba22ca406f045bbcb342e0f792c4'};
const ARMS=['leanGlasses','espathraCompact'];
const PIN='a9905a76a6c4103ba4b6cb9a49e86bad795c5c05';
function aOptions(rank,seed,seat,arms,outDir){
 return {rank,seed,seat,arms,alignCandidateTo:'labLean',crossArchitecture:true,regidragoPilot:'v7',thornsPilot:'v4',energyPromptRepair:true,maxActions:950,outDir,captureTrace:false,quiet:true,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'};
}
function attacks(events){return (events||[]).map(x=>({turn:x.turn,attack:x.attack,activePokemon:x.activePokemon}));}
function status(o,seat){return o?.finished&&o.winnerRaw===seat?'win':o?.finished&&o.winnerRaw===1-seat?'loss':'unresolved';}
function row(c,stack,seat,arm,p,o,target){
 return {stack,rank:c.rank,seed:stack.startsWith('a')?c.b:c.a,seat,arm,target,status:status(o,seat),finished:!!o?.finished,turns:o?.turns??null,actions:o?.actions??null,firstTurnSlot:o?.firstTurnSlot??null,deckHashes:o?.deckHashes??null,reason:typeof o?.endReason==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(o.endReason)?o.endReason:null,candidateAttacks:attacks(o?.candidateAttacks),opponentAttacks:attacks(o?.opponentAttacks),researchSha:p?.researchSha??null,twinleafGitlink:p?.twinleafGitlink??null};
}
function main(){
 const [hist,stack,rankString,seatString,output]=process.argv.slice(2),rank=Number(rankString),seat=Number(seatString);
 if(!hist||!PINS[stack]||!output)throw Error('usage: historicalRoot stack rank seat output');
 const c=CASES.find(x=>x.rank===rank&&x.seat===seat);
 if(!c)throw Error('unregistered rank/seat');
 const historical=path.resolve(hist),git=args=>require('node:child_process').execFileSync('git',args,{cwd:historical,encoding:'utf8'}).trim();
 if(git(['rev-parse','HEAD'])!==PINS[stack]||git(['rev-parse','HEAD:vendor/twinleaf'])!==PIN||git(['-C','vendor/twinleaf','rev-parse','HEAD'])!==PIN)throw Error('historical pin mismatch');
 const {runPanel}=require(path.join(historical,'simulation/twinleaf/2026-11/agent48-mew-relay-native-panel.cjs'));
 const temp=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||os.tmpdir(),'agent45-cross-'));
 const results=[];
 function run(opts,armList,s,targetFn){
  let p=null;
  try{p=runPanel(opts);}catch{/* only unresolved marker, never publish raw errors or private zones */}
  for(const arm of armList){
   const o=p?.outcomes?.find(x=>x.arm===arm);
   results.push(row(c,stack,s,arm,p,o,targetFn(s,arm)));
  }
 }
 try{
  if(stack==='aExtension'||stack==='aInitial'){
   if((stack==='aInitial')!==(rank===32))throw Error('wrong historical A pin');
   // Original A rank32 evaluated four arms in order. Other A blocks evaluated two.
   // Include seat0 before seat1, preserving the original process order.
   const arms=stack==='aInitial'?['labLean','leanGlasses','espathraCompactGeneric','espathraCompact']:ARMS;
   const seats=rank===32?[0,1]:seat===1?[0,1]:[0];
   for(const s of seats)run(aOptions(rank,c.b,s,arms,path.join(temp,'seat-'+s)),arms,s,(ss,arm)=>ARMS.includes(arm)&&(rank===32||ss===seat));
  }else{
   const arm=stack==='bLean'?'leanGlasses':'espathraCompact';
   const modulePath=stack==='bLean'?'agent37-composite-panel.cjs':'agent37-cross-field-panel.cjs';
   const {buildOptions}=require(path.join(historical,'simulation/twinleaf/2026-12',modulePath));
   const base=stack==='bLean'?buildOptions(rank,c.b,seat,'leanGlasses-base',temp):buildOptions({rank,seed:c.b},seat,arm,temp);
   run({...base,seed:c.a,captureTrace:false,quiet:true},[arm],seat,()=>true);
  }
  for(const x of results)if(x.status!=='unresolved'&&(x.researchSha!==PINS[stack]||x.twinleafGitlink!==PIN)){x.status='unresolved';x.reason='runtime-pin-mismatch';}
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify({schema:'agent45-crossover-v1',workflowRunId:process.env.GITHUB_RUN_ID||null,stack,results},null,2)+'\n');
  console.log(JSON.stringify({stack,rank,seat,target:results.filter(x=>x.target).map(x=>({rank:x.rank,seed:x.seed,seat:x.seat,arm:x.arm,status:x.status,turns:x.turns}))}));
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module)main();
module.exports={CASES,PINS,ARMS,aOptions,status,row};
