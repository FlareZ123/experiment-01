'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {tele,basicP,setupV2,benchPriority,roxieFuel,movementPlan}=require('../simulation/twinleaf/2026-11/agent10-rank31-source-v2.cjs');
const c=fullName=>({fullName});
test('native Telepath spelling and actual basic Psychic differ',()=>{
 assert.equal(tele(c('Telepath [P] Energy M3')),true);assert.equal(basicP(c('Telepath [P] Energy M3')),false);assert.equal(basicP(c('Psychic Energy MEE')),true);
});
test('optional setup avoids Koffing sacrifice and funded going-second GX opens',()=>{
 assert.deepEqual(setupV2([c('Koffing CEC')],{active:'Tapu Lele-GX GRI'}),[]);
 assert.equal(setupV2([c('Gengar & Mimikyu-GX TEU'),c('Chimecho CIN')],{second:true,energy:true})[0].fullName,'Gengar & Mimikyu-GX TEU');
});
test('Telepathic search prioritizes actual pivot when lock Benched',()=>{
 const ctx={needPivot:true,hasLock:true,duskullCount:0};
 assert.ok(benchPriority(c('Latias ex SSP'),ctx)>benchPriority(c('Duskull PRE'),ctx));
});
test('Roxie preserves singleton board engine if Koffing available',()=>{
 const h=['Dusknoir BCR','Koffing CEC','Dusclops PRE'].map(c);
 assert.deepEqual(roxieFuel(h,{boardNames:['Duskull PRE']}).map(c=>c.fullName),['Koffing CEC']);
});
test('Spoons same donor only and Sinister repeat can target a real KO',()=>{
 const ts=[{key:0,hp:150,damage:10,prizes:2},{key:1,hp:150,damage:10,prizes:2},{key:2,hp:20,damage:0,prizes:2}];
 assert.equal(movementPlan(ts,{limit:2}),null);
 assert.deepEqual(movementPlan(ts,{limit:1}),{from:0,to:2,n:1,ko:true,setup:false,prizes:2,remaining:20,donorDamage:10});
 assert.equal(movementPlan([{key:0,hp:100,damage:20,prizes:1},{key:1,hp:150,damage:10,prizes:2}],{limit:2,blastBudget:130}).to,1);
});
