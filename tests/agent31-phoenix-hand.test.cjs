'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {handRoute}=require('../simulation/twinleaf/2026-12/agent31-phoenix-hand-pilot.cjs');
test('held Ho-Oh is a Treasure cost only with paid revival route and engine host',()=>{
 const x={turn:1,heldHoOh:true,heldTreasure:true,heldCompressor:true,fuel:0,core:true,free:1,locked:false};
 assert.equal(!!handRoute(x),true);assert.equal(!!handRoute({...x,heldCompressor:false,fuel:2}),true);
 for(const d of [{turn:2},{heldHoOh:false},{heldTreasure:false},{heldCompressor:false},{core:false},{free:0},{locked:true}])assert.equal(!!handRoute({...x,...d}),false);
});
