'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {wallOpeningOrder,earlyMachPriority,shieldAxes,adaptiveBallThreshold}=require('../simulation/twinleaf/2026-12/agent13-fang-tempo-repair.cjs');
test('wall opener needs reserve line plus real mobility',()=>{
 const base=['Alolan Rattata','Mimikyu','Machop'];
 assert.equal(wallOpeningOrder(['Alolan Rattata','Mimikyu','Capture Energy'],false,base)[0],'Mimikyu');
 assert.deepEqual(wallOpeningOrder(['Alolan Rattata','Mimikyu','Ignition Energy'],true,base),base);
 assert.deepEqual(wallOpeningOrder(['Mimikyu','Capture Energy'],false,base),base);
});
test('Machoke reserve matters before spread attack but not after established',()=>{
 const b={turn:2,spreadThreat:true,hasMachoke:false,hasMachop:false,ratPresent:true,freeBench:2};
 assert.ok(earlyMachPriority(b)>100);
 assert.equal(earlyMachPriority({...b,hasMachoke:true}),null);
 assert.ok(earlyMachPriority({...b,ratPresent:false})<100);
 const axes=shieldAxes({urgentSpread:true,poisonReady:true,ratMissing:true,garbMissing:true,machokeMissing:true});
 assert.ok(axes.find(x=>x.names[0]==='Machop').weight>axes.find(x=>x.names[0]==='Trubbish').weight);
});
test('negative search costs accepted only for urgent concrete line',()=>{
 const b={turn:3,missingRat:true,eligibleRatHost:true,fuelReady:true,poisonReady:true};
 assert.equal(adaptiveBallThreshold(b),-75);
 assert.equal(adaptiveBallThreshold({...b,poisonReady:false}),0);
 assert.equal(adaptiveBallThreshold({turn:3,missingMachoke:true,eligibleMachHost:true,spreadThreat:true,benchCount:2,oppPowered:true}),-75);
 assert.equal(adaptiveBallThreshold({turn:3,missingMachoke:true,eligibleMachHost:true,spreadThreat:true,benchCount:1,oppPowered:true}),0);
});
