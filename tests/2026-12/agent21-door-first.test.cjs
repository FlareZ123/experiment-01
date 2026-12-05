'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {preferSameTargetDoor}=require('../../simulation/twinleaf/2026-11/agent48-prize-tempo-pilot.cjs');
const yes={enabled:true,bench:true,psychic:true,held:true,manualAvailable:true,deckCount:36,control:false};
test('same target on bench uses ability before consuming manual attachment',()=>assert.equal(preferSameTargetDoor(yes),true));
test('does not expand legacy path or target active, non-Psychic, or missing Energy',()=>{for(const k of ['enabled','bench','psychic','held','manualAvailable'])assert.equal(preferSameTargetDoor({...yes,[k]:false}),false,k)});
test('never draws into an empty deck; retain existing control buffer',()=>{for(const n of [0,1,2])assert.equal(preferSameTargetDoor({...yes,deckCount:n}),false);assert.equal(preferSameTargetDoor({...yes,deckCount:5,control:true}),false);assert.equal(preferSameTargetDoor({...yes,deckCount:6,control:true}),true)});
