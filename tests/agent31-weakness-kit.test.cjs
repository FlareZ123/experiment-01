'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {estimate,safeQuickCost}=require('../simulation/twinleaf/2026-11/agent31-weakness-kit.cjs');
test('Glasses threshold hypothesis for Fairy Zone versus 280 HP',()=>{const x={attacker:"Lillie's Clefairy ex JTG",target:"Regidrago VSTAR",remaining:280,fairy:true,benchCount:4};assert.equal(estimate(x).damage,200);assert.equal(estimate({...x,glass:true}).damage,300);assert.equal(estimate({...x,glass:true}).lethal,true);assert.equal(estimate({...x,fairy:false}),null);});
test('Hoopa shares the tool, but never invents weakness on Mimikyu',()=>{const x={attacker:"Hoopa UNM",target:"Shadow Rider Calyrex VMAX",remaining:320,abilityCount:5};assert.equal(estimate(x).damage,220);assert.equal(estimate({...x,glass:true}).damage,330);assert.equal(estimate({...x,glass:true,target:'Mimikyu'}).damage,110);});
test('Quick Ball does not discard singleton energy or evolution',()=>{assert.equal(safeQuickCost([{name:'Psychic Energy'},{name:'Shadow Rider Calyrex VMAX'}]),null);assert.equal(safeQuickCost([{name:'Psychic Energy'},{name:'Psychic Energy'}]).name,'Psychic Energy');});
