'use strict';
const ARMS=['leanGlasses','labLean','fabaLoop'];
const MODES=['off','on'];
const seeds={
  diagnostic:{10:[2407685044,3483562014,1794192155]},
  development:{10:[282242997,4034311025,264544087,3774436495]},
  validation:{10:[108838225,3497666227,3702280190,1936194366]}
};
const COHORTS=['diagnostic','development','validation'];
function expected(){
  const rows=[];
  for(const cohort of COHORTS)for(const seed of seeds[cohort][10])
    for(const seat of [0,1])for(const arm of ARMS)for(const mode of MODES)
      rows.push({cohort,rank:10,seed,seat,arm,mode,source:'v6'});
  return rows;
}
function key(r){return [r.cohort,r.rank,r.seed,r.seat,r.arm,r.mode].join(':');}
function options(cohort,seed,seat,arm,mode,outDir){
  if(!seeds[cohort]?.[10]?.includes(seed)||![0,1].includes(seat)||
     !ARMS.includes(arm)||!MODES.includes(mode))
    throw Error('unregistered first-attack v2/v6 cell');
  return {
    rank:10,seed,seat,arms:[arm],crossArchitecture:true,
    regidragoPilot:'v6',thornsPilot:false,energyPromptRepair:true,
    maxActions:950,outDir,captureTrace:true,quiet:true,
    firstAttackDenial:false,firstAttackDenialV2:mode==='on',
    pressurePolicy:'v15',connectorV16:true,regidragoTempoV17:true,
    regidragoTempoV19:true,wallRecursionV18:true,wallEscapeV20:true,
    wallFirstV23:true,thinOpeningRescue:true,exitToolPriority:true,
    thinDenial:true,drawAccess:true,labPilot:true,wallResponse:true,
    rondoPassRescue:true,terminalGust:true,weaknessKit:'defended',
    strandedEngine:'combined'
  };
}
function count(rows){
  const c={attempted:rows.length,win:0,loss:0,unresolved:0,otherTerminal:0,
    activationCells:0,activationEvents:0};
  for(const r of rows){
    if(r.status==='win')c.win++;
    else if(r.status==='loss')c.loss++;
    else if(r.status==='unresolved')c.unresolved++;
    else if(r.status==='other-terminal')c.otherTerminal++;
    const audit=r.firstAttackAudit??[];
    if(audit.length)c.activationCells++;
    c.activationEvents+=audit.length;
  }
  return c;
}
function summarize(rows){
  const exp=expected(),allowed=new Set(exp.map(key)),seen=new Map();
  for(const r of rows){
    const k=key(r);
    if(!allowed.has(k)||seen.has(k)||!['win','loss','unresolved','other-terminal'].includes(r.status))
      throw Error('invalid or duplicate v2/v6 cell '+k);
    seen.set(k,r);
  }
  const missing=exp.filter(r=>!seen.has(key(r))).map(key);
  const revisions=new Set(rows.map(r=>r.researchSha)),pins=new Set(rows.map(r=>r.twinleafGitlink));
  if(revisions.size!==1||pins.size!==1||revisions.has(undefined)||pins.has(undefined))
    throw Error('mixed or missing revisions');
  const mismatches=[];
  for(const e of exp.filter(r=>r.mode==='off')){
    const off=seen.get(key(e)),on=seen.get(key({...e,mode:'on'}));
    if(off?.deckHashes&&on?.deckHashes&&
      (JSON.stringify(off.deckHashes)!==JSON.stringify(on.deckHashes)||off.firstTurnSlot!==on.firstTurnSlot))
      mismatches.push(key(e));
  }
  if(mismatches.length)throw Error('paired deck/first-turn mismatch: '+mismatches.join(','));
  const groups=[];
  for(const cohort of COHORTS)for(const arm of ARMS){
    const modes={};
    for(const mode of MODES)modes[mode]=count(rows.filter(r=>r.cohort===cohort&&r.arm===arm&&r.mode===mode));
    const paired={};
    for(const seed of seeds[cohort][10])for(const seat of [0,1]){
      const off=seen.get(key({cohort,rank:10,seed,seat,arm,mode:'off'}));
      const on=seen.get(key({cohort,rank:10,seed,seat,arm,mode:'on'}));
      const code=r=>({win:'W',loss:'L',unresolved:'?', 'other-terminal':'T'}[r?.status]??'?');
      const sig=code(off)+'>'+code(on);paired[sig]=(paired[sig]??0)+1;
    }
    groups.push({cohort,rank:10,arm,modes,paired});
  }
  return {expected:exp.length,observed:rows.length,missing,
    researchSha:[...revisions][0],twinleafGitlink:[...pins][0],
    sourcePolicy:'Regidrago v6 with spent-Squawk guard',
    candidatePolicy:'firstAttackDenialV2 requires every visible Regidrago to be at least two energy units short',
    arms:ARMS,modes:MODES,seeds,groups};
}
module.exports={ARMS,MODES,seeds,COHORTS,expected,key,options,count,summarize};
