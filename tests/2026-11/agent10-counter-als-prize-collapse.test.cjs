'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {patternProbability}=require('../../results/aichi-2026/2026-11/agent10-counter-als-prize-collapse.cjs');
const pct=row=>row.conditionalPrizeCollapse*100;

test('original singleton baseline and recovery-outlet results remain stable',()=>{
  assert.ok(Math.abs(pct(patternProbability(['M','D','H']))-2.366909103369581)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','D','H','H']))-0.219491873859848)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','D','H','G']))-0.219491873859848)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','D','H','H','H']))-0.014663259083)<1e-10);
});

test('duplicate essential copies reduce all-copies-prized exposure',()=>{
  assert.ok(Math.abs(pct(patternProbability(['M','M','D','H'],{basicCount:15}))-0.943572969824183)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','D','D','H'],{basicCount:15}))-0.943572969824183)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','M','D','D','H'],{basicCount:16}))-0.116595658513776)<1e-10);
});

test('a duplicate essential plus second recovery outlet compounds the benefit',()=>{
  assert.ok(Math.abs(pct(patternProbability(['M','M','D','H','H'],{basicCount:15}))-0.066661684930704)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','D','D','H','H'],{basicCount:15}))-0.066661684930704)<1e-10);
});

test('basic-cut variants retain the original accepted-opening probability',()=>{
  const base=patternProbability(['M','D','H']);
  const duplicate=patternProbability(['M','M','D','H'],{basicCount:14});
  assert.ok(Math.abs(base.acceptedOpeningProbability-duplicate.acceptedOpeningProbability)<1e-12);
  assert.ok(Math.abs(pct(duplicate)-0.939892897494078)<1e-10);
});

test('invalid structural patterns fail closed',()=>{
  assert.throws(()=>patternProbability(['M','H']));
  assert.throws(()=>patternProbability(['M','D','X']));
  assert.throws(()=>patternProbability(['M','M','D','H'],{basicCount:2}));
});
