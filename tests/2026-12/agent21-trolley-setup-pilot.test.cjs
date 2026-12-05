'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {targetPlan,chooseTargets,arvenItemOrder,shouldTryIncenseArven}=require('../../simulation/twinleaf/2026-12/agent21-trolley-setup-pilot.cjs');
const V='Shadow Rider Calyrex V CRE',MAX='Shadow Rider Calyrex VMAX CRE',WALL='Mimikyu PAL',CLEF="Lillie's Clefairy ex JTG",LATIAS='Latias ex SSP';
const base={board:[V],enemy:[],held:[],free:5};
test('setup loads two more physical engine basics while preserving a slot',()=>assert.deepEqual(targetPlan(base),[V,V]));
test('pure Thorns prioritizes single prize wall and limited engine',()=>assert.deepEqual(targetPlan({...base,thorns:true,free:2}),[WALL,V]));
test('dragon geometry develops Clefairy before extra engine',()=>assert.deepEqual(targetPlan({...base,drago:true,free:3}),[CLEF,V]));
test('stall does not bench redundant mobility or support liabilities',()=>assert.deepEqual(targetPlan({...base,control:true,needMobility:true}),[V]));
test('held V and entry slot preserved; no Lele direct bench',()=>assert.deepEqual(targetPlan({...base,held:[V,'Tapu Lele-GX GRI'],free:3}),[V]));
test('physical distinct choices with native combination validation',()=>{
 const a={fullName:V},b={fullName:V},c={fullName:WALL},d={fullName:'Tapu Lele-GX GRI'};
 assert.deepEqual(chooseTargets([V,V,WALL],[a,b,c,d],2,x=>new Set(x).size===x.length&&x.length<=2),[a,b]);
});

test('Prime Catcher variant never requests Trolley and prioritizes eligible Incense',()=>{
 assert.deepEqual(arvenItemOrder({trolleyEnabled:false,needsEvolution:true}),['Evolution Incense','Fog Crystal','Mysterious Treasure']);
 assert.deepEqual(arvenItemOrder({trolleyEnabled:false,needsEvolution:false}),['Fog Crystal','Mysterious Treasure']);
 assert.equal(arvenItemOrder({trolleyEnabled:true,needsEvolution:true})[0],'Precious Trolley');
});
test('Prime variant Arven rescue is restricted to idle pass with an unspent inaccessible item',()=>{
 const base={trolleyEnabled:false,needsEvolution:true,itemBlocked:false,heldArven:true,heldIncense:false,spentIncense:false,ending:true};
 assert.equal(shouldTryIncenseArven(base),true);
 for(const [k,v] of Object.entries({trolleyEnabled:true,needsEvolution:false,itemBlocked:true,heldArven:false,heldIncense:true,spentIncense:true,ending:false}))assert.equal(shouldTryIncenseArven({...base,[k]:v}),false,k);
});
