'use strict';

function sameTarget(a,b){
  return !!a&&!!b&&a.player===b.player&&a.slot===b.slot&&a.index===b.index;
}

function resolveDiscardEnergyPromptFallback(state,prompt){
  const ownerId=typeof prompt.getPerspectivePlayerId==='function'?
    prompt.getPerspectivePlayerId():prompt.playerId;
  const owner=state.players.find(player=>player.id===ownerId);
  const opponent=state.players.find(player=>player.id!==ownerId);
  if(!owner)throw new Error('DiscardEnergyPrompt has no perspective player.');
  const sources=[];
  const collect=(player,side)=>{
    if(!player)return;
    player.forEachPokemon(side,(list,pokemon,target)=>{
      if(prompt.slots.includes(target.slot))sources.push({list,target,pokemon});
    });
  };
  if(prompt.playerType===0||prompt.playerType===1)collect(opponent,1);
  if(prompt.playerType===0||prompt.playerType===2)collect(owner,2);
  const blockedFrom=prompt.options?.blockedFrom??[];
  const blockedMap=prompt.options?.blockedMap??[];
  const candidates=[];
  for(const source of sources){
    if(blockedFrom.some(target=>sameTarget(target,source.target)))continue;
    const eligible=new Set(source.list.filter(prompt.filter));
    source.list.cards.forEach((card,index)=>{
      if(!eligible.has(card))return;
      if(blockedMap.some(entry=>sameTarget(entry.source,source.target)&&
        entry.blocked.includes(index)))return;
      candidates.push({from:source.target,index,slot:source.target.slot});
    });
  }
  // Prefer discarding from the Bench so the Active attacker keeps its
  // attached Energy whenever the damage target can still be KO'd.
  candidates.sort((a,b)=>Number(a.slot===0)-Number(b.slot===0));
  const min=prompt.options?.min??0;
  const max=prompt.options?.max??Infinity;
  if(candidates.length<min){
    throw new Error('DiscardEnergyPrompt fallback cannot satisfy the mandatory minimum.');
  }
  let desired=min;
  let strategy=min>0?'minimum-required':'conservative-zero';
  const activeCard=owner.active.cards.find(card=>card.name==='Raging Bolt ex');
  const targetCard=opponent?.active?.cards?.find(card=>card.hp!==undefined&&Number.isFinite(Number(card.hp)));
  if(activeCard&&(prompt.filter?.energyType===0||prompt.filter?.energyType==='BASIC')&&Number.isFinite(Number(targetCard?.hp))){
    const remainingHp=Math.max(0,Number(targetCard.hp)-(opponent.active.damage??0));
    const needed=remainingHp===0?0:Math.ceil(remainingHp/70);
    desired=Math.max(min,Math.min(needed,candidates.length,max));
    if(needed>candidates.length)desired=Math.min(candidates.length,max);
    strategy='raging-bolt-bellowing-thunder';
  }
  desired=Math.min(desired,candidates.length,max);
  return {
    result:candidates.slice(0,desired).map(({from,index})=>({from,index})),
    strategy,
    selectedCount:desired,
    targetHp:Number.isFinite(Number(targetCard?.hp))?
      Math.max(0,Number(targetCard.hp)-(opponent.active.damage??0)):null,
    sourcePokemon:activeCard?.name??null
  };
}

module.exports={resolveDiscardEnergyPromptFallback};
