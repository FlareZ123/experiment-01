'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {nativeProtection}=require('../simulation/twinleaf/2026-11/agent10-rank31-ability-protection.cjs');
const root=path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output');
const load=p=>require(path.join(root,p));
const {Store}=load('game/store/store');
const {Player}=load('game/store/state/player');
const {PokemonCardList}=load('game/store/state/pokemon-card-list');
const {CardList}=load('game/store/state/card-list');
const {GamePhase}=load('game/store/state/state');
const {Format}=load('game/store/card/card-types');
const {UseAbilityAction}=load('game/store/actions/game-actions');
const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
const {PlayerType,SlotType}=load('game/store/actions/play-card-action');
let serial=100100;
function stage(seat,config){
 const manager=initializeCards();
 const card=name=>{const c=manager.getCardByName(name);assert.ok(c,'missing '+name);c.id=serial++;return c;};
 const source=new Player(),candidate=new Player();source.id=101;candidate.id=202;
 for(const p of [source,candidate]){
  p.bench=Array.from({length:5},()=>new PokemonCardList());
  for(let i=0;i<8;i++)p.deck.cards.push(card('Psychic Energy SVE'));
  p.prizes=Array.from({length:6},()=>{const l=new CardList();l.cards.push(card('Psychic Energy SVE'));return l;});
 }
 source.active.cards.push(card('Chimecho CIN'));
 source.bench[0].cards.push(card('Duskull PRE'),card('Dusclops PRE'),card('Dusknoir PRE'));
 candidate.active.cards.push(card(config.self?'Enamorus V LOR 82':'Shadow Rider Calyrex V CRE'));
 if(config.guardian&&!config.self)candidate.bench[0].cards.push(card('Enamorus V LOR 82'));
 else candidate.bench[0].cards.push(card('Shadow Rider Calyrex V CRE'));
 if(config.funded){
  const e=card('Psychic Energy SVE');
  candidate.active.cards.push(e);candidate.active.energies.cards.push(e);
 }
 const store=new Store({onStateChange(){}}),state=store.state;
 state.players=seat===0?[source,candidate]:[candidate,source];
 state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 return {source,candidate,store,state};
}
const cases=[
 {label:'funded protected',guardian:true,funded:true,expected:0},
 {label:'unfunded unprotected',guardian:true,funded:false,expected:130},
 {label:'funded without Guardian',guardian:false,funded:true,expected:130},
 {label:'Guardian cannot protect itself',guardian:true,funded:true,self:true,expected:130},
];
for(const seat of [0,1])for(const config of cases)test('native Cursed Blast '+seat+' '+config.label,()=>{
 const s=stage(seat,config),{state,store,source,candidate}=s;
 const projected=nativeProtection([candidate.active,candidate.bench[0]],'')[0];
 assert.equal(projected,config.expected===0,'public protection projection');
 store.dispatch(new UseAbilityAction(source.id,'Cursed Blast',{player:PlayerType.BOTTOM_PLAYER,slot:SlotType.BENCH,index:0}));
 let targeted=false;
 for(let i=0;i<24;i++){
  const q=state.prompts.find(p=>p.result===undefined);if(!q)break;
  let reply;
  if(q.constructor.name==='WaitPrompt')reply=null;
  else if(q.constructor.name==='ChoosePokemonPrompt'){
   assert.equal(q.playerId,source.id);reply=[candidate.active];targeted=true;
  }else if(q.constructor.name==='ChoosePrizePrompt'){
   const p=state.players.find(x=>x.id===q.playerId);
   assert.equal(p.id,candidate.id);reply=p.prizes.filter(x=>x.cards.length).slice(0,q.options.count);
  }else if(q.constructor.name==='ShuffleDeckPrompt'){
   const p=state.players.find(x=>x.id===q.playerId);reply=Array.from({length:p.deck.cards.length},(_,i)=>i);
  }else throw Error('unexpected prompt '+q.constructor.name);
  assert.equal(q.validate(reply,state),true,'valid '+q.constructor.name);
  store.dispatch(new ResolvePromptAction(q.id,reply));
 }
 assert.equal(targeted,true);
 assert.equal(state.prompts.some(p=>p.result===undefined),false);
 const damage=candidate.active.damage;
 console.log('AGENT10_GUARDIAN_BLAST',JSON.stringify({seat,label:config.label,projected,damage,expected:config.expected,sourceSelfKO:!source.bench[0].getPokemonCard(),candidatePrizesLeft:candidate.getPrizeLeft()}));
 assert.equal(damage,config.expected,'actual effect on target');
 assert.equal(source.bench[0].getPokemonCard(),undefined,'source still pays self-KO');
 assert.equal(candidate.getPrizeLeft(),5,'source self-KO gives one prize');
});
