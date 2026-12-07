'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {visibleBurst,bestCut,units,top5}=require('../simulation/twinleaf/2026-12/agent48-raichu-defense.cjs');
const R='Reversal Energy',C='Counter Energy',U='Unit Energy LPM';
test('T4 source public burst, exact physical Energy supply and distinct hosts',()=>{
 const x={source:[{name:'Pikachu',energy:[U]},{name:'Voltorb',energy:[]}],discard:[R,R,C,C,U],sourcePrizes:6,candidatePrizes:6};
 assert.deepEqual(visibleBurst(x),{index:0,attached:1,potential:12,canBomb:true,afterBehind:true,threat:true});
 assert.equal(visibleBurst({...x,source:[{name:'Ditto Prism Star',energy:[U]}]}).potential,1);
 assert.equal(visibleBurst({...x,bombSuppressed:true}).threat,false);
 assert.equal(visibleBurst({...x,candidatePrizes:2}).canBomb,false);
});
test('cut real marginal top-five capacity rather than raw discard totals',()=>{
 assert.deepEqual(bestCut([R,R,C,C,U],true),{indices:[0,1],before:11,after:5,reduction:6});
 assert.equal(bestCut([R,R,R,R,C,C,C,U],true).reduction,2);
 assert.equal(bestCut([R,C,U],false).reduction,1);
 assert.equal(top5([R,R,R,R,R,C,C],true),15);
 assert.equal(units(R,false),0);
});
test('no visible recipient, no burst prediction',()=>{
 assert.equal(visibleBurst({source:[{name:'Voltorb',energy:[]}],discard:[R,R,C],sourcePrizes:6,candidatePrizes:6}),null);
});
