'use strict';
const ARMS=['labLean','fabaLoop','fangV16e'];
const seeds={
  development:{10:[2841727691,170315882],32:[3936722001,816820337]},
  validation:{10:[1264487390,3482915067],32:[702103655,2506681493]}
};
function expected(){
  const rows=[];
  for(const cohort of ['development','validation'])for(const [rank,ss] of Object.entries(seeds[cohort]))
    for(const seed of ss)for(const seat of [0,1])for(const arm of ARMS)
      rows.push({cohort,rank:Number(rank),seed,seat,arm,source:'v6'});
  return rows;
}
function key(r){return [r.cohort,r.rank,r.seed,r.seat,r.arm].join(':');}
function options(cohort,rank,seed,seat,arm,outDir){
  if(!seeds[cohort]?.[rank]?.includes(seed)||![0,1].includes(seat)||!ARMS.includes(arm))
    throw Error('unregistered source-portfolio v6 cell');
  const common={
    rank,seed,seat,arms:[arm],crossArchitecture:true,
    regidragoPilot:'v6',thornsPilot:false,energyPromptRepair:true,
    maxActions:950,outDir,captureTrace:true,quiet:true
  };
  if(arm==='fangV16e')return common;
  return {
    ...common,pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,
    regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
    wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,
    thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,
    rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',
    strandedEngine:'combined'
  };
}
function count(rows){
  const c={attempted:rows.length,win:0,loss:0,unresolved:0,otherTerminal:0};
  for(const r of rows){
    if(r.status==='win')c.win++;
    else if(r.status==='loss')c.loss++;
    else if(r.status==='unresolved')c.unresolved++;
    else if(r.status==='other-terminal')c.otherTerminal++;
  }
  return c;
}
function summarize(rows){
  const exp=expected(),allowed=new Set(exp.map(key)),seen=new Map();
  for(const r of rows){
    const k=key(r);
    if(!allowed.has(k)||seen.has(k)||!['win','loss','unresolved','other-terminal'].includes(r.status))
      throw Error('invalid or duplicate v6 source cell '+k);
    seen.set(k,r);
  }
  const missing=exp.filter(r=>!seen.has(key(r))).map(key);
  const revisions=new Set(rows.map(r=>r.researchSha)),pins=new Set(rows.map(r=>r.twinleafGitlink));
  if(revisions.size!==1||pins.size!==1||revisions.has(undefined)||pins.has(undefined))
    throw Error('mixed or missing revisions');
  const mismatches=[];
  for(const e of exp){
    const r=seen.get(key(e));
    if(r&&r.status!=='unresolved'&&!r.deckHashes)mismatches.push(key(e)+':missing-deck-hash');
  }
  if(mismatches.length)throw Error('missing deck hashes: '+mismatches.join(','));
  const groups=[];
  for(const cohort of ['development','validation'])for(const rank of [10,32])for(const arm of ARMS){
    const subset=rows.filter(r=>r.cohort===cohort&&r.rank===rank&&r.arm===arm);
    groups.push({cohort,rank,arm,...count(subset),
      squawkAuditEntries:subset.reduce((n,r)=>n+(r.sourceAudit??[]).filter(a=>/squawk/i.test(JSON.stringify(a))).length,0),
      errors:subset.filter(r=>r.status==='unresolved'||r.status==='other-terminal').map(r=>({seed:r.seed,seat:r.seat,status:r.status,error:r.error,terminal:r.terminal}))});
  }
  return {expected:exp.length,observed:rows.length,missing,
    researchSha:[...revisions][0],twinleafGitlink:[...pins][0],
    sourcePolicy:'Regidrago v6 with spent-Squawk guard',arms:ARMS,seeds,groups};
}
module.exports={ARMS,seeds,expected,key,options,count,summarize};
