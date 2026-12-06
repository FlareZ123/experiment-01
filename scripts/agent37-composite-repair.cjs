'use strict';
// Executed from the exact original checked-out research revision; one process per cell.
const fs=require('node:fs'),path=require('node:path');
const [rank,seed,seat,arm]=process.argv.slice(2);
const b={rank:Number(rank),seed:Number(seed)},root=process.cwd();
const {buildOptions,summary}=require(path.join(root,'simulation/twinleaf/2026-12/agent37-composite-panel.cjs'));
const {runPanel}=require(path.join(root,'simulation/twinleaf/2026-11/agent48-mew-relay-native-panel.cjs'));
const out=path.join('artifacts/repair',rank,seat,arm);fs.mkdirSync(out,{recursive:true});
let row;
try{
 const res=runPanel(buildOptions(b.rank,b.seed,Number(seat),arm,path.join(out,'ephemeral')));
 row=summary(b,Number(seat),arm,res);
 const o=res.outcomes?.[0]??{};
 row.door=(o.tempoAudit??[]).filter(x=>String(x.why??x.kind??x.type??'')==='tempo-door-before-manual').map(x=>({turn:x.turn,why:x.why??x.kind??x.type}));
 row.earlyEconomyCount=(o.earlyEconomyAudit??[]).length;
 row.healthyHostCount=(o.compositeEvolutionAudit??[]).length;
 row.firstAttackCount=(o.firstAttackAudit??[]).length;
 row.heldDrawCount=(o.heldDrawPassAudit??[]).length;
 row.tempoReasons=Object.fromEntries([...new Set((o.tempoAudit??[]).map(x=>String(x.why??x.kind??x.type??'')))].map(k=>[k,(o.tempoAudit??[]).filter(x=>String(x.why??x.kind??x.type??'')===k).length]));
}catch(e){const msg=String(e?.message??'');row={...b,seat:Number(seat),arm,status:'unresolved',endReason:msg.includes('card pool was populated before')?'card-pool-already-populated':/^[A-Z0-9_]{3,80}$/.test(msg)?msg:'exception',errorName:e.name??'Error'};}
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(row,null,2)+'\n');
console.log(JSON.stringify({rank,seed,seat,arm,status:row.status,turns:row.turns??null,door:row.door?.length??0,endReason:row.endReason}));
