'use strict';
const seeds={"1":[2124210957,1907407934],"2":[3771593801,74918653],"3":[286123618,748606559],"4":[2231347291,4161203284],"5":[509008103,2484488367],"6":[3578921108,4182554955],"7":[1414000000,3276891158],"8":[1431188358,3469613151],"9":[466875802,339747069],"10":[1423937355,3060523998],"11":[2863137218,2706805339],"12":[3330207295,2272786893],"13":[1387204090,4078652207],"14":[3806273787,525091488],"15":[1124145982,826243170],"16":[3507188551,701901804],"17":[1786952134,3659300032],"18":[336043893,1841301621],"19":[2032471382,937472474],"20":[564565240,1823402157],"21":[2954161189,3945208076],"22":[4146270311,738690510],"24":[2648699615,3231766436],"26":[3560384631,1072146824],"27":[4149709064,3308744142],"29":[919971138,1584459869],"30":[954760151,1536701380],"31":[2737707357,1169124782],"32":[3843342571,2970769872]};
const arms=['labLean','leanGlasses','breachTwoGeneric','breachTwo'];
const ranks=Object.keys(seeds).map(Number);
const drago=[10,12,13,14,18,20,21,27,32];
const source=rank=>drago.includes(rank)?'v6':[6,24,29].includes(rank)?'thorns-v4':[3,7].includes(rank)?'stall-v1':rank===1?'champion-wall':rank===26?'rank26-native':rank===30?'rank30-engine':'generic';
const blocks=ranks.flatMap(rank=>seeds[rank].flatMap(seed=>[{rank,seed,source:source(rank),cohort:'field'},...([10,32].includes(rank)?[{rank,seed,source:'v2',cohort:'alternate'}]:[])]));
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
module.exports={seeds,arms,ranks,drago,source,blocks,blockKey,rowKey,expected,report};
