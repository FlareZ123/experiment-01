'use strict';
const path=require('node:path');
const output=path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output');
const eligible=(c,stage)=>c?.stage===stage&&!/Zoroark/i.test(c.name??'');
/** Printing-specific native correction. No vendor mutation. */
function installPhantomTransformationCorrection(){
 const native=n=>require(path.join(output,n));
 const {Zoroark}=native('sets/09-sword-and-shield/set-evolving-skies/zoroark');
 const {Stage}=native('game/store/card/card-types');
 const {ChooseCardsPrompt}=native('game/store/prompts/choose-cards-prompt');
 const {GameError,GameMessage}=native('game');
 const {WAS_POWER_USED,MOVE_CARDS,MOVE_POKEMON_OFF_BOARD}=native('game/store/prefabs/prefabs');
 const proto=Zoroark.prototype,previous=proto.reduceEffect,audit=[];
 function corrected(store,state,effect){
   if(!WAS_POWER_USED(effect,0,this))return previous.call(this,store,state,effect);
   const p=effect.player,slot=[p.active,...p.bench].find(x=>x.getPokemonCard()===this);
   const legal=p.discard.cards.filter(c=>eligible(c,Stage.STAGE_1));
   if(!slot||!legal.length)throw new GameError(GameMessage.CANNOT_USE_POWER);
   const blocked=p.discard.cards.map((c,i)=>eligible(c,Stage.STAGE_1)?-1:i).filter(i=>i>=0);
   return store.prompt(state,new ChooseCardsPrompt(p,GameMessage.CHOOSE_POKEMON_TO_DISCARD,p.discard,{stage:Stage.STAGE_1},{min:1,max:1,blocked,allowCancel:false}),selected=>{
     if(!selected||selected.length!==1||!legal.includes(selected[0])||!p.discard.cards.includes(selected[0])||slot.getPokemonCard()!==this)throw new GameError(GameMessage.CANNOT_USE_POWER);
     const replacement=selected[0],old=[...new Set([...slot.cards,...slot.energies.cards,...slot.tools])];
     state=MOVE_POKEMON_OFF_BOARD(store,state,slot,{pokemonDestination:p.discard,sourceCard:this,sourceEffect:effect});
     if(slot.getPokemonCard())throw Error('Phantom Transformation did not vacate old Pokemon stack');
     state=MOVE_CARDS(store,state,p.discard,slot,{cards:[replacement],sourceCard:this,sourceEffect:effect});
     slot.pokemonPlayedTurn=state.turn;
     const settled=slot.getPokemonCard()===replacement&&slot.cards.length===1&&slot.damage===0&&slot.specialConditions.length===0&&slot.energies.cards.length===0&&slot.tools.length===0;
     audit.push({turn:state.turn,player:p.id,slot:slot===p.active?'active':'bench',replacement:replacement.fullName,removed:old.map(c=>c.fullName),settled,discarded:old.filter(c=>p.discard.cards.includes(c)).map(c=>c.fullName)});
     if(!settled)throw Error('Phantom Transformation replacement state did not settle cleanly');
     return state;
   });
 }
 proto.reduceEffect=corrected;
 return {audit,restore(){if(proto.reduceEffect===corrected)proto.reduceEffect=previous;}};
}
module.exports={eligible,installPhantomTransformationCorrection};
