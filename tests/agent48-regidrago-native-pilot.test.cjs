'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {apexFunding,pickApexScore}=require('../simulation/twinleaf/2026-11/agent48-regidrago-native-pilot.cjs');
test('DDE pays two colored units and Temple suppresses them',()=>{assert.equal(apexFunding(['Double Dragon Energy','Fire Energy']).ready,true);assert.equal(apexFunding(['Double Dragon Energy','Grass Energy']).ready,true);assert.equal(apexFunding(['Double Dragon Energy','Grass Energy'],true).ready,false);assert.equal(apexFunding(['Grass Energy','Grass Energy','Fire Energy'],true).ready,true);});
test('wall blocks direct damage but not bench counters or extra turn',()=>{const q={wall:true,damage:280,targetHP:70};assert.ok(pickApexScore({...q,attack:'Timeless-GX'})>pickApexScore({...q,attack:'Kaiser Tackle'}));assert.ok(pickApexScore({...q,attack:'Phantom Dive',benchPrizes:2})>pickApexScore({...q,attack:'Kaiser Tackle'}));});
test('take actual winning prizes before unnecessary extra turn',()=>{assert.ok(pickApexScore({attack:'Kaiser Tackle',damage:280,targetHP:230,remainingPrizes:2})>pickApexScore({attack:'Timeless-GX',damage:150,targetHP:230,remainingPrizes:2}));});
