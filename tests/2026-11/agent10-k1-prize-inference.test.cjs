'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {deriveK1PrizeInventory,CLOSED}=
  require('../../simulation/evaluation/2026-11/agent10-k1-prize-inference.cjs');
const FULL=Array.from({length:60},(_,i)=>'Card '+String(i).padStart(2,'0'));
FULL[10]='Psychic Energy PSY 1';
FULL[11]='Psychic Energy PSY 1'; // duplicate printing count
const PRIZES=FULL.slice(54);
const NONPRIZE=FULL.slice(0,54);
function request(options={}) {
  return {fixed60:FULL,ownVisibleOutsidePrize:NONPRIZE.slice(0,10),
    fullOwnDeckObservedDuringSearch:NONPRIZE.slice(10),
    currentDeckCount:44,currentPrizeCount:6,
    searchCertificate:{
      actorChoice:true,ownerSeat:'actor',sourceZone:'deck',
      completeOwnDeckInspection:true
    },...options};
}
test('K0 does not inspect identity without native owner certificate',()=>{
  const requestWithUntrusted={
    ...request(),searchCertificate:{actorChoice:true,sourceZone:'deck'}
  };
  assert.strictEqual(deriveK1PrizeInventory(requestWithUntrusted),CLOSED);
  assert.strictEqual(deriveK1PrizeInventory({
    searchCertificate:null,fixed60:null,ownVisibleOutsidePrize:null
  }),CLOSED);
});
test('K1 from 60 minus owner-visible 54 yields exact missing Prize multiset',()=>{
  const input=request();
  const out=deriveK1PrizeInventory(input);
  assert.equal(out.state,'K1');
  assert.deepEqual(out.prizePrintings,PRIZES);
  assert.equal(out.slotAssignmentsKnown,false);
  assert.equal(out.snapshotOnly,true);
  assert.ok(Object.isFrozen(out));
  assert.ok(Object.isFrozen(out.prizePrintings));
  assert.equal(out.counts.length,6);
});
test('same-printing duplicates cannot be invented when one remains in deck',()=>{
  const out=deriveK1PrizeInventory(request());
  assert.equal(out.state,'K1');
  assert.ok(!out.prizePrintings.includes('Psychic Energy PSY 1'));
});
test('filtered search subset and invalid deck count fail closed',()=>{
  assert.strictEqual(deriveK1PrizeInventory(request({
    fullOwnDeckObservedDuringSearch:NONPRIZE.slice(10,53)
  })),CLOSED);
  assert.strictEqual(deriveK1PrizeInventory(request({currentDeckCount:43})),CLOSED);
});
test('invalid or double-counted owner-visible card fails closed',()=>{
  const wrong=NONPRIZE.slice(0,10).concat(['Unknown Fake Card 9']);
  assert.strictEqual(deriveK1PrizeInventory(request({
    ownVisibleOutsidePrize:wrong,currentDeckCount:43,
    fullOwnDeckObservedDuringSearch:NONPRIZE.slice(10,53)
  })),CLOSED);
});
test('opponent-owned deck and manually asserted incomplete authorization fail closed',()=>{
  for(const searchCertificate of [
    {actorChoice:true,ownerSeat:'opponent',sourceZone:'deck',
      completeOwnDeckInspection:true},
    {actorChoice:true,ownerSeat:'actor',sourceZone:'deck',
      completeOwnDeckInspection:false},
    {actorChoice:true,ownerSeat:'actor',sourceZone:'hand',
      completeOwnDeckInspection:true}
  ]) assert.strictEqual(deriveK1PrizeInventory(
    request({searchCertificate})),CLOSED);
});
test('unknown Prize slot placement is never claimed even after K1',()=>{
  const out=deriveK1PrizeInventory(request());
  assert.deepEqual(Object.keys(out).sort(),
    ['counts','prizePrintings','slotAssignmentsKnown','snapshotOnly','state']);
  assert.equal(out.slotAssignmentsKnown,false);
});
