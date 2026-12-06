'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {ionoInstead,wallInstead}=require('../simulation/twinleaf/2026-11/agent10-early-economy.cjs');
const i={turn:3,hand:['Iono','Penny','Raihan','Supereffective Glasses'],ownPrizes:6,oppPrizes:6,deckCount:45,canSupport:true,visibleDrago:true,stadium:'',rows:[{name:'Shadow Rider Calyrex V',active:true,energy:1,tools:1,damage:0},{name:'Shadow Rider Calyrex V',active:false,energy:0,tools:0,damage:0},{name:'Mimikyu',active:false,energy:0,tools:0,damage:0}]};
test('replace unproductive Penny with real draw',()=>{a.equal(ionoInstead(i),true);a.equal(ionoInstead({...i,rows:i.rows.map((x,j)=>j===2?{...x,damage:10}:x)}),false);a.equal(ionoInstead({...i,hand:['Iono','Penny','Shadow Rider Calyrex VMAX']}),false);a.equal(ionoInstead({...i,canSupport:false}),false);});
const w={turn:4,active:'Shadow Rider Calyrex VMAX',activeEnergy:1,otherAttackReady:false,heldEnergy:false,wallAvailable:true,oppActive:'Regidrago V',oppBench:['Regidrago V'],stadium:'',ownPrizes:6,oppPrizes:6};
test('defensive Prime uses one-prize wall only without funded attacker',()=>{a.equal(wallInstead(w),true);a.equal(wallInstead({...w,otherAttackReady:true}),false);a.equal(wallInstead({...w,oppBench:['Regidrago V','Budew']}),false);a.equal(wallInstead({...w,stadium:'Silent Lab'}),false);});
