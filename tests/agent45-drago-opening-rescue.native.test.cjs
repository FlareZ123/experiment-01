'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {initializeCards}=require('../simulation/twinleaf/headless.cjs');
const {installDragoOpeningRescue}=require('../simulation/twinleaf/2026-11/agent45-drago-opening-rescue.cjs');
const native=n=>require(path.resolve(__dirname,'../vendor/twinleaf/ptcg-server/output',n));
const {State,GamePhase}=native('game/store/state/state');
const {Player}=native('game/store/state/player');
const {PokemonCardList}=native('game/store/state/pokemon-card-list');
const {AttackAction}=native('game/store/actions/game-actions');
const {PlayCardAction,SlotType}=native('game/store/actions/play-card-action');
test('real native AttackAction.name opens a rescue branch for lone Budew',()=>{
 const manager=initializeCards();
 const get=n=>{const c=manager.getCardByName(n);assert.ok(c,n);return c;};
 for(const seat of [0,1]){
  const state=new State();state.players=[new Player(),new Player()];
  state.players[0].id=101;state.players[1].id=202;
  for(const player of state.players)player.bench=Array.from({length:5},()=>new PokemonCardList());
  const p=state.players[seat],o=state.players[1-seat];
  state.turn=2;state.phase=GamePhase.PLAYER_TURN;state.activePlayer=seat;
  p.active.cards.push(get('Budew ASC'));o.active.cards.push(get('Shadow Rider Calyrex V CRE'));
  p.hand.cards.push(get('Squawkabilly ex PAL'),get('Regidrago VSTAR SIT'),get('Grass Energy SVE'));
  for(let i=0;i<8;i++)p.deck.cards.push(get('Grass Energy SVE'));
  const original=new AttackAction(p.id,'Itchy Pollen');
  assert.equal(original.name,'Itchy Pollen');
  const ai={decodeNextAction:()=>original,isValidAction:()=>true};
  const audit=[];installDragoOpeningRescue(ai,seat,audit,{version:'v5'});
  const selected=ai.decodeNextAction(state);
  assert.ok(selected instanceof PlayCardAction);
  assert.equal(selected.target.slot,SlotType.BENCH);
  assert.equal(p.hand.cards[selected.handIndex].name,'Squawkabilly ex');
  assert.equal(audit[0].why,'drago-v5-draw-bench');
 }
});
