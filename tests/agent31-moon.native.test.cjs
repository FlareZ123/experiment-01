'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installMoonPaper}=require('../simulation/twinleaf/2026-12/agent31-moon-paper.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format}=native('game/store/card/card-types');
const {AttackAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action'),{PlayerType,SlotType}=native('game/store/actions/play-card-action');
const target=(slot,index=0)=>({player:PlayerType.BOTTOM_PLAYER,slot,index});
function fixture(seat,oppCount,stock){
 const manager=initializeCards();let serial=93000;
 const card=n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const store=new Store({onStateChange(){}}),p=new Player(),o=new Player();p.id=101;o.id=202;
 const state=store.state;state.players=seat===0?[p,o]:[o,p];state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 for(const x of [p,o]){
  for(let i=0;i<5;i++)x.bench.push(new PokemonCardList());
  for(let i=0;i<5;i++)x.deck.cards.push(card('Psychic Energy SVE'));
  for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));x.prizes.push(prize);}
 }
 p.active.cards.push(card('Lunala Prism Star UPR'));o.active.cards.push(card('Regidrago V SIT'));
 for(let i=0;i<oppCount-1;i++)o.bench[i].cards.push(card('Regidrago V SIT'));
 p.bench[0].cards.push(card('Shadow Rider Calyrex V CRE'));p.bench[1].cards.push(card('Shadow Rider Calyrex V CRE'));
 const attached=card('Psychic Energy SVE');p.active.cards.push(attached);p.active.energies.cards.push(attached);
 const pool=Array.from({length:stock},()=>card('Psychic Energy SVE')),wrong=card('Grass Energy SVE'),special=card('Double Dragon Energy ROS');
 p.discard.cards.push(...pool,wrong,special);
 return {store,state,p,o,pool,wrong,special};
}
test('Full Moon Star counts Active, caps by Psychic stock, distributes to own hosts, both seats',()=>{
 const hook=installMoonPaper();
 try{
  for(const seat of [0,1])for(const [oppCount,stock] of [[1,3],[3,2],[4,4],[2,0]]){
   const x=fixture(seat,oppCount,stock),n=Math.min(oppCount,stock);
   hook.attachStore(x.store);const before=hook.audit.length;
   x.store.dispatch(new AttackAction(x.p.id,'Full Moon Star'));let q,seen=false,steps=0;
   while((q=x.state.prompts.find(p=>p.result===undefined))){
    assert.ok(++steps<20,'prompt loop');let value;
    if(q.constructor.name==='AttachEnergyPrompt'){
     seen=true;assert.equal(q.options.min,n);assert.equal(q.options.max,n);
     assert.ok(q.options.blocked.includes(x.p.discard.cards.indexOf(x.wrong)));
     assert.ok(q.options.blocked.includes(x.p.discard.cards.indexOf(x.special)));
     value=x.pool.slice(0,n).map((card,i)=>({card,to:target(i===0?SlotType.ACTIVE:SlotType.BENCH,i===0?0:(i-1)%2)}));
    }else if(q.constructor.name==='ShuffleDeckPrompt'){value=x.state.players.find(p=>p.id===q.playerId).deck.cards.map((c,i)=>i);}
    else if(q.constructor.name==='WaitPrompt')value=null;
    else throw Error('unexpected '+q.constructor.name);
    assert.equal(q.validate(value,x.state),true,'invalid '+q.constructor.name);x.store.dispatch(new ResolvePromptAction(q.id,value));
   }
   assert.equal(seen,n>0);assert.equal(x.p.discard.cards.includes(x.wrong),true);assert.equal(x.p.discard.cards.includes(x.special),true);
   assert.equal(x.pool.filter(c=>[x.p.active,...x.p.bench].some(s=>s.energies.cards.includes(c))).length,n);
   if(n){assert.equal(hook.audit.length,before+1);assert.equal(hook.audit.at(-1).settled,n);assert.equal(hook.audit.at(-1).opponentCount,oppCount);}
  }
 }finally{hook.restore();}
});
