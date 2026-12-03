'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {targetPlan,chooseTargets}=require('../simulation/twinleaf/2026-11/agent31-costless-opening.cjs');
const V='Shadow Rider Calyrex V CRE', W='Mimikyu PAL', MAX='Shadow Rider Calyrex VMAX CRE', C="Lillie's Clefairy ex JTG";
const state={turn:1,board:[W],enemy:['Regidrago V SIT'],held:[MAX],free:4};
test('VIP can establish two distinct V; one free slot still rescues no-host',()=>{
 assert.deepEqual(targetPlan(state),[V,V,C]);
 assert.deepEqual(targetPlan({...state,free:1}),[V]);
 assert.deepEqual(targetPlan({...state,held:[V,MAX],free:1}),[]);
 assert.deepEqual(targetPlan({...state,board:[V],free:2}),[V]);
});
test('Thorns prioritizes single-prize wall and does not create easy multi-prize targets',()=>{
 assert.deepEqual(targetPlan({...state,board:[V],enemy:['Iron Thorns ex TWM']}),[W]);
 assert.deepEqual(targetPlan({...state,enemy:['Iron Thorns ex TWM']}),[]);
 assert.deepEqual(targetPlan({...state,board:[V],held:[W],enemy:['Iron Thorns ex TWM']}),[]);
});
test('early-only and no hidden lookahead; a failed engine search can use wall insurance',()=>{
 assert.deepEqual(targetPlan({...state,turn:7}),[]);
 assert.deepEqual(targetPlan({...state,free:0}),[]);
 assert.deepEqual(targetPlan({...state,board:['Wobbuffet PHF'],missed:[V]}),[W]);
});
test('authorized targets are distinct physical objects; one-target item cannot double spend',()=>{
 const a={fullName:V,id:1},b={fullName:V,id:2},c={fullName:C,id:3};
 const valid=xs=>xs.length<=2&&new Set(xs).size===xs.length;
 assert.deepEqual(chooseTargets([V,V,C],[a,b,c],2,valid),[a,b]);
 assert.deepEqual(chooseTargets([V,V,C],[a,b,c],1,valid),[a]);
 assert.deepEqual(chooseTargets([V],[c],1,valid),[]);
 assert.equal(chooseTargets([V],[c],1,xs=>xs.length===1),null);
});
