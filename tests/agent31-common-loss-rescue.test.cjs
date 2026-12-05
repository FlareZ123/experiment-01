'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {benchCore,evolveCore,preferPressure}=require('../simulation/twinleaf/2026-11/agent31-common-loss-rescue.cjs');
test('establish held core before end or optional final bench slot, not ordinary connector',()=>{
 const x={turn:3,heldV:true,coreCount:0,freeSlots:2,action:'PassTurnAction',optionalBasic:false};
 assert.equal(benchCore(x),true);
 for(const y of [{coreCount:1},{heldV:false},{turn:5},{freeSlots:0},{action:'PlayCardAction'}])assert.equal(benchCore({...x,...y}),false);
 assert.equal(benchCore({...x,freeSlots:1,action:'PlayCardAction',optionalBasic:true}),true);
 assert.equal(benchCore({...x,action:'PlayCardAction',optionalBasic:true}),false);
});
test('held mature bench evolution only before terminal action',()=>{
 const x={turn:4,heldMax:true,hasMax:false,eligible:true,action:'AttackAction'};
 assert.equal(evolveCore(x),true);
 for(const y of [{turn:7},{heldMax:false},{hasMax:true},{eligible:false},{action:'PlayCardAction'}])assert.equal(evolveCore({...x,...y}),false);
});
test('mist conversion needs visible basic evidence and nontrivial safe pressure',()=>{
 const x={visibleBasic:2,visibleSpecial:false,visibleDrago:false,remaining:100,prevented:false,freePivot:true,damage:100};
 assert.equal(preferPressure(x),true);
 for(const y of [{visibleBasic:1},{visibleSpecial:true},{visibleDrago:true},{remaining:30},{prevented:true},{freePivot:false},{damage:59}])assert.equal(preferPressure({...x,...y}),false);
});
