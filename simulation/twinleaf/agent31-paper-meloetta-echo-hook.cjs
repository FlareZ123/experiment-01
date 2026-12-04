'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const VERSION='agent31-paper-meloetta-attached-physical-fse-v1';
const base=path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output');
const native=x=>require(path.join(base,x));
/** Count physical attached cards, NOT provided energy units or the Active's map.
 * Card text asks for Fusion Strike Energy attached to all of the attacker's
 * Pokémon, even when Temple of Sinnoh changes the type it provides. */
function countAttachedFusionStrikeEnergy(player){
 const ids=new Set();
 for(const x of [player.active,...player.bench]){
  if(!x?.getPokemonCard?.())continue;
  for(const c of x.energies?.cards??[]){
   if(c.name!=='Fusion Strike Energy')continue;
   ids.add(c);
  }
 }
 return ids.size;
}
/** Opt-in synchronous reversible reducer hook. Native attack object identity
 * also covers delegated Cross Fusion Strike and other copied Echo attacks.
 * No deck/hand knowledge, no force-resolve, no vendor changes. */
function withPaperMeloettaEcho(execute,deps={}){
 assert.equal(typeof execute,'function');
 const Meloetta=deps.Meloetta??native('sets/09-sword-and-shield/set-fusion-strike/meloetta').Meloetta;
 const AttackEffect=deps.AttackEffect??native('game/store/effects/game-effects').AttackEffect;
 const prototype=Meloetta.prototype,desc=Object.getOwnPropertyDescriptor(prototype,'reduceEffect');
 assert.equal(typeof desc?.value,'function');
 const audit={version:VERSION,correctedEffects:0,observations:[]};
 function reduceEffect(store,state,effect){
  if(!(effect instanceof AttackEffect)||effect.attack!==this.attacks?.[0])
   return desc.value.call(this,store,state,effect);
  const count=countAttachedFusionStrikeEnergy(effect.player);
  effect.damage=70*count;
  audit.correctedEffects++;
  audit.observations.push({turn:state.turn,playerId:effect.player.id,count,baseDamage:effect.damage,
    attack:effect.attack.name,attacker:effect.player.active.getPokemonCard()?.fullName});
  return state;
 }
 Object.defineProperty(prototype,'reduceEffect',{...desc,value:reduceEffect});
 try{return {result:execute(),audit};}
 finally{assert.equal(Object.getOwnPropertyDescriptor(prototype,'reduceEffect').value,reduceEffect);Object.defineProperty(prototype,'reduceEffect',desc);}
}
module.exports={VERSION,countAttachedFusionStrikeEnergy,withPaperMeloettaEcho};
