'use strict';
const path=require('node:path');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const DENIAL=new Set(['Crushing Hammer','Plumeria','Team Flare Grunt']);
function installEnergyKeeperPaper(){
  const {Carbink}=native('sets/07-x-and-y/set-fates-collide/carbink');
  const {MoveCardsEffect}=native('game/store/effects/game-effects');
  const {Stage,EnergyType}=native('game/store/card/card-types');
  const {EnergyCard}=native('game/store/card/energy-card');
  const {IS_ABILITY_BLOCKED}=native('game/store/prefabs/prefabs');
  const proto=Carbink.prototype,old=proto.reduceEffect,audit=[];
  let root=null;
  proto.reduceEffect=function(store,state,effect){
    if(effect instanceof MoveCardsEffect && !effect.preventDefault &&
       DENIAL.has(effect.sourceCard?.name) && Array.isArray(effect.cards)){
      const owner=state.players.find(p=>[p.active,...p.bench].some(s=>s.getPokemonCard()?.id===this.id));
      const slot=effect.source;
      if(owner && state.players[state.activePlayer]!==owner &&
         [owner.active,...owner.bench].includes(slot) && effect.destination===owner.discard &&
         slot.getPokemonCard()?.stage===Stage.BASIC &&
         !IS_ABILITY_BLOCKED(store,state,owner,this,this.powers[0])){
        const before=effect.cards.length;
        effect.cards=effect.cards.filter(c=>!(c instanceof EnergyCard && c.energyType===EnergyType.BASIC));
        const count=before-effect.cards.length;
        if(count){
          if(!effect.cards.length)effect.preventDefault=true;
          if(store===root&&!store.calculatingPlayability)audit.push({turn:state.turn,trainer:effect.sourceCard.name,target:slot.getPokemonCard().name,count});
        }
      }
    }
    return old.call(this,store,state,effect);
  };
  return {audit,attachStore(store){root=store;},restore(){proto.reduceEffect=old;}};
}
module.exports={installEnergyKeeperPaper,DENIAL};
