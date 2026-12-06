'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {registerMewtwo,PRINT}=require('../simulation/twinleaf/agent10-mewtwo-barrier-patch.cjs');
const root=path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output');
const load=p=>require(path.join(root,p));
const {Store}=load('game/store/store');
const {Player}=load('game/store/state/player');
const {PokemonCardList}=load('game/store/state/pokemon-card-list');
const {CardList}=load('game/store/state/card-list');
const {GamePhase}=load('game/store/state/state');
const {Format}=load('game/store/card/card-types');
const {AttackAction}=load('game/store/actions/game-actions');
const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
let serial=100100;
function stage(seat,bench){
 const manager=initializeCards();registerMewtwo();
 const card=name=>{const c=manager.getCardByName(name);assert.ok(c,'missing '+name);c.id=serial++;return c;};
 const source=new Player(),candidate=new Player();source.id=101;candidate.id=202;
 for(const p of [source,candidate]){
  p.bench=Array.from({length:5},()=>new PokemonCardList());
  for(let i=0;i<bench;i++)p.bench[i].cards.push(card('Shadow Rider Calyrex V CRE'));
  for(let i=0;i<8;i++)p.deck.cards.push(card('Psychic Energy SVE'));
  p.prizes=Array.from({length:6},()=>{const l=new CardList();l.cards.push(card('Psychic Energy SVE'));return l;});
 }
 source.active.cards.push(card("Lillie's Clefairy ex JTG"));
 candidate.active.cards.push(card(PRINT));
 for(const p of [source,candidate])for(let i=0;i<2;i++){const e=card('Psychic Energy SVE');p.active.cards.push(e);p.active.energies.cards.push(e);}
 const store=new Store({onStateChange(){}}),state=store.state;
 state.players=seat===0?[candidate,source]:[source,candidate];
 state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 return {source,candidate,store,state};
}
function settle(s){
 const {store,state}=s;
 for(let i=0;i<60;i++){
  const q=state.prompts.find(p=>p.result===undefined);if(!q)break;
  const p=state.players.find(x=>x.id===q.playerId);
  let reply;
  if(q.constructor.name==='WaitPrompt')reply=null;
  else if(q.constructor.name==='ChoosePokemonPrompt')reply=[p.bench.find(x=>x.getPokemonCard())];
  else if(q.constructor.name==='ChoosePrizePrompt')reply=p.prizes.filter(x=>x.cards.length).slice(0,q.options.count);
  else if(q.constructor.name==='ShuffleDeckPrompt')reply=Array.from({length:p.deck.cards.length},(_,i)=>i);
  else if(q.constructor.name==='ConfirmPrompt')reply=true;
  else throw Error('unexpected prompt '+q.constructor.name);
  assert.equal(q.validate(reply,state),true,'valid '+q.constructor.name);
  store.dispatch(new ResolvePromptAction(q.id,reply));
 }
 assert.equal(state.prompts.some(p=>p.result===undefined),false);
}
for(const seat of [0,1])for(const bench of [2,4])test('MEW150 native attack and reflection seat '+seat+' bench '+bench,()=>{
 const s=stage(seat,bench),{state,store,source,candidate}=s;
 store.dispatch(new AttackAction(candidate.id,'Reflective Barrier'));settle(s);
 assert.equal(source.active.damage,20);
 assert.ok(candidate.active.retaliateOnDamageNextTurn?.reflect,'armed reflection');
 assert.equal(state.players[state.activePlayer].id,source.id);
 store.dispatch(new AttackAction(source.id,'Full Moon Rondo'));settle(s);
 const event={seat,bench,sourceActive:source.active.getPokemonCard()?.name,candidateActive:candidate.active.getPokemonCard()?.name,sourceDamage:source.active.damage,candidateDamage:candidate.active.damage,sourcePrizes:source.getPrizeLeft(),candidatePrizes:candidate.getPrizeLeft()};
 console.log('AGENT10_BARRIER_RESULT',JSON.stringify(event));
 if(bench===2){assert.equal(candidate.active.damage,100);assert.equal(source.active.damage,120);assert.equal(source.getPrizeLeft(),6);assert.equal(candidate.getPrizeLeft(),6);}
 else{assert.equal(candidate.getPrizeLeft(),4);assert.equal(source.getPrizeLeft(),5);assert.ok(candidate.discard.cards.some(c=>c.fullName===PRINT));assert.ok(source.discard.cards.some(c=>c.name==="Lillie's Clefairy ex"));}
});
