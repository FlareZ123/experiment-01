'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {refillPlan,gustMode}=require('../simulation/twinleaf/2026-11/agent48-native-thorns-pilot-v4.cjs');
const wall2={ownDeck:13,ownHand:13,ownPrizes:6,oppDeck:27,oppHand:9,oppPrizes:6};
test('archived wall2 turn 23: Lillie returns four cards net to deck',()=>{
 const p=refillPlan("Lillie's Determination",wall2);
 assert.equal(p.ownGain,4);assert.equal(p.after,17);assert.equal(p.useful,true);
});
test('wall2 turn 9: do not treat low-hand shuffle-draw as a refill',()=>{
 const p=refillPlan("Lillie's Determination",{...wall2,ownHand:6,ownDeck:34});
 assert.equal(p.ownGain,-3);assert.equal(p.useful,false);
});
test('deck-zero recovery must leave cards for next turn',()=>{
 assert.equal(refillPlan("Lillie's Determination",{...wall2,ownDeck:0,ownHand:13}).after,4);
 assert.equal(refillPlan("Lillie's Determination",{...wall2,ownDeck:0,ownHand:6}).useful,false);
});
test('N must account for the opponent hand reshuffle',()=>{
 const bad=refillPlan('N',{...wall2,ownHand:13,oppHand:17});
 assert.equal(bad.useful,false);
 const good=refillPlan('N',{...wall2,ownHand:13,oppHand:2});
 assert.equal(good.relativeGain,10);assert.equal(good.useful,true);
});
test('lone funded attacker can gust; unfunded mandatory switch cannot',()=>{
 assert.equal(gustMode(true,[]),'solo');
 assert.equal(gustMode(false,[]),null);
 assert.equal(gustMode(true,[false]),null);
 assert.equal(gustMode(false,[false,true]),'bench');
});
