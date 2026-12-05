'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {preferWobStarter}=require('../../simulation/twinleaf/2026-11/agent48-shadow-rider-engine-pilot.cjs');
const W='Wobbuffet PHF',V='Shadow Rider Calyrex V CRE',F='Fog Crystal CRE',M='Float Stone BKT',L='Latias ex SSP';
test('prefer Wob only with independent hand-visible engine and mobility access',()=>{for(const h of [[W,V,M],[W,V,F],[W,F,F],[W,F,L]])assert.equal(preferWobStarter(h),true);for(const h of [[W,V],[W,F],[W,'Mysterious Treasure FLI'],[V,F,M],[W]])assert.equal(preferWobStarter(h),false);});
test('fixed 60 preserves 4 V/4 VMAX, three Wobbuffet and one ACE SPEC',()=>{const m=require('../../results/aichi-2026/2026-12/agent21-wob-lock-v1.json');assert.equal(m.cards.reduce((s,c)=>s+c.count,0),60);assert.equal(m.cards.find(c=>c.name==='Wobbuffet').count,3);assert.equal(m.cards.find(c=>c.name==='Shadow Rider Calyrex V').count,4);assert.equal(m.cards.find(c=>c.name==='Shadow Rider Calyrex VMAX').count,4);assert.equal(m.cards.find(c=>c.name==='Prime Catcher').count,1);});
