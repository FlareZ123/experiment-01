'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const VERSION='agent31-paper-fse-ability-only-v1';
const native=x=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',x));
/**
 * Fusion Strike Energy prevents opposing Pokemon Ability effects, not all counters.
 * Native gameReducer probes EffectOfAbilityEffect for explicitly ability-sourced
 * PlaceDamageCountersEffect, so retain that protection and bypass only the
 * unconditional PlaceDamageCountersEffect branch on this card.
 * No global clearing of preventDefault: other prevention effects retain priority.
 */
function withPaperFusionStrikeEnergy(execute,deps={}){
 assert.equal(typeof execute,'function');
 const C=deps.FusionStrikeEnergy??native('sets/09-sword-and-shield/set-fusion-strike/fusion-strike-energy').FusionStrikeEnergy;
 const Place=deps.PlaceDamageCountersEffect??native('game/store/effects/game-effects').PlaceDamageCountersEffect;
 const proto=C.prototype,desc=Object.getOwnPropertyDescriptor(proto,'reduceEffect');
 assert.equal(typeof desc?.value,'function');
 const audit={version:VERSION,bypassedOverbroadCounterEffects:0,observations:[]};
 function reduceEffect(store,state,effect){
  if(effect instanceof Place){
   if(effect.target?.energies?.cards?.includes(this)){
    audit.bypassedOverbroadCounterEffects++;
    audit.observations.push({turn:state.turn,playerId:effect.player?.id,source:effect.source?.fullName??null,
      sourcePower:effect.sourcePower?.name??null,target:effect.target.getPokemonCard()?.fullName??null,damage:effect.damage});
   }
   return state;
  }
  return desc.value.call(this,store,state,effect);
 }
 Object.defineProperty(proto,'reduceEffect',{...desc,value:reduceEffect});
 try{return {result:execute(),audit};}
 finally{assert.equal(Object.getOwnPropertyDescriptor(proto,'reduceEffect').value,reduceEffect);Object.defineProperty(proto,'reduceEffect',desc);}
}
module.exports={VERSION,withPaperFusionStrikeEnergy};
