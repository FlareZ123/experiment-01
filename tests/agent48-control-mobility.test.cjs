'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {toolCards,controlResourceProtected,discardPriority,controlAttackEstimate}=require('../simulation/twinleaf/2026-11/agent48-control-mobility.cjs');
test('pinned native tools are arrays; legacy fixture CardLists also supported',()=>{
 assert.equal(toolCards({tools:[{name:'Tool Jammer'}]}).length,1);
 assert.equal(toolCards({tools:{cards:[{name:'Stealthy Hood'}]}}).length,1);
});
test('sole mobility and refill resources cannot fund a speculative search',()=>{
 assert.equal(controlResourceProtected({name:'Field Blower'}),true);
 assert.equal(controlResourceProtected({name:'VS Seeker'}),true);
 assert.equal(controlResourceProtected({name:'Mimikyu',fullName:'Mimikyu PAL'}),true);
 assert.equal(controlResourceProtected({name:'Mimikyu',fullName:'Mimikyu GRI'}),false);
 assert.equal(discardPriority({name:'Field Blower'},[]),-Infinity);
 assert.ok(discardPriority({name:'Trevenant & Dusknoir-GX'},[])>discardPriority({name:'Tapu Lele-GX'},[]));
});
test('all-colored Night Watch cannot be discounted by Dimension Valley',()=>{
 assert.equal(controlAttackEstimate({attacker:'Trevenant & Dusknoir-GX SMP',energy:2,psychic:2,targetHP:70,wall:true,stadium:'Dimension Valley'}).ready,false);
});
test('Safeguard and damage versus counters/resistance affect funded pivot',()=>{
 assert.equal(controlAttackEstimate({attacker:'Shadow Rider Calyrex VMAX CRE',energy:3,psychic:3,fieldPsychic:7,targetHP:70,wall:true}).damage,0);
 assert.equal(controlAttackEstimate({attacker:'Mimikyu PAL',energy:1,psychic:1,targetHP:70,wall:true,stadium:'Dimension Valley',resistance:30}).ko,true);
 assert.equal(controlAttackEstimate({attacker:'Tapu Lele-GX GRI',energy:2,psychic:2,targetHP:70,targetEnergy:2,wall:true,resistance:30}).damage,80);
 assert.equal(controlAttackEstimate({attacker:'Shadow Rider Calyrex VMAX CRE',energy:3,psychic:3,fieldPsychic:5,targetHP:150,resistance:30}).ko,false);
});
