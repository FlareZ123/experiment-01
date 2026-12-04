'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {ARMS,BLOCKS,DRAGO,options}=require('../simulation/twinleaf/2026-11/agent31-cross-bundle-panel.cjs');
test('90 pre-registered unique fresh games and shared source stack',()=>{
 const keys=new Set();
 for(const [rankText,seeds] of Object.entries(BLOCKS)){
  const rank=Number(rankText);
  for(const seed of seeds)for(const seat of [0,1])for(const arm of ARMS){
   const o=options(rank,seed,seat,arm,'x');
   assert.equal(o.crossArchitecture,true);assert.equal(o.energyPromptRepair,true);assert.equal(o.maxActions,950);
   assert.equal(o.regidragoPilot,DRAGO.includes(rank)?'v3':false);assert.equal(o.thornsPilot,DRAGO.includes(rank)?false:'v4');
   assert.equal(o.alignCandidateTo,undefined);assert.equal(o.arms[0],arm);
   if(arm==='fangV16e')assert.equal(o.pressurePolicy,undefined);
   if(arm==='catchPenny'){assert.equal(o.wallFirstV23,undefined);assert.equal(o.wallEscapeV20,true);}
   if(arm==='leanElixir')assert.equal(o.elixirPilot,true);
   const k=[rank,seed,seat,arm].join(':');assert.ok(!keys.has(k));keys.add(k);
  }
 }
 assert.equal(keys.size,90);
});
test('refuse unregistered deal and arm',()=>{
 assert.throws(()=>options(10,1,0,'labLean','x'));
 assert.throws(()=>options(1,1429823487,0,'labLean','x'));
 assert.throws(()=>options(10,1429823487,2,'labLean','x'));
 assert.throws(()=>options(10,1429823487,0,'unknown','x'));
});
