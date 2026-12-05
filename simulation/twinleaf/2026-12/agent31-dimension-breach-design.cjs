'use strict';
const arms=['labLean','leanGlasses','breachGeneric','breachOne','breachTwo'];
const blocks={d10v2:{rank:10,source:'v2',seeds:[4222014595,2453147515]},d10v6:{rank:10,source:'v6',seeds:[4222014595,2453147515]},d32v2:{rank:32,source:'v2',seeds:[1859503086,2371799626]},d32v6:{rank:32,source:'v6',seeds:[1859503086,2371799626]},thorns:{rank:6,source:'thorns-v4',seeds:[2564857670]},absol:{rank:22,source:'generic',seeds:[4098229938]}};
const expected=()=>Object.entries(blocks).flatMap(([block,b])=>b.seeds.flatMap(seed=>[0,1].flatMap(seat=>arms.map(arm=>({block,rank:b.rank,source:b.source,seed,seat,arm})))));
const key=r=>[r.block,r.rank,r.source,r.seed,r.seat,r.arm].join(':');
function report(rows){
 const exp=expected(),allowed=new Set(exp.map(key)),seen=new Map();
 for(const r of rows){const k=key(r);if(!allowed.has(k)||seen.has(k)||!['win','loss','unresolved','other-terminal'].includes(r.status))throw Error('invalid/duplicate '+k);seen.set(k,r);}
 const missing=exp.filter(r=>!seen.has(key(r))).map(key);
 const revisions=new Set(rows.map(r=>r.researchSha)),pins=new Set(rows.map(r=>r.twinleafGitlink));
 if(revisions.size!==1||pins.size!==1||[...revisions,...pins].some(x=>!x))throw Error('mixed or missing revision');
 const groups=[];
 for(const [block,b] of Object.entries(blocks)){
  const byArm={};
  for(const arm of arms){
   const rr=rows.filter(r=>r.block===block&&r.arm===arm);
   const statuses={win:0,loss:0,unresolved:0,'other-terminal':0};
   const paired={};
   for(const r of rr){
    statuses[r.status]++;
    const base=seen.get(key({...r,arm:arm==='breachOne'?'breachGeneric':'labLean'}));
    if(base){
     if(base.deckHashes&&r.deckHashes){
      if(base.deckHashes[1-r.seat]!==r.deckHashes[1-r.seat]||base.firstTurnSlot!==r.firstTurnSlot)throw Error('source/seat mismatch '+key(r));
      if(arm==='breachOne'&&base.deckHashes[r.seat]!==r.deckHashes[r.seat])throw Error('same-list mismatch '+key(r));
     }
     const k=base.status+'>'+r.status;paired[k]=(paired[k]??0)+1;
    }
   }
   const events=rr.flatMap(r=>r.audit??[]);
   byArm[arm]={...statuses,paired,settledCells:rr.filter(r=>r.audit?.some(e=>e.why==='breach-settlement'&&e.removed)).length,settlements:events.filter(e=>e.why==='breach-settlement'&&e.removed).length,unsettledDeclarations:events.filter(e=>e.why==='breach-no-native-confirm').length};
  }
  groups.push({block,rank:b.rank,source:b.source,byArm});
 }
 return {expected:exp.length,observed:rows.length,missing,researchSha:[...revisions][0],twinleafGitlink:[...pins][0],groups};
}
module.exports={arms,blocks,expected,key,report};
