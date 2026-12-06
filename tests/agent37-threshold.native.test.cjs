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
 candidate.active.cards.push(card(wall?'Mimikyu PAL':"Lillie's Clefairy ex JTG"));
 candidate.bench[0].cards.push(card('Shadow Rider Calyrex V CRE'));candidate.bench[0].damage=100;
 for(const n of ['Fire Energy SVE','Psychic Energy SVE']){const e=card(n);source.active.cards.push(e);source.active.energies.cards.push(e)}
 if(where){const t=card('Fighting Fury Belt BKP'),loc=where==='active'?candidate.active:candidate.bench[0];loc.cards.push(t);loc.tools.push(t)}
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
  if(q.constructor.name==='PutDamagePrompt')reply=[{target:{player:PlayerType.TOP_PLAYER,slot:SlotType.BENCH,index:0},damage:60}];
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

const {installFuryBeltPaper,publicBasicToolBonus,thresholdRondo}=require('../simulation/twinleaf/2026-12/agent37-threshold-defense.cjs');
test('Belt stage and suppression projection',()=>{
 assert.deepEqual(publicBasicToolBonus({basic:true,tools:['Fighting Fury Belt']}),{hp:40,damage:10});
 assert.equal(publicBasicToolBonus({basic:false,tools:['Fighting Fury Belt']}).hp,0);
 assert.equal(publicBasicToolBonus({basic:true,tools:['Fighting Fury Belt'],stadium:'Jamming Tower'}).hp,0);
 assert.deepEqual(thresholdRondo({bench:4,weakness:2,hp:220}),{base:200,boosted:220,crosses:true});
});
for(const seat of [0,1])test('Clefairy survives native Phantom Dive with Belt, seat '+seat,()=>{
 const restore=installFuryBeltPaper();try{
  const s=stage(seat,'active',false);
  s.store.dispatch(new AttackAction(s.source.id,'Phantom Dive'));settle(s);
  assert.equal(s.candidate.active.getPokemonCard().fullName,"Lillie's Clefairy ex JTG");
  assert.equal(s.candidate.active.damage,200);
  assert.equal(s.source.getPrizeLeft(),6);
 }finally{restore()}
});
for(const seat of [0,1])for(const belt of [false,true])test('Native Rondo 200 vs 220 breakpoint, seat '+seat+' belt '+belt,()=>{
 const restore=installFuryBeltPaper();try{
 const s=stage(seat,belt?'active':null,false),m=initializeCards(),card=n=>{const c=m.getCardByName(n);assert.ok(c,n);c.id=serial++;return c};
 s.source.active.cards=[card('Regidrago V SIT')];s.source.active.energies.cards=[];
 for(const p of [s.source,s.candidate])for(let i=0;i<2;i++){p.bench[i].cards=[card('Shadow Rider Calyrex V CRE')];p.bench[i].damage=0}
 for(let i=0;i<2;i++){const e=card('Psychic Energy SVE');s.candidate.active.cards.push(e);s.candidate.active.energies.cards.push(e)}
 s.state.activePlayer=1-seat;s.store.dispatch(new AttackAction(s.candidate.id,'Full Moon Rondo'));settle(s);
 assert.equal(s.candidate.getPrizeLeft(),belt?4:6);
 if(!belt)assert.equal(s.source.active.damage,200);
 }finally{restore()}
});
