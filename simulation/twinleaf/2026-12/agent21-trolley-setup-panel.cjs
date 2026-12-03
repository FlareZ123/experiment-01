'use strict';
const {runPanel}=require('../2026-11/agent48-mew-relay-native-panel.cjs');
const fs=require('node:fs'),path=require('node:path');
const [rank,seed,seat,cohort]=process.argv.slice(2);
const r=Number(rank),s=Number(seed),i=Number(seat);
const outDir=path.join('artifacts/agent21-trolley-setup',cohort,'rank-'+r,'seat-'+i);
const result=runPanel({rank:r,seed:s,seat:i,maxActions:900,outDir,arms:['catchPenny','trolley','trolleyIncense'],
 pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
 thornsPilot:'v4',regidragoPilot:'v3',stallOpponent:true,rank26Pilot:r===26,captureTrace:false,quiet:true});
const rows=result.outcomes.map(x=>({rank:r,seed:s,seat:i,cohort,arm:x.arm,finished:x.finished,winner:x.winnerRaw,turns:x.turns,actions:x.actions,firstTurnSlot:x.firstTurnSlot,setup:x.setupEntryAudit??[],error:x.error??null}));
fs.writeFileSync(path.join(outDir,'comparison.json'),JSON.stringify(rows,null,2)+'\n');
console.log(JSON.stringify(rows));
