'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
// The runner imports the pinned headless runner. Native CI compiles it
// before running these pure terminal-classifier regressions.
const {classifyTerminal,RANKS,SEEDS,ARMS}=require('../simulation/twinleaf/2026-11/agent48-crossed-native-panel.cjs');
const fixture=(w,p,q,turnChanged=false)=>({finished:true,winner:w,terminalTransition:{before:{turn:20},after:{turn:turnChanged?21:20,activePlayer:1-w,players:w===0?[p,q]:[q,p]}}});
const active={prizesRemaining:6,inPlayPokemon:1,deckRemaining:7};
test('seeds cross both physical seats, not one seed per seat',()=>{assert.equal(new Set(SEEDS).size,2);assert.equal(RANKS.length,3);assert.equal(ARMS.length,4);});
test('both terminal channels are preserved',()=>assert.equal(classifyTerminal(fixture(0,{...active,prizesRemaining:0},{...active,inPlayPokemon:0})),'prizes-and-board-out'));
test('classify deck-out only at actual turn transition',()=>{
 assert.equal(classifyTerminal(fixture(1,active,{...active,deckRemaining:0},true)),'deck-out');
 assert.equal(classifyTerminal(fixture(1,active,{...active,deckRemaining:0},false)),'unclassified');
});
test('do not make incomplete games wins',()=>assert.equal(classifyTerminal({finished:false,winner:0}),'unresolved'));
