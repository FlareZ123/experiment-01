'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {actorHandPool,safeDiscardPayment,piersBeforeRefill,tempoOpeningOrder}=require('../simulation/twinleaf/2026-12/agent47-fang-opening-tempo.cjs');
test('temporary own hand uses card identity, never names or duplicates',()=>{
 const a={name:'Piers'},b={name:'Piers'},c={name:'Ultra Ball'};
 assert(actorHandPool([a,b],[a,b,c]));
 assert(!actorHandPool([a,a],[a,b,c]));
 assert(!actorHandPool([{name:'Piers'}],[a,b,c]));
 assert(!actorHandPool([],[a,b,c]));
});
test('preserve protected discard resources except donk prevention',()=>{
 assert(safeDiscardPayment([20,0,-80],2));
 assert(!safeDiscardPayment([20,-70,-100],2));
 assert(safeDiscardPayment([20,-70,-100],2,true));
 assert(!safeDiscardPayment([20],2,true));
});
test('Piers with refill needs a real immediate axis',()=>{
 assert(!piersBeforeRefill({hasRefill:true,wanted:'Brute Bonnet',readyRat:true,missingFuel:false}));
 assert(piersBeforeRefill({hasRefill:true,wanted:'Brute Bonnet',hasCapsule:true}));
 assert(piersBeforeRefill({hasRefill:true,wanted:'Garbodor',garbCanEvolve:true,hasStadium:true}));
 assert(!piersBeforeRefill({hasRefill:true,wanted:'Garbodor',garbCanEvolve:true,hasStadium:false}));
 assert(piersBeforeRefill({hasRefill:true,readyRat:true,poisonReady:true,missingFuel:true}));
 assert(piersBeforeRefill({hasRefill:true,openingCapture:true}));
 assert(piersBeforeRefill({hasRefill:false}));
});
test('open with expendable free-retreat pivot when available',()=>{
 const hand=['Alolan Rattata','Budew','Cleffa'];
 assert.equal(tempoOpeningOrder(hand,true).find(n=>hand.includes(n)),'Budew');
 assert.equal(tempoOpeningOrder(hand.filter(n=>n!=='Budew'),false).find(n=>n==='Cleffa'||n==='Alolan Rattata'),'Cleffa');
});
