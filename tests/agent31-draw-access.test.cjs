'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {drawAccessPlan,chooseDrawCard,treasureCost,engineArvenPreference}=require('../simulation/twinleaf/2026-11/agent31-draw-access.cjs');
const state={turn:2,handCount:4,boardEngines:1,boardMax:0,ownPrizes:6,canSupport:true,freeSlots:3,entryLive:true,heldLele:false,knownLele:0,copies:1,heldFog:true,heldVmax:false,heldV:false,heldDraw:false,liveRaihan:false,heldArven:false,energyCount:1,boardCount:1};
test('live Fog to missing Lele',()=>assert.equal(drawAccessPlan(state),'fog'));
test('second copy enables route when first is active',()=>assert.equal(drawAccessPlan({...state,knownLele:1,copies:2}),'fog'));
test('held Lele can activate under Item lock',()=>assert.equal(drawAccessPlan({...state,heldLele:true,heldFog:false}),'bench'));
for(const [name,patch] of Object.entries({first:{turn:1},late:{turn:8},large:{handCount:6},stable:{boardEngines:2},max:{boardMax:2},prizeClose:{ownPrizes:2},supportSpent:{canSupport:false},full:{freeSlots:0},lock:{entryLive:false},alreadyUsed:{knownLele:1},noFog:{heldFog:false},needV:{boardEngines:0,heldVmax:true},lastSlot:{heldV:true,freeSlots:1},heldDraw:{heldDraw:true},raihan:{liveRaihan:true},arven:{heldArven:true}}))test(name,()=>assert.equal(drawAccessPlan({...state,...patch}),null));
test('draw search respects actual legal card selections',()=>{const l={name:"Lillie's Determination"},i={name:'Iono'};assert.deepEqual(chooseDrawCard([l,i],xs=>xs.length===1&&xs[0]===i),[i]);assert.deepEqual(chooseDrawCard([l],xs=>xs.length===0),[]);});

test('Treasure rescue at seven cards only without established engine and with safe cost',()=>{
 const s={...state,heldFog:false,handCount:7,boardEngines:0,treasureAccess:true,heldTreasure:true,treasureDiscard:'Battle Compressor'};
 assert.equal(drawAccessPlan(s),'treasure');
 assert.equal(drawAccessPlan({...s,boardEngines:1}),null);
 assert.equal(drawAccessPlan({...s,treasureDiscard:null}),null);
 assert.equal(drawAccessPlan({...s,treasureAccess:false}),null);
 assert.equal(drawAccessPlan({...s,heldVmax:true}),null);
});
test('Treasure does not consume singular essential resources or direct Copycat payload access',()=>{
 const names=['Psychic Energy','Prime Catcher','Mysterious Treasure','Battle Compressor','Float Stone','Stealthy Hood','Night Stretcher'];
 const hand=names.map(name=>({name}));
 assert.equal(treasureCost(hand,2,false),'Battle Compressor');
 assert.equal(treasureCost(hand,2,true),null);
 assert.equal(treasureCost(hand,5,false),null);
 assert.equal(treasureCost([...hand,{name:'Stealthy Hood'}],2,false),'Stealthy Hood');
});

test('direct held Lele opening rescue expands only the zero-engine cap',()=>{
 const s={...state,heldLele:true,heldVmax:true,boardEngines:0,handCount:6,heldLeleRescue:true};
 assert.equal(drawAccessPlan(s),'bench');
 assert.equal(drawAccessPlan({...s,handCount:8}),'bench');
 for(const patch of [{handCount:9},{heldLeleRescue:false},{heldLele:false},{boardEngines:1},{turn:5},{heldDraw:true},{canSupport:false},{entryLive:false},{freeSlots:0},{heldV:true,freeSlots:1}])assert.equal(drawAccessPlan({...s,...patch}),null);
});

test('deterministic early host search requires held evolution and fuel',()=>{const s={turn:2,boardEngines:0,heldVmax:true,heldV:false,energyCount:2,itemsLive:true};assert.equal(engineArvenPreference(s),true);for(const patch of [{turn:1},{turn:5},{boardEngines:1},{heldVmax:false},{heldV:true},{energyCount:0},{itemsLive:false}])assert.equal(engineArvenPreference({...s,...patch}),false);});
