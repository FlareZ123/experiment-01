'use strict';
const fs=require('node:fs'),path=require('node:path');
const ARMS=['catchPenny','trolley','catchIncense','trolleyIncense'];
const BLOCKS=[{"rank":10,"seed":1007684164,"source":"v3"},{"rank":10,"seed":1007684164,"source":"v5"},{"rank":10,"seed":4019639801,"source":"v3"},{"rank":10,"seed":4019639801,"source":"v5"},{"rank":32,"seed":607676209,"source":"v3"},{"rank":32,"seed":607676209,"source":"v5"},{"rank":32,"seed":2676220240,"source":"v3"},{"rank":32,"seed":2676220240,"source":"v5"},{"rank":14,"seed":2103273569,"source":"v3"},{"rank":14,"seed":2103273569,"source":"v5"},{"rank":6,"seed":3851470004,"source":"thorns4"}];
function options(rank,seed,source,seat,outDir){
 if(!BLOCKS.some(x=>x.rank===rank&&x.seed===seed&&x.source===source)||![0,1].includes(seat))throw Error('Unregistered factorial cell');
 return {rank,seed,seat,arms:ARMS,alignCandidateTo:'catchPenny',outDir,maxActions:950,
 pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
 regidragoPilot:source==='thorns4'?false:source,thornsPilot:source==='thorns4'?'v4':false,energyPromptRepair:true,captureTrace:true,quiet:true};
}
function main(){
 const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
 const [r,s,source,out='artifacts/agent21-prime-incense']=process.argv.slice(2),rank=Number(r),seed=Number(s);
 const rows=[];
 for(const seat of [0,1]){
  const dir=path.join(out,'seat-'+seat);
  const opts=options(rank,seed,source,seat,dir),result=runPanel(opts);
  for(const o of result.outcomes){
   let g=null;
   const f=path.join(dir,o.label+'.game.json');
   if(fs.existsSync(f))g=JSON.parse(fs.readFileSync(f,'utf8'));
   rows.push({cohort:'fresh',rank,seed,source,seat,arm:o.arm,finished:o.finished===true,winner:o.winnerRaw??null,firstTurnSlot:o.firstTurnSlot??null,
    turns:o.turns,actions:o.actions,error:o.error??null,researchSha:result.researchSha,twinleafGitlink:result.twinleafGitlink,
    candidateSlotAlignment:o.candidateSlotAlignment,prizes:g?.prizesRemaining,endReason:g?.endReason,deckHashes:g?.deckHashes,
    candidateCards:g?.cardsPlayedBySeat?.[seat],candidateAttacks:g?.attackTrace?.filter(x=>x.seat===seat),
    setup:o.setupEntryAudit??[]});
  }
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(rows,null,2)+'\n');
 }
 console.log(JSON.stringify(rows.map(x=>({rank:x.rank,seed:x.seed,source:x.source,seat:x.seat,arm:x.arm,finished:x.finished,winner:x.winner,turns:x.turns,error:x.error}))));
}
if(require.main===module)main();
module.exports={ARMS,BLOCKS,options};
