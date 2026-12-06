'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {setupOrder,bombPlan,prizes}=require('../simulation/twinleaf/2026-11/agent10-rank31-source-pilot.cjs');
const c=fullName=>({fullName,stage:0});
test('funded Chimecho opens instead of Alakazam; Koffing held',()=>{
 const h=['Radiant Alakazam SIT','Chimecho CIN','Duskull PRE','Psychic Energy MEE','Koffing CEC'].map(c);
 assert.deepEqual(setupOrder(h,x=>!x.fullName.includes('Energy')).map(x=>x.fullName),['Chimecho CIN','Duskull PRE','Radiant Alakazam SIT']);
});
test('singleton Koffing remains legal active',()=>assert.deepEqual(setupOrder([c('Koffing CEC')]),[c('Koffing CEC')]));
test('bomb takes multi-prize knockout, not nonlethal or losing sacrifice',()=>{
 const targets=[{hp:50,prizes:1},{hp:130,prizes:2},{hp:140,prizes:3}];
 assert.equal(bombPlan({ownPrizes:3,oppPrizes:2,budget:130,targets}),targets[1]);
 assert.equal(bombPlan({ownPrizes:3,oppPrizes:1,budget:130,targets}),null);
 assert.equal(bombPlan({ownPrizes:1,oppPrizes:2,budget:50,targets}),targets[0]);
 assert.equal(bombPlan({ownPrizes:3,oppPrizes:2,budget:50,targets}),null);
});
test('prize classification',()=>{assert.equal(prizes(c('Shadow Rider Calyrex VMAX CRE')),3);assert.equal(prizes(c('Shadow Rider Calyrex V CRE')),2);assert.equal(prizes(c('Mimikyu PAL')),1);});
