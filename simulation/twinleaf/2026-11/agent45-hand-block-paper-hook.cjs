'use strict';
// Research-owned exact-print Hand Block compatibility correction.
// Pin a9905a76: original FCO reducer checks any Stadium, not its owner.
// Preserve all original attachment-origin, ability-lock and opponent checks.
const path=require('node:path');
const {initializeCards}=require('../headless.cjs');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function installHandBlockPaperHook(){
 const manager=initializeCards(),card=manager.getCardByName('Barbaracle FCO');
 if(!card)throw Error('Missing native Barbaracle FCO');
 const proto=Object.getPrototypeOf(card),old=proto.reduceEffect;
 const {AttachEnergyEffect}=native('game/store/effects/play-card-effects');
 const {StateUtils}=native('game/store/state-utils');
 const {EnergyType}=native('game/store/card/card-types');
 const audit=[];
 function patched(store,state,effect){
  if(this.fullName==='Barbaracle FCO'&&effect instanceof AttachEnergyEffect&&effect.energyCard.energyType===EnergyType.SPECIAL&&effect.player.hand.cards.includes(effect.energyCard)){
   const list=StateUtils.findCardList(state,this),owner=StateUtils.findOwner(state,list);
   if(StateUtils.isPokemonInPlay(owner,this)&&owner!==effect.player){
    const stadium=StateUtils.getStadiumCard(state);
    if(stadium&&!owner.stadium.cards.includes(stadium)){
     audit.push({turn:state.turn,ownerId:owner.id,sourceId:effect.player.id,stadium:stadium.fullName,energy:effect.energyCard.fullName,why:'opponent-owned-stadium-no-hand-block'});
     return state;
    }
   }
  }
  return old.call(this,store,state,effect);
 }
 proto.reduceEffect=patched;
 return {audit,restore(){if(proto.reduceEffect!==patched)throw Error('Hand Block hook stack changed');proto.reduceEffect=old;}};
}
module.exports={installHandBlockPaperHook};
