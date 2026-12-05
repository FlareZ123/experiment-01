'use strict';
// Exact printing, scoped prototype overlay, native after-weakness damage
// reducer. Upstream pinned LOR69 erroneously compares defender owner to
// effect.player (the attacker), instead of the owner of the Radiant.
const path=require('node:path');
function reductionAllowed({radiantInPlay,defenderIsOwner,attackerIsOwner,attackerV,blocked,damage}){return radiantInPlay&&defenderIsOwner&&!attackerIsOwner&&attackerV&&!blocked&&damage>0;}
function installLovingVeilCorrection(){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {RadiantGardevoir}=native('sets/09-sword-and-shield/set-lost-origin/radiant-gardevoir');
 const {PutDamageEffect}=native('game/store/effects/attack-effects');
 const {CardTag}=native('game/store/card/card-types');
 const {IS_ABILITY_BLOCKED}=native('game/store/prefabs/prefabs');
 const original=RadiantGardevoir.prototype.reduceEffect,audit=[];
 const pk=x=>x?.getPokemonCard?.(),rows=p=>[p.active,...p.bench];
 RadiantGardevoir.prototype.reduceEffect=function(store,state,effect){
  if(!(effect instanceof PutDamageEffect))return original.call(this,store,state,effect);
  const owner=state.players.find(p=>rows(p).some(x=>pk(x)===this));
  if(!owner)return state;
  const source=pk(effect.source),attackerV=!!source&&[CardTag.POKEMON_V,CardTag.POKEMON_VMAX,CardTag.POKEMON_VSTAR].some(t=>source.hasTag(t));
  const defenderIsOwner=rows(owner).includes(effect.target),attackerIsOwner=effect.player===owner;
  if(!reductionAllowed({radiantInPlay:true,defenderIsOwner,attackerIsOwner,attackerV,blocked:false,damage:effect.damage}))return state;
  if(IS_ABILITY_BLOCKED(store,state,owner,this,this.powers[0]))return state;
  const before=effect.damage;effect.reduceDamage(20,this.powers[0].name);
  if(before!==effect.damage)audit.push({turn:state.turn,owner:owner.id,attacker:effect.player.id,source:source.fullName,target:pk(effect.target)?.fullName,before,after:effect.damage});
  return state;
 };
 return {audit,restore(){RadiantGardevoir.prototype.reduceEffect=original;}};
}
module.exports={reductionAllowed,installLovingVeilCorrection};
