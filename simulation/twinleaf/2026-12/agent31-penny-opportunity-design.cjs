'use strict';
const arms=['labLean','labLeanPennyGuard','breachTwoGeneric','breachTwoPennyGuard'];
const seeds={"6":[857151240,3618665120],"10":[2854776736,2390397613,2285640926],"21":[364223513,1452472753,18957332],"30":[4250867401,1838390138],"32":[4200954861,706521047,2973947018]};
const blocks=[{rank:10,seed:2453147515,source:'v6',cohort:'diagnostic'},...Object.entries(seeds).flatMap(([r,ss])=>ss.map(seed=>({rank:Number(r),seed,source:r==='6'?'thorns-v4':r==='30'?'rank30-engine':r==='32'?'v2':'v6',cohort:'fresh'})))];
const key=b=>[b.cohort,b.rank,b.seed,b.source].join(':');
module.exports={arms,blocks,key};
