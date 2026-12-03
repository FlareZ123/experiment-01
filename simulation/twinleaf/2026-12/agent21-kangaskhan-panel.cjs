'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const [rankRaw,seedRaw,seatRaw]=process.argv.slice(2);
const rank=Number(rankRaw),seed=Number(seedRaw),seat=Number(seatRaw);
const outDir=path.join('artifacts/agent21-kangaskhan-panel','rank-'+rank,'seed-'+seed,'seat-'+seat);
const r=runPanel({rank,seed,seat,maxActions:900,arms:['catchPenny','kangaskhan'],outDir,
 pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
 thornsPilot:[6,24,29].includes(rank)?'v4':false,
 regidragoPilot:[10,14,21,32].includes(rank)?'v3':false,
 rank26Pilot:rank===26,captureTrace:false,quiet:true});
for(const g of r.outcomes){
 const row={rank,seed,seat,arm:g.arm,finished:g.finished,winner:g.winnerRaw,turns:g.turns,actions:g.actions,firstTurnSlot:g.firstTurnSlot,kangaskhanAudit:g.setupEntryAudit??[],sourceFailure:g.rank26PilotAudit?.find(a=>a.dispatched===false)??null,error:g.error??null};
 console.log('KANGASKHAN_PANEL '+JSON.stringify(row));
}
