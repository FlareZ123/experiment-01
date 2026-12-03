'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {rondoBenchPlan,arvenGoal,safeSealDiscard,vetoPaidRetreat}=require('../simulation/twinleaf/2026-11/agent31-goal-arven.cjs');
const V='Shadow Rider Calyrex V CRE',C="Lillie's Clefairy ex JTG",L='Tapu Lele-GX GRI';
test('Arven goals prioritize paid prize conversion then missing host/evolution',()=>{
 const b={turn:2,engineCount:0,heldV:false,heldMax:true,heldFog:false,freeSlots:1,itemsLive:true};
 assert.equal(arvenGoal(b),'host');
 assert.equal(arvenGoal({...b,heldV:true}),null);
 assert.equal(arvenGoal({...b,primePlan:{oppIndex:0}}),'prime');
 assert.equal(arvenGoal({...b,primePlan:{oppIndex:0},itemsLive:false}),null);
 assert.equal(arvenGoal({...b,engineCount:1,hasV:true,heldMax:false,sealAvailable:true}),'seal-energy');
 assert.equal(arvenGoal({...b,engineCount:1,hasV:true,heldMax:false,toolAvailable:true}),'evolve');
});
test('funded Clefairy can gust and KO ordinary benched Drago, not HP boosted target',()=>{
 const t={index:1,drago:true,hp:280,damage:0,tools:['Muscle Band'],units:4};
 const x={benchCount:6,clefEnergy:2,stadium:'',abilityLive:true,targets:[t]};
 assert.equal(rondoBenchPlan(x).index,1);
 assert.equal(rondoBenchPlan({...x,benchCount:5}),null);
 assert.equal(rondoBenchPlan({...x,activeReady:true}),null);
 assert.equal(rondoBenchPlan({...x,targets:[{...t,tools:['Bravery Charm']}]}),null);
 assert.equal(rondoBenchPlan({...x,abilityLive:false}),null);
});
test('protect early unused FSS against strictly lower-cost discard only',()=>{
 const hand=['Forest Seal Stone','Marshadow','Psychic Energy'].map(name=>({name}));
 assert.deepEqual(safeSealDiscard(hand,{turn:2,usedVstar:false,opponentStadium:false}),['Marshadow']);
 assert.deepEqual(safeSealDiscard(hand,{turn:2,usedVstar:false,opponentStadium:true}),[]);
 assert.deepEqual(safeSealDiscard(hand,{turn:2,usedVstar:true}),[]);
});
test('do not burn last Clefairy energy pivoting to unfunded multiprize while dragon unready',()=>{
 const x={active:C,activeEnergy:1,activeDamage:0,retreatFree:false,target:L,targetEnergy:1,stadium:'Temple of Sinnoh',dragonSeen:true,dragonReady:false};
 assert.equal(vetoPaidRetreat(x),true);
 assert.equal(vetoPaidRetreat({...x,dragonReady:true}),false);
 assert.equal(vetoPaidRetreat({...x,targetEnergy:2}),false);
 assert.equal(vetoPaidRetreat({...x,retreatFree:true}),false);
});
