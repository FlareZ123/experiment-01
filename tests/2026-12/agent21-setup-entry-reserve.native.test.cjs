'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path');
const engine=n=>require(path.resolve(__dirname,'../../vendor/twinleaf/ptcg-server/output',n));
const {Player}=engine('game/store/state/player');
const {State,GamePhase}=engine('game/store/state/state');
const {ChooseCardsPrompt}=engine('game/store/prompts/choose-cards-prompt');
const {ResolvePromptAction}=engine('game/store/actions/resolve-prompt-action');
const {GameMessage}=engine('game/game-message');
const {SuperType,Stage}=engine('game/store/card/card-types');
const {TapuLeleGX}=engine('sets/08-sun-and-moon/set-guardians-rising/tapu-lele-gx');
const {RegidragoV}=engine('sets/09-sword-and-shield/set-silver-tempest/regidrago-v');
const {installSetupEntryReserve}=require('../../simulation/twinleaf/2026-12/agent21-setup-entry-reserve.cjs');

function setup(seat,baselineIndices,existing=false){
 const owner=new Player(),other=new Player();
 owner.id=seat===0?101:202;other.id=seat===0?202:101;
 const a=new RegidragoV(),b=new RegidragoV(),l=new TapuLeleGX();
 owner.hand.cards=[a,b,l];
 if(existing)owner.active.cards=[new RegidragoV()];
 const state=new State();state.players=seat===0?[owner,other]:[other,owner];state.phase=GamePhase.SETUP;
 const q=new ChooseCardsPrompt(owner,GameMessage.CHOOSE_STARTING_POKEMONS,owner.hand,{superType:SuperType.POKEMON,stage:Stage.BASIC},{min:existing?0:1,max:existing?5:6,allowCancel:false,blocked:[]});
 state.prompts=[q];
 const ai={decodeNextAction(){return new ResolvePromptAction(q.id,baselineIndices.map(i=>owner.hand.cards[i]));}};
 const audit=installSetupEntryReserve(ai,seat);
 return {owner,other,state,q,ai,audit,a,b,l};
}
for(const seat of [0,1]){
 test('native setup prompt: reserve Lele with two bodies, physical seat '+seat,()=>{
  const {owner,other,state,q,ai,audit,a,b,l}=setup(seat,[0,2,1]);
  other.hand.cards=[new TapuLeleGX()];
  assert.equal(q.validate([a,l,b],state),true);
  const x=ai.decodeNextAction(state);
  assert.ok(x instanceof ResolvePromptAction);
  assert.deepEqual(x.result,[a,b]);
  assert.equal(q.validate(x.result,state),true);
  assert.equal(audit.length,1);
  assert.deepEqual(owner.hand.cards,[a,b,l]);
  assert.deepEqual(owner.active.cards,[]);
  other.hand.cards=[new RegidragoV()];
  assert.deepEqual(ai.decodeNextAction(state).result,[a,b]);
 });
 test('native setup prompt: never remove only backup, physical seat '+seat,()=>{
  const {state,q,ai,audit,a,l}=setup(seat,[0,2]);
  const x=ai.decodeNextAction(state);assert.deepEqual(x.result,[a,l]);
  assert.equal(q.validate(x.result,state),true);assert.equal(audit.length,0);
 });
 test('native compensation prompt: reserve Lele, retain nontrigger backup, seat '+seat,()=>{
  const {state,q,ai,audit,b,l}=setup(seat,[2,1],true);
  const x=ai.decodeNextAction(state);assert.deepEqual(x.result,[b]);
  assert.equal(q.validate(x.result,state),true);assert.equal(audit.length,1);
 });
}
