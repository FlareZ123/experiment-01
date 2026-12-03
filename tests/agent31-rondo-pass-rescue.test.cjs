'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {shouldRescue}=require('../simulation/twinleaf/2026-11/agent31-rondo-pass-rescue.cjs');
const x={temple:true,dragoBench:true,active:'Shadow Rider Calyrex VMAX CRE',activeDamage:260,activePsychic:2,activeFree:true,retreatUnused:true,clefPsychic:2,activeAttackLegal:false,target:'Eldegoss V RCL',targetEnergy:0,targetTools:0,targetDamage:0,rondoDamage:140};
test('rank27 pass frontier: free move toward a two-hit KO',()=>assert.equal(shouldRescue(x),true));
for(const [k,v] of Object.entries({temple:false,dragoBench:false,active:'Mimikyu PAL',activeDamage:210,activePsychic:3,activeFree:false,retreatUnused:false,clefPsychic:1,activeAttackLegal:true,target:'Regidrago VSTAR SIT',targetEnergy:1,targetTools:1,targetDamage:180,rondoDamage:80})){
 test('negative: '+k,()=>assert.equal(shouldRescue({...x,[k]:v}),false));
}
test('already damaged support is a valid target at lower damage',()=>assert.equal(shouldRescue({...x,rondoDamage:60,targetDamage:60}),true));
