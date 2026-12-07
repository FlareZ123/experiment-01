'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {boostWindow,hostScore,shieldOpportunity}=require('../simulation/twinleaf/2026-12/agent13-fang-setup-shield.cjs');
test('boost cannot sacrifice a productive attack or play through item lock',()=>{
 assert.equal(boostWindow({turn:1,incumbent:'PassTurnAction',itemLock:false}),true);
 for(const x of [{turn:2,incumbent:'AttackAction'},{turn:1,incumbent:'PassTurnAction',itemLock:true},{turn:3,incumbent:'PassTurnAction'}])assert.equal(boostWindow(x),false);
});
test('Machoke before Fang under public spread threat, otherwise Fang',()=>{
 const score=(basic,threat,available=true,board=[])=>hostScore({basic,threat,available,board});
 assert.ok(score('Machop',true)>score('Alolan Rattata',true));assert.ok(score('Alolan Rattata',false)>score('Machop',false));
 assert.equal(score('Machop',true,false),0);assert.equal(score('Machop',true,true,['Machoke']),0);
});
test('parasol stays off Bonnet, occupied slots, empty bench or suppressed tool',()=>{
 const x={turn:2,threat:true,blocked:false,benchCount:2,active:'Mimikyu',toolEmpty:true,machoke:false,incumbent:'AttackAction'};
 assert.equal(shieldOpportunity(x),true);
 for(const patch of [{active:'Brute Bonnet'},{blocked:true},{benchCount:0},{toolEmpty:false},{machoke:true},{threat:false},{turn:7}])assert.equal(shieldOpportunity({...x,...patch}),false);
});
