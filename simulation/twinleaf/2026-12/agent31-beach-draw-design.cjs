'use strict';
const arms=['labLean','leanBeach','leanDraw4','leanBeachDraw'];
const seeds={"1":[3724696901,3434108744],"6":[1242440092,1960143149],"12":[455242953,3426864486],"13":[3478165393,3534342231],"16":[3072347722,3354208439],"21":[3685969463,3844000997],"31":[13605668,2560170617]};
const blocks=Object.entries(seeds).flatMap(([r,ss])=>ss.map(seed=>({rank:Number(r),seed,source:r==='6'?'thorns-v4':r==='1'?'champion-wall':[12,13,21].includes(+r)?'v6':'generic',cohort:'fresh'})));
const key=b=>[b.cohort,b.rank,b.seed,b.source].join(':');
module.exports={arms,blocks,key};
