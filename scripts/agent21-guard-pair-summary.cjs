'use strict';
// Post-game ONLY. Never import into a decision worker.
const fs=require('node:fs'),path=require('node:path'),readline=require('node:readline');
const assert=require('node:assert/strict');
async function summarize(dir){
  const summary=JSON.parse(fs.readFileSync(path.join(dir,'summary.json'),'utf8'));
  const seat=summary.candidateSeat, opp=1-seat;
  let setup=null, sourceTurn1=[],candidateTurn1=[],firstPlayerSeat=null;
  const lines=readline.createInterface({input:fs.createReadStream(path.join(dir,'moves.jsonl')),crlfDelay:Infinity});
  const board=p=>[p.board.active,...p.board.bench.map(b=>b.pokemon)].filter(Boolean).map(x=>x.printing??x.fullName??x.name??null);
  for await (const line of lines){
    const {record:r}=JSON.parse(line);
    if(!r.isRootDecision||r.turnBefore!==1)continue;
    const before=r.fullStateBefore;
    if(!setup){firstPlayerSeat=before.activePlayerSeat;setup=before.players.map(board)}
    const item=r.workerDecisionTrace?.decision??null;
    const compact={ordinal:r.actionOrdinal,action:r.actionName,selected:r.selectedCardIdentity??null,decision:item};
    if(r.actingSeat===opp)sourceTurn1.push(compact);
    else if(r.actingSeat===seat)candidateTurn1.push(compact);
  }
  return {candidateSeat:seat,firstPlayerSeat,setup,candidateSetupCount:setup?.[seat]?.length??null,
    sourceSetupCount:setup?.[opp]?.length??null,finished:summary.finished,winnerSeat:summary.winnerSeat,
    turns:summary.turns,acceptedActions:summary.acceptedActions,failureCode:summary.failureCode,
    sourceTurn1,candidateTurn1};
}
async function main(){
 const [rank,arm,seed]=process.argv.slice(2);
 assert.ok(rank&&arm&&seed);
 const root=path.join('artifacts/agent17-copycat-live-development','rank-'+rank,arm);
 for(const seat of [0,1]){
  const dir=path.join(root,'candidate-seat-'+seat);
  try{const row=await summarize(dir);console.log('GUARD_PAIR '+JSON.stringify({rank:+rank,arm,seed,...row}));}
  catch(e){console.log('GUARD_PAIR_ERROR '+JSON.stringify({rank:+rank,arm,seed,seat,error:String(e.message)}));}
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={summarize};
