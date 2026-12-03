'use strict';
const fs=require('node:fs'),path=require('node:path');
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const [rankRaw,seedRaw,seatRaw]=process.argv.slice(2);
const rank=Number(rankRaw),seed=Number(seedRaw),seat=Number(seatRaw);
const base={rank,seed,seat,maxActions:900,arms:['catchPenny','dualClef'],
 pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
 thornsPilot:[6,24,29].includes(rank)?'v4':false,
 regidragoPilot:[10,14,21,32].includes(rank)?'v3':false,
 captureTrace:false,quiet:true};
const rows=[];
for(const reserve of [false,true]){
 const outDir=path.join('artifacts/agent21-setup-entry-panel','rank-'+rank,'seed-'+seed,'seat-'+seat,reserve?'reserve':'baseline');
 const r=runPanel({...base,outDir,setupEntryReserve:reserve});
 for(const g of r.outcomes){
  const row={rank,seed,seat,arm:g.arm,reserve,finished:g.finished,winner:g.winnerRaw,turns:g.turns,actions:g.actions,
    firstTurnSlot:g.firstTurnSlot,entryAudit:g.setupEntryAudit??[],error:g.error??null};
  rows.push(row);console.log('SETUP_ENTRY_PANEL '+JSON.stringify(row));
 }
}
fs.writeFileSync(path.join('artifacts/agent21-setup-entry-panel','rank-'+rank,'seed-'+seed,'seat-'+seat,'comparison.json'),JSON.stringify(rows,null,2)+'\n');
