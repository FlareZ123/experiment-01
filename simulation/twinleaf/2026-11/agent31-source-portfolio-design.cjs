'use strict';
const ARMS=["labLean","fabaLoop","fangV16e"],VERSIONS=["v2","v3","v5"],RANKS=[10,32],CONTROLS=[6,24,29],COHORTS=["development","validation"],seeds={
  "development": {
    "10": [
      2841727691,
      170315882
    ],
    "32": [
      3936722001,
      816820337
    ]
  },
  "validation": {
    "10": [
      1264487390,
      3482915067
    ],
    "32": [
      702103655,
      2506681493
    ]
  },
  "control": {
    "6": [
      1940862715
    ],
    "24": [
      370620947
    ],
    "29": [
      3057152089
    ]
  }
};
function options(cohort,rank,seed,seat,arm,source,outDir){
 if(!seeds[cohort]?.[rank]?.includes(seed)||![0,1].includes(seat)||!ARMS.includes(arm)||!(cohort==="control"?source==="thorns-v4":VERSIONS.includes(source)))throw Error("unregistered cell");
 const common={rank,seed,seat,arms:[arm],crossArchitecture:true,regidragoPilot:cohort==="control"?false:source,thornsPilot:cohort==="control"?"v4":false,energyPromptRepair:true,maxActions:950,outDir,captureTrace:true,quiet:true};
 if(arm==="fangV16e")return common;
 return {...common,pressurePolicy:"v15",connectorV16:true,regidragoTempoV17:true,regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,terminalGust:true,weaknessKit:"defended",strandedEngine:"combined"};
}

function expected(){
 const rows=[];
 for(const cohort of [...COHORTS,"control"])for(const [rank,ss] of Object.entries(seeds[cohort]))for(const seed of ss)for(const seat of [0,1])for(const arm of ARMS)for(const source of cohort==="control"?["thorns-v4"]:VERSIONS)rows.push({cohort,rank:Number(rank),seed,seat,arm,source});
 return rows;
}

function key(r){return [r.cohort,r.rank,r.seed,r.seat,r.arm,r.source].join(":");}

function count(rows){
 const win=rows.filter(r=>r.status==="win").length,loss=rows.filter(r=>r.status==="loss").length;
 return {attempted:rows.length,win,loss,other:rows.length-win-loss,complete:rows.length===win+loss};
}

function summarize(rows){
 const exp=expected(),allowed=new Set(exp.map(key)),seen=new Map();
 for(const r of rows){const k=key(r);if(!allowed.has(k)||seen.has(k)||!["win","loss","unresolved","other-terminal"].includes(r.status))throw Error("invalid or duplicate row "+k);seen.set(k,r);}
 const missing=exp.filter(r=>!seen.has(key(r))).map(key);
 const revisions=new Set(rows.map(r=>r.researchSha)),pins=new Set(rows.map(r=>r.twinleafGitlink));
 if(revisions.size!==1||pins.size!==1||revisions.has(undefined)||pins.has(undefined))throw Error("mixed or missing revisions");
 const mismatches=[];
 for(const e of exp.filter(r=>r.source==="v2")){
  const rr=VERSIONS.map(source=>seen.get(key({...e,source})));
  if(rr.every(r=>r?.status==="win"||r?.status==="loss")){
   if(rr.some(r=>!r.deckHashes||![0,1].includes(r.firstTurnSlot))||new Set(rr.map(r=>JSON.stringify(r.deckHashes))).size!==1||new Set(rr.map(r=>r.firstTurnSlot)).size!==1)mismatches.push(key(e));
  }
 }
 if(mismatches.length)throw Error("paired deck/first-turn mismatch: "+mismatches.join(","));
 const perRank=[],selection=[];
 for(const rank of RANKS)for(const arm of ARMS){
  const stats={rank,arm};
  for(const cohort of COHORTS)stats[cohort]=Object.fromEntries(VERSIONS.map(source=>[source,count(rows.filter(r=>r.rank===rank&&r.arm===arm&&r.cohort===cohort&&r.source===source))]));
  const dev=stats.development;
  const eligible=VERSIONS.every(v=>dev[v].attempted===4&&dev[v].complete);
  const chosen=eligible?[...VERSIONS].sort((a,b)=>dev[a].win-dev[b].win||VERSIONS.indexOf(a)-VERSIONS.indexOf(b))[0]:null;
  selection.push({rank,arm,chosen,development:chosen?dev[chosen]:null,validation:chosen?stats.validation[chosen]:null});
  stats.paired=Object.fromEntries(COHORTS.map(cohort=>{
   const counts={};
   for(const seed of seeds[cohort][rank])for(const seat of [0,1]){
    const signature=VERSIONS.map(source=>({win:"W",loss:"L",unresolved:"?", "other-terminal":"?"}[seen.get(key({rank,arm,cohort,seed,seat,source}))?.status]??"?")).join("");
    counts[signature]=(counts[signature]??0)+1;
   }
   return [cohort,counts];
  }));
  perRank.push(stats);
 }
 const controls=CONTROLS.flatMap(rank=>ARMS.map(arm=>({rank,arm,...count(rows.filter(r=>r.cohort==="control"&&r.rank===rank&&r.arm===arm))})));
 return {expected:exp.length,observed:rows.length,missing,researchSha:[...revisions][0],twinleafGitlink:[...pins][0],sourceOrder:VERSIONS,perRank,selection,controls};
}
module.exports={ARMS,VERSIONS,RANKS,CONTROLS,COHORTS,seeds,options,expected,key,count,summarize};
