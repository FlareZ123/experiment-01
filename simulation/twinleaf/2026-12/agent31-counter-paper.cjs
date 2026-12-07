'use strict';
// Max Geist counts Energy units, not physical Energy cards.
// The pinned implementation increments once per energyMap entry.
const path=require('node:path'),native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function countPsychicUnits(map,P,ANY){return map.reduce((n,e)=>n+e.provides.filter(t=>t===P||t===ANY).length,0);}
function installMaxGeistUnits(){
 const {ShadowRiderCalyrexVMAX}=native('sets/09-sword-and-shield/set-chilling-reign/shadow-rider-calyrex-vmax');
 const {WAS_ATTACK_USED}=native('game/store/prefabs/prefabs');
 const {CheckProvidedEnergyEffect}=native('game/store/effects/check-effects');
 const {CardType}=native('game/store/card/card-types'),{PlayerType}=native('game/store/actions/play-card-action');
 const proto=ShadowRiderCalyrexVMAX.prototype,old=proto.reduceEffect;
 function corrected(store,state,effect){
  if(!WAS_ATTACK_USED(effect,0,this))return old.call(this,store,state,effect);
  const p=effect.player;let n=0;
  p.forEachPokemon(PlayerType.BOTTOM_PLAYER,slot=>{const check=new CheckProvidedEnergyEffect(p,slot);store.reduceEffect(state,check);n+=countPsychicUnits(check.energyMap,CardType.PSYCHIC,CardType.ANY);});
  effect.damage=10+30*n;return state;
 }
 proto.reduceEffect=corrected;return ()=>{if(proto.reduceEffect===corrected)proto.reduceEffect=old;};
}
module.exports={countPsychicUnits,installMaxGeistUnits};
