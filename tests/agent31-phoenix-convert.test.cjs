'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {planConversion}=require('../simulation/twinleaf/2026-12/agent31-phoenix-convert.cjs');
test('only paid bank and near-term attacker, not speculative swap',()=>{
 const x={turn:3,paid:2,damage:0,dragon:true,heldVMAX:true,oldEnough:true,manual:true,heldEnergy:true,valley:0,tax:0,otherReady:false,blocked:false};
 assert.deepEqual(planConversion(x),["Lillie's Clefairy ex","Shadow Rider Calyrex V"]);
 assert.deepEqual(planConversion({...x,dragon:false,manual:false}),[]);
 assert.deepEqual(planConversion({...x,dragon:false,valley:1,manual:false}),["Shadow Rider Calyrex V"]);
 assert.deepEqual(planConversion({...x,otherReady:true}),[]);
 assert.deepEqual(planConversion({...x,paid:1}),[]);
 assert.deepEqual(planConversion({...x,damage:200,heldVMAX:false}),[]);
});
