'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {chooseBurst,chooseBoost}=require('../simulation/twinleaf/2026-12/agent48-raichu-close.cjs');
const {chooseCost}=require('../simulation/twinleaf/2026-11/agent48-raichu-setup.cjs');
const R='Reversal Energy PAL',C='Counter Energy CIN',U='Unit Energy LPM UPR';
const ctx={ownerPrizes:5,opponentPrizes:4,isEvolution:true,hasRuleBox:false,isPokemonGX:false,isPokemonEX:false,templeOfSinnoh:false};
const entry=(packetsForKO,prizes,engineValue=0)=>({packetsForKO,prizes,engineValue,cap:99});
test('same three-prize engine KO can retain unconditional Lightning at prize lead',()=>{
 const plan=chooseBurst([R,R,R,C,U],[entry(11,3,100),entry(3,1),entry(7,2)],ctx);
 assert.equal(plan.total,12);assert.equal(plan.packets,11);assert.deepEqual(plan.retained,[U]);
});
test('do not sacrifice a terminal KO or any immediate prize/engine primary for fuel',()=>{
 assert.equal(chooseBurst([R,R,C,U],[entry(8,5)],ctx),null);
 assert.equal(chooseBurst([R,C,U],[entry(6,3,100)],ctx),null);
});
test('native discard validation can veto reserve',()=>{
 assert.equal(chooseBurst([R,R,R,C,U],[entry(11,3,100)],ctx,()=>false),null);
});
test('conditional Energy is not Lightning while tied or ahead; Temple blocks all original fuel',()=>{
 assert.equal(chooseBoost([R],[C],[entry(2,1)],{...ctx,ownerPrizes:2}),null);
 assert.equal(chooseBoost([R],[U],[entry(1,1)],{...ctx,templeOfSinnoh:true}),null);
});
test('manual attachment changes attainable Prize breakpoint, not a gratuitous extra card',()=>{
 assert.equal(chooseBoost([R,R],[C,R,U],[entry(9,3,100)],ctx).index,1);
 assert.equal(chooseBoost([R,R],[C],[entry(7,2)],ctx).index,0);
 assert.equal(chooseBoost([R,R],[C],[entry(6,2)],ctx),null);
});
test('core cost keeps last hand Unit despite current funding when alternatives exist',()=>{
 const u={name:'Unit Energy LPM'},junk={name:'Battle VIP Pass'},a={name:'Other'};
 assert.deepEqual(chooseCost([u,junk,a],1,[],true,null,{turn:7,v2:true,v4:true}),[junk]);
 assert.deepEqual(chooseCost([u,a],1,[],true,null,{turn:7,v2:true,v4:true}),[a]);
 assert.deepEqual(chooseCost([u],1,[],true,null,{turn:7,v2:true,v4:true}),[u]);
});
