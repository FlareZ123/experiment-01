'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {Store}=native('game/store/store'),{Player}=native('game/store/state/player'),{PokemonCardList}=native('game/store/state/pokemon-card-list'),{CardList}=native('game/store/state/card-list');
const {GamePhase}=native('game/store/state/state'),{Format,CardType}=native('game/store/card/card-types');
const {AttackAction}=native('game/store/actions/game-actions'),{ResolvePromptAction}=native('game/store/actions/resolve-prompt-action'),{PlayerType,SlotType}=native('game/store/actions/play-card-action');
const {CheckAttackCostEffect}=native('game/store/effects/check-effects');
function fixture(seat,active,opp='Regidrago V SIT'){
 const manager=initializeCards();let serial=93000;
 const card=n=>{const c=manager.getCardByName(n);assert.ok(c,n);c.id=serial++;return c;};
 const store=new Store({onStateChange(){}}),p=new Player(),o=new Player();p.id=101;o.id=202;
 const state=store.state;state.players=seat===0?[p,o]:[o,p];state.activePlayer=seat;state.turn=4;state.phase=GamePhase.PLAYER_TURN;state.gameSettings.format=Format.EXPANDED;
 for(const x of [p,o]){
  for(let i=0;i<5;i++)x.bench.push(new PokemonCardList());
  for(let i=0;i<5;i++)x.deck.cards.push(card('Psychic Energy SVE'));
  for(let i=0;i<6;i++){const prize=new CardList();prize.cards.push(card('Psychic Energy SVE'));x.prizes.push(prize);}
 }
 p.active.cards.push(card(active));o.active.cards.push(card(opp));
 const attach=(slot,n)=>{const e=card(n);slot.cards.push(e);slot.energies.cards.push(e);return e;};
 return {store,state,p,o,card,attach};
}
test('Goomy taxes an opposing attack by exactly one Colorless only while Active',()=>{
 for(const seat of [0,1]){
  const x=fixture(seat,'Goomy FLI 91','Regidrago VSTAR SIT'),a=x.o.active.getPokemonCard().attacks.find(a=>a.name==='Apex Dragon');assert.ok(a);
  const c=new CheckAttackCostEffect(x.o,a);x.store.reduceEffect(x.state,c);
  assert.deepEqual(c.cost,[...a.cost,CardType.COLORLESS]);
  const own=x.p.active.getPokemonCard().attacks[0],self=new CheckAttackCostEffect(x.p,own);x.store.reduceEffect(x.state,self);assert.deepEqual(self.cost,own.cost);
  x.p.bench[0].cards.push(x.p.active.cards.pop());x.p.active.cards.push(x.card('Mimikyu PAL'));
  const b=new CheckAttackCostEffect(x.o,a);x.store.reduceEffect(x.state,b);assert.deepEqual(b.cost,a.cost);
 }
});
function resolveAttack(x,attack,choose){
 x.store.dispatch(new AttackAction(x.p.id,attack));
 let q,n=0;
 while((q=x.state.prompts.find(p=>p.result===undefined))){
  assert.ok(++n<20,'prompt loop');const value=choose(q);
  assert.equal(q.validate(value,x.state),true,'invalid '+q.constructor.name);
  x.store.dispatch(new ResolvePromptAction(q.id,value));
 }
}
test('Shuppet Bleh removes a Special Energy from the bench without targeting the Active',()=>{
 for(const seat of [0,1]){
  const x=fixture(seat,'Shuppet ROS');x.attach(x.p.active,'Psychic Energy SVE');x.attach(x.o.active,'Grass Energy SVE');
  const target=x.o.bench[0];target.cards.push(x.card('Regidrago V SIT'));const dde=x.attach(target,'Double Dragon Energy ROS');
  resolveAttack(x,'Bleh',q=>{
   if(q.constructor.name==='ChoosePokemonPrompt')return [target];
   if(q.constructor.name==='ChooseCardsPrompt')return [dde];
   if(q.constructor.name==='ShuffleDeckPrompt'){const player=x.state.players.find(p=>p.id===q.playerId);return player.deck.cards.map((c,i)=>i);}
   if(q.constructor.name==='WaitPrompt')return null;
   throw Error('unexpected '+q.constructor.name);
  });
  assert.equal(target.energies.cards.includes(dde),false);assert.equal(x.o.discard.cards.includes(dde),true);assert.equal(x.o.active.energies.cards.length,1);
 }
});
test('Spiritomb Ghostly Cries places counters and returns all discarded Pokemon, not Trainers',()=>{
 for(const seat of [0,1]){
  const x=fixture(seat,'Spiritomb CRE');x.attach(x.p.active,'Psychic Energy SVE');
  const a=x.card('Regidrago V SIT'),b=x.card('Regidrago VSTAR SIT'),trainer=x.card('Team Flare Grunt XY');
  x.o.discard.cards.push(a,b,trainer);
  resolveAttack(x,'Ghostly Cries',q=>{
   if(q.constructor.name==='PutDamagePrompt')return [{target:{player:PlayerType.TOP_PLAYER,slot:SlotType.ACTIVE,index:0},damage:20}];
   if(q.constructor.name==='ShuffleDeckPrompt'){const player=x.state.players.find(p=>p.id===q.playerId);return player.deck.cards.map((c,i)=>i);}
   if(q.constructor.name==='WaitPrompt')return null;
   throw Error('unexpected '+q.constructor.name);
  });
  assert.equal(x.o.active.damage,20);assert.equal(x.o.discard.cards.includes(trainer),true);
  assert.equal(x.o.discard.cards.includes(a),false);assert.equal(x.o.discard.cards.includes(b),false);assert.equal(x.o.deck.cards.includes(a),true);assert.equal(x.o.deck.cards.includes(b),true);
 }
});
