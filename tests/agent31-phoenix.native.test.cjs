'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installPhoenixPaper}=require('../simulation/twinleaf/2026-12/agent31-phoenix-paper.cjs');
const {compressorPlan}=require('../simulation/twinleaf/2026-12/agent31-phoenix-pilot.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format,CardType}=native('game/store/card/card-types');
const {UseAbilityAction,AttackAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action'),{PlayerType,SlotType}=native('game/store/actions/play-card-action');
const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
function fixture(seat,stock){
 const manager=initializeCards();let serial=93000;const card=n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const store=new Store({onStateChange(){}}),p=new Player(),o=new Player();p.id=101;o.id=202;
 const state=store.state;state.players=seat===0?[p,o]:[o,p];state.activePlayer=seat;state.turn=1;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 for(const x of [p,o]){for(let i=0;i<5;i++)x.bench.push(new PokemonCardList());for(let i=0;i<5;i++)x.deck.cards.push(card('Psychic Energy SVE'));for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));x.prizes.push(prize);}}
 p.active.cards.push(card('Shadow Rider Calyrex V CRE'));o.active.cards.push(card('Regidrago V SIT'));
 const other=card('Ho-Oh V SIT');p.bench[0].cards.push(other);
 const hooh=card('Ho-Oh V SIT'),pool=Array.from({length:stock},()=>card('Psychic Energy SVE')),wrong=card('Double Dragon Energy ROS');p.discard.cards.push(hooh,...pool,wrong);
 return {store,state,p,o,hooh,pool,wrong,other,card};
}
function resolve(x,selected){
 let q,seen=false,steps=0;
 while((q=x.state.prompts.find(p=>p.result===undefined))){
  assert.ok(++steps<20,'prompt loop');let value;
  if(q.constructor.name==='AttachEnergyPrompt'){seen=true;assert.equal(q.options.min,0);assert.equal(q.options.max,Math.min(x.pool.length,4));assert.ok(q.options.blocked.includes(x.p.discard.cards.indexOf(x.wrong)));assert.ok(q.options.blockedTo.some(t=>t.index===0));value=x.pool.slice(0,selected).map(card=>({card,to:target(SlotType.BENCH,1)}));}
  else if(q.constructor.name==='ShuffleDeckPrompt'){value=x.state.players.find(p=>p.id===q.playerId).deck.cards.map((c,i)=>i);}
  else if(q.constructor.name==='WaitPrompt')value=null;else throw Error('unexpected '+q.constructor.name);
  assert.equal(q.validate(value,x.state),true);x.store.dispatch(new ResolvePromptAction(q.id,value));
 }return seen;
}
test('Reviving Flame attaches only to the revived copy, ends even with zero energy, either seat',()=>{
 const hook=installPhoenixPaper();try{for(const seat of [0,1])for(const [stock,selected] of [[0,0],[2,0],[2,2],[5,4]]){
  const x=fixture(seat,stock);hook.attachStore(x.store);const before=hook.audit.length;
  assert.equal(x.hooh.weakness.length,1);assert.equal(x.hooh.weakness[0].type,CardType.LIGHTNING);assert.equal(x.hooh.resistance.length,1);assert.equal(x.hooh.resistance[0].type,CardType.FIGHTING);assert.equal(x.hooh.resistance[0].value,-30);
  x.store.dispatch(new UseAbilityAction(x.p.id,'Reviving Flame',target(SlotType.DISCARD,0)));
  assert.equal(resolve(x,selected),stock>0);assert.equal(x.p.bench[1].getPokemonCard(),x.hooh);assert.equal(x.p.bench[0].energies.cards.length,0);assert.equal(x.p.bench[1].energies.cards.length,selected);
  assert.equal(x.p.discard.cards.includes(x.wrong),true);assert.equal(x.state.activePlayer,1-seat);assert.ok(x.state.turn>1);assert.equal(hook.audit.length,before+1);assert.equal(hook.audit.at(-1).settled,selected);
 }}finally{hook.restore();}
});
test('Rainbow Burn counts different basic types, not number of cards',()=>{
 const hook=installPhoenixPaper();try{const x=fixture(0,0);x.state.turn=4;x.p.active.cards=[x.hooh];x.p.discard.cards.splice(0,1);
 for(const n of ['Psychic Energy SVE','Psychic Energy SVE','Grass Energy SVE','Grass Energy SVE']){const c=x.card(n);x.p.active.cards.push(c);x.p.active.energies.cards.push(c);}
 x.store.dispatch(new AttackAction(x.p.id,'Rainbow Burn'));resolve(x,0);assert.equal(x.o.active.damage,160);
 }finally{hook.restore();}
});
test('compressor route only first-player turn, core, vacancy and known availability',()=>{
 const good={turn:1,locked:false,free:1,core:true,inDiscard:false,inHand:false,inPlay:false,inLost:false,fuel:0,compressor:true};
 assert.deepEqual(compressorPlan(good),{phoenix:true,energy:2});assert.deepEqual(compressorPlan({...good,inDiscard:true,fuel:1}),{phoenix:false,energy:3});
 for(const x of [{turn:2},{locked:true},{free:0},{core:false},{inHand:true},{inPlay:true},{inLost:true},{compressor:false}])assert.equal(compressorPlan({...good,...x}),null);
});
