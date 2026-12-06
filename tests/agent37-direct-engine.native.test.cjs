'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {entryGoal}=require('../simulation/twinleaf/2026-12/agent37-direct-engine-pilot.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format}=native('game/store/card/card-types');
const {PlayCardAction,PlayerType,SlotType}=native('game/store/actions/play-card-action');
const {UseAbilityAction}=native('game/store/actions/game-actions');
const {ResolvePromptAction}=native('game/store/actions/resolve-prompt-action');
const board={player:PlayerType.ANY,slot:SlotType.BOARD,index:0},bench={player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:0};
function fixture(seat){
 const manager=initializeCards();let serial=93000;
 const card=n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const store=new Store({onStateChange(){}}),p=new Player(),o=new Player();p.id=101;o.id=202;
 const state=store.state;state.players=seat===0?[p,o]:[o,p];state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 for(const x of [p,o]){for(let i=0;i<5;i++)x.bench.push(new PokemonCardList());for(let i=0;i<5;i++)x.deck.cards.push(card('Psychic Energy SVE'));for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));x.prizes.push(prize);}}
 p.active.cards.push(card('Mimikyu PAL'));o.active.cards.push(card('Regidrago V SIT'));
 p.bench[0].cards.push(card('Shadow Rider Calyrex V CRE'));p.bench[0].pokemonPlayedTurn=2;
 return {store,state,p,o,card};
}
function resolve(x,selection){
 let q,n=0;while((q=x.state.prompts.find(p=>p.result===undefined))){assert.ok(++n<20,'prompt loop');let value;
 if(q.constructor.name==='ChooseCardsPrompt')value=selection;
 else if(q.constructor.name==='ShowCardsPrompt')value=true;
 else if(q.constructor.name==='ShuffleDeckPrompt'){const player=x.state.players.find(p=>p.id===q.playerId);value=player.deck.cards.map((c,i)=>i);}
 else if(q.constructor.name==='WaitPrompt')value=null;
 else throw Error('unexpected '+q.constructor.name);
 assert.equal(q.validate(value,x.state),true,'invalid '+q.constructor.name);x.store.dispatch(new ResolvePromptAction(q.id,value));}
}
for(const seat of [0,1]){
 test('Hilda obtains exact VMAX and Energy under Item lock, then evolves and funds Door seat '+seat,()=>{
  const x=fixture(seat),h=x.card('Hilda SV11W'),v=x.card('Shadow Rider Calyrex VMAX CRE'),e=x.p.deck.cards[0];x.p.deck.cards.push(v);x.p.hand.cards.push(h);x.p.cannotPlayItemCards=true;
  x.store.dispatch(new PlayCardAction(x.p.id,0,board));resolve(x,[v,e]);
  assert.ok(x.p.hand.cards.includes(v));assert.ok(x.p.hand.cards.includes(e));assert.ok(x.p.discard.cards.includes(h));
  x.store.dispatch(new PlayCardAction(x.p.id,x.p.hand.cards.indexOf(v),bench));assert.equal(x.p.bench[0].getPokemonCard().fullName,'Shadow Rider Calyrex VMAX CRE');resolve(x,[]);
  const before=x.p.hand.cards.length;x.store.dispatch(new UseAbilityAction(x.p.id,'Underworld Door',bench));let q=x.state.prompts.find(q=>q.result===undefined);while(q?.constructor.name==='WaitPrompt'){x.store.dispatch(new ResolvePromptAction(q.id,null));q=x.state.prompts.find(q=>q.result===undefined);}assert.equal(q?.constructor.name,'AttachEnergyPrompt');const a=[{card:e,to:bench}];assert.equal(q.validate(a,x.state),true);x.store.dispatch(new ResolvePromptAction(q.id,a));resolve(x,[]);assert.ok(x.p.bench[0].energies.cards.includes(e));assert.equal(x.p.hand.cards.length,before+1);
 });
 test('Master Ball searches an evolution without discards and consumes its one ACE slot card seat '+seat,()=>{
  const x=fixture(seat),m=x.card('Master Ball TEF'),v=x.card('Shadow Rider Calyrex VMAX CRE'),e=x.card('Psychic Energy SVE');x.p.deck.cards.push(v);x.p.hand.cards.push(m,e);
  x.store.dispatch(new PlayCardAction(x.p.id,0,board));resolve(x,[v]);assert.ok(x.p.hand.cards.includes(v));assert.ok(x.p.hand.cards.includes(e));assert.ok(x.p.discard.cards.includes(m));assert.ok(!x.p.hand.cards.includes(m));
 });
}
test('entry policy respects no evolving first turn, held engine, supporter and item locks',()=>{
 const x={turn:3,core:true,engine:false,mature:1,heldV:false,heldMax:false,heldEnergy:false,free:true,canItem:false,canSupport:true,heldHilda:true,heldMaster:true,deckCount:40};
 assert.equal(entryGoal(x).kind,'hilda');assert.equal(entryGoal({...x,canSupport:false}),null);assert.equal(entryGoal({...x,turn:2}),null);assert.equal(entryGoal({...x,engine:true}),null);assert.equal(entryGoal({...x,heldMax:true}),null);
 assert.equal(entryGoal({...x,canItem:true,heldEnergy:true}).kind,'master');assert.equal(entryGoal({...x,turn:1,core:false,mature:0,canItem:true}).target,'Shadow Rider Calyrex V CRE');
});
