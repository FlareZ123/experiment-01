'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {patternProbability,openingBasicProfile,onlyBasicCategoryOpeningProbability}=require('../../results/aichi-2026/2026-11/agent10-counter-als-prize-collapse.cjs');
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

test('non-Basic-cut sensitivity distinguishes Mimikyu and Dialga redundancy',()=>{
  const base=openingBasicProfile({multiPrizeBasics:10,singlePrizeBasics:4});
  const m2=openingBasicProfile({multiPrizeBasics:10,singlePrizeBasics:5});
  const d2=openingBasicProfile({multiPrizeBasics:11,singlePrizeBasics:4});
  assert.ok(Math.abs(base.conditionalNoSinglePrizeBasic*100-53.62255586592178)<1e-10);
  assert.ok(Math.abs(m2.conditionalNoSinglePrizeBasic*100-46.22520115025997)<1e-10);
  assert.ok(Math.abs(d2.conditionalNoSinglePrizeBasic*100-54.73087983268946)<1e-10);
  const d2Only=onlyBasicCategoryOpeningProbability({targetCopies:2,otherBasicCopies:13});
  const m2Only=onlyBasicCategoryOpeningProbability({targetCopies:1,otherBasicCopies:14});
  assert.ok(Math.abs(d2Only.conditionalTargetOnlyBasic*100-5.138050561090616)<1e-10);
  assert.ok(Math.abs(m2Only.conditionalTargetOnlyBasic*100-2.3897909586467985)<1e-10);
});

test('matched challengers remove Trevenant & Dusknoir-GX and retain 14 Basics',()=>{
  const m2=openingBasicProfile({multiPrizeBasics:9,singlePrizeBasics:5});
  const d2=openingBasicProfile({multiPrizeBasics:10,singlePrizeBasics:4});
  assert.ok(Math.abs(m2.validOpeningProbability*100-86.14093191287199)<1e-10);
  assert.ok(Math.abs(d2.validOpeningProbability*100-86.14093191287199)<1e-10);
  assert.ok(Math.abs(m2.conditionalNoSinglePrizeBasic*100-44.90863263395124)<1e-10);
  assert.ok(Math.abs(d2.conditionalNoSinglePrizeBasic*100-53.62255586592178)<1e-10);
  const duplicateOnly=onlyBasicCategoryOpeningProbability({targetCopies:2,otherBasicCopies:12});
  const singletonOnly=onlyBasicCategoryOpeningProbability({targetCopies:1,otherBasicCopies:13});
  assert.ok(Math.abs(duplicateOnly.conditionalTargetOnlyBasic*100-6.043121508379888)<1e-10);
  assert.ok(Math.abs(singletonOnly.conditionalTargetOnlyBasic*100-2.815545248222448)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','M','D','H'],{basicCount:14}))-0.939892897494078)<1e-10);
  assert.ok(Math.abs(pct(patternProbability(['M','D','D','H'],{basicCount:14}))-0.939892897494078)<1e-10);
});
