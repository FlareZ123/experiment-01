'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {redirectHost:r}=require('../simulation/twinleaf/2026-11/agent10-rank31-evolution-guard.cjs');
const base={source:'Shadow Rider Calyrex VMAX CRE',target:{damage:200,protected:false},alternatives:[{name:'Shadow Rider Calyrex V CRE',damage:0,protected:true,energy:1,legal:true}],threat:true,ownPrizes:6,oppPrizes:6};
test('redirect the 200 damage active V into a healthy legal V host',()=>a.equal(r(base).damage,0));
test('keep legal evolution without credible blast threat, with Hood, or without alternative',()=>{a.equal(r({...base,threat:false}),null);a.equal(r({...base,target:{damage:200,protected:true}}),null);a.equal(r({...base,alternatives:[]}),null);a.equal(r({...base,target:{damage:150,protected:false}}),null);});
test('never redirect into an illegal evolution',()=>a.equal(r({...base,alternatives:[{...base.alternatives[0],legal:false}]}),null));
