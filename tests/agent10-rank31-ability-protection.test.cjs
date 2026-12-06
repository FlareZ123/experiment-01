'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {protection:p}=require('../simulation/twinleaf/2026-11/agent10-rank31-ability-protection.cjs');
const {bombPlan:b}=require('../simulation/twinleaf/2026-11/agent10-rank31-source-pilot.cjs');
const {convergentMovementPlan:m}=require('../simulation/twinleaf/2026-11/agent10-rank31-convergent-movement.cjs');
const rows=[{name:'Enamorus V LOR',psychic:true},{name:'Shadow Rider Calyrex VMAX CRE',psychic:true},{name:'Mimikyu PAL',psychic:false},{name:'Tapu Lele-GX GRI',hood:true}];
test('Guardian covers funded other Pokemon only; Hood independent',()=>a.deepEqual(p(rows),[false,true,false,true]));
test('stadium suppression disables only its relevant protection',()=>{a.deepEqual(p(rows,'Silent Lab'),[false,false,false,true]);a.deepEqual(p(rows,'Path to the Peak'),[false,false,false,true]);a.deepEqual(p(rows,'Jamming Tower'),[false,true,false,false]);});
test('Enamorus never self-protects unless Hood is attached',()=>a.deepEqual(p([{...rows[0],hood:true},rows[1]]),[true,true]));
test('Cursed Blast avoids protected recipient despite higher prize value',()=>{const targets=[{hp:100,prizes:3,protected:true},{hp:120,prizes:2}];a.equal(b({ownPrizes:4,oppPrizes:3,budget:130,targets}),targets[1]);});
test('unavailable ready recipient cannot block preparation of different legal target',()=>{const ts=[{key:0,hp:100,damage:100,prizes:2,protected:true},{key:1,hp:180,damage:0,prizes:2},{key:2,hp:180,damage:70,prizes:1}];const cfg={limit:1,blastBudget:130,ownPrizes:4,opponentPrizes:3};a.equal(m(ts,cfg),null);const plan=m(ts,{...cfg,excludeProtectedReady:true});a.equal(plan.to,1);a.equal(plan.from,2);});

test('native resolved Enamorus printing includes set number',()=>a.deepEqual(p([{name:'Enamorus V LOR 82',psychic:true},rows[1],rows[2]]),[false,true,false]));
