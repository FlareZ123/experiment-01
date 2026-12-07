'use strict';
const path=require('node:path'),native=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
const {initializeCards}=require('../headless.cjs');
function installPhoenixPaper(){
 const {HoOhV}=native('sets/09-sword-and-shield/set-silver-tempest/ho-oh-v');
 const {WAS_POWER_USED,WAS_ATTACK_USED,MOVE_CARDS}=native('game/store/prefabs/prefabs');
 const {EndTurnEffect}=native('game/store/effects/game-phase-effects');
 const {GameError,GameMessage,PlayerType,SlotType,AttachEnergyPrompt,EnergyCard,StateUtils}=native('game');
 const {SuperType,EnergyType,CardType}=native('game/store/card/card-types');
 const proto=HoOhV.prototype,old=proto.reduceEffect,audit=[];
 const template=initializeCards().getAllCards().find(c=>c.fullName==='Ho-Oh V SIT');
 if(!template)throw Error('missing Ho-Oh V SIT');
 const originalStats={weakness:template.weakness,resistance:template.resistance};
 template.weakness=[{type:CardType.LIGHTNING}];template.resistance=[{type:CardType.FIGHTING,value:-30}];
 const eligible=c=>c instanceof EnergyCard&&c.energyType===EnergyType.BASIC;
 let root=null;
 function corrected(store,state,effect){
  if(WAS_ATTACK_USED(effect,0,this)){const types=new Set(effect.player.active.energies.cards.filter(eligible).flatMap(c=>c.provides));effect.damage+=30*types.size;return state;}
  if(!WAS_POWER_USED(effect,0,this))return old.call(this,store,state,effect);
  const p=effect.player,i=p.bench.findIndex(x=>x.cards.length===0);
  if(!p.discard.cards.includes(this))throw new GameError(GameMessage.CANNOT_USE_POWER);
  if(p.marker.hasMarker(this.NETHERWORLD_GATE_MARKER,this))throw new GameError(GameMessage.POWER_ALREADY_USED);
  if(i<0)throw new GameError(GameMessage.CANNOT_PLAY_THIS_CARD);
  p.marker.addMarker(this.NETHERWORLD_GATE_MARKER,this);
  const slot=p.bench[i],turn=state.turn,rootCall=store===root&&!store.calculatingPlayability;
  state=MOVE_CARDS(store,state,p.discard,slot,{cards:[this],sourceCard:this,sourceEffect:effect});
  const pool=p.discard.cards.filter(eligible);
  const finish=transfers=>{
   if(!Array.isArray(transfers)||transfers.length>Math.min(pool.length,4)||new Set(transfers.map(t=>t.card)).size!==transfers.length||transfers.some(t=>!pool.includes(t.card)||!p.discard.cards.includes(t.card)||t.to.player!==PlayerType.BOTTOM_PLAYER||t.to.slot!==SlotType.BENCH||t.to.index!==i||StateUtils.getTarget(state,p,t.to)!==slot))throw Error('Reviving Flame invalid allocation');
   for(const t of transfers)state=MOVE_CARDS(store,state,p.discard,slot,{cards:[t.card],sourceCard:this,sourceEffect:effect});
   if(rootCall)audit.push({turn,seat:state.players.indexOf(p),revived:true,settled:transfers.filter(t=>slot.energies.cards.includes(t.card)).length});
   return store.reduceEffect(state,new EndTurnEffect(p));
  };
  if(!pool.length)return finish([]);
  const blocked=p.discard.cards.flatMap((c,j)=>eligible(c)?[]:[j]),blockedTo=p.bench.flatMap((_,j)=>j===i?[]:[{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:j}]);
  return store.prompt(state,new AttachEnergyPrompt(p.id,GameMessage.ATTACH_ENERGY_TO_BENCH,p.discard,PlayerType.BOTTOM_PLAYER,[SlotType.BENCH],{superType:SuperType.ENERGY,energyType:EnergyType.BASIC},{allowCancel:false,min:0,max:Math.min(4,pool.length),blocked,blockedTo,sameTarget:true}),finish);
 }
 proto.reduceEffect=corrected;
 return {audit,attachStore(s){root=s},restore(){if(proto.reduceEffect===corrected)proto.reduceEffect=old;Object.assign(template,originalStats);}};
}
module.exports={installPhoenixPaper};
