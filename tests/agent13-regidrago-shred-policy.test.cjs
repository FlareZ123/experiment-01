'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pickApexScore}=require('../simulation/twinleaf/2026-11/agent48-regidrago-native-pilot.cjs');
test('Shred bypasses Safeguard after GX has been used',()=>{
  assert.equal(pickApexScore({"attack":"Shred","wall":true,"damage":100,"targetHP":70,"targetPrizes":1,"ownGX":true}),400);
  assert.equal(pickApexScore({"attack":"Shred","wall":true,"damage":100,"targetHP":120,"targetPrizes":1,"ownGX":true}),100);
  assert.equal(pickApexScore({"attack":"Rolling Iron","wall":true,"damage":220,"targetHP":70,"targetPrizes":1}),60);
  assert.equal(pickApexScore({"attack":"Timeless-GX","wall":false,"damage":200,"targetHP":70,"targetPrizes":1,"remainingPrizes":1,"ownGX":true}),-10000);
});
