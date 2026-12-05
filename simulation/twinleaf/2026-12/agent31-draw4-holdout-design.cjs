'use strict';
const seeds={"1":[4037037290],"2":[604608347],"3":[555803757],"4":[3475358350],"5":[1449189332],"6":[2547022806],"7":[393908217],"8":[1788693846],"9":[1324868009],"10":[1754087887],"11":[4050042509],"12":[295817277],"13":[3526297774],"14":[486581994],"15":[2350873884],"16":[3028869718],"17":[1789964830],"18":[584988726],"19":[3486849005],"20":[1174805759],"21":[1343416651],"22":[3526058376],"24":[2063381207],"26":[3533666382],"27":[683316562],"29":[1088930133],"30":[480391907],"31":[759522858],"32":[2207563236]};
const arms=['labLean','leanGlasses','leanDraw4'];
const ranks=Object.keys(seeds).map(Number);
const drago=[10,12,13,14,18,20,21,27,32];
const source=rank=>rank===32?'v2':drago.includes(rank)?'v6':[6,24,29].includes(rank)?'thorns-v4':[3,7].includes(rank)?'stall-v1':rank===1?'champion-wall':rank===26?'rank26-native':rank===30?'rank30-engine':'generic';
const blocks=ranks.flatMap(rank=>seeds[rank].map(seed=>({rank,seed,source:source(rank),cohort:'field'})));
const blockKey=r=>[r.cohort,r.rank,r.seed,r.source].join(':');
const rowKey=r=>[blockKey(r),r.seat,r.arm].join(':');
const expected=()=>blocks.flatMap(b=>[0,1].flatMap(seat=>arms.map(arm=>({...b,seat,arm}))));
function report(rows){
 const exp=expected(),allowed=new Set(exp.map(rowKey)),ix=new Map(),rev=new Set(),pins=new Set();
 const states=['win','loss','unresolved','other-terminal'];
 for(const r of rows){
  const k=rowKey(r);
  if(!allowed.has(k)||ix.has(k)||!states.includes(r.status))throw Error('invalid/duplicate '+k);
  ix.set(k,r);rev.add(r.researchSha);pins.add(r.twinleafGitlink);
 }
 if(rev.size!==1||pins.size!==1||[...rev,...pins].some(x=>!x))throw Error('mixed or missing revision');
 const missing=exp.filter(r=>!ix.has(rowKey(r))).map(rowKey);
 const blank=()=>({win:0,loss:0,unresolved:0,'other-terminal':0,settledCells:0,settlements:0});
 const cohorts={},byRank={},pairs={},pairByRank={};
 function add(g,r){g[r.status]++;const n=(r.audit??[]).filter(e=>e.why==='breach-settlement'&&e.removed).length;g.settlements+=n;g.settledCells+=Number(n>0);}
 for(const r of rows){
  const g=(cohorts[r.cohort]??={})[r.arm]??=blank();
  const rg=((byRank[r.cohort]??={})[r.rank]??={})[r.arm]??=blank();
  add(g,r);add(rg,r);
  if(r.arm==='labLean')continue;
  const refs=r.arm==='breachTwo'?['labLean','leanGlasses','breachTwoGeneric']:['labLean'];
  for(const arm of refs){
   const b=ix.get(rowKey({...r,arm}));if(!b)continue;
   if(b.deckHashes&&r.deckHashes){
    if(b.deckHashes[1-r.seat]!==r.deckHashes[1-r.seat]||b.firstTurnSlot!==r.firstTurnSlot)throw Error('paired source/start mismatch '+rowKey(r));
    if(arm==='breachTwoGeneric'&&b.deckHashes[r.seat]!==r.deckHashes[r.seat])throw Error('same-list mismatch '+rowKey(r));
   }
   const k=b.status+'>'+r.status,name=arm+' vs '+r.arm;
   const group=(pairs[r.cohort]??={})[name]??={};
   const rankGroup=((pairByRank[r.cohort]??={})[r.rank]??={})[name]??={};
   group[k]=(group[k]??0)+1;rankGroup[k]=(rankGroup[k]??0)+1;
  }
 }
 return {expected:exp.length,observed:rows.length,missing,missingRanks:[23,25,28],researchSha:[...rev][0],twinleafGitlink:[...pins][0],cohorts,byRank,pairs,pairByRank,rows};
}
module.exports={seeds,arms,ranks,drago,source,blocks,blockKey,key:blockKey,rowKey,expected,report};
