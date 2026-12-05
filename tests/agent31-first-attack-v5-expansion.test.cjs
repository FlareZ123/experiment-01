'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {ARMS,MODES,seeds,expected,options,summarize}=require('../simulation/twinleaf/2026-12/agent31-first-attack-v5-expansion-design.cjs');
const fixture=()=>expected().map(r=>({...r,status:'win',researchSha:'r',twinleafGitlink:'t',deckHashes:[r.arm,'drago-v5'],firstTurnSlot:0,firstAttackAudit:[]}));
test('96 new rank-10 cells cover three candidates, two cohorts, both seats and paired modes',()=>{
  const rows=expected();assert.equal(rows.length,96);assert.deepEqual(ARMS,['leanGlasses','labLean','fabaLoop']);
  assert.equal(new Set(rows.map(r=>r.seed)).size,8);
  assert.equal(rows.filter(r=>r.cohort==='development').length,48);
  assert.equal(rows.filter(r=>r.cohort==='validation').length,48);
  assert.equal(seeds.development[10].length,4);assert.equal(seeds.validation[10].length,4);
});
test('new seed registry is disjoint from the initial first-attack v5 screen',()=>{
  const base=require('../simulation/twinleaf/2026-12/agent31-first-attack-v5-design.cjs');
  const old=new Set(base.expected().map(r=>r.seed));
  assert.ok(expected().every(r=>!old.has(r.seed)));
});
test('each candidate uses the same v5 opponent and policy stack with redirect toggled only',()=>{
  for(const cohort of ['development','validation'])for(const seed of seeds[cohort][10])
    for(const seat of [0,1])for(const arm of ARMS)for(const mode of MODES){
      const o=options(cohort,seed,seat,arm,mode,'/tmp/test');
      assert.equal(o.regidragoPilot,'v5');assert.equal(o.firstAttackDenial,mode==='on');
      assert.deepEqual(o.arms,[arm]);assert.equal(o.pressurePolicy,'v15');
      assert.equal(o.connectorV16,true);assert.equal(o.captureTrace,true);
    }
});
test('readout pairs off/on, counts activations and rejects changed deck hashes',()=>{
  const rows=fixture(),s=summarize(rows);
  assert.equal(s.expected,96);assert.equal(s.observed,96);assert.equal(s.missing.length,0);
  assert.ok(s.groups.every(g=>g.modes.off.attempted===g.modes.on.attempted));
  const on=rows.find(r=>r.cohort==='development'&&r.seed===2974978756&&r.seat===0&&r.arm==='leanGlasses'&&r.mode==='on');
  on.firstAttackAudit=[{why:'first-attack-denial-fund-active'}];
  assert.equal(summarize(rows).groups.find(g=>g.cohort==='development'&&g.arm==='leanGlasses').modes.on.activationCells,1);
  on.deckHashes=['changed','drago-v5'];assert.throws(()=>summarize(rows),/paired deck/);
});
test('unresolved games are not counted as wins',()=>{
  const rows=fixture();rows[0].status='unresolved';const s=summarize(rows);
  assert.equal(s.groups[0].modes.off.unresolved,1);
});
