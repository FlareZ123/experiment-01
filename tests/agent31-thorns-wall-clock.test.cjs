'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {holdMist,wallCost,energyUnits}=require('../simulation/twinleaf/2026-11/agent31-thorns-wall-clock.cjs');
test('deny unready Thorns, not funded Thorns or damaged exposed V',()=>{
 const x={active:'Shadow Rider Calyrex V CRE',psychic:1,damage:0,opponentRows:[['Speed Lightning Energy']],stadium:'Tropical Beach',toolNames:[]};
 assert.equal(holdMist(x),true);assert.equal(holdMist({...x,opponentRows:[['Speed Lightning Energy','Double Colorless Energy']]}),false);
 assert.equal(holdMist({...x,damage:140}),false);assert.equal(holdMist({...x,stadium:'Thunder Mountain Prism Star',opponentRows:[['Double Colorless Energy']]}),false);
 assert.equal(energyUnits(['Double Colorless Energy'],'Temple of Sinnoh'),1);assert.equal(wallCost('Wondrous Labyrinth Prism Star'),3);
});
