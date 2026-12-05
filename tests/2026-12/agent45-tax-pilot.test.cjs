'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {targetTax,chooseSearch}=require('../../simulation/twinleaf/2026-11/agent45-tax-pilot.cjs');
test('Ariados early public VSTAR relevance',()=>{assert.equal(targetTax('ariados',{enemyNames:['Regidrago V'],turn:2}),true);assert.equal(targetTax('ariados',{enemyNames:['Iron Thorns ex'],turn:2}),false);assert.equal(targetTax('ariados',{enemyNames:['Regidrago V'],turn:2,blocked:true}),false)});
test('Espathra grass-weak conversion relevance',()=>{assert.equal(targetTax('espathra',{enemyNames:['Mega Absol ex'],grassWeak:true,turn:3}),true);assert.equal(targetTax('espathra',{enemyNames:['Mega Absol ex'],grassWeak:true,turn:9}),false)});
test('connector selection preserves core and bench, no duplicate search',()=>{const x={want:true,core:true,space:true,basicUnknown:2,evoUnknown:2};assert.deepEqual(chooseSearch(x,'ariados'),{card:'Level Ball',target:'Spinarak SIT'});assert.deepEqual(chooseSearch({...x,basic:true},'ariados'),{card:'Level Ball',target:'Ariados SIT'});assert.equal(chooseSearch({...x,core:false},'ariados'),null);assert.equal(chooseSearch({...x,basic:true,heldEvo:true},'espathra'),null)});
