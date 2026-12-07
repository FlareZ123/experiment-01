'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {requiredCount}=require('../simulation/twinleaf/2026-12/agent31-moon-paper.cjs');
const {allocation,routeWorth}=require('../simulation/twinleaf/2026-12/agent31-moon-pilot.cjs');
test('paper Full Moon Star counts Active, not only Bench; stock limited',()=>{assert.equal(requiredCount(1,3),1);assert.equal(requiredCount(4,3),3);assert.equal(requiredCount(4,0),0);assert.throws(()=>requiredCount(-1,3));});
test('allocation funds two near-ready hosts instead of wasting stock',()=>{const t=[{i:0,energy:1,cost:2,weight:1},{i:1,energy:2,cost:3,weight:1}];assert.deepEqual(allocation(t,2),[0,1]);});
test('allocation spends every legal card even beyond threshold',()=>{const a=allocation([{i:0,energy:2,cost:2,weight:1},{i:2,energy:2,cost:3,weight:1}],4);assert.equal(a.length,4);assert.ok(a.every(i=>i===0||i===2));assert.ok(a.includes(2));});
test('route avoids speculative one-energy payoff, no pivot or ready attacker',()=>{const b={opponentCount:3,fuel:2,compressor:false,underfunded:1,ready:false,activeMoon:false,canFund:true,canPivot:true,canFind:true,turn:2};assert.equal(routeWorth(b),true);for(const delta of [{opponentCount:1},{fuel:1},{canPivot:false},{canFind:false},{ready:true},{canFund:false},{turn:7}])assert.equal(routeWorth({...b,...delta}),false);assert.equal(routeWorth({...b,fuel:0,compressor:true}),true);});
