'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {drawBeforeFuel,replaceSealDiscard,sealEvolution}=require('../simulation/twinleaf/2026-11/agent31-opening-conversion.cjs');
const draw={turn:2,engineCount:0,recipient:'Wobbuffet PHF',drawHeld:true,canSupport:true,energyOnRecipient:0,attackReady:false};
test('draw first before an unproductive tech attachment',()=>assert.equal(drawBeforeFuel(draw),true));
test('preserve attack, already-built engine, existing fuel, or supporter lock',()=>{
 for(const delta of [{turn:1},{turn:5},{engineCount:1},{recipient:'Shadow Rider Calyrex V CRE'},{drawHeld:false},{canSupport:false},{energyOnRecipient:1},{attackReady:true}])assert.equal(drawBeforeFuel({...draw,...delta}),false,JSON.stringify(delta));
});
const seal={turn:1,usedVstar:false,handNames:['Field Blower','Forest Seal Stone',"Lillie's Determination",'Psychic Energy','Psychic Energy'],enemyTool:false,enemyStadium:false,enemyControl:false,drawHeld:true,energyCount:2};
test('replace an actual early unused seal discard only with bounded Blower',()=>assert.equal(replaceSealDiscard(seal),'Field Blower'));
test('protect denial resources and avoid speculative seal replacement',()=>{
 for(const delta of [{turn:5},{usedVstar:true},{handNames:['Forest Seal Stone']},{enemyTool:true},{enemyStadium:true},{enemyControl:true},{drawHeld:false},{energyCount:1}])assert.equal(replaceSealDiscard({...seal,...delta}),null,JSON.stringify(delta));
});
const evolve={turn:3,usedVstar:false,hasMax:false,heldMax:false,evolvable:true,canSupport:false,heldDraw:false,enemyControl:false,toolSuppressed:false};
test('unspent seal may bridge the missing first evolution at a boundary',()=>assert.equal(sealEvolution(evolve),true));
test('no seal burn for a non-evolvable host, drawn VMAX, tool lock or a playable draw supporter',()=>{
 for(const delta of [{turn:2},{turn:7},{usedVstar:true},{hasMax:true},{heldMax:true},{evolvable:false},{enemyControl:true},{toolSuppressed:true},{canSupport:true,heldDraw:true}])assert.equal(sealEvolution({...evolve,...delta}),false,JSON.stringify(delta));
});
