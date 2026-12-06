'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOptions,summary}=require('../simulation/twinleaf/2026-12/agent37-direct-engine-panel.cjs');
const {runPanel}=require('../simulation/twinleaf/2026-11/agent48-mew-relay-native-panel.cjs');
const [rank,seed,seat,arm]=process.argv.slice(2),b={rank:+rank,seed:+seed};
const dir=path.join('artifacts/direct-repair',rank,seat,arm);
let row;try{const result=runPanel(buildOptions(+rank,+seed,+seat,arm,path.join(dir,'private-ephemeral')));row=summary(b,+seat,arm,result);const o=result.outcomes?.[0]??{};row.errorClass=o.error?.match(/POWER_ALREADY_USED|CANNOT_USE_POWER|CANNOT_PLAY_CARD|CANNOT_ATTACH_ENERGY|INVALID_TARGET/)?.[0]??(o.error?'other-engine-error':null);}
catch(e){row={...b,seat:+seat,arm,status:'unresolved',endReason:'exception',errorClass:e.name??'Error'}}
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(row,null,2)+'\n');
console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,errorClass:row.errorClass}));
