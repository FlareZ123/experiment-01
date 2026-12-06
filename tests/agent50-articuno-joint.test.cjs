'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {planRoute}=require('../simulation/twinleaf/2026-11/agent50-articuno-joint.cjs');
const plan=(hand,stock,extra={})=>planRoute({hand,stock,slots:5,fairy:false,pivot:false,canLatias:true,canFloat:true,manual:true,valley:false,canValley:true,items:true,support:false,sealHost:0,usedSeal:true,gust:false,...extra});
test('joint role assignment pays each connector once',()=>{
 const raw=plan({A:1,C:1,L:1,E:2,D:1},{});
 assert.equal(raw.route,'latias');assert.equal(raw.energy,2);
 const x=plan({A:1,L:1,F:1,P:1,D:1},{C:1,E:4});
 assert.ok(x.steps.some(s=>s.kind==='fog'&&s.targets[0]==='C'));
 assert.ok(x.steps.some(s=>s.kind==='letter'));
 assert.equal(plan({F:1,E:2,D:1,R:1},{A:1,C:1}),null);
 assert.equal(plan({A:1,C:1,L:1,E:2,D:1},{},{slots:2}),null);
 assert.equal(plan({A:1,L:1,T:1,E:2,D:1},{C:1}),null);
 assert.equal(plan({A:1,L:1,T:1,E:2,D:1},{C:1},{spare:1}).steps[0].kind,'treasure');
});
test('Arven joint categories and lock scopes',()=>{
 const x=plan({A:1,C:1,U:1,D:1},{P:1,E:4,R:1},{support:true,canLatias:false});
 assert.equal(x.steps[0].kind,'arven');assert.deepEqual(new Set(x.steps[0].targets),new Set(['P','R']));
 const toolOnly=plan({A:1,C:1,E:2,D:1,U:1},{R:1},{items:false,support:true,canLatias:false});
 assert.equal(toolOnly.steps[0].kind,'arven');assert.deepEqual(toolOnly.steps[0].targets,['R']);
 assert.equal(plan({A:1,C:1,E:2,D:1,R:1},{},{canLatias:false,toolPlay:false}),null);
 assert.equal(plan({A:1,C:1,E:2,D:1,G:1},{},{gust:true,items:false}),null);
 assert.equal(plan({A:1,C:1,E:2,D:1,G:1},{},{gust:true,canLatias:false,canFloat:false}).route,'prime');
 assert.equal(plan({A:1,C:1,W:1,D:1},{U:1,P:1,E:4,R:1},{support:true,canLatias:false,canLele:false}),null);
});
test('Seal host and active Float slot are not interchangeable',()=>{
 const base={A:1,C:1,E:2,R:1,S:1};
 assert.equal(plan(base,{D:1},{sealHost:-2,usedSeal:false,canLatias:false}),null);
 const bench=plan(base,{D:1},{sealHost:1,usedSeal:false,canLatias:false});
 assert.deepEqual(bench.steps.map(s=>s.kind),['attach-seal','seal']);
 const active=plan({A:1,C:1,E:2,S:1,G:1},{D:1},{slots:2,manual:false,gust:true,sealHost:-2,usedSeal:false});
 assert.deepEqual(active.steps.map(s=>s.kind),['attach-active-seal','seal']);
 assert.equal(plan(base,{D:1},{sealHost:1,usedSeal:false,canLatias:false,toolPlay:false}),null);
 assert.equal(plan(base,{D:1},{sealHost:2,usedSeal:false,canLatias:false,tools:false}),null);
 const already=plan({A:1,C:1,E:2,L:1},{D:1},{sealHost:2,usedSeal:false,toolPlay:false});
 assert.equal(already.steps[0].kind,'seal');
});
test('manual attachment exhaustion still permits the Valley route',()=>{
 assert.equal(plan({A:1,C:1,L:1,E:3},{},{manual:false}),null);
 const x=plan({A:1,C:1,L:1,E:3},{D:1},{manual:false,sealHost:2,usedSeal:false});
 assert.equal(x.steps[0].kind,'seal');assert.equal(x.energy,2);
 assert.equal(plan({A:1,C:1,L:1,E:3},{},{needValley:true}),null);
});
