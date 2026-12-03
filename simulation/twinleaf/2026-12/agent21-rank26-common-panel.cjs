'use strict';
// Common seed/seat blocks against the unchanged source rank26 60.
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const fs=require('node:fs'),path=require('node:path');
const seed=Number(process.argv[2]??2026120301);
if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid seed');
const rows=[];
for(const pilot of [false,true])for(const seat of [0,1]){
 const outDir=path.join('artifacts/agent21-rank26-common-panel',String(seed),pilot?'rank26-v12':'generic','seat-'+seat);
 const r=runPanel({rank:26,seed,seat,maxActions:900,outDir,arms:['catchPenny','dualClef'],
   pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
   rank26Pilot:pilot,captureTrace:false,quiet:true});
 for(const x of r.outcomes){
   const roots=x.rank26PilotAudit?.filter(a=>a.root)??[];
   const firstTurn=roots.filter(a=>a.turn===1).map(a=>a.root);
   const compact={seed,seat,arm:x.arm,pilot,finished:x.finished,winner:x.winnerRaw,turns:x.turns,actions:x.actions,
     firstTurnSlot:x.firstTurnSlot,sourceDecisions:x.rank26PilotAudit?.length??null,sourceFirstTurn:firstTurn,error:x.error??null};
   rows.push(compact);console.log('RANK26_COMMON '+JSON.stringify(compact));
 }
}
fs.writeFileSync(path.join('artifacts/agent21-rank26-common-panel',String(seed),'comparison.json'),JSON.stringify(rows,null,2)+'\n');
