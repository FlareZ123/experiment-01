'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {cost,projection,chargeCount,immediate,pickTarget}=require('../simulation/twinleaf/2026-11/agent50-articuno-bridge.cjs');
test('Psylaser active weakness is not Bench weakness',()=>{
 assert.deepEqual(projection({active:true,dragon:true,fairy:true,remaining:220}),{damage:240,lethal:true});
 assert.deepEqual(projection({active:true,dragon:true,fairy:true,remaining:280}),{damage:240,lethal:false});
 assert.deepEqual(projection({active:false,dragon:true,fairy:true,remaining:220}),{damage:120,lethal:false});
 assert.deepEqual(projection({active:true,dragon:true,fairy:false,remaining:220}),{damage:120,lethal:false});
 assert.equal(projection({active:true,dragon:true,fairy:true,remaining:220,reduction:30}).lethal,false);
 assert.equal(projection({active:false,remaining:60,prevented:true}),null);
 assert.equal(projection({active:false,remaining:60,otherModifier:true}),null);
});
test('physical hand Energy and attack costs cannot be double-counted',()=>{
 assert.equal(cost('Dimension Valley'),2);assert.equal(cost(''),3);assert.equal(cost('Wondrous Labyrinth Prism Star'),4);
 assert.equal(chargeCount({held:2,manual:true,attackRoute:false,attackCost:3}),1);
 assert.equal(chargeCount({held:3,manual:true,attackRoute:true,attackCost:3}),2);
 assert.equal(chargeCount({held:2,manual:true,attackRoute:true,attackCost:2}),2);
 assert.equal(chargeCount({held:0,manual:true,attackRoute:true,attackCost:2}),0);
 const x={held:2,manual:true,stadium:'Dimension Valley',pivot:true,attackAllowed:true,lethal:true,abilityLive:true};
 assert.equal(immediate(x),true);assert.equal(immediate({...x,stadium:''}),false);
 assert.equal(immediate({...x,held:3,stadium:'',manual:false}),false);
 assert.equal(immediate({...x,held:3,stadium:'',manual:true}),true);
 for(const k of ['pivot','attackAllowed','lethal','abilityLive'])assert.equal(immediate({...x,[k]:false}),false);
});
test('choose the attainable multi-Prize KO, not speculative pressure',()=>{
 const a={active:true,index:-1,prizes:2,pressure:100,projection:{lethal:false}};
 const b={active:false,index:0,prizes:1,pressure:50,projection:{lethal:true}};
 const c={active:false,index:1,prizes:2,pressure:0,projection:{lethal:true}};
 assert.equal(pickTarget([a,b,c]),c);assert.equal(pickTarget([a,b]),b);assert.equal(pickTarget([a]),null);
});
