'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {routeFor,chooseNamed}=require('../simulation/twinleaf/2026-11/agent31-thin-opening-rescue.cjs');
const V='Shadow Rider Calyrex V CRE',LELE='Tapu Lele-GX GRI',CLEF="Lillie's Clefairy ex JTG";
const b={turn:2,visibleDrago:true,boardNames:[LELE],handNames:['Fog Crystal','Forest Seal Stone','Psychic Energy'],freeSlots:5,canSupport:true,canItem:true,entryLive:true,usedVSTAR:false};
test('singleton Lele opener makes Fog an engine host rather than inert Stone',()=>assert.equal(routeFor(b),'stone'));
test('held V bypasses the Fog requirement',()=>assert.equal(routeFor({...b,handNames:[V,'Forest Seal Stone'],canItem:false}),'stone'));
test('non-Lele singleton searches Wonder Tag when no Stone is held',()=>assert.equal(routeFor({...b,boardNames:[CLEF],handNames:['Fog Crystal']}),'wonder'));
test('held Lele can use Wonder Tag under Item lock',()=>assert.equal(routeFor({...b,boardNames:[CLEF],handNames:[LELE],canItem:false}),'wonder'));
test('no intervention under ability lock, spent supporter, active V or existing draw',()=>{
 for(const delta of [{entryLive:false},{canSupport:false},{boardNames:[V]},{handNames:['Fog Crystal','Iono']},{freeSlots:0},{turn:1},{turn:4},{visibleDrago:false},{boardNames:[CLEF,V]}]){
  assert.equal(routeFor({...b,boardNames:[CLEF],handNames:['Fog Crystal'],...delta}),null,JSON.stringify(delta));
 }
});
test('spent VSTAR power prevents Stone route, Lele opener cannot self-trigger',()=>assert.equal(routeFor({...b,usedVSTAR:true}),null));
test('restricted search chooses only native-valid named cards',()=>{
 const bad={name:'Lillie\'s Determination'},good={name:'Iono'},other={name:'Arven'};
 assert.deepEqual(chooseNamed([bad,other,good],["Lillie's Determination",'Iono'],x=>x.length===1&&x[0]!==bad),[good]);
 assert.deepEqual(chooseNamed([bad],['Iono'],x=>x.length===0),[]);
 assert.deepEqual(chooseNamed([other],['Iono'],x=>x.length===1,false),[other]);
});

const {preserveOpeningFloat}=require('../simulation/twinleaf/2026-11/agent31-thin-opening-rescue.cjs');
const floatState={active:'Tapu Lele-GX GRI',toolFree:true,floatHeld:true,retreatCost:1,stadium:'Dimension Valley',jammer:false,latias:false};
test('pre-draw preserve on stranded Lele',()=>assert.equal(preserveOpeningFloat(floatState),true));
for(const [name,patch] of Object.entries({clefairy:{active:"Lillie's Clefairy ex JTG"},occupied:{toolFree:false},absent:{floatHeld:false},free:{retreatCost:0},tower:{stadium:'Jamming Tower'},jammer:{jammer:true},latias:{latias:true}}))test('float veto '+name,()=>assert.equal(preserveOpeningFloat({...floatState,...patch}),false));
