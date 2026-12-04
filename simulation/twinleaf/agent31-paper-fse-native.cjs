'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {initializeCards}=require('./headless.cjs');
const {withPaperFusionStrikeEnergy}=require('./agent31-paper-fse-hook.cjs');
const native=x=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',x));
const cases=[
 {id:'opponent-ability',source:'opponent',attached:true,expected:0},
 {id:'own-ability',source:'own',attached:true,expected:10},
 {id:'non-ability-counter',source:null,attached:true,expected:10},
 {id:'opponent-ability-temple',source:'opponent',attached:true,temple:true,expected:10},
 {id:'opponent-ability-unprotected',source:'opponent',attached:false,expected:10},
 {id:'preblocked-non-ability',source:null,attached:true,preblocked:true,expected:0}
];
function trial(seat,c){
 const manager=initializeCards();let nextId=700;
 const make=n=>{const x=manager.getCardByName(n);assert.ok(x,'Missing '+n);x.id=++nextId;return x;};
 const {State,GamePhase}=native('game/store/state/state'),{Player}=native('game/store/state/player');
 const {PokemonCardList}=native('game/store/state/pokemon-card-list'),{GameSettings}=native('game/core/game-settings');
 const {Store}=native('game/store/store'),{PlaceDamageCountersEffect,EffectOfAbilityEffect}=native('game/store/effects/game-effects');
 const a=new Player(),b=new Player();a.id=101;b.id=202;a.name='FSE owner';b.name='opponent';
 a.active.cards.push(make('Genesect V FST'));a.active.pokemonPlayedTurn=1;
 b.active.cards.push(make('Meloetta FST'));b.active.pokemonPlayedTurn=1;
 if(c.attached){const e=make('Fusion Strike Energy FST');a.active.cards.push(e);a.active.energies.cards.push(e);}
 const owner=c.source==='own'?a:b;
 const slot=new PokemonCardList();slot.cards.push(make('Snorunt TWM'),make('Froslass TWM'));slot.pokemonPlayedTurn=1;owner.bench.push(slot);
 const source=c.source?slot.getPokemonCard():undefined;
 if(c.temple)b.stadium.cards.push(make('Temple of Sinnoh ASR'));
 const state=new State(),settings=new GameSettings();state.players=seat===0?[a,b]:[b,a];state.activePlayer=seat;
 state.turn=5;state.phase=GamePhase.PLAYER_TURN;state.gameSettings=settings;state.rules=settings.rules;
 const store=new Store({onStateChange(){}});store.state=state;
 // Actual native reducer boundary. This is a prepared effect fixture, not a played game.
 const effect=new PlaceDamageCountersEffect(owner,a.active,10,source,source?.powers[0]);
 if(c.preblocked)effect.preventDefault=true;
 store.reduceEffect(state,effect);
 return {id:c.id,seat,damage:a.active.damage,prevented:effect.preventDefault,expected:c.expected};
}
function run(){
 const nativeCases=[],corrected=[];
 for(const seat of [0,1])for(const c of cases){
  nativeCases.push(trial(seat,c));
  const x=withPaperFusionStrikeEnergy(()=>trial(seat,c));
  assert.equal(x.result.damage,c.expected,c.id+' seat '+seat);
  corrected.push({...x.result,audit:x.audit});
 }
 assert.ok(nativeCases.some(x=>x.damage!==x.expected),'Pinned defect did not reproduce');
 return {schema:'agent31-fse-native-effect-v1',enginePin:'a9905a76a6c4103ba4b6cb9a49e86bad795c5c05',native:nativeCases,corrected,actualSourceDealtGames:0,competitiveQualifiedGames:0};
}
if(require.main===module)process.stdout.write(JSON.stringify(run(),null,2)+'\n');
module.exports={cases,trial,run};
