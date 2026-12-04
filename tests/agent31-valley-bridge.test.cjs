'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {route,searchSelection}=require('../simulation/twinleaf/2026-11/agent31-valley-bridge.cjs');
const r={turn:2,stadium:'',energy:0,manual:true,energyHeld:false,valleyHeld:false,stadiumPlayable:true,support:true,tenacityHeld:true,pivot:true,lethal:true,wall:false,exposed:false,pickupHeld:false,blocked:false,otherEnergyRoute:false};
test('two-axis supporter to actual single-manual attack',()=>{
 a.deepEqual(route(r),{needValley:true,needEnergy:true,needsSearch:true});
 a.deepEqual(route({...r,energyHeld:true,valleyHeld:true}),{needValley:true,needEnergy:false,needsSearch:false});
 for(const patch of [{turn:1},{manual:false},{energy:2},{pivot:false},{stadiumPlayable:false},{support:false},{tenacityHeld:false},{lethal:false},{blocked:true},{stadium:'Dimension Valley',energy:1},{stadium:'Dimension Valley',otherEnergyRoute:true},{wall:true,exposed:true,pickupHeld:true},{wall:true,exposed:true,stadium:'Temple of Sinnoh'}])a.equal(route({...r,...patch}),null,JSON.stringify(patch));
 a.ok(route({...r,wall:true,lethal:false}));
});
test('native search selection validates two slots and split prompts',()=>{
 const v={name:'Dimension Valley'},e={name:'Psychic Energy'},t={name:'Temple of Sinnoh'};
 a.deepEqual(searchSelection([t,e,v],x=>x.length===2),[v,e]);
 a.deepEqual(searchSelection([t,e,v],x=>x.length===1&&x[0]===e),[e]);
 a.deepEqual(searchSelection([e],x=>x.length===1),[e]);
 a.deepEqual(searchSelection([t,e,v],x=>x.length===2,{preferValley:false}),[t,e]);
 a.equal(searchSelection([e],()=>false),null);
});
