'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {threatFromPublic,disruptHand,completionEnergy,preloadScore}=require('../simulation/twinleaf/2026-12/agent13-fang-pressure.cjs');
test('Path targets actual or foreseeable Rule Box engine, not ordinary ability',()=>{
 assert.equal(threatFromPublic([{name:'Machoke',hasAbility:true,ruleBox:false}]),false);
 assert.equal(threatFromPublic([{name:'Regidrago V',hasAbility:false,ruleBox:true}]),true);
 assert.equal(threatFromPublic([{name:'Iron Thorns ex',hasAbility:true,ruleBox:true}]),true);
});
test('Marnie preserves known finishing line and meaningful held pieces',()=>{
 const b={turn:3,opponentHand:7,ownHand:3,readyAttack:true,poisonReady:true,winningAttack:false,setupDebt:0,protectedPieces:0,hasBetterRefill:false,pathLive:true,threat:true};
 assert.equal(disruptHand(b),true);
 assert.equal(disruptHand({...b,winningAttack:true}),false);
 assert.equal(disruptHand({...b,readyAttack:false,setupDebt:2,protectedPieces:1}),false);
 assert.equal(disruptHand({...b,pathLive:false}),false);
 assert.equal(disruptHand({...b,readyAttack:false,setupDebt:2}),true);
});
test('persistent energy completion uses attached units; Temple counts singles',()=>{
 const h=['Double Colorless Energy','Psychic Energy'];
 assert.deepEqual(completionEnergy(0,h),[]);
 assert.deepEqual(completionEnergy(1,h),['Double Colorless Energy']);
 assert.deepEqual(completionEnergy(2,h),h);
 assert.deepEqual(completionEnergy(1,h,true),[]);
 assert.deepEqual(completionEnergy(3,h),[]);
});
test('reserve preloads avoid known unprotected spread and immediate attack cost',()=>{
 assert.equal(preloadScore({active:false,units:1,spreadThreat:true,protectedBench:false}),-1);
 assert.ok(preloadScore({active:false,units:1,spreadThreat:true,protectedBench:true})>0);
 assert.equal(preloadScore({active:true,units:1,evolved:true,poisonReady:true,oneShotHeld:true}),-1);
});
