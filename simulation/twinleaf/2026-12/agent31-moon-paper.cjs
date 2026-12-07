'use strict';
// Research-owned exact-printing correction: UPR 62 Full Moon Star.
// Upstream counts only opposing Bench and allows unrelated basic Energy.
// Paper text requires one Psychic Energy per opposing Pokemon in play,
// limited by eligible discard stock, distributed among own Pokemon.
const path=require('node:path');
const native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const pokemon=x=>x?.getPokemonCard?.();
const rows=p=>[p.active,...p.bench].filter(pokemon);
function requiredCount(opponentCount,eligibleCount){
 if(!Number.isInteger(opponentCount)||opponentCount<0||!Number.isInteger(eligibleCount)||eligibleCount<0)throw Error('invalid counts');
 return Math.min(opponentCount,eligibleCount);
}
function installMoonPaper(){
 const {LunalaPrismStar}=native('sets/08-sun-and-moon/set-ultra-prism/lunala-prism-star');
 const {WAS_ATTACK_USED,MOVE_CARDS}=native('game/store/prefabs/prefabs');
 const {StateUtils,GameMessage,PlayerType,SlotType,AttachEnergyPrompt,EnergyCard}=native('game');
 const {SuperType,EnergyType,CardType}=native('game/store/card/card-types');
 const proto=LunalaPrismStar.prototype,old=proto.reduceEffect,audit=[];
 const eligible=c=>c instanceof EnergyCard&&c.energyType===EnergyType.BASIC&&c.name==='Psychic Energy';
 let root=null;
 function corrected(store,state,effect){
  if(!WAS_ATTACK_USED(effect,0,this))return old.call(this,store,state,effect);
  const p=effect.player,o=StateUtils.getOpponent(state,p),pool=p.discard.cards.filter(eligible);
  const count=requiredCount(rows(o).length,pool.length);
  if(!count||!rows(p).length)return state;
  const blocked=p.discard.cards.flatMap((c,i)=>eligible(c)?[]:[i]);
  const prompt=new AttachEnergyPrompt(p.id,GameMessage.ATTACH_ENERGY_TO_BENCH,p.discard,PlayerType.BOTTOM_PLAYER,[SlotType.ACTIVE,SlotType.BENCH],{superType:SuperType.ENERGY,energyType:EnergyType.BASIC,name:'Psychic Energy'},{allowCancel:false,min:count,max:count,blocked,validCardTypes:[CardType.PSYCHIC]});
  return store.prompt(state,prompt,transfers=>{
   if(!Array.isArray(transfers)||transfers.length!==count||new Set(transfers.map(t=>t.card)).size!==count||transfers.some(t=>!pool.includes(t.card)||!p.discard.cards.includes(t.card)||t.to.player!==PlayerType.BOTTOM_PLAYER||![SlotType.ACTIVE,SlotType.BENCH].includes(t.to.slot)))throw Error('Full Moon Star invalid native allocation');
   const targets=transfers.map(t=>StateUtils.getTarget(state,p,t.to));
   if(targets.some(t=>!rows(p).includes(t)))throw Error('Full Moon Star target not own occupied Pokemon');
   for(let i=0;i<transfers.length;i++)state=MOVE_CARDS(store,state,p.discard,targets[i],{cards:[transfers[i].card],sourceCard:this,sourceEffect:effect});
   if(store===root&&!store.calculatingPlayability)audit.push({turn:state.turn,opponentCount:rows(o).length,requested:count,settled:transfers.filter((t,i)=>targets[i].energies.cards.includes(t.card)).length,distinct:new Set(targets).size});
   return state;
  });
 }
 proto.reduceEffect=corrected;
 return {audit,attachStore(s){root=s},restore(){if(proto.reduceEffect===corrected)proto.reduceEffect=old}};
}
module.exports={requiredCount,installMoonPaper};
