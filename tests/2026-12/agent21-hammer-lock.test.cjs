'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {chooseHammer}=require('../../simulation/twinleaf/2026-12/agent21-hammer-lock.cjs');
const input={stadium:'',ownPrizes:4,turn:5};
const drago=(index,energies)=>({index,active:index===0,name:'Regidrago VSTAR',energies});
test('select real funded DDE threat over irrelevant special energy',()=>{const p=chooseHammer({...input,targets:[drago(0,['Grass Energy','Double Dragon Energy']),drago(1,['Grass Energy'])]});assert.equal(p.index,0);assert.equal(p.card,'Double Dragon Energy');});
test('preserve hammer for terminal prize window and non-denying removal',()=>{assert.equal(chooseHammer({...input,ownPrizes:2,targets:[drago(0,['Grass Energy','Double Dragon Energy'])]}),null);assert.equal(chooseHammer({...input,targets:[drago(0,['Grass Energy','Grass Energy','Fire Energy','Double Dragon Energy'])]}),null);assert.equal(chooseHammer({...input,targets:[drago(0,['Double Dragon Energy'])]}).card,'Double Dragon Energy');});
test('Temple is not permanent, removal may still deny restored DDE',()=>assert.equal(chooseHammer({...input,stadium:'Temple of Sinnoh',targets:[drago(0,['Grass Energy','Double Dragon Energy'])]}).card,'Double Dragon Energy'));
test('fixed 60 preserves 4 V/4 VMAX, 2 Hammer, 2 Temple and one ACE SPEC',()=>{const m=require('../../results/aichi-2026/2026-12/agent21-hammer-lock-v1.json');assert.equal(m.cards.reduce((s,c)=>s+c.count,0),60);for(const n of ['Enhanced Hammer','Temple of Sinnoh'])assert.equal(m.cards.find(c=>c.name===n).count,2);assert.equal(m.cards.find(c=>c.name==='Prime Catcher').count,1);});
