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

const {controlItemEligible,forestSealHost,usefulStallAttack}=require('../simulation/twinleaf/2026-11/agent48-control-mobility.cjs');
test('v14 reserves specific mobility items but keeps other native Item alternatives',()=>{
 assert.equal(controlItemEligible({name:'VS Seeker'},[]),false);
 assert.equal(controlItemEligible({name:'Field Blower'},[]),false);
 assert.equal(controlItemEligible({name:'Fog Crystal'},[]),true);
 const c={name:'Mysterious Treasure'};
 assert.equal(controlItemEligible(c,[c,{name:'Psychic Energy'},{name:'Forest Seal Stone'}]),false);
 assert.equal(controlItemEligible(c,[c,{name:'Battle Compressor'}]),true);
});
test('v14 Star Alchemy host must carry a valid V-family tag',()=>{
 assert.equal(forestSealHost({tags:[4]},[1,2,3]),false);
 assert.equal(forestSealHost({tags:[2]},[1,2,3]),true);
 assert.equal(forestSealHost({name:'Mimikyu'},[1,2,3]),false);
});
test('Rondo counts both benches, remains blocked by Safeguard and respects colored cost',()=>{
 const r={attacker:"Lillie's Clefairy ex JTG",energy:1,psychic:1,benchCount:8,targetHP:150,stadium:'Dimension Valley'};
 assert.equal(controlAttackEstimate(r).damage,180);
 assert.equal(controlAttackEstimate(r).ko,true);
 assert.equal(controlAttackEstimate({...r,stadium:''}).ready,false);
 assert.equal(controlAttackEstimate({...r,wall:true}).damage,0);
 assert.equal(controlAttackEstimate({...r,benchCount:undefined}),null);
});
test('a funded Ghost Eye can advance through a 150-HP Snorlax even without immediate KO',()=>{
 const r=controlAttackEstimate({attacker:'Mimikyu PAL',energy:1,psychic:1,targetHP:150,stadium:'Dimension Valley'});
 assert.equal(r.ko,false);assert.equal(usefulStallAttack(r),true);
 assert.equal(usefulStallAttack({...r,ready:false}),false);
});
