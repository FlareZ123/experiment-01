'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {targetScore,authorizedWindow,pickAttach,elixirPlan}=require('../simulation/twinleaf/2026-11/agent31-elixir.cjs');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',CLEF="Lillie's Clefairy ex JTG";
test('actual engine and Dragon weakness recipients only; prefer ready threshold',()=>{
 assert.ok(targetScore(V,0,'',0,true,true)>targetScore(CLEF,0,'',0,true,true));
 assert.ok(targetScore(CLEF,0,'Dimension Valley',1,false,true)>targetScore(V,0,'Dimension Valley',1,false,true));
 assert.equal(targetScore(MAX,0,'',0,true,true),null);
 assert.equal(targetScore(CLEF,0,'',0,true,false),null);
 assert.equal(targetScore(V,3,'',0,true,true),null);
});
test('native six-card window or explicit mask only, not the hidden deck',()=>{
 const x=Array.from({length:10},(_,i)=>i);
 assert.deepEqual(authorizedWindow(x,[6,7,8,9],true),[0,1,2,3,4,5]);
 assert.deepEqual(authorizedWindow(x,[],true),[]);
 assert.deepEqual(authorizedWindow([1,2,3],[],false),[1,2,3]);
});
test('select a physical authorized Energy and native legal recipient',()=>{
 const a={name:'Psychic Energy'},b={name:'Psychic Energy'},c={name:'Fire Energy'};
 const t1={target:{index:1},score:30},t2={target:{index:0},score:100};
 assert.equal(pickAttach({energyCards:[c,a,b],targets:[t1,t2],validate:xs=>xs[0].to===t1.target&&xs[0].card===b})[0].card,b);
 assert.equal(pickAttach({energyCards:[c],targets:[t1],validate:()=>true}),undefined);
});
test('lock, no target and known resource exhaustion veto root',()=>{
 const x={turn:1,itemLock:false,deckSize:46,knownEnergy:2,totalEnergy:12,targets:[{}]};
 assert.ok(elixirPlan(x));assert.ok(!elixirPlan({...x,itemLock:true}));assert.ok(!elixirPlan({...x,knownEnergy:12}));assert.ok(!elixirPlan({...x,targets:[]}));
});
