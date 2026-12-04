'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {rondoChoice,denialTarget,selectCopy}=require('../simulation/twinleaf/2026-11/agent31-copy-denial.cjs');
test('one prize Rondo only when actual damage reaches remaining HP',()=>{
 assert.equal(rondoChoice({benchCount:5,remaining:280}),null);
 assert.deepEqual(rondoChoice({benchCount:4,remaining:280,canGlass:true}),{needsGlass:true,damage:300});
 assert.deepEqual(rondoChoice({benchCount:6,remaining:280,canGlass:true}),{needsGlass:false,damage:280});
 assert.equal(rondoChoice({benchCount:4,remaining:280,canGlass:true,reduction:80}),null);
 assert.equal(rondoChoice({benchCount:8,remaining:100,prevented:true}),null);
 assert.equal(rondoChoice({benchCount:5,remaining:200,canGlass:true,noWeakness:true}),null);
});
test('native menu selects actual unblocked donor attack',()=>{const a={name:'Full Moon Rondo'},q={cards:[{fullName:"Lillie's Clefairy ex JTG",attacks:[a]}],validate:x=>x===a};assert.equal(selectCopy(q,{donor:"Lillie's Clefairy ex JTG",attack:'Full Moon Rondo'},{}),a);assert.equal(selectCopy({...q,validate:()=>false},{donor:"Lillie's Clefairy ex JTG",attack:'Full Moon Rondo'},{}),null);});
test('only visible denial opportunities',()=>{assert.equal(denialTarget({dragonSeen:true,opponentEnergyCount:1}),true);assert.ok(!denialTarget({dragonSeen:true,opponentEnergyCount:3}));assert.equal(denialTarget({mirrorSeen:true,stadium:'Dimension Valley'}),false);});
