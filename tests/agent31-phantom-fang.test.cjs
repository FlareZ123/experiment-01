'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {powerUnits,payloadOptions}=require('../simulation/twinleaf/2026-11/agent31-phantom-fang-pilot.cjs');
const {eligible}=require('../simulation/twinleaf/2026-11/agent31-phantom-transformation-paper-hook.cjs');
test('Reversal and triple acceleration respect behind/temple/evolution',()=>{
 assert.deepEqual(powerUnits(['Reversal Energy'],{behind:true}),{units:3,psychic:3});
 assert.deepEqual(powerUnits(['Triple Acceleration Energy'],{}),{units:3,psychic:0});
 assert.deepEqual(powerUnits(['Reversal Energy'],{behind:false}),{units:1,psychic:0});
 assert.deepEqual(powerUnits(['Triple Acceleration Energy'],{temple:true}),{units:1,psychic:0});
});
test('Banette one energy Dragon weakness and exact counter threshold',()=>{
 const a=payloadOptions({payload:'Banette CRE',funds:{units:1,psychic:1},targetHP:280,targetPrizes:2,weakness:2})[0];
 assert.equal(a.damage,280);assert.equal(a.counter,70);assert.equal(a.prizes,2);
 const b=payloadOptions({payload:'Banette CRE',funds:{units:1,psychic:1},targetHP:280,targetPrizes:2,weakness:2,selfDamage:10})[0];
 assert.equal(b.ko,false);assert.equal(b.counter,60);
});
test('Super Fang needs poison and effect access; Slowbro terminal is separate',()=>{
 const x={payload:'Alolan Raticate PGO',funds:{units:3,psychic:0},targetHP:340,targetPrizes:3};
 assert.equal(payloadOptions(x).length,0);assert.equal(payloadOptions({...x,laser:true})[0].prizes,3);
 assert.equal(payloadOptions({...x,laser:true,effectBlocked:true}).length,0);
 assert.equal(payloadOptions({payload:'Slowbro PGO',funds:{units:2,psychic:0},oppPrizes:1,ourPrizes:2})[0].prizes,2);
});
test('transformation excludes all Zoroark names and non-stage-1',()=>{
 assert.equal(eligible({stage:1,name:'Hisuian Zoroark VSTAR'},1),false);
 assert.equal(eligible({stage:1,name:'Zoroark'},1),false);
 assert.equal(eligible({stage:0,name:'Banette'},1),false);
 assert.equal(eligible({stage:1,name:'Banette'},1),true);
});
