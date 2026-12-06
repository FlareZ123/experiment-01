'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {chooseFangDenial,rangerReason}=require('../simulation/twinleaf/2026-12/agent47-fang-denial.cjs');
const target=(name,energies=[],tools=[],extra={})=>({name,energies,tools,active:true,index:0,...extra});
const base={stadium:'',own:{activeRat:false,payableAfterUnlock:false,immediateKO:false,urgentSetup:false}};
test('deny funded dragon but not a redundant second attacker or immediate KO',()=>{
 const t=target('Regidrago VSTAR',['Double Dragon Energy','Grass Energy']);
 assert.equal(chooseFangDenial({...base,targets:[t]}).card,'Double Dragon Energy');
 assert.equal(chooseFangDenial({...base,targets:[t,{...t,active:false,index:1}]}),null);
 assert.equal(chooseFangDenial({...base,targets:[t],own:{...base.own,immediateKO:true}}),null);
 assert.equal(chooseFangDenial({...base,targets:[t],own:{...base.own,urgentSetup:true}}),null);
 assert.equal(chooseFangDenial({...base,targets:[t],stadium:'Temple of Sinnoh'}),null);
});
test('hood and sole Garbotoxin removal restore real poison axis',()=>{
 const own={...base.own,activeRat:true,payableAfterUnlock:true,abilityPoisonPotential:true};
 const t=target('Regidrago VSTAR',[],['Stealthy Hood']);
 assert.equal(chooseFangDenial({...base,own,targets:[t]}).reason,'restore-ability-poison');
 assert.equal(chooseFangDenial({...base,own:{...own,laserLive:true},targets:[t]}),null);
 const g=target('Garbodor',[],['Float Stone'],{active:false,index:2,garbotoxin:true});
 assert.equal(chooseFangDenial({...base,own,targets:[target('Regidrago VSTAR'),g]}).index,2);
 assert.equal(chooseFangDenial({...base,own,targets:[target('Regidrago VSTAR'),g,{...g,index:3}]}),null);
});
test('Ranger requires an actually useful unlocked axis and no opposing benefit',()=>{
 const a={attackLockProven:true,opponentSafe:true,itemLock:true,budewSafe:true,heldUsefulItem:true};
 assert.equal(rangerReason(a),'unlock-real-item-line');
 assert.equal(rangerReason({...a,liveAbilityLock:true}),null);
 assert.equal(rangerReason({...a,opponentSafe:false}),null);
 assert.equal(rangerReason({...a,heldUsefulItem:false}),null);
 const b={attackLockProven:true,opponentSafe:true,activeRat:true,specialLock:true,canAttach:true,fuelInHand:true,nonSupporterPoison:true};
 assert.equal(rangerReason(b),'unlock-fang-fuel');
 assert.equal(rangerReason({...b,nonSupporterPoison:false}),null);
});
