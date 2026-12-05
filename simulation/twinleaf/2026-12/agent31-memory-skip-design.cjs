'use strict';
const arms=['breachTwoGeneric','memorySkipGeneric','memorySkip'];
const seeds={"6":[4100177106,1553559911],"10":[1595454989,704642552],"13":[1253383281,2983160661],"21":[2295222747,3250226171],"30":[2406453715,2558891408],"32":[3925946295,728844667]};
const blocks=[{rank:13,seed:1387204090,source:'v6',cohort:'diagnostic'},{rank:21,seed:2954161189,source:'v6',cohort:'diagnostic'},...Object.entries(seeds).flatMap(([r,ss])=>ss.map(seed=>({rank:Number(r),seed,source:r==='6'?'thorns-v4':r==='30'?'rank30-engine':r==='32'?'v2':'v6',cohort:'fresh'})))];
const key=b=>[b.cohort,b.rank,b.seed,b.source].join(':');
module.exports={arms,blocks,key};
