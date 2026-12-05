'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {lockWindow,chooseSearch}=require('../simulation/twinleaf/2026-11/agent31-horror-tempo.cjs');
const good={turn:2,opponentHandCount:5,opponentEnergy:0,boardAccel:false,alreadyEvolved:false,stall:false,thorns:false,core:1,activeGengar:false,alternateKO:false,usedGX:false,blocked:false};
test('only early unfunded board windows',()=>{assert.equal(lockWindow(good),true);for(const [k,v] of Object.entries({turn:4,opponentHandCount:2,opponentEnergy:1,boardAccel:true,alreadyEvolved:true,stall:true,thorns:true,core:0,alternateKO:true,usedGX:true,blocked:true}))assert.equal(lockWindow({...good,[k]:v}),false,k);});
test('native search validates actual printing',()=>{const c={name:'Gengar & Mimikyu-GX',fullName:'Gengar & Mimikyu-GX TEU'};assert.deepEqual(chooseSearch([c],c.fullName,()=>true),[c]);assert.deepEqual(chooseSearch([c],'Psychic Energy',x=>!x.length),[]);});
