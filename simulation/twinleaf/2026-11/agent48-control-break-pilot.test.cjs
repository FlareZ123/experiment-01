'use strict';const test=require('node:test'),assert=require('node:assert/strict');
const {bestLost,lostScore}=require('./agent48-control-break-pilot.cjs');
const cs=(...xs)=>xs.map(name=>({name}));
test('Get Lost cuts control recursion before disposable search',()=>assert.deepEqual(bestLost(cs('VS Seeker','Lusamine','Quick Ball','Team Rocket\'s Handiwork'),{control:true}).map(x=>x.c.name),['Lusamine',"Team Rocket's Handiwork"]));
test('Apex donor removal prioritizes unused GX and Dragapult; spent GX changes priority',()=>{const cards=cs('Dialga-GX','Dragapult ex','Noivern ex');assert.deepEqual(bestLost(cards,{drago:true}).map(x=>x.c.name),['Dialga-GX','Dragapult ex']);assert.deepEqual(bestLost(cards,{drago:true,usedGX:true}).map(x=>x.c.name),['Dragapult ex','Noivern ex']);});
test('Duplicate Timeless donors must both be eligible; no hidden input',()=>assert.deepEqual(bestLost(cs('Dialga-GX','Dialga-GX','Dragapult ex'),{drago:true}).map(x=>x.c.name),['Dialga-GX','Dialga-GX']));
test('Unrelated matchup has no disruption priority',()=>assert.equal(lostScore({name:'Lusamine'},{}),0));