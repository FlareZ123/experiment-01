'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const load=p=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',p));
const {Store}=load('game/store/store'),{Player}=load('game/store/state/player'),{PokemonCardList}=load('game/store/state/pokemon-card-list'),{CardList}=load('game/store/state/card-list');
const {GamePhase}=load('game/store/state/state'),{Format}=load('game/store/card/card-types');
const {AttackAction}=load('game/store/actions/game-actions'),{ResolvePromptAction}=load('game/store/actions/resolve-prompt-action'),{PlayCardAction,PlayerType,SlotType}=load('game/store/actions/play-card-action');
let serial=112300;
function stage(seat,where,wall){
 const manager=initializeCards(),card=n=>{const c=manager.getCardByName(n);assert.ok(c,'missing '+n);c.id=serial++;return c};
 const source=new Player(),candidate=new Player();source.id=101;candidate.id=202;
 for(const p of [source,candidate]){
  p.bench=Array.from({length:5},()=>new PokemonCardList());
  for(let i=0;i<8;i++)p.deck.cards.push(card('Psychic Energy SVE'));
  p.prizes=Array.from({length:6},()=>{const l=new CardList();l.cards.push(card('Psychic Energy SVE'));return l});
 }
 source.active.cards.push(card('Dragapult ex TWM'));
 candidate.active.cards.push(card(wall?'Mimikyu PAL':'Shadow Rider Calyrex V CRE'));
 candidate.bench[0].cards.push(card('Shadow Rider Calyrex V CRE'));candidate.bench[0].damage=100;
 for(const n of ['Fire Energy SVE','Psychic Energy SVE']){const e=card(n);source.active.cards.push(e);source.active.energies.cards.push(e)}
 if(where){const t=card('Big Parasol DAA'),loc=where==='active'?candidate.active:candidate.bench[0];loc.cards.push(t);loc.tools.push(t)}
 const store=new Store({onStateChange(){}}),state=store.state;
 state.players=seat===0?[source,candidate]:[candidate,source];state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 return {source,candidate,store,state};
}
function settle(s){
 const {store,state}=s;
 for(let i=0;i<60;i++){
  const q=state.prompts.find(p=>p.result===undefined);if(!q)break;
  const p=state.players.find(x=>x.id===q.playerId);
  let reply;
  if(q.constructor.name==='ChooseCardsPrompt')reply=q.cards.cards.filter(c=>c.name==='Psychic Energy').slice(0,5);
  else if(q.constructor.name==='PutDamagePrompt')reply=[{target:{player:PlayerType.TOP_PLAYER,slot:SlotType.BENCH,index:0},damage:60}];
  else if(q.constructor.name==='WaitPrompt')reply=null;
  else if(q.constructor.name==='ChoosePokemonPrompt')reply=[p.bench.find(x=>x.getPokemonCard())];
  else if(q.constructor.name==='ChoosePrizePrompt')reply=p.prizes.filter(x=>x.cards.length).slice(0,q.options.count);
  else if(q.constructor.name==='ShuffleDeckPrompt')reply=Array.from({length:p.deck.cards.length},(_,i)=>i);
  else if(q.constructor.name==='ConfirmPrompt')reply=true;
  else throw Error('unexpected prompt '+q.constructor.name);
  assert.equal(q.validate(reply,state),true,'valid '+q.constructor.name);store.dispatch(new ResolvePromptAction(q.id,reply));
 }
 assert.equal(state.prompts.some(p=>p.result===undefined),false);
}

const {stockAfterIono,ionoGain,turnsToPrizes}=require('../simulation/twinleaf/2026-12/agent37-stock-wall.cjs');
test('stock accounting and prize-clock lower bound',()=>{
 assert.equal(stockAfterIono(2,8,2,1),7);
 assert.deepEqual(ionoGain({deck:2,hand:8,prizes:2,oppDeck:5,oppHand:4,oppPrizes:6}),{own:5,gap:7,after:7,oppAfter:3});
 assert.equal(turnsToPrizes([230,160,20,230],6),8);
});
for(const seat of [0,1])test('Native Energy Recycler restores five basic energies seat '+seat,()=>{
 const s=stage(seat,null,false),m=initializeCards(),card=n=>{const c=m.getCardByName(n);assert.ok(c,n);c.id=serial++;return c};
 s.candidate.hand.cards=[card('Energy Recycler BST')];for(let i=0;i<5;i++)s.candidate.discard.cards.push(card('Psychic Energy SVE'));
 // Native ShuffleDeckPrompt.validate uses default lexicographic Array.sort;
 // keep this isolated card-effect fixture under ten shuffled indices.
 s.candidate.deck.cards=s.candidate.deck.cards.slice(0,4);
 const before=s.candidate.deck.cards.length;
 s.state.activePlayer=1-seat;s.store.dispatch(new PlayCardAction(s.candidate.id,0,{player:PlayerType.ANY,slot:SlotType.BOARD,index:0}));settle(s);
 assert.equal(s.candidate.deck.cards.length,before+5);
 assert.equal(s.candidate.discard.cards.filter(c=>c.name==='Psychic Energy').length,0);
});
