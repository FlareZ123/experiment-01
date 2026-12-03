'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {denialPennyEligible}=require('../simulation/twinleaf/2026-11/agent48-control-break-pilot.cjs');
test('Penny escape is justified only by funded permanent denial and no positive refill',()=>{
 const x={oppActive:'Snorlax PGO',activeBasic:true,activeEnergy:0,girEnergy:1,stadium:'Temple of Sinnoh',value:100,refill:false,supporterLegal:true};
 assert.equal(denialPennyEligible(x),true);assert.equal(denialPennyEligible({...x,refill:true}),false);assert.equal(denialPennyEligible({...x,girEnergy:0}),false);assert.equal(denialPennyEligible({...x,value:84}),false);assert.equal(denialPennyEligible({...x,activeBasic:false}),false);assert.equal(denialPennyEligible({...x,activeEnergy:1}),false);assert.equal(denialPennyEligible({...x,stadium:'Wondrous Labyrinth Prism Star'}),false);assert.equal(denialPennyEligible({...x,stadium:'Dimension Valley',girEnergy:0}),true);
});
