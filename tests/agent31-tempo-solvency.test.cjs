'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {guard,readyPrinted}=require('../simulation/twinleaf/2026-11/agent31-tempo-solvency.cjs');
const x={attack:'Ghost Eye',legal:true,estimatedKO:true,card:'Prime Catcher',retreatSpent:true,benchReady:false,deck:29,prizes:6,targetPrizes:1};
test('same-turn mandatory self-switch cannot strand a ready one-hit attacker',()=>{
 assert.equal(guard(x),'stranding-switch');assert.equal(guard({...x,benchReady:true}),null);assert.equal(guard({...x,retreatSpent:false}),null);assert.equal(guard({...x,legal:false}),null);assert.equal(guard({...x,estimatedKO:false}),null);assert.equal(guard(x,'stock'),null);
});
test('preserve last mandatory draw when current KO does not end game',()=>{
 const y={...x,card:'Arven',attack:'Max Geist',deck:1,prizes:2};
 assert.equal(guard(y),'last-draw-preservation');assert.equal(guard({...y,deck:3}),null);assert.equal(guard({...y,prizes:1}),null);assert.equal(guard({...y,card:null,ability:'Underworld Door',deck:2}),'last-draw-preservation');
 assert.equal(guard({...y,card:'Penny'}),null);assert.equal(guard(y,'gust'),null);
});
test('printed costs reserve actual psychic requirement under Valley',()=>{
 assert.equal(readyPrinted([5,9],1,1,5,9,1),true);assert.equal(readyPrinted([5,5,5],2,2,5,9,1),false);assert.equal(readyPrinted([9,9,9],1,2,5,9,1),true);assert.equal(readyPrinted([1],2,2,5,9,1),false);
});
