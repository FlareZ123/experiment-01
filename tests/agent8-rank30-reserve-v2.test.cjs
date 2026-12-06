'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {reserveIntents}=require('../simulation/twinleaf/2026-12/agent8-rank30-native-engine.cjs');
const ctx={attack:'Full Moon Rondo',terminal:false,exactKO:true,wallActive:false,freeSlots:3,hasReserve:false,reserveReady:false,clefInHand:false,manualEnergy:true,patchInHand:false,discardPsychic:false,compressorInHand:false,unownInHand:false};
test('nonterminal exact KO preserves opportunity to search and fund replacement',()=>assert.deepEqual(reserveIntents(ctx),['search']));
test('held Clefairy stages even without Energy, then funds when available',()=>{
 assert.deepEqual(reserveIntents({...ctx,clefInHand:true,manualEnergy:false}),['bench']);
 assert.deepEqual(reserveIntents({...ctx,hasReserve:true}),['fund']);
});
test('terminal, wall-blocked, non-Rondo, and full Bench with no reserve do not invest',()=>{
 for(const delta of [{terminal:true},{wallActive:true},{attack:'Eon Blade'},{freeSlots:0}])assert.deepEqual(reserveIntents({...ctx,...delta}),[]);
});
test('ready reserve does not consume manual attachment or Patch',()=>assert.deepEqual(reserveIntents({...ctx,hasReserve:true,reserveReady:true,patchInHand:true,discardPsychic:true}),[]));
test('Patch uses discard or compressor; no pointless compressor without Patch',()=>{
 const x={...ctx,hasReserve:true,manualEnergy:false,patchInHand:true};
 assert.deepEqual(reserveIntents({...x,discardPsychic:true}),['patch']);
 assert.deepEqual(reserveIntents({...x,compressorInHand:true}),['compressor']);
 assert.deepEqual(reserveIntents({...x,patchInHand:false,compressorInHand:true}),[]);
});
test('nonlethal Rondo can add one-prize body while preserving final Bench slot',()=>{
 const x={...ctx,hasReserve:true,reserveReady:true,exactKO:false,unownInHand:true};
 assert.deepEqual(reserveIntents(x),['body']);
 assert.deepEqual(reserveIntents({...x,freeSlots:1}),[]);
 assert.deepEqual(reserveIntents({...x,exactKO:true}),[]);
});
