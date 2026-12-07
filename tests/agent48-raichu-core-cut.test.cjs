'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {selectCoreCut,chooseCoreKO}=require('../simulation/twinleaf/2026-12/agent48-raichu-core-cut.cjs');
test('cut one-of bases before Rescue Carrier and use both legal discard targets',()=>{
 const p=selectCoreCut(['Reversal Energy','Pikachu','Ditto Prism Star','Counter Energy'],['Voltorb']);
 assert.deepEqual(p.indices,[1,2]);assert.equal(p.priority,24);
 assert.deepEqual(selectCoreCut(['Pikachu','Reversal Energy'],[]).indices,[0,1]);
 assert.equal(selectCoreCut(['Reversal Energy','Counter Energy'],['Pikachu']),null);
});
test('retain denial value even when an evolved attacker is live',()=>{
 assert.deepEqual(selectCoreCut(['Pikachu','Alolan Raichu','Reversal Energy'],['Alolan Raichu']).names,['Pikachu','Alolan Raichu']);
});
test('core gust only when actual damage reaches remaining HP, preserve immediate terminal',()=>{
 const a={name:'Unown',hp:60,prizes:1},b=[{name:'Pikachu',hp:60,prizes:1},{name:'Alolan Raichu',hp:110,prizes:1}];
 assert.equal(chooseCoreKO(a,b,70,6).index,0);assert.equal(chooseCoreKO(a,b,110,6).index,1);
 assert.equal(chooseCoreKO(a,b,70,1),null);assert.equal(chooseCoreKO(a,b,50,6),null);
 assert.equal(chooseCoreKO(a,[{...b[0],toolsSafe:false}],70,6),null);
});
