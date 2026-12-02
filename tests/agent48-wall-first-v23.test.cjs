'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {wallMode,fundingNeed,allowNonwallBench}=require('../simulation/twinleaf/2026-11/agent48-wall-first-v23.cjs');
test('wall mode recognizes only visible pure Thorns and exits when mixed',()=>{assert.equal(wallMode('Iron Thorns ex',[]),true);assert.equal(wallMode('Iron Thorns ex',['Iron Thorns ex']),true);assert.equal(wallMode('Iron Thorns ex',['Regidrago V']),false);assert.equal(wallMode('Budew',[]),false)});
test('correct Ghost Eye energy requirement',()=>{assert.equal(fundingNeed('Dimension Valley'),1);assert.equal(fundingNeed('Temple of Sinnoh'),2);assert.equal(fundingNeed('Wondrous Labyrinth Prism Star'),3)});
test('reserve bench space except one imminent board-out backup',()=>{const a={wallInPlay:false,otherBench:0,activeHP:120,oppEnergy:2};assert.equal(allowNonwallBench(a),true);assert.equal(allowNonwallBench({...a,wallInPlay:true}),false);assert.equal(allowNonwallBench({...a,otherBench:1}),false);assert.equal(allowNonwallBench({...a,oppEnergy:1}),false)});
