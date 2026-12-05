'use strict';
// Research-owned scoped correction; never edit vendor. Super Fang places
// counters, not attack damage (Advanced Rulebook C-07). The upstream PGO42
// reducer incorrectly dispatches PutDamageEffect, which invokes weakness,
// resistance, damage reduction and damage prevention.
const path=require('node:path');
const load=n=>require(path.resolve(__dirname,'../../../vendor/twinleaf/ptcg-server/output',n));
function installFangCountersPaperHook(){
 const {AlolanRaticate}=load('sets/09-sword-and-shield/set-pokemon-go/alolan-raticate');
 const {WAS_ATTACK_USED}=load('game/store/prefabs/prefabs');
 const {CheckHpEffect}=load('game/store/effects/check-effects');
 const {PutCountersEffect}=load('game/store/effects/attack-effects');
 const {StateUtils}=load('game/store/state-utils');
 const prior=AlolanRaticate.prototype.reduceEffect;
 function corrected(store,state,effect){
   if(!WAS_ATTACK_USED(effect,1,this))return prior.call(this,store,state,effect);
   const target=StateUtils.getOpponent(state,effect.player).active;
   const check=new CheckHpEffect(effect.player,target);
   state=store.reduceEffect(state,check);
   const amount=Math.max(0,check.hp-target.damage-10);
   if(amount===0)return state;
   const put=new PutCountersEffect(effect,amount);put.target=target;
   return store.reduceEffect(state,put);
 }
 AlolanRaticate.prototype.reduceEffect=corrected;
 return ()=>{if(AlolanRaticate.prototype.reduceEffect===corrected)AlolanRaticate.prototype.reduceEffect=prior;};
}
const CLAYDOL_PRINT='Claydol OBF';
/** Missing printing, registered only in explicitly selected developmental experiments. */
function registerClaydol(){
 const {initializeCards}=require('../headless.cjs');
 const manager=initializeCards();
 if(manager.isCardDefined(CLAYDOL_PRINT))return CLAYDOL_PRINT;
 const {PokemonCard}=load('game/store/card/pokemon-card');
 const {Stage,CardType}=load('game/store/card/card-types');
 const {WAS_ATTACK_USED,THIS_POKEMON_DOES_DAMAGE_TO_ITSELF,ADD_CONFUSION_TO_PLAYER_ACTIVE}=load('game/store/prefabs/prefabs');
 const {CheckHpEffect}=load('game/store/effects/check-effects');
 const {PutCountersEffect}=load('game/store/effects/attack-effects');
 const {StateUtils}=load('game/store/state-utils');
 class Claydol extends PokemonCard{
   constructor(){
     super();this.stage=Stage.STAGE_1;this.evolvesFrom='Baltoy';this.cardType=[CardType.PSYCHIC];this.hp=120;
     this.weakness=[{type:CardType.DARK}];this.resistance=[{type:CardType.FIGHTING,value:-30}];
     this.retreat=[CardType.COLORLESS,CardType.COLORLESS];
     this.set='OBF';this.setNumber='95';this.regulationMark='G';this.cardImage='assets/cardback.png';this.name='Claydol';this.fullName=CLAYDOL_PRINT;this.researchPatched=true;
     this.attacks=[
       {name:'Kaboom Doll',cost:[CardType.PSYCHIC],damage:0,text:"Put damage counters on your opponent's Active Pokémon until its remaining HP is 10. If you placed any damage counters in this way, this attack also does 120 damage to this Pokémon."},
       {name:'Mind Bend',cost:[CardType.PSYCHIC],damage:30,text:"Your opponent's Active Pokémon is now Confused."}
     ];
   }
   reduceEffect(store,state,effect){
     if(WAS_ATTACK_USED(effect,0,this)){
       const target=StateUtils.getOpponent(state,effect.player).active;
       const check=new CheckHpEffect(effect.player,target);state=store.reduceEffect(state,check);
       const before=target.damage,amount=Math.max(0,check.hp-before-10);
       if(amount===0)return state;
       const put=new PutCountersEffect(effect,amount);put.target=target;state=store.reduceEffect(state,put);
       // The attack's conditional self-damage requires *actual* counters.
       if(target.damage>before)return THIS_POKEMON_DOES_DAMAGE_TO_ITSELF(store,state,effect,120);
     }
     if(WAS_ATTACK_USED(effect,1,this))return ADD_CONFUSION_TO_PLAYER_ACTIVE(store,state,effect.opponent,this);
     return state;
   }
 }
 manager.defineCard(new Claydol());return CLAYDOL_PRINT;
}
module.exports={installFangCountersPaperHook,registerClaydol,CLAYDOL_PRINT};
