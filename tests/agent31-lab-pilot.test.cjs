'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {labAttack,chooseLabPlan}=require('../simulation/twinleaf/2026-11/agent31-lab-pilot.cjs');
test('damage after losing Valley and truncating Sky Field',()=>{
 const x={active:'Shadow Rider Calyrex VMAX CRE',psychic:3,fieldPsychic:3,benchCount:2,hp:70};
 assert.equal(labAttack(x),'Max Geist');assert.equal(labAttack({...x,psychic:2}),null);
 assert.equal(labAttack({...x,active:"Lillie's Clefairy ex JTG",psychic:2,benchCount:3}),'Full Moon Rondo');
 assert.equal(labAttack({...x,active:"Lillie's Clefairy ex JTG",psychic:2,benchCount:2}),null);
});
test('Lab is an immediate alternative channel, not blind disruption',()=>{
 const x={oppActive:'Mimikyu PAL',oppDrago:false,ownActive:'Shadow Rider Calyrex VMAX CRE',controlBoard:true,targetTools:0,attack:'Max Geist'};
 assert.equal(chooseLabPlan(x),'wall-ko');assert.equal(chooseLabPlan({...x,oppDrago:true}),null);
 assert.equal(chooseLabPlan({...x,ownActive:'Mimikyu PAL'}),null);
 assert.equal(chooseLabPlan({...x,targetTools:1}),null);
 const t={oppActive:'Iron Thorns ex TWM',onlyThorns:true,ownMax:1,handPsychic:1,doorTarget:0,deckCount:10};
 assert.equal(chooseLabPlan(t),'thorns-door');assert.equal(chooseLabPlan({...t,deckCount:4}),null);
 assert.equal(chooseLabPlan({...t,ownActive:'Mimikyu PAL'}),null);
 assert.equal(chooseLabPlan({...t,handPsychic:0}),null);
});
