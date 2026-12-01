'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {refillGain}=require('../simulation/twinleaf/2026-11/agent48-wall-closure-v7.cjs');
test('closed wall refill counts actual prizes and consumed Supporter',()=>{assert.equal(refillGain(13,6,"Lillie's Determination"),4);assert.equal(refillGain(13,2,"Lillie's Determination"),6);assert.equal(refillGain(10,4,'Iono',8,6),3);});
