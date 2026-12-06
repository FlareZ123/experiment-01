'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {SEEDS,ARMS,options}=require('../simulation/twinleaf/2026-12/agent8-budew-factor-panel.cjs');
const parent=require('../results/aichi-2026/2026-12/agent31-lab-lean-v1.json'),nest=require('../results/aichi-2026/2026-12/agent8-nest-only-v1.json'),bud=require('../results/aichi-2026/2026-12/agent8-budew-only-v1.json'),thin=require('../results/aichi-2026/2026-12/agent8-budew-thin-v1.json');
const counts=d=>Object.fromEntries(d.cards.map(c=>[c.name,c.count]));
test('two exact factorial substitutions independently reconstruct thin',()=>{const p=counts(parent),n=counts(nest),b=counts(bud),t=counts(thin);for(const k of new Set([...Object.keys(p),...Object.keys(n),...Object.keys(b),...Object.keys(t)]))assert.equal((p[k]||0)+(t[k]||0),(n[k]||0)+(b[k]||0));for(const d of [parent,nest,bud,thin])assert.equal(d.cards.reduce((s,c)=>s+c.count,0),60);});
test('fresh 64-cell matrix and source policy for ranks12/18',()=>{assert.equal(Object.values(SEEDS).flat().length*2*ARMS.length,64);for(const rank of [12,18]){const x=options(rank,SEEDS[rank][0],1,'budewOnly','/tmp/test');assert.equal(x.rank,rank);assert.equal(x.regidragoPilot,'v6');assert.equal(x.alignCandidateTo,'labLean');assert.equal(x.captureTrace,false);}});
