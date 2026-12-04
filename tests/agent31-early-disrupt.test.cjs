'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {disruptionChoice,route}=require('../simulation/twinleaf/2026-11/agent31-early-disrupt.cjs');
const s={turn:2,dragon:true,fullyPowered:false,attachedDDE:true,activeV:true,shadowReady:true,lethal:false,backup:true,shuppet:true,frillish:true};
test('remove existing DDE or deny items, preserve active Shadow Mist with no existing DDE',()=>{
 a.equal(disruptionChoice(s),'Shuppet');a.equal(disruptionChoice({...s,attachedDDE:false}),null);
 a.equal(disruptionChoice({...s,shuppet:false}),'Frillish');
 for(const p of [{turn:1},{turn:5},{dragon:false},{fullyPowered:true},{lethal:true},{backup:false}])a.equal(disruptionChoice({...s,...p}),null);
});
test('route requires actual fuel, board and movement opportunity',()=>{
 const r={present:false,active:false,pivot:false,canFree:true,freeBench:true,held:true,searchHeld:false,canItem:true,manual:true,energyHeld:true,energy:0,toolHeld:false};a.equal(route(r),true);
 for(const p of [{canFree:false},{freeBench:false},{held:false},{manual:false},{energyHeld:false}])a.equal(route({...r,...p}),false);
 a.equal(route({...r,held:false,searchHeld:true}),true);
 a.equal(route({...r,held:false,searchHeld:true,canItem:false}),false);
});
