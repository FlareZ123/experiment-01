'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {restartPlan,chooseStarter}=require('../simulation/twinleaf/2026-11/agent31-restart-pilot.cjs');
const state={turn:2,hand:2,deck:40,control:false,live:true,inPlay:true,held:false,known:true,free:2,engineCount:1,heldV:false,heldVMAX:false,heldFog:false,liveDraw:false,energy:0};
test('Restart refills small hands without supporter expenditure',()=>assert.equal(restartPlan(state),'restart'));
for(const [name,patch] of Object.entries({fullHand:{hand:3},lowDeck:{deck:4},control:{control:true},locked:{live:false},late:{turn:13}}))test(name,()=>assert.equal(restartPlan({...state,...patch}),null));
test('held Mew only when useful',()=>{const s={...state,inPlay:false,held:true};assert.equal(restartPlan(s),'bench');assert.equal(restartPlan({...s,liveDraw:true}),null);assert.equal(restartPlan({...s,hand:4}),null);assert.equal(restartPlan({...s,heldV:true,free:1}),null);});
test('Fog to Mew must not steal missing engine search',()=>{const s={...state,inPlay:false,known:false,heldFog:true};assert.equal(restartPlan(s),'fog');assert.equal(restartPlan({...s,engineCount:0}),null);assert.equal(restartPlan({...s,known:true}),null);});
test('starter preserves V and wall priority, Mew over liability Lele',()=>{const c=n=>({fullName:n});assert.equal(chooseStarter([c('Tapu Lele-GX GRI'),c('Mew ex MEW')]).fullName,'Mew ex MEW');assert.equal(chooseStarter([c('Mew ex MEW'),c('Shadow Rider Calyrex V CRE')]).fullName,'Shadow Rider Calyrex V CRE');});
