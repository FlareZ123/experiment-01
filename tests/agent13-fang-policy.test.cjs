'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {bestSet,poisonEngine,basicPriority,axisBonus}=require('../simulation/twinleaf/2026-12/agent13-fang-native-pilot.cjs');
test('search chooses a valid whole bundle, not invalid partial min',()=>{
 const pool=[{name:'a',v:10},{name:'b',v:9},{name:'c',v:8}];
 assert.deepEqual(bestSet(pool,2,2,x=>x.v,x=>x.length===2&&x[0]!==pool[0]),pool.slice(1));
});
test('poison requires actual stadium or attached capsule',()=>{
 const slot=(n,tools=[],noAbilities=false)=>({getPokemonCard:()=>({name:n}),tools,noAbilities});
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Garbodor')]},''),false);
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Garbodor')]},'Artazon'),true);
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Brute Bonnet',[{name:'Ancient Booster Energy Capsule'}],true)]},''),false);
 assert.equal(poisonEngine({active:slot('Alolan Raticate'),bench:[slot('Brute Bonnet',[{name:'Ancient Booster Energy Capsule'}])]},''),true);
});

test('complementary search pays each resource axis once, rather than duplicate one half',()=>{
 const pool=[{name:'Raticate',v:150},{name:'Raticate',v:150},{name:'Ignition Energy',v:130},{name:'Laser',v:60}];
 const axes=[{names:['Raticate'],weight:110},{names:['Ignition Energy'],weight:140}];
 assert.deepEqual(bestSet(pool,2,2,x=>x.v,x=>x.length===2,x=>axisBonus(x,axes)).map(x=>x.name),['Ignition Energy','Raticate']);
 assert.equal(axisBonus(pool.slice(0,2),axes),110);
 assert.equal(axisBonus([pool[0],pool[2]],axes),250);
});
test('two copies remain a legal useful choice when complementary resource is absent',()=>{
 const pool=[{name:'Raticate',v:150},{name:'Raticate',v:150},{name:'other',v:1}];
 const axes=[{names:['Raticate'],weight:110},{names:['Ignition Energy'],weight:140}];
 assert.deepEqual(bestSet(pool,2,2,x=>x.v,x=>x.length===2,x=>axisBonus(x,axes)),pool.slice(0,2));
});
test('joint evolution selects an attacker and a poison engine instead of two attackers',()=>{
 const pool=[{name:'Alolan Rattata',v:120},{name:'Alolan Rattata',v:120},{name:'Trubbish',v:115},{name:'Machop',v:80}];
 const axes=[{names:['Alolan Rattata'],weight:150},{names:['Trubbish'],weight:150},{names:['Machop'],weight:100}];
 const out=bestSet(pool,2,2,x=>x.v,x=>x.length===2,x=>axisBonus(x,axes));
 assert.deepEqual(new Set(out.map(x=>x.name)),new Set(['Alolan Rattata','Trubbish']));
});
