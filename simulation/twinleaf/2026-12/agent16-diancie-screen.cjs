'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const rank=Number(process.argv[2]),seed=Number(process.argv[3]??0x16D1A1CE);
const outDir='artifacts/agent16-diancie/seed'+seed+'/rank'+rank;
const arms=(process.argv[4]??'wall2,diancieStamp,diancieBelt').split(',');
const results=[];
for(const seat of [0,1]){
 const r=runPanel({rank,seed,seat,maxActions:900,outDir:path.join(outDir,'seat'+seat),arms,pressurePolicy:'v10',captureTrace:false,thornsPilot:'v4',regidragoPilot:true,energyPromptRepair:true,quiet:true});
 for(const x of r.outcomes){
  const a={rank,seat,seed,arm:x.arm,finished:x.finished,winner:x.winnerRaw,win:x.finished&&x.winnerRaw===seat,endReason:x.endReason,turns:x.turns,actions:x.actions,firstTurnSlot:x.firstTurnSlot,error:x.error,deckHashes:x.deckHashes,attacks:(x.candidateAttacks??[]).map(t=>[t.turn,t.activePokemon,t.attack]),diancieAudit:x.diancieAudit??[]};
  results.push(a);console.log(JSON.stringify(a));
 }
}
fs.writeFileSync(path.join(outDir,'compact.json'),JSON.stringify(results,null,2)+'\n');
