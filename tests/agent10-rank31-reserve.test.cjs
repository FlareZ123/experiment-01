'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {reserveRisk,chooseReserve}=require('../simulation/twinleaf/2026-11/agent10-rank31-reserve.cjs');
const x={ownBoard:1,activeHp:20,opponentNames:['Gengar & Mimikyu-GX TEU','Dusclops PRE'],opponentGengarFunded:true};
test('reacts to visible fragile lone body, not healthy established board',()=>{
 assert.equal(reserveRisk(x),true);
 assert.equal(reserveRisk({...x,ownBoard:3}),false);
 assert.equal(reserveRisk({...x,opponentNames:['Iron Thorns ex TWM']}),false);
});
test('durable reserve outranks GX-vulnerable Mimikyu',()=>{
 const mim={fullName:'Mimikyu PAL',hp:70},lat={fullName:'Latias ex SSP',hp:210},sr={fullName:'Shadow Rider Calyrex V CRE',hp:210};
 assert.equal(chooseReserve([mim,lat]),lat);
 assert.equal(chooseReserve([lat,sr]),sr);
 assert.equal(chooseReserve([mim]),mim);
 assert.equal(chooseReserve([]),null);
});
