'use strict';
// Exact pinned Espeon VMAX ownership/direction correction. Native suppression
// and actual damage-counter effects remain authoritative. Opt-in per game.
const path=require('node:path');
function installSolarRevelationCorrection(){
 const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
 const {EspeonVMAX}=native('sets/09-sword-and-shield/set-evolving-skies/espeon-vmax');
 const {AbstractAttackEffect,ApplyWeaknessEffect,DealDamageEffect,PutDamageEffect,AfterWeaknessAndResistanceEffect,AfterDamageEffect}=native('game/store/effects/attack-effects');
 const proto=EspeonVMAX.prototype,original=proto.reduceEffect,audit=[];
 proto.reduceEffect=function(store,state,effect){
   if(effect instanceof AbstractAttackEffect){
     const owner=state.players.find(p=>[p.active,...p.bench].some(x=>x.getPokemonCard?.()===this));
     const targetOwner=state.players.find(p=>[p.active,...p.bench].includes(effect.target));
     if(!owner||targetOwner!==owner||effect.player.id===owner.id||
       effect instanceof ApplyWeaknessEffect||effect instanceof DealDamageEffect||effect instanceof PutDamageEffect||
       effect instanceof AfterWeaknessAndResistanceEffect||effect instanceof AfterDamageEffect)return state;
     const before=effect.preventDefault,result=original.call(this,store,state,effect);
     if(!before&&effect.preventDefault)audit.push({turn:state.turn,owner:owner.id,attack:effect.attack?.name,effect:effect.constructor.name,target:effect.target.getPokemonCard?.()?.fullName});
     return result;
   }
   return original.call(this,store,state,effect);
 };
 return {audit,restore(){proto.reduceEffect=original;}};
}
module.exports={installSolarRevelationCorrection};
