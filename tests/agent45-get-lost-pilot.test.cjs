'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {bestCut,valueCard,getLostThreshold}=require('../simulation/twinleaf/2026-11/agent45-get-lost-pilot.cjs');
const ctx={drago:true,mirror:false,control:false,gxUsed:false,sourcePrizes:3,wallCount:0,clefCount:1,maxCount:1,damagedMaxCount:0,smallCount:2,benchSmallCount:0};
test('two physical Dialga copies cannot be denied by selecting only one',()=>{
 const x=bestCut(['Dialga-GX','Dialga-GX','Hisuian Goodra VSTAR'],ctx);
 assert.deepEqual(x.selected,['Dialga-GX','Dialga-GX']);assert.deepEqual(x.indices,[0,1]);assert.equal(x.maxAfter,130);
});
test('spent GX changes joint optimum',()=>{
 const x=bestCut(['Dialga-GX','Noivern ex','Kyurem','Hisuian Goodra VSTAR'],{...ctx,gxUsed:true,wallCount:1,smallCount:3});
 assert.deepEqual(new Set(x.selected),new Set(['Noivern ex','Kyurem']));
});
test('full-board small count makes Kyurem a priority over unused fallback',()=>{
 const x=bestCut(['Dialga-GX','Kyurem','Regidrago V'],{...ctx,smallCount:3});
 assert.deepEqual(x.selected,['Dialga-GX','Kyurem']);
});
test('singleton and empty public discard handle exactly physical available counts',()=>{
 assert.deepEqual(bestCut(['Dialga-GX'],ctx).indices,[0]);assert.equal(bestCut([],ctx),null);
});
test('mirror scarcity counts Energy individually and chooses direct gust',()=>{
 const x=bestCut(['Guzma','Psychic Energy','Psychic Energy'],{...ctx,drago:false,mirror:true});
 assert.deepEqual(x.selected,['Guzma','Psychic Energy']);
});
test('no target value when archetype is not yet visible',()=>{
 assert.equal(bestCut(['Dialga-GX','Noivern ex'],{...ctx,drago:false}).score,0);
});
test('do not trade an immediate Mind Shock KO or another Pokemon attack for denial',()=>{
 const x={score:300,oldType:'AttackAction',oldAttack:'Mind Shock',opponentHP:70,activeGirafarig:true};
 assert.equal(getLostThreshold(x),false);
 assert.equal(getLostThreshold({...x,opponentHP:100}),true);
 assert.equal(getLostThreshold({...x,oldAttack:'Max Geist'}),false);
 assert.equal(getLostThreshold({...x,activeGirafarig:false}),false);
 assert.equal(getLostThreshold({...x,oldType:'PassTurnAction'}),true);
 assert.equal(getLostThreshold({...x,oldType:'PassTurnAction',score:40}),false);
});
