'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {plan}=require('../simulation/twinleaf/2026-11/agent31-acerola-denial.cjs');
const MAX='Shadow Rider Calyrex VMAX CRE';
const x={turn:5,support:true,held:['Acerola'],discard:[],items:true,own:[{name:MAX,active:true,index:-1,damage:160,hp:320,energy:3},{name:MAX,active:false,index:0,damage:0,hp:320,energy:4}],fieldP:7,benchCount:6,oppThreat:200,oppRemaining:180,oppPrizes:3,oppDragon:false,fairy:false,stadium:'',terminal:false};
test('bounce denies threatened three prizes while retaining funded replacement',()=>{const r=plan(x);assert.equal(r.a.index,-1);assert.equal(r.b.index,0);assert.equal(r.lower,100);});
test('no denial without a credible next attack or near terminal',()=>{assert.equal(plan({...x,terminal:true}),null);assert.equal(plan({...x,oppThreat:100}),null);assert.equal(plan({...x,own:[x.own[0],{...x.own[1],energy:1}]}),null);assert.equal(plan({...x,fieldP:4}),null);});
test('VS Seeker is conditional on visible discard and item access',()=>{assert.equal(plan({...x,held:['VS Seeker'],discard:['Acerola']}).access,'VS Seeker');assert.equal(plan({...x,held:['VS Seeker'],discard:['Acerola'],items:false}),null);});
