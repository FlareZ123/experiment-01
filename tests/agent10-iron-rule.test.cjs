'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {earlyPlan,pickSearch,exitCost,COB}=require('../simulation/twinleaf/2026-11/agent10-iron-rule.cjs');
const good={turn:2,usedGX:false,visibleDrago:true,host:true,continuation:true,availableFuel:true,pivot:true,cobalionRoute:true,action:'manual'};
test('one-turn bridge requires actual host, future line, energy, pivot, and access',()=>{
 assert.equal(earlyPlan(good),true);
 for(const k of ['visibleDrago','host','continuation','availableFuel','pivot','cobalionRoute'])assert.equal(earlyPlan({...good,[k]:false}),false,k);
 assert.equal(earlyPlan({...good,usedGX:true}),false);
 assert.equal(earlyPlan({...good,turn:1}),false);
 assert.equal(earlyPlan({...good,turn:4}),false);
 assert.equal(earlyPlan({...good,action:'other-attack'}),false);
});
test('existing search only selects a validated actual printing',()=>{
 const fake={fullName:COB,wrong:true},actual={fullName:COB},other={name:'Shadow Rider Calyrex V'};
 const q={cards:{cards:[fake,other,actual]}};
 assert.deepEqual(pickSearch(q,COB,a=>!a[0].wrong),[actual]);
 assert.equal(pickSearch(q,COB,()=>false),null);
});
test('exit is funded for actual attacker and active stadium',()=>{
 assert.equal(exitCost('Shadow Rider Calyrex VMAX CRE','Dimension Valley'),2);
 assert.equal(exitCost("Lillie's Clefairy ex JTG",''),2);
 assert.equal(exitCost("Lillie's Clefairy ex JTG",'Wondrous Labyrinth Prism Star'),3);
 assert.equal(exitCost(COB,''),Infinity);
});
