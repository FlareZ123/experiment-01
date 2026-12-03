'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {wallWindow,wallNeed,wallNeedV2,wallBenchRelease}=require('../simulation/twinleaf/2026-11/agent31-wall-response.cjs');
test('isolated Safeguard and visible control board',()=>{
 assert.equal(wallWindow('Mimikyu PAL',[]),true);
 assert.equal(wallWindow('Mimikyu PAL',['Snorlax PGO','Robo Substitute PHF','Girafarig LOT']),true);
 assert.equal(wallWindow('Mimikyu GRI',[]),false);
 assert.equal(wallWindow('Mimikyu PAL',['Regidrago VSTAR SIT']),false);
 assert.equal(wallWindow('Mimikyu PAL',['Iron Thorns ex TWM']),false);
});
test('Ghost Eye needs actual Psychic, plus colorless unless Valley',()=>{
 assert.equal(wallNeed(0,''),2);assert.equal(wallNeed(1,''),1);
 assert.equal(wallNeed(0,'Dimension Valley'),1);assert.equal(wallNeed(1,'Dimension Valley'),0);
 assert.equal(wallNeed(2,'Temple of Sinnoh'),0);
});

test('expanded bench answer keeps the existing wall route and accounts for Wondrous Labyrinth',()=>{
 const s={full:true,heldWall:true,stadium:'Temple of Sinnoh',sky:true,penny:true,deadBenched:2,psychicHand:1};
 assert.equal(wallBenchRelease(s),'sky');assert.equal(wallBenchRelease({...s,stadium:'Dimension Valley'}),'penny');assert.equal(wallBenchRelease({...s,stadium:'Chaotic Swell'}),'penny');assert.equal(wallBenchRelease({...s,heldWall:false}),null);assert.equal(wallBenchRelease({...s,sky:false,penny:false}),null);
 assert.equal(wallNeedV2(2,'Wondrous Labyrinth Prism Star'),1);assert.equal(wallNeedV2(1,'Dimension Valley'),0);
});
