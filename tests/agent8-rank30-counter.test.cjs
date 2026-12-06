'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {shelter}=require('../simulation/twinleaf/2026-12/agent8-rank30-counter.cjs');
const base={rondoThreat:true,wallLive:true,activeMulti:true,activeRemaining:160,replyDamage:180,pass:false,lethal:false,hasWall:true};
test('shelter exposed multi-prize attacker or unfunded pass',()=>{assert.equal(shelter(base),true);assert.equal(shelter({...base,activeRemaining:320,pass:true}),true);assert.equal(shelter({...base,activeRemaining:320}),false)});
test('do not abandon known KO or disabled wall or visible bypass',()=>{for(const opts of [{lethal:true},{wallLive:false},{bypass:true},{rondoThreat:false},{hasWall:false},{activeMulti:false}])assert.equal(shelter({...base,...opts}),false)});
test('retain live wall except clear KO exit',()=>{assert.equal(shelter({...base,wallActive:true,retreat:true}),true);assert.equal(shelter({...base,wallActive:true,retreat:true,retreatLethal:true}),false)});
