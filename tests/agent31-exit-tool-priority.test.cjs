'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {preferExitTool}=require('../simulation/twinleaf/2026-11/agent31-exit-tool-priority.cjs');
const state={visibleDrago:true,active:'Trevenant & Dusknoir-GX SMP',toolFree:true,floatHeld:true,retreatCost:3,activeEnergy:1,activePsychic:1,benchMaxPsychic:[2],valley:true,latias:false,jammer:false,tower:false};
test('one-shot GX with powered backup reserves its exit',()=>assert.equal(preferExitTool(state),true));
for(const [name,patch] of Object.entries({occupied:{toolFree:false},noFloat:{floatHeld:false},retreatPayable:{activeEnergy:3},fundedNightWatch:{activePsychic:3},noBackup:{benchMaxPsychic:[1]},noValley:{valley:false},latias:{latias:true},jammer:{jammer:true},tower:{tower:true},unseenDrago:{visibleDrago:false},otherActive:{active:'Tapu Lele-GX GRI'}}))test(name,()=>assert.equal(preferExitTool({...state,...patch}),false));
test('three energy backup does not require Valley',()=>assert.equal(preferExitTool({...state,valley:false,benchMaxPsychic:[3]}),true));
