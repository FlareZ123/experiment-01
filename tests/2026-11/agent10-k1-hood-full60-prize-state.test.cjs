'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {deriveK1PrizeInventory,CLOSED}=
  require('../../simulation/evaluation/2026-11/agent10-k1-prize-inference.cjs');

const list=fs.readFileSync(path.resolve(__dirname,
  '../../results/decks/hood-shield-shadow-rider-v1-expanded-legal-60.md'),
  'utf8');
const fixed60=[];
for(const line of list.split(/\r?\n/)){
  const match=line.match(/^\s*-\s*(\d+)\s+(.+?)\s*$/);
  if(!match)continue;
  const count=Number(match[1]);
  for(let i=0;i<count;i++)fixed60.push(match[2]);
}
assert.equal(fixed60.length,60,
  'actual source fixed-60 parsing must include exactly 60 card printings');

const prizePrintings=[
  'Mimikyu GRI 58','Dialga-GX UPR 100','Hisuian Heavy Ball ASR 146',
  'Shadow Rider Calyrex VMAX CRE 75','Psychic Energy MEE 13',
  'Float Stone BKT 137'
];
function takeOne(deck,printing){
  const index=deck.indexOf(printing);
  assert.notEqual(index,-1,'source deck missing '+printing);
  deck.splice(index,1);
}
const remaining=fixed60.slice();
for(const name of prizePrintings)takeOne(remaining,name);
assert.equal(remaining.length,54);
// Accepted opening must contain a Basic (Shadow Rider V).
const starterIndex=remaining.indexOf('Shadow Rider Calyrex V CRE 74');
assert.notEqual(starterIndex,-1);
const [starter]=remaining.splice(starterIndex,1);
remaining.unshift(starter);
const visible=remaining.slice(0,10); // first seven + three other owner-visible slots
const inspectedDeck=remaining.slice(10);

test('actual unchanged Hood 60 K0 hides face-down exact counterline prizes',()=>{
  assert.strictEqual(deriveK1PrizeInventory({
    fixed60,ownVisibleOutsidePrize:visible,
    fullOwnDeckObservedDuringSearch:inspectedDeck,currentDeckCount:44,
    currentPrizeCount:6,searchCertificate:null
  }),CLOSED);
});
test('same physical 60 K1 after genuine full-own-deck search infers all six',()=>{
  const got=deriveK1PrizeInventory({
    fixed60,ownVisibleOutsidePrize:visible,
    fullOwnDeckObservedDuringSearch:inspectedDeck,currentDeckCount:44,
    currentPrizeCount:6,searchCertificate:{
      actorChoice:true,ownerSeat:'actor',
      sourceZone:'deck',completeOwnDeckInspection:true
    }
  });
  assert.equal(got.state,'K1');
  assert.deepEqual(got.prizePrintings,prizePrintings.slice().sort());
  assert.equal(got.slotAssignmentsKnown,false);
  assert.equal(got.prizePrintings.filter(p=>
    ['Mimikyu GRI 58','Dialga-GX UPR 100'].includes(p)).length,2);
});
test('actual fixed-60 typed-only/filtered deck search must not claim K1',()=>{
  assert.strictEqual(deriveK1PrizeInventory({
    fixed60,ownVisibleOutsidePrize:visible,
    fullOwnDeckObservedDuringSearch:inspectedDeck.filter(x=>
      x.startsWith('Psychic Energy')||x.startsWith('Shadow Rider')),
    currentDeckCount:44,currentPrizeCount:6,searchCertificate:{
      actorChoice:true,ownerSeat:'actor',
      sourceZone:'deck',completeOwnDeckInspection:true
    }
  }),CLOSED);
});
