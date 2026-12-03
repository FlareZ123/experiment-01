'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {drawAccessPlan,chooseDrawCard}=require('../simulation/twinleaf/2026-11/agent31-draw-access.cjs');
const state={turn:2,handCount:4,boardEngines:1,boardMax:0,ownPrizes:6,canSupport:true,freeSlots:3,entryLive:true,heldLele:false,knownLele:0,copies:1,heldFog:true,heldVmax:false,heldV:false,heldDraw:false,liveRaihan:false,heldArven:false,energyCount:1,boardCount:1};
test('live Fog to missing Lele',()=>assert.equal(drawAccessPlan(state),'fog'));
test('second copy enables route when first is active',()=>assert.equal(drawAccessPlan({...state,knownLele:1,copies:2}),'fog'));
test('held Lele can activate under Item lock',()=>assert.equal(drawAccessPlan({...state,heldLele:true,heldFog:false}),'bench'));
for(const [name,patch] of Object.entries({first:{turn:1},late:{turn:8},large:{handCount:6},stable:{boardEngines:2},max:{boardMax:2},prizeClose:{ownPrizes:2},supportSpent:{canSupport:false},full:{freeSlots:0},lock:{entryLive:false},alreadyUsed:{knownLele:1},noFog:{heldFog:false},needV:{boardEngines:0,heldVmax:true},lastSlot:{heldV:true,freeSlots:1},heldDraw:{heldDraw:true},raihan:{liveRaihan:true},arven:{heldArven:true}}))test(name,()=>assert.equal(drawAccessPlan({...state,...patch}),null));
test('draw search respects actual legal card selections',()=>{const l={name:"Lillie's Determination"},i={name:'Iono'};assert.deepEqual(chooseDrawCard([l,i],xs=>xs.length===1&&xs[0]===i),[i]);assert.deepEqual(chooseDrawCard([l],xs=>xs.length===0),[]);});
