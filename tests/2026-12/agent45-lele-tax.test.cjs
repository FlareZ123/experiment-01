'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {eligible}=require('../../simulation/twinleaf/2026-11/agent45-lele-tax.cjs');
const b={turn:3,active:'Tapu Lele-GX GRI',activePsychic:1,benchEsp:true,core:false,ownPrizes:6,enemyDrago:true,enemyDde:1,enemyEnergy:1,abilityBlock:false,hand:["Boss's Orders",'Penny','Psychic Energy']};
test('starting Lele stuck with no engine and ready Espathra',()=>assert.equal(eligible(b),true));
test('preserve mature engine, draw supporter, non-dragon or blocked entry',()=>{for(const p of [{turn:5},{activePsychic:2},{core:true},{ownPrizes:4},{enemyDrago:false},{enemyDde:2},{abilityBlock:true},{benchEsp:false},{hand:['Penny','Iono']},{hand:[]}])assert.equal(eligible({...b,...p}),false,JSON.stringify(p));});
