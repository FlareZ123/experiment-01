'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {expected,options,summarize}=require('../simulation/twinleaf/2026-12/agent31-first-attack-v5-design.cjs');
const fixture=()=>expected().map(r=>({...r,status:'win',researchSha:'r',twinleafGitlink:'t',deckHashes:[r.arm,r.source],firstTurnSlot:0,firstAttackAudit:[]}));
test('72 registered cells use disjoint development, validation and control seeds',()=>{
  const rows=expected();
  assert.equal(rows.length,72);
  assert.equal(new Set(rows.map(r=>r.seed)).size,9);
  assert.equal(rows.filter(r=>r.cohort==='development').length,32);
  assert.equal(rows.filter(r=>r.cohort==='validation').length,32);
  assert.equal(rows.filter(r=>r.cohort==='control').length,8);
});
test('both candidates use v5 source on ranks 10/32 and v15 candidate stack in every cohort',()=>{
  for(const cohort of ['development','validation'])for(const rank of [10,32])
    for(const arm of ['labLean','fabaLoop'])for(const mode of ['off','on']){
      const seed=expected().find(r=>r.cohort===cohort&&r.rank===rank&&r.arm===arm&&r.mode===mode).seed;
      const o=options(cohort,rank,seed,0,arm,mode,'/tmp/test');
      assert.equal(o.regidragoPilot,'v5');assert.equal(o.thornsPilot,false);
      assert.equal(o.firstAttackDenial,mode==='on');assert.equal(o.pressurePolicy,'v15');
      assert.equal(o.connectorV16,true);assert.equal(o.captureTrace,true);
    }
});
test('Thorns control keeps common candidate stack but no Regidrago source pilot',()=>{
  const o=options('control',24,731590860,0,'labLean','on','/tmp/test');
  assert.equal(o.regidragoPilot,false);assert.equal(o.thornsPilot,'v4');
  assert.equal(o.firstAttackDenial,true);assert.equal(o.pressurePolicy,'v15');
});
test('readout preserves paired cells and exposes activation counts',()=>{
  const rows=fixture(),s=summarize(rows);
  assert.equal(s.expected,72);assert.equal(s.observed,72);assert.equal(s.missing.length,0);
  assert.ok(s.groups.every(g=>g.modes.off.attempted===g.modes.on.attempted));
  rows.find(r=>r.cohort==='validation'&&r.rank===10&&r.seat===0&&r.arm==='labLean'&&r.mode==='on').firstAttackAudit=[{why:'first-attack-denial-fund-active'}];
  const activated=summarize(rows).groups.find(g=>g.cohort==='validation'&&g.rank===10&&g.arm==='labLean');
  assert.equal(activated.modes.on.activationCells,1);assert.equal(activated.modes.on.activationEvents,1);
});
test('reject duplicate cells and mismatched paired deck/first-turn state',()=>{
  let rows=fixture();assert.throws(()=>summarize([...rows,rows[0]]),/duplicate/);
  rows=fixture();const on=rows.find(r=>r.cohort==='development'&&r.rank===10&&r.seed===2407685044&&r.seat===0&&r.arm==='labLean'&&r.mode==='on');
  on.deckHashes=['different','v5'];assert.throws(()=>summarize(rows),/paired deck/);
  rows=fixture();rows[0].researchSha='other';assert.throws(()=>summarize(rows),/revisions/);
});
test('unresolved games remain unresolved and missing cells are not wins',()=>{
  const rows=fixture();rows[0].status='unresolved';rows.pop();
  const s=summarize(rows);assert.equal(s.groups[0].modes.off.unresolved,1);assert.equal(s.missing.length,1);
});
