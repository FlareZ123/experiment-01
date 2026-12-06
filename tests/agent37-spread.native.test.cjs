'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const load=p=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',p));
const {Store}=load('game/store/store'),{Player}=load('game/store/state/player'),{PokemonCardList}=load('game/store/state/pokemon-card-list'),{CardList}=load('game/store/state/card-list');
const {GamePhase}=load('game/store/state/state'),{Format}=load('game/store/card/card-types');
const {AttackAction}=load('game/store/actions/game-actions'),{ResolvePromptAction}=load('game/store/actions/resolve-prompt-action'),{PlayerType,SlotType}=load('game/store/actions/play-card-action');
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
function settle(s,mode){
 const {store,state}=s;
 for(let i=0;i<60;i++){
  const q=state.prompts.find(p=>p.result===undefined);if(!q)break;
  const p=state.players.find(x=>x.id===q.playerId);
  let reply;
  if(q.constructor.name==='AttachEnergyPrompt'){const n=mode==='cresselia'?3:2;reply=Array.from({length:n},(_,i)=>({card:q.cardList.cards[i],to:{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:mode==='cresselia'?0:i}}));}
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

const {planAllocation}=require('../simulation/twinleaf/2026-12/agent37-opening-spread.cjs');
test('paper constraints and distributed allocation',()=>{
 const ts=[{index:0,energy:1,cost:3},{index:1,energy:1,cost:2}];
 assert.equal(new Set(planAllocation(ts,2,'voltorb')).size,2);
 assert.equal(new Set(planAllocation(ts,3,'cresselia')).size,1);
 assert.equal(planAllocation(ts,2,'mew').length,2);
 assert.equal(planAllocation(ts.slice(0,1),2,'voltorb').length,1);
});
for(const seat of [0,1])for(const [mode,name,attack] of [
 ['mew','Shining Mew SLG','Legendary Guidance'],['voltorb','Hisuian Voltorb ASR 2','Cheerful Charge'],['cresselia','Cresselia CRE','Crescent Glow']
])test('Native '+attack+' seat '+seat,()=>{
 const s=stage(seat,null,false),m=initializeCards(),card=n=>{const c=m.getCardByName(n);assert.ok(c,n);c.id=serial++;return c};
 s.candidate.active.cards=[card(name)];s.candidate.active.energies.cards=[];
 for(let i=0;i<2;i++){s.candidate.bench[i].cards=[card('Shadow Rider Calyrex V CRE')];s.candidate.bench[i].damage=0}
 if(mode!=='voltorb'){const e=card('Psychic Energy SVE');s.candidate.active.cards.push(e);s.candidate.active.energies.cards.push(e)}
 s.state.turn=2;s.state.activePlayer=1-seat;s.store.dispatch(new AttackAction(s.candidate.id,attack));settle(s,mode);
 assert.equal(s.candidate.bench[0].energies.cards.length,mode==='cresselia'?3:1);
 assert.equal(s.candidate.bench[1].energies.cards.length,mode==='cresselia'?0:1);
});
