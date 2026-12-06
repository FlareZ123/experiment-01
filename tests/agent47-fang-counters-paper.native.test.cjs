'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const load=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installFangCountersPaperHook,registerClaydol}=require('../simulation/twinleaf/2026-12/agent47-fang-counters-paper-hook.cjs');
function fixture(attacker,target){
 const manager=initializeCards();let next=1000;
 const card=(n,set)=>{const entry=manager.getAllCards().find(c=>c.name===n&&(!set||c.set===set));assert.ok(entry,n+' '+set);const c=manager.getCardByName(entry.fullName);c.id=next++;return c;};
 const {Store}=load('game/store/store'),{Player}=load('game/store/state/player'),{State,GamePhase}=load('game/store/state/state');
 const {PokemonCardList}=load('game/store/state/pokemon-card-list'),{CardList}=load('game/store/state/card-list');
 const {AttackEffect,KnockOutEffect}=load('game/store/effects/game-effects');
 const p=new Player(),o=new Player();p.id=101;o.id=202;p.name='Fang';o.name='Opponent';
 for(const x of [p,o]){x.bench=Array.from({length:5},()=>new PokemonCardList());x.prizes=Array.from({length:6},()=>{const q=new CardList();q.cards.push(card('Psychic Energy','SVE'));return q;});}
 const a=card(...attacker),b=card(...target);p.active.cards.push(a);o.active.cards.push(b);p.active.hp=a.hp;o.active.hp=b.hp;
 const state=new State();state.players=[p,o];state.activePlayer=0;state.turn=5;state.phase=GamePhase.ATTACK;
 const store=new Store({onStateChange(){}});store.state=state;
 return {p,o,state,store,a,b,card,attack:i=>a.reduceEffect(store,state,new AttackEffect(p,o,a.attacks[i])),KnockOutEffect};
}
test('Super Fang ignores Darkness Weakness and leaves exactly 10 HP',()=>{
 const restore=installFangCountersPaperHook();
 try{const f=fixture(['Alolan Raticate','PGO'],['Shadow Rider Calyrex VMAX','CRE']);f.attack(1);assert.equal(f.o.active.damage,f.b.hp-10);}finally{restore();}
});
test('Super Fang bypasses damage reduction and uses already placed damage',()=>{
 const restore=installFangCountersPaperHook();
 try{const f=fixture(['Alolan Raticate','PGO'],['Hisuian Goodra VSTAR','LOR']);f.o.active.damage=50;f.o.active.damageReductionNextTurn=80;f.attack(1);assert.equal(f.o.active.damage,f.b.hp-10);}finally{restore();}
});
test('Mist Energy prevents Super Fang counters rather than treating them as attack damage',()=>{
 const restore=installFangCountersPaperHook();
 try{const f=fixture(['Alolan Raticate','PGO'],['Regidrago VSTAR','SIT']);const mist=f.card('Mist Energy','TEF');f.o.active.cards.push(mist);f.o.active.energies.cards.push(mist);f.attack(1);assert.equal(f.o.active.damage,0);}finally{restore();}
});
test('Super Fang does nothing when target already has 10 HP',()=>{
 const restore=installFangCountersPaperHook();
 try{const f=fixture(['Alolan Raticate','PGO'],['Regidrago VSTAR','SIT']);f.o.active.damage=f.b.hp-10;f.attack(1);assert.equal(f.o.active.damage,f.b.hp-10);}finally{restore();}
});
test('Claydol registration preserves exact printed cost, HP and ordinary conditional self-damage',()=>{
 registerClaydol();const f=fixture(['Claydol','OBF'],['Regidrago VSTAR','SIT']);
 const {CardType}=load('game/store/card/card-types');
 assert.equal(f.a.hp,120);assert.equal(f.a.setNumber,'95');assert.deepEqual(f.a.attacks[0].cost,[CardType.PSYCHIC]);
 f.attack(0);assert.equal(f.o.active.damage,f.b.hp-10);assert.equal(f.p.active.damage,120);
});
test('Claydol must not self-damage if target already has 10 HP or Mist blocks counter placement',()=>{
 registerClaydol();
 for(const kind of ['already','mist']){const f=fixture(['Claydol','OBF'],['Regidrago VSTAR','SIT']);
  if(kind==='already')f.o.active.damage=f.b.hp-10;else{const mist=f.card('Mist Energy','TEF');f.o.active.cards.push(mist);f.o.active.energies.cards.push(mist);}
  const before=f.o.active.damage;f.attack(0);assert.equal(f.o.active.damage,before);assert.equal(f.p.active.damage,0);
 }
});
test('Life Dew reduces the self-knockout prize of the Claydol recipient',()=>{
 registerClaydol();const f=fixture(['Claydol','OBF'],['Regidrago VSTAR','SIT']);
 // Native AttachPokemonToolEffect removes the Tool from slot.cards and stores it in slot.tools only.
 const dew=f.card('Life Dew','PLF');f.p.active.tools.push(dew);
 f.attack(0);assert.equal(f.p.active.damage,120);
 const ko=new f.KnockOutEffect(f.p,f.p.active);f.store.reduceEffect(f.state,ko);assert.equal(ko.prizeCount,0);
});
test('Super Fang hook restores upstream reducer',()=>{
 const {AlolanRaticate}=load('sets/09-sword-and-shield/set-pokemon-go/alolan-raticate');
 const prior=AlolanRaticate.prototype.reduceEffect,restore=installFangCountersPaperHook();
 assert.notEqual(AlolanRaticate.prototype.reduceEffect,prior);restore();assert.equal(AlolanRaticate.prototype.reduceEffect,prior);
});
