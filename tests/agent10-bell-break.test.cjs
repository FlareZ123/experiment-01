'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {retainCharge,lethalRoute}=require('../simulation/twinleaf/2026-11/agent10-bell-break.cjs');
const opening={turn:2,active:'Mimikyu PAL',activeP:1,bellFunded:true,engineReady:false,benchEngine:true,benchEnergy:0,paidRetreat:true,valleyAvailable:true,otherActiveAttack:false};
test('observed opening preserves the only attached Psychic against public powered Bell',()=>{
 assert.equal(retainCharge(opening),true);
 for(const patch of [{bellFunded:false},{activeP:0},{benchEnergy:1},{engineReady:true},{benchEngine:false},{paidRetreat:false},{valleyAvailable:false},{turn:8},{otherActiveAttack:true}])assert.equal(retainCharge({...opening,...patch}),false,JSON.stringify(patch));
});
const lethal={active:true,enemy:'Chimecho CIN',enemyHp:70,effectGuard:false,energy:1,stadium:'Grand Tree',valleyHeld:true,valleyPlayable:true,manual:false,energyAccess:false,pivot:true};
test('replace Grand Tree with held Valley to make an immediate Ghost Eye KO',()=>{
 assert.deepEqual(lethalRoute(lethal),{attach:false,valley:true});
 assert.deepEqual(lethalRoute({...lethal,stadium:'Dimension Valley'}),{attach:false,valley:false});
 assert.deepEqual(lethalRoute({...lethal,energy:0,manual:true,energyAccess:true}),{attach:true,valley:true});
 assert.deepEqual(lethalRoute({...lethal,energy:1,manual:true,energyAccess:true,valleyHeld:false}),{attach:true,valley:false});
});
test('refuse speculative or blocked lethal routes',()=>{
 for(const patch of [{enemy:'Tapu Lele-GX GRI'},{enemyHp:80},{effectGuard:true},{energy:0},{valleyPlayable:false},{valleyHeld:false},{stadium:'Chaotic Swell'},{pivot:false}])assert.equal(lethalRoute({...lethal,...patch}),null,JSON.stringify(patch));
});
