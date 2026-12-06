'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {carrierPlan}=require('../simulation/twinleaf/2026-12/agent8-rank30-native-tactics.cjs');
const {drawCarrierIntents}=require('../simulation/twinleaf/2026-12/agent8-rank30-native-engine.cjs');
const clef="Lillie's Clefairy ex";
const own={name:clef,key:'a',energy:['Psychic Energy','Psychic Energy'],psychic:true,type:'P',prizes:2};
const opp=(hp,key='a',extra={})=>({key,hp,prizes:2,energyFloor:1,weakness:{},resistance:{},...extra});
const ctx=(extra={})=>({own:[own],opp:[opp(180),opp(180,'b0')],ownBench:4,oppBench:3,prizes:4,stadium:'Sky Field',fairyLive:true,manual:false,handEnergy:[],gust:false,fillers:[],pivot:false,...extra});
const unown={name:'Unown',prizes:1},minior={name:'Minior',prizes:1},latias={name:'Latias ex',prizes:2};
test('Carrier obtains exactly the one missing Rondo body',()=>{
 const r=carrierPlan(ctx(),[unown,minior],2);
 assert.deepEqual(r.wanted,['Unown']); assert.equal(r.plan.damage,180);assert.equal(r.plan.prize,2);
});
test('two recoverable single-prize bodies can cross the next threshold',()=>{
 const c=ctx({opp:[opp(200),opp(180,'b0')]});
 assert.deepEqual(carrierPlan(c,[unown,minior],2).wanted,['Unown','Minior']);
 assert.equal(carrierPlan(c,[unown,minior],1),null);
});
test('do not spend Carrier when held filler already crosses equal prize threshold',()=>{
 assert.equal(carrierPlan(ctx({fillers:[unown]}),[unown,minior],3),null);
});
test('recover a single-prize body instead of unnecessary multi-prize exposure',()=>{
 assert.deepEqual(carrierPlan(ctx({fillers:[latias]}),[unown],2).wanted,['Unown']);
});
test('no full bench, protected wall, unaffordable attack, or terminal baseline detour',()=>{
 assert.equal(carrierPlan(ctx(),[unown],0),null);
 assert.equal(carrierPlan(ctx({opp:[opp(70,'a',{wallLive:true}),opp(180,'b0')]}),[unown],2),null);
 assert.equal(carrierPlan(ctx({own:[{...own,energy:['Psychic Energy']}],manual:true,handEnergy:['Psychic Energy']}),[unown],2),null);
 assert.equal(carrierPlan(ctx({opp:[opp(160)]}),[unown],2),null);
});
test('held and recovered duplicate identities count as separate bodies',()=>{
 const r=carrierPlan(ctx({opp:[opp(200),opp(180,'b0')],fillers:[unown]}),[unown],2);
 assert.deepEqual(r.wanted,['Unown']);assert.deepEqual(r.plan.fills,['Unown','Unown']);
});
const draw={deckCount:20,handCount:4,freeSlots:1,benchUnown:false,handUnown:false,discardUnown:true,carrierInHand:true,itemLocked:false};
test('draw recycles Unown, but uses existing bench or hand Unown first',()=>{
 assert.deepEqual(drawCarrierIntents(draw),['recover']);
 assert.deepEqual(drawCarrierIntents({...draw,handUnown:true}),['bench']);
 assert.deepEqual(drawCarrierIntents({...draw,benchUnown:true,freeSlots:0}),['farewell']);
});
test('draw recovery stops when resources, item legality, hand or deck safety fails',()=>{
 for(const delta of [{freeSlots:0},{discardUnown:false},{carrierInHand:false},{itemLocked:true},{deckCount:5},{handCount:6}])assert.deepEqual(drawCarrierIntents({...draw,...delta}),[]);
});
