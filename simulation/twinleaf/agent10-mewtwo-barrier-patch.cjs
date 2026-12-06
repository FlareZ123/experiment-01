'use strict';
// Research-only MEW 150 implementation; exact English card text in supplied database.
// No upstream modifications. Register only for explicitly selected Barrier screens.
const path=require('node:path');
const load=p=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',p));
const PRINT='Mewtwo MEW 150';
function registerMewtwo(){
 const {CardManager}=load('game/cards/card-manager');
 const manager=CardManager.getInstance();
 if(manager.isCardDefined(PRINT))return PRINT;
 const {PokemonCard}=load('game/store/card/pokemon-card');
 const {CardType,Stage}=load('game/store/card/card-types');
 const {WAS_ATTACK_USED,DISCARD_SPECIFIC_ENERGY_FROM_THIS_POKEMON}=load('game/store/prefabs/prefabs');
 const {THIS_POKEMON_RETALIATES_ON_DAMAGE_DURING_OPPONENTS_NEXT_TURN}=load('game/store/prefabs/effect-of-attack-prefabs');
 class Mewtwo extends PokemonCard{
  constructor(){super();this.name='Mewtwo';this.fullName=PRINT;this.set='MEW';this.setNumber='150';this.regulationMark='G';this.stage=Stage.BASIC;this.cardType=[CardType.PSYCHIC];this.hp=130;this.weakness=[{type:CardType.DARK}];this.resistance=[{type:CardType.FIGHTING,value:-30}];this.retreat=[CardType.COLORLESS,CardType.COLORLESS];this.cardImage='assets/cardback.png';this.researchPatched=true;
   this.attacks=[{name:'Reflective Barrier',cost:[CardType.COLORLESS,CardType.COLORLESS],damage:20,text:"During your opponent's next turn, if this Pokémon is damaged by an attack (even if it is Knocked Out), put damage counters on the Attacking Pokémon equal to the damage done to this Pokémon."},{name:'Psyslash',cost:[CardType.PSYCHIC,CardType.PSYCHIC,CardType.COLORLESS],damage:130,text:'Discard 2 Energy from this Pokémon.'}];
  }
  reduceEffect(store,state,effect){
   if(WAS_ATTACK_USED(effect,0,this))return THIS_POKEMON_RETALIATES_ON_DAMAGE_DURING_OPPONENTS_NEXT_TURN(store,state,effect,this,{reflect:true});
   if(WAS_ATTACK_USED(effect,1,this))return DISCARD_SPECIFIC_ENERGY_FROM_THIS_POKEMON(store,state,effect,[CardType.COLORLESS,CardType.COLORLESS]);
   return state;
  }
 }
 manager.defineCard(new Mewtwo());return PRINT;
}
module.exports={registerMewtwo,PRINT};
