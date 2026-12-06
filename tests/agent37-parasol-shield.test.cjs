'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {publicParasolLive,shieldOpportunity}=require('../simulation/twinleaf/2026-12/agent37-parasol-shield.cjs');
test('shield is active only with live Active tool',()=>{
 const x={activeTools:['Big Parasol']};assert.equal(publicParasolLive(x),true);
 for(const y of [{activeTools:[]},{stadium:'Jamming Tower'},{sourceTools:['Tool Jammer']},{disabled:true}])assert.equal(publicParasolLive({...x,...y}),false);
});
test('policy does not supersede development or attach a redundant tool',()=>{
 const x={threat:true,blocked:false,benchCount:2,toolEmpty:true,activeWall:true,hasCore:true,incumbent:'AttackAction'};
 assert.equal(shieldOpportunity(x),true);
 for(const y of [{threat:false},{blocked:true},{benchCount:0},{toolEmpty:false},{incumbent:'PlayCardAction'},{activeWall:false,hasCore:false}])assert.equal(shieldOpportunity({...x,...y}),false);
});
