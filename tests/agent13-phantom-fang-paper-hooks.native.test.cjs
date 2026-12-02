'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const load=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installPhantomFangPaperHooks}=require('../simulation/twinleaf/2026-12/agent13-phantom-fang-paper-hooks.cjs');
function fixture(){
  const m=initializeCards();let nextId=1000;const card=n=>{const c=m.getCardByName(n);assert.ok(c,n);c.id=nextId++;return c;};
  const {Store}=load('game/store/store'),{Player}=load('game/store/state/player'),{State,GamePhase}=load('game/store/state/state');
  const {PowerEffect,KnockOutEffect}=load('game/store/effects/game-effects');
  const {ResolvePromptAction}=load('game/store/actions/resolve-prompt-action');
  const p=new Player(),o=new Player();p.id=101;o.id=202;p.name='Phantom';o.name='Opponent';
  const {PokemonCardList}=load('game/store/state/pokemon-card-list');
  p.bench=Array.from({length:5},()=>new PokemonCardList());o.bench=Array.from({length:5},()=>new PokemonCardList());
  const {CardList}=load('game/store/state/card-list');
  // Empty prizes force native sudden death and collect every card off board.
  for(const player of [p,o]){player.prizes=Array.from({length:6},()=>{const q=new CardList();q.cards.push(card('Psychic Energy SVE'));return q;});}
  const state=new State();state.players=[p,o];state.activePlayer=0;state.turn=5;state.phase=GamePhase.PLAYER_TURN;
  const store=new Store({onStateChange(){}});store.state=state;
  p.active.cards.push(card('Alolan Rattata SUM'));o.active.cards.push(card('Regidrago V SIT'));p.active.hp=p.active.getPokemonCard().hp;o.active.hp=o.active.getPokemonCard().hp;
  return {p,o,state,store,card,PowerEffect,KnockOutEffect,ResolvePromptAction,
    use:c=>store.reduceEffect(state,new PowerEffect(p,c.powers[0],c)),
    resolve:choices=>{const q=state.prompts.find(p=>p.result===undefined);assert.ok(q);assert.ok(q.validate(choices,state));store.dispatch(new ResolvePromptAction(q.id,choices));}};
}
test('Phantom Transformation selects a non-Zoroark Stage 1 and discards whole former stack',()=>{
 const restore=installPhantomFangPaperHooks();
 try{
  const f=fixture(),{p,card,state}=f;
  const z=card('Zoroark EVS'),b=card('Zorua EVS'),e=card('Psychic Energy SVE'),tool=card('Float Stone BKT'),rat=card('Alolan Raticate PGO');
  const {Zoroark}=load('sets/09-sword-and-shield/set-evolving-skies/zoroark');
  const otherZ=new Zoroark();otherZ.id=9999;
  const slot=p.bench[0];slot.cards.push(b,z,e,tool);slot.energies.cards.push(e);slot.tools.push(tool);slot.damage=70;slot.hp=120;
  p.discard.cards.push(otherZ,rat);
  f.use(z);const q=state.prompts.find(p=>p.result===undefined);
  assert.ok(q);assert.equal(q.validate([otherZ],state),false);assert.equal(q.validate([rat],state),true);
  f.resolve([rat]);
  assert.deepEqual(slot.getPokemons(),[rat]);
  assert.equal(slot.damage,0);assert.equal(slot.energies.cards.length,0);assert.equal(slot.tools.length,0);
  for(const c of [b,z,e,tool,otherZ])assert.ok(p.discard.cards.includes(c),c.name);
  assert.ok(!p.discard.cards.includes(rat));assert.equal(slot.isEvolved(),false);
 }finally{restore();}
});
test('Vessel of Life removes a transformed Shedinja from Bench and denies a prize on its new owner',()=>{
 const restore=installPhantomFangPaperHooks();
 try{
  const f=fixture(),{p,card,store,state,KnockOutEffect}=f;
  const shed=card('Shedinja LOT'),slot=p.bench[0];
  slot.cards.push(shed);slot.damage=20;slot.hp=shed.hp;
  f.use(shed);f.resolve([p.active]);
  assert.equal(slot.cards.length,0);assert.equal(slot.damage,0);
  assert.equal(p.active.tools.includes(shed),true);assert.equal(p.active.cards.includes(shed),false);
  assert.equal(p.active.getPokemonCard().name,'Alolan Rattata');
  const activeKO=new KnockOutEffect(p,p.active);
  store.reduceEffect(state,activeKO);assert.equal(activeKO.prizeCount,0);
  // A KO effect for another slot must not be modified.
  p.bench[1].cards.push(card('Trubbish RCL'));p.bench[1].hp=p.bench[1].getPokemonCard().hp;
  const otherKO=new KnockOutEffect(p,p.bench[1]);store.reduceEffect(state,otherKO);assert.equal(otherKO.prizeCount,1);
 }finally{restore();}
});
test('hooks restore original native prototypes',()=>{
 const {Zoroark}=load('sets/09-sword-and-shield/set-evolving-skies/zoroark');
 const {Shedinja}=load('sets/08-sun-and-moon/set-lost-thunder/shedinja');
 const z=Zoroark.prototype.reduceEffect,s=Shedinja.prototype.reduceEffect;
 const restore=installPhantomFangPaperHooks();
 assert.notEqual(z,Zoroark.prototype.reduceEffect);assert.notEqual(s,Shedinja.prototype.reduceEffect);
 restore();assert.equal(z,Zoroark.prototype.reduceEffect);assert.equal(s,Shedinja.prototype.reduceEffect);
});
