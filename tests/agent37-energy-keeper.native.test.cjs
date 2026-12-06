'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installEnergyKeeperPaper}=require('../simulation/twinleaf/2026-12/agent37-energy-keeper.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format}=native('game/store/card/card-types');
const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
function fixture(seat,trainer,keeper=true,special=false,evolved=false){
 const manager=initializeCards();let serial=93000;
 const card=n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const store=new Store({onStateChange(){}}),source=new Player(),candidate=new Player();source.id=101;candidate.id=202;
 const state=store.state;state.players=seat===0?[source,candidate]:[candidate,source];state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 for(const p of [source,candidate]){
  for(let i=0;i<5;i++)p.bench.push(new PokemonCardList());
  for(let i=0;i<8;i++)p.deck.cards.push(card('Psychic Energy SVE'));
  for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));p.prizes.push(prize);}
 }
 source.active.cards.push(card('Iron Thorns ex TWM'));
 candidate.active.cards.push(card(evolved?'Shadow Rider Calyrex VMAX CRE':'Mimikyu PAL'));
 if(keeper)candidate.bench[0].cards.push(card('Carbink FCO'));
 const energy=card(special?'Double Colorless Energy SUM':'Psychic Energy SVE');
 candidate.active.cards.push(energy);candidate.active.energies.cards.push(energy);
 source.hand.cards.push(card(trainer));
 if(trainer.startsWith('Plumeria'))source.hand.cards.push(card('Psychic Energy SVE'),card('Psychic Energy SVE'));
 return {store,state,source,candidate,energy,trainer,card};
}
function play(x){
 const {store,state,source,candidate,energy,trainer}=x;
 const originalRandom=Math.random;Math.random=()=>0.1;
 try{store.dispatch(new PlayCardAction(source.id,0,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}));}finally{Math.random=originalRandom;}
 let n=0,q;
 while((q=state.prompts.find(p=>p.result===undefined))){
  assert.ok(++n<10,'prompt loop');let value;
  if(q.constructor.name==='WaitPrompt')value=null;
  else if(q.constructor.name==='ChoosePokemonPrompt')value=[candidate.active];
  else if(q.constructor.name==='ChooseCardsPrompt'){
   const hand=source.hand.cards.filter(c=>c.name==='Psychic Energy');
   value=trainer.startsWith('Plumeria')&&hand.length===2&&q.validate(hand,state)?hand:[energy];
  }else throw Error('unexpected '+q.constructor.name);
  assert.equal(q.validate(value,state),true,'invalid fixture prompt '+q.constructor.name);
  store.dispatch(new ResolvePromptAction(q.id,value));
 }
 assert.equal(source.hand.cards.some(c=>c.fullName===trainer),false);
 return candidate.active.energies.cards.includes(energy);
}
for(const trainer of ['Team Flare Grunt XY','Plumeria BUS','Crushing Hammer POR']){
 test(trainer+' protects only attached Basic Energy on a Basic with Keeper in play',()=>{
  const hook=installEnergyKeeperPaper();
  try{for(const seat of [0,1]){
    for(const [keeper,special,evolved,expected] of [[true,false,false,true],[false,false,false,false],[true,true,false,false],[true,false,true,false]]){
      const x=fixture(seat,trainer,keeper,special,evolved);hook.attachStore(x.store);
      assert.equal(play(x),expected,JSON.stringify({seat,trainer,keeper,special,evolved}));
      assert.equal(x.candidate.discard.cards.includes(x.energy),!expected);
    }
  }}finally{hook.restore();}
 });
}
test('native unpatched Grunt differential establishes a missing movement protection',()=>{
 for(const seat of [0,1])assert.equal(play(fixture(seat,'Team Flare Grunt XY')),false);
});
test('Keeper hook does not suppress a non-denial movement or self-directed discard',()=>{
 const {MoveCardsEffect}=native('game/store/effects/game-effects');
 const hook=installEnergyKeeperPaper();
 try{
  for(const own of [false,true]){
   const x=fixture(0,'Team Flare Grunt XY');
   if(own)x.state.activePlayer=1;
   const sourceCard=own?x.source.hand.cards[0]:x.card('Psychic Energy SVE');
   const e=new MoveCardsEffect(x.candidate.active,x.candidate.discard,{cards:[x.energy],sourceCard});
   x.store.reduceEffect(x.state,e);
   assert.equal(x.candidate.active.energies.cards.includes(x.energy),false);
  }
 }finally{hook.restore();}
});
