'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {countsOf,canAccessCounterline,makeDeck,simulate}=require('../../results/aichi-2026/2026-11/agent10-counter-als-tutor-access.cjs');
const total=makeDeck({m:1,d:1}).counts;
function state({hand=[],prizes=[],draws=[]}={}) {
  return {hand:countsOf(hand),prizes:countsOf(prizes),draws:countsOf(draws),total};
}
test('Dialga in hand can be discarded while the same Treasure searches Mimikyu',()=>{
  assert.equal(canAccessCounterline(state({hand:['D','T']})),true);
});
test('Mimikyu in deck and Dialga in hand need one Treasure or Quick Ball',()=>{
  assert.equal(canAccessCounterline(state({hand:['D','T']})),true);
  assert.equal(canAccessCounterline(state({hand:['D','F']})),false);
});
test('both core cards in deck need Compressor plus a search item or two discard-search items',()=>{
  assert.equal(canAccessCounterline(state({hand:['C','F']})),true);
  assert.equal(canAccessCounterline(state({hand:['T','T']})),true);
  assert.equal(canAccessCounterline(state({hand:['T']})),false);
});
test('one core prized can be recovered by Heavy Ball and the other assembled',()=>{
  assert.equal(canAccessCounterline(state({hand:['H','D','T'],prizes:['M']})),true);
  assert.equal(canAccessCounterline(state({hand:['H','C','F'],prizes:['M']})),true);
  assert.equal(canAccessCounterline(state({hand:['H','F'],prizes:['M']})),false);
});
test('both singleton cores prized cannot be recovered by one Heavy Ball',()=>{
  assert.equal(canAccessCounterline(state({hand:['H','T'],prizes:['M','D']})),false);
});
test('Arven can fetch Heavy Ball or one missing Item but cannot fetch two',()=>{
  assert.equal(canAccessCounterline(state({hand:['A','D','T'],prizes:['M']})),true);
  assert.equal(canAccessCounterline(state({hand:['A','D'],prizes:['M']})),false);
  assert.equal(canAccessCounterline(state({hand:['H','A','D']})),true);
});
test('baseline and paired challengers are fixed 60-card, 14-Basic configurations',()=>{
  for(const [m,d] of [[1,1],[2,1],[1,2]]) {
    const {deck,counts}=makeDeck({m,d});
    assert.equal(deck.length,60);
    assert.equal(counts.M+counts.D+counts.B,14);
  }
});
test('Monte Carlo screen is deterministic for a fixed seed',()=>{
  const a=simulate({m:2,d:1,n:5000,seed:77,naturalDraws:2});
  const b=simulate({m:2,d:1,n:5000,seed:77,naturalDraws:2});
  assert.equal(a.validOpeners,b.validOpeners);
  assert.equal(a.accessible,b.accessible);
  assert.equal(a.p,b.p);
});
