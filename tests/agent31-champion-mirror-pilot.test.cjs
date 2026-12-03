'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {gxWallEstimate,chooseGx,wallLive}=require('../simulation/twinleaf/2026-11/agent31-champion-mirror-pilot.cjs');
const TD='Trevenant & Dusknoir-GX SMP',L='Tapu Lele-GX GRI';
test('Night Watch needs two Psychic even with Valley',()=>{
 const x={name:TD,psychic:1,energy:2,wallEnergy:0,wallHP:70,stadium:'Dimension Valley'};
 assert.equal(gxWallEstimate(x).missing,1);
 assert.equal(gxWallEstimate({...x,psychic:2}).missing,0);
 assert.equal(gxWallEstimate({...x,psychic:2,stadium:''}).missing,1);
});
test('Energy Drive accounts for both active energy counts',()=>{
 const x={name:L,psychic:2,energy:2,wallEnergy:1,wallHP:70,stadium:'Dimension Valley'};
 assert.equal(gxWallEstimate(x).missing,1);
 assert.equal(gxWallEstimate({...x,wallEnergy:2}).missing,0);
});
test('Prefer funded GX over unfunded active; no VMAX wall credit',()=>{
 const r=chooseGx([{name:TD,psychic:1,energy:1,active:true},{name:L,psychic:3,energy:3,active:false},{name:'Shadow Rider Calyrex VMAX CRE',psychic:8,energy:8}],{wallEnergy:1,wallHP:70,stadium:''});
 assert.equal(r.name,L);assert.equal(r.estimate.missing,0);
});
test('Silent Lab disables the Basic wall; do not force GX',()=>{
 assert.equal(wallLive({opponentActive:'Mimikyu PAL',stadium:'Silent Lab'}),false);
 assert.equal(wallLive({opponentActive:'Mimikyu PAL',stadium:'Temple of Sinnoh'}),true);
 assert.equal(wallLive({opponentActive:'Mimikyu GRI',stadium:''}),false);
});
