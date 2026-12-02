'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {bestSet,poisonEngine,basicPriority}=require('../simulation/twinleaf/2026-12/agent13-fang-native-pilot.cjs');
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
