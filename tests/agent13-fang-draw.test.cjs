'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {drawLinePriority,gearPriority}=require('../simulation/twinleaf/2026-12/agent13-fang-draw.cjs');
test('Bibarel uses no last slot before missing core line',()=>{
 const b={hasBasic:false,hasEvolution:false,handSize:3,hasRefill:false,mainLine:true,poisonLine:true,benchFree:2};
 assert.ok(drawLinePriority(b)>100);
 assert.ok(drawLinePriority({...b,mainLine:false,benchFree:1})<0);
 assert.ok(drawLinePriority({...b,hasBasic:true})<0);
 assert.ok(drawLinePriority({...b,spreadThreat:true,protectedBench:false,benchFree:1})<0);
});
test('Gear chooses immediate poison or complementary KO recovery over raw draw',()=>{
 const b={handSize:2,held:[],needsPokemon:true,needsFuel:true,poisonMissing:true,readyRat:true,canKO:true,koLastTurn:true,tmTargets:0,hasEnergy:true,hasStadium:true,canPayGH:false,needsPivot:false};
 assert.ok(gearPriority("Koga's Trap",b)>gearPriority("Lillie's Determination",b));
 assert.ok(gearPriority("Teammates",b)>gearPriority("Piers",b));
 assert.ok(gearPriority("Koga's Trap",{...b,held:["Koga's Trap"]})<0);
 assert.ok(gearPriority("Lillie's Determination",{...b,readyRat:false,koLastTurn:false,needsPokemon:false,needsFuel:false})>gearPriority("Piers",{...b,needsPokemon:false,needsFuel:false}));
});
