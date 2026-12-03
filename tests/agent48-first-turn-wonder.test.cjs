'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {openingWonderPlan}=require('../simulation/twinleaf/2026-11/agent48-first-turn-wonder.cjs');
const good={turn:1,heldLele:true,engines:2,freeSlots:1,heldDraw:false,heldArven:false,energyCount:0,entryLive:true};
test('thin first-turn hand with backup engine permits Wonder alternative',()=>assert.equal(openingWonderPlan(good),true));
test('does not interfere with later turn, held draw or energy, single engine, locked ability or full bench',()=>{
 for(const bad of [{turn:2},{heldLele:false},{engines:1},{freeSlots:0},{heldDraw:true},{heldArven:true},{energyCount:1},{entryLive:false}])assert.equal(openingWonderPlan({...good,...bad}),false,JSON.stringify(bad));
});
