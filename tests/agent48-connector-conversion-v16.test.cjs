'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {energyDrought,arvenPair,wallPivotPlan}=require('../simulation/twinleaf/2026-11/agent48-connector-conversion-v16.cjs');
test('Arven drought requires a useful, available manual attachment and non-control board',()=>{
 const x={handEnergy:0,manualAvailable:true,ownDeck:41,turn:3,control:false,hasAttacker:true};
 assert.equal(energyDrought(x),true);
 for(const d of [{handEnergy:1},{manualAvailable:false},{ownDeck:4},{turn:13},{control:true},{hasAttacker:false}])assert.equal(energyDrought({...x,...d}),false);
});
test('Arven chooses Fog Crystal over inert Compressor and validates the whole pair',()=>{
 const fog={name:'Fog Crystal'},compressor={name:'Battle Compressor'},night={name:'Night Stretcher'},float={name:'Float Stone'},hood={name:'Stealthy Hood'};
 const x={items:[compressor,fog,night],tools:[hood,float],itemNames:['Fog Crystal','Night Stretcher'],toolNames:['Float Stone','Stealthy Hood'],validate:a=>a.length===2&&a[1]===hood};
 assert.deepEqual(arvenPair(x),[fog,hood]);
 assert.deepEqual(arvenPair({...x,items:[compressor,night]}),[night,hood]);
 assert.equal(arvenPair({...x,items:[compressor]}),null);
 assert.deepEqual(arvenPair({...x,tools:[],validate:a=>a.length===1}),[fog]);
});
test('Prime rescue only against visible all-Thorns, with legal target geometry',()=>{
 const x={activeWall:false,ownBench:[{index:2,wall:true,energy:1,damage:0},{index:0,wall:true,energy:0,damage:0}],opponentBench:[{index:1,thorns:true,energy:0,damage:0,jammer:false},{index:0,thorns:true,energy:2,damage:0,jammer:true}],itemAvailable:true,retreatLegal:false,allThorns:true};
 assert.deepEqual(wallPivotPlan(x),{ownIndex:2,oppIndex:1});
 for(const d of [{activeWall:true},{itemAvailable:false},{retreatLegal:true},{allThorns:false},{opponentBench:[]},{ownBench:[]}])assert.equal(wallPivotPlan({...x,...d}),null);
});
