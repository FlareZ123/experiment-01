'use strict';
const ARMS=['labLean','fabaLoop'];
const MODES=['off','on'];
const seeds={
  development:{10:[2407685044,1550830169],32:[3406653625,1327697960]},
  validation:{10:[251698314,926849276],32:[688270813,2125091929]},
  control:{24:[731590860]}
};
const COHORTS=['development','validation'];
function expected(){
  const rows=[];
  for(const cohort of COHORTS)for(const [rank,ss] of Object.entries(seeds[cohort]))
    for(const seed of ss)for(const seat of [0,1])for(const arm of ARMS)for(const mode of MODES)
      rows.push({cohort,rank:Number(rank),seed,seat,arm,mode,source:'v5'});
  for(const [rank,ss] of Object.entries(seeds.control))for(const seed of ss)
    for(const seat of [0,1])for(const arm of ARMS)for(const mode of MODES)
      rows.push({cohort:'control',rank:Number(rank),seed,seat,arm,mode,source:'thorns-v4'});
  return rows;
}
function key(r){return [r.cohort,r.rank,r.seed,r.seat,r.arm,r.mode].join(':');}
function options(cohort,rank,seed,seat,arm,mode,outDir){
  const source=cohort==='control'?'thorns-v4':'v5';
  if(!seeds[cohort]?.[rank]?.includes(seed)||![0,1].includes(seat)||
     !ARMS.includes(arm)||!MODES.includes(mode))
    throw Error('unregistered first-attack v5 cell');
  const control=cohort==='control';
  const common={
    rank,seed,seat,arms:[arm],crossArchitecture:true,
    regidragoPilot:control?false:'v5',
    thornsPilot:control?'v4':false,
    energyPromptRepair:true,maxActions:950,outDir,
    captureTrace:true,quiet:true,firstAttackDenial:mode==='on'
  };
  return control?common:{
    ...common,pressurePolicy:'v15',connectorV16:true,
    regidragoTempoV17:true,regidragoTempoV19:true,
    wallRecursionV18:true,wallEscapeV20:true,wallFirstV23:true,
    thinOpeningRescue:true,exitToolPriority:true,thinDenial:true,
    drawAccess:true,labPilot:true,wallResponse:true,rondoPassRescue:true,
    terminalGust:true,weaknessKit:'defended',strandedEngine:'combined'
  };
}
function count(rows){
  const result={attempted:rows.length,win:0,loss:0,unresolved:0,otherTerminal:0,
    activationCells:0,activationEvents:0};
  for(const r of rows){
    if(r.status==='win')result.win++;
    else if(r.status==='loss')result.loss++;
    else if(r.status==='unresolved')result.unresolved++;
    else if(r.status==='other-terminal')result.otherTerminal++;
    const audit=r.firstAttackAudit??[];
    if(audit.length)result.activationCells++;
    result.activationEvents+=audit.length;
  }
  return result;
}
function summarize(rows){
  const exp=expected(),allowed=new Set(exp.map(key)),seen=new Map();
  for(const r of rows){
    const k=key(r);
    if(!allowed.has(k)||seen.has(k)||!['win','loss','unresolved','other-terminal'].includes(r.status))
      throw Error('invalid or duplicate first-attack cell '+k);
    seen.set(k,r);
  }
  const missing=exp.filter(r=>!seen.has(key(r))).map(key);
  const revisions=new Set(rows.map(r=>r.researchSha));
  const pins=new Set(rows.map(r=>r.twinleafGitlink));
  if(revisions.size!==1||pins.size!==1||revisions.has(undefined)||pins.has(undefined))
    throw Error('mixed or missing revisions');
  const mismatches=[];
  for(const e of exp.filter(r=>r.mode==='off')){
    const off=seen.get(key(e)),on=seen.get(key({...e,mode:'on'}));
    if(off?.deckHashes&&on?.deckHashes&&
       (JSON.stringify(off.deckHashes)!==JSON.stringify(on.deckHashes)||
        off.firstTurnSlot!==on.firstTurnSlot))mismatches.push(key(e));
  }
  if(mismatches.length)throw Error('paired deck/first-turn mismatch: '+mismatches.join(','));
  const groups=[];
  for(const cohort of ['development','validation','control']){
    const ranks=Object.keys(seeds[cohort]).map(Number);
    for(const rank of ranks)for(const arm of ARMS){
      const modes={};
      for(const mode of MODES){
        const subset=rows.filter(r=>r.cohort===cohort&&r.rank===rank&&r.arm===arm&&r.mode===mode);
        modes[mode]=count(subset);
      }
      const paired={};
      const signatures={};
      for(const seed of seeds[cohort][rank])for(const seat of [0,1]){
        const off=seen.get(key({cohort,rank,seed,seat,arm,mode:'off'}));
        const on=seen.get(key({cohort,rank,seed,seat,arm,mode:'on'}));
        const code=r=>({win:'W',loss:'L',unresolved:'?', 'other-terminal':'T'}[r?.status]??'?');
        const signature=code(off)+'>'+code(on);
        signatures[signature]=(signatures[signature]??0)+1;
      }
      groups.push({cohort,rank,arm,modes,paired:signatures});
    }
  }
  return {expected:exp.length,observed:rows.length,missing,
    researchSha:[...revisions][0],twinleafGitlink:[...pins][0],
    sourcePolicy:'Regidrago v5 on ranks 10/32; Thorns v4 on rank 24',
    arms:ARMS,modes:MODES,seeds,groups};
}
module.exports={ARMS,MODES,seeds,expected,key,options,count,summarize};
