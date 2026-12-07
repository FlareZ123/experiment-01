'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {solve}=require('../simulation/twinleaf/2026-12/agent31-moon-route-v2.cjs');
const base={turn:2,opponentCount:3,ready:false,manual:true,moonEnergy:0,moonInPlay:false,activeMoon:false,coreInPlay:true,freePivot:true,retreatUnused:true,canLatiasPivot:true,canStonePivot:true,latiasInPlay:false,freeSlots:3,items:true,entryLive:true,toolLive:true,support:true,seal:true,sealReady:false,sealHost:true,fuel:0,hand:{M:1,E:1,X:1},unlocated:{E:8,M:1,V:3,C:1,L:1,T:1,F:4,Q:3,X:1,S:2,A:1,Z:1}};
test('direct funded route does not spend search connectors',()=>assert.deepEqual(solve(base).steps,[]));
test('single Fog cannot pay both Moon and Energy requirements',()=>assert.equal(solve({...base,hand:{F:1,X:1},support:false,seal:false}),null));
test('Arven finds fuel and pivot while Fog finds Moon',()=>{const p=solve({...base,freePivot:false,hand:{A:1,F:1,E:1},seal:false});assert.ok(p);assert.ok(p.steps.some(s=>s.kind==='arven'&&s.want.includes('X')&&s.want.includes('S')));assert.ok(p.steps.some(s=>s.kind==='fog'&&s.want.includes('M')));});
test('Wonder Tag connector cannot invent bench room',()=>{const x={...base,freePivot:false,hand:{T:1,F:1,E:1},seal:false};assert.ok(solve(x));assert.equal(solve({...x,freeSlots:1}),null);});
test('disabled items, spent manual, late attack, and funded main attacker block route',()=>{for(const x of [{items:false},{manual:false},{turn:5},{ready:true}])assert.equal(solve({...base,...x}),null);});
test('requires a place for both Moon and new core',()=>assert.equal(solve({...base,coreInPlay:false,freeSlots:1,hand:{M:1,V:1,E:1,X:1},seal:false,support:false}),null));

const {limitedPlan}=require('../simulation/twinleaf/2026-12/agent31-moon-pilot-v2.cjs');
test('V3 permits a direct route and one Arven, rejects repeats and expensive chains',()=>{assert.ok(limitedPlan(base,false,0));assert.equal(limitedPlan(base,true,0),null);assert.equal(limitedPlan({...base,turn:4},false,0),null);const a={...base,freePivot:false,hand:{M:1,E:1,A:1},seal:false};assert.ok(limitedPlan(a,false,0));assert.equal(limitedPlan(a,false,1),null);assert.equal(limitedPlan({...a,hand:{T:1,M:1,E:1}},false,0),null);});
