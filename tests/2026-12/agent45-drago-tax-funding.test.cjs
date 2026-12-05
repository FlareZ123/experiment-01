'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {apexFunding,taxedApexFunding,publicTaxAmount}=require('../../simulation/twinleaf/2026-11/agent48-regidrago-native-pilot.cjs');
const G='Grass Energy',F='Fire Energy',D='Double Dragon Energy';
test('zero-tax matches old colored funding',()=>{for(const x of [[],[G],[D],[G,D],[G,G,F],[G,F,D],[D,D],[G,G,F,D]])for(const t of [false,true]){const a=apexFunding(x,t),b=taxedApexFunding(x,t,0);assert.equal(a.missing,b.missing);assert.equal(a.ready,b.ready);}});
test('one additional generic unit is not double-counted',()=>{assert.equal(taxedApexFunding([G,D],false,1).missing,1);assert.equal(taxedApexFunding([G,F,D],false,1).missing,0);assert.equal(taxedApexFunding([G,G,F],false,1).missing,1);assert.equal(taxedApexFunding([D,D],false,1).missing,0);assert.equal(taxedApexFunding([G,G,F,D],true,1).missing,0);assert.equal(taxedApexFunding([G,F,D],true,1).missing,1);});
test('taxes stack across distinct sources, Ariados represented once',()=>{assert.equal(publicTaxAmount({ariados:true,espathra:true,wondrous:true}),3);assert.equal(taxedApexFunding([G,F,D],false,2).missing,1);});
