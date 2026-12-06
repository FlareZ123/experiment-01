'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const load=p=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',p));
const {Store}=load('game/store/store'),{Player}=load('game/store/state/player'),{PokemonCardList}=load('game/store/state/pokemon-card-list'),{CardList}=load('game/store/state/card-list');
const {GamePhase}=load('game/store/state/state'),{Format}=load('game/store/card/card-types');
const {AttackAction,RetreatAction,PassTurnAction}=load('game/store/actions/game-actions');
const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
let serial=930000;
function stage(seat){
 const mgr=initializeCards(),card=n=>{const c=mgr.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const owner=new Player(),source=new Player();owner.id=seat===0?101:202;source.id=seat===0?202:101;
 for(const p of [owner,source]){
  p.bench=Array.from({length:5},()=>new PokemonCardList());
  for(let i=0;i<8;i++)p.deck.cards.push(card('Psychic Energy SVE'));
  p.prizes=Array.from({length:6},()=>{const l=new CardList();l.cards.push(card('Psychic Energy SVE'));return l;});
 }
 owner.active.cards.push(card('Cobalion-GX TEU'));
 owner.bench[0].cards.push(card('Shadow Rider Calyrex V CRE'));
 source.active.cards.push(card('Shadow Rider Calyrex V CRE'));
 source.bench[0].cards.push(card("Lillie's Clefairy ex JTG"));
 for(const x of [owner.active,source.active,source.bench[0]])for(let i=0;i<(x===owner.active?1:2);i++){const c=card('Psychic Energy SVE');x.cards.push(c);x.energies.cards.push(c);}
 const store=new Store({onStateChange(){}}),s=store.state;s.players=seat===0?[owner,source]:[source,owner];s.activePlayer=seat;s.turn=4;s.phase=GamePhase.PLAYER_TURN;s.gameSettings.format=Format.EXPANDED;
 return {store,ownerId:owner.id,sourceId:source.id};
}
function settle(store){
 for(let i=0;i<32;i++){
  const s=store.state,q=s.prompts.find(x=>x.result===undefined);if(!q)return;
  const p=s.players.find(x=>x.id===q.playerId);
  let reply;
  if(q.constructor.name==='WaitPrompt')reply=null;
  else if(q.constructor.name==='ChooseCardsPrompt')reply=q.cards.cards.filter(c=>c.name==='Psychic Energy').slice(0,q.options.min??1);
  else if(q.constructor.name==='ChoosePokemonPrompt')reply=[p.bench.find(x=>x.getPokemonCard())];
  else if(q.constructor.name==='ChoosePrizePrompt')reply=p.prizes.filter(x=>x.cards.length).slice(0,q.options.count);
  else throw Error('unexpected '+q.constructor.name);
  assert.equal(q.validate(reply,s),true,q.constructor.name);
  store.dispatch(new ResolvePromptAction(q.id,reply));
 }
 throw Error('prompt cap');
}
for(const seat of [0,1])test('Iron Rule native player-level duration and retreat, seat '+seat,()=>{
 const {store,ownerId,sourceId}=stage(seat),live=id=>store.state.players.find(p=>p.id===id);
 store.dispatch(new AttackAction(ownerId,'Iron Rule-GX'));settle(store);
 assert.equal(live(ownerId).usedGX,true);
 assert.equal(store.state.activePlayer,1-seat);
 assert.ok(live(sourceId).cannotAttackTurnsRemaining>0);
 assert.throws(()=>store.dispatch(new AttackAction(sourceId,'Shadow Mist')),'original Active attack blocked');
 store.dispatch(new RetreatAction(sourceId,0));settle(store);
 assert.equal(live(sourceId).active.getPokemonCard().name,"Lillie's Clefairy ex");
 assert.ok(live(sourceId).cannotAttackTurnsRemaining>0);
 assert.throws(()=>store.dispatch(new AttackAction(sourceId,'Full Moon Rondo')),'new Active attack blocked');
 store.dispatch(new PassTurnAction(sourceId));settle(store);
 assert.equal(live(sourceId).cannotAttackTurnsRemaining,0);
 store.dispatch(new PassTurnAction(ownerId));settle(store);
 assert.equal(store.state.activePlayer,1-seat);
 store.dispatch(new AttackAction(sourceId,'Full Moon Rondo'));settle(store);
 assert.ok(live(ownerId).active.damage>0,'legal attack on following turn');
 console.log('AGENT10_IRON_RULE_NATIVE',JSON.stringify({seat,blockedOriginal:true,blockedAfterRetreat:true,expired:true}));
});
