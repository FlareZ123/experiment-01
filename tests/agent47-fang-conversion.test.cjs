'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {bestSet,axisBonus,conversionCardScore,wrongFangTool}=require('../simulation/twinleaf/2026-12/agent13-fang-native-pilot.cjs');
const cap='Ancient Booster Energy Capsule',tm='Technical Machine: Evolution';
test('reserve Ancient Capsule for Brute Bonnet, never waste on non-Ancient Machop or Rat',()=>{
 assert.equal(wrongFangTool(cap,'Machop',true,1),true);
 assert.equal(wrongFangTool(cap,'Alolan Raticate',true,4),true);
 assert.equal(wrongFangTool(cap,'Brute Bonnet',false,2),false);
});
test('TM may be used on a later active, never on first player turn or stranded bench',()=>{
 assert.equal(wrongFangTool(tm,'Machop',true,1),true);
 assert.equal(wrongFangTool(tm,'Alolan Rattata',false,2),true);
 assert.equal(wrongFangTool(tm,'Machop',true,2),false);
 assert.equal(wrongFangTool('Float Stone','Machop',true,1),false);
});
test('Teammates distinct axes: one poison and one switch, not two copies of poison',()=>{
 const pool=[{name:'Hypnotoxic Laser'},{name:'Hypnotoxic Laser'},{name:'Switch'}];
 const axes=[{names:['Hypnotoxic Laser'],weight:170},{names:['Switch'],weight:190}];
 const choose=bestSet(pool,2,2,c=>conversionCardScore(c,axes,()=>165),a=>a.length===2,a=>axisBonus(a,axes));
 assert.deepEqual(choose.map(c=>c.name).sort(),['Hypnotoxic Laser','Switch']);
});
test('duplicate fuel remains selectable when no complementary axis exists',()=>{
 const pool=[{name:'Ignition Energy'},{name:'Ignition Energy'}],axes=[{names:['Ignition Energy'],weight:140}];
 assert.equal(bestSet(pool,2,2,c=>conversionCardScore(c,axes,()=>0),a=>a.length===2,a=>axisBonus(a,axes)).length,2);
});
test('different fuel cards satisfy one axis, rather than crowding out evolution',()=>{
 const pool=[{name:'Ignition Energy'},{name:'Triple Acceleration Energy'},{name:'Alolan Raticate'}],axes=[{names:['Ignition Energy','Triple Acceleration Energy'],weight:140},{names:['Alolan Raticate'],weight:110}];
 const choice=bestSet(pool,2,2,c=>conversionCardScore(c,axes,()=>0),a=>a.length===2,a=>axisBonus(a,axes));
 assert.ok(choice.some(c=>c.name==='Alolan Raticate'));
});
