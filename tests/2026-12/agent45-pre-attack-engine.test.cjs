'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {wantsEngine,discardCandidate}=require('../../simulation/twinleaf/2026-11/agent45-pre-attack-engine.cjs');
const good={turn:3,remaining:6,attackReady:true,benchV:true,hasVMAX:false,blocked:false};
test('early payable attack, absent bench evolution, nonterminal only',()=>{assert.equal(wantsEngine(good),true);for(const x of [{turn:1},{remaining:2},{attackReady:false},{benchV:false},{hasVMAX:true},{blocked:true}])assert.equal(wantsEngine({...good,...x}),false)});
test('discard only actual hand, reserve core and seal',()=>{const hand=['Shadow Rider Calyrex V','Forest Seal Stone','Psychic Energy','Battle VIP Pass'].map(name=>({name,fullName:name==='Shadow Rider Calyrex V'?'Shadow Rider Calyrex V CRE':name}));assert.equal(discardCandidate(hand).name,'Battle VIP Pass');assert.equal(discardCandidate(hand.slice(0,2)),null);});
