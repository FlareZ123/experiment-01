'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {openingDenial,openingFogTargets}=require('../simulation/twinleaf/2026-11/agent48-regidrago-tempo-v17.cjs');
const V='Shadow Rider Calyrex V CRE',base={turn:2,activeName:V,energyRows:[['Double Dragon Energy','Grass Energy']],temple:false,templeHeld:false,lethalRondo:false};
test('early Temple reopens a denial window even after DDE attachment',()=>{assert.equal(openingDenial(base),false);assert.equal(openingDenial({...base,templeHeld:true}),true);});
test('do not hold denial against already funded basic energy or actual lethal Rondo',()=>{assert.equal(openingDenial({...base,temple:true,energyRows:[['Grass Energy','Grass Energy','Fire Energy']]}),false);assert.equal(openingDenial({...base,temple:true,lethalRondo:true}),false);});
test('first turn no-energy opposition is a denial window, not a late lock',()=>{assert.equal(openingDenial({...base,turn:1,energyRows:[[]]}),true);assert.equal(openingDenial({...base,turn:5,energyRows:[[]]}),false);});
test('Fog prioritizes enabling attachment then backup over redundant energy',()=>{assert.equal(openingFogTargets({backup:false,energyHeld:0,activePsychic:0})[0],'Psychic Energy');assert.deepEqual(openingFogTargets({backup:false,energyHeld:3,activePsychic:0}),[V,"Lillie's Clefairy ex JTG"]);});
