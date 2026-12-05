'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {firstAttackRedirect}=require('../simulation/twinleaf/2026-11/agent31-first-attack-denial.cjs');
const {ARMS,seeds,expected,options,summarize}=require('../simulation/twinleaf/2026-12/agent31-first-attack-v6-v2-design.cjs');
const base={turn:2,action:'PlayCardAction',card:'Psychic Energy',active:'Shadow Rider Calyrex V CRE',target:"Lillie's Clefairy ex JTG",activeP:0,targetP:0,backupV:true,manual:true,stadium:'',valleyAccessible:false,extraAttachment:false,dragonMissing:[2],otherReady:false};
test('v2 permits the two-unit diagnostic and rejects one-unit false positives',()=>{
  assert.equal(firstAttackRedirect({...base,dragonMissing:[2]},2),true);
  assert.equal(firstAttackRedirect({...base,dragonMissing:[1,3]},2),false);
  assert.equal(firstAttackRedirect({...base,dragonMissing:[1]},2),false);
  assert.equal(firstAttackRedirect({...base,dragonMissing:[2,2]},2),true);
});
test('132 cells include three diagnostic, four development and four validation seeds',()=>{
  const rows=expected();assert.equal(rows.length,132);assert.deepEqual(ARMS,['leanGlasses','labLean','fabaLoop']);
  assert.equal(new Set(rows.map(r=>r.seed)).size,11);
  assert.equal(rows.filter(r=>r.cohort==='diagnostic').length,36);
  assert.equal(rows.filter(r=>r.cohort==='development').length,48);
  assert.equal(rows.filter(r=>r.cohort==='validation').length,48);
  assert.deepEqual(seeds.diagnostic[10],[2407685044,3483562014,1794192155]);
});
test('all candidate arms use corrected v6 opponent and only v2 toggle',()=>{
  for(const cohort of ['diagnostic','development','validation'])for(const seed of seeds[cohort][10])
    for(const seat of [0,1])for(const arm of ARMS)for(const mode of ['off','on']){
      const o=options(cohort,seed,seat,arm,mode,'/tmp/test');
      assert.equal(o.regidragoPilot,'v6');assert.equal(o.firstAttackDenial,false);
      assert.equal(o.firstAttackDenialV2,mode==='on');assert.deepEqual(o.arms,[arm]);
    }
});
test('summary preserves paired hashes and counts v2 activation separately',()=>{
  const rows=expected().map(r=>({...r,status:'win',researchSha:'r',twinleafGitlink:'t',deckHashes:[r.arm,'drago-v6'],firstTurnSlot:0,firstAttackAudit:[]}));
  let s=summarize(rows);assert.equal(s.expected,132);assert.equal(s.observed,132);assert.equal(s.missing.length,0);
  rows.find(r=>r.cohort==='diagnostic'&&r.seed===2407685044&&r.seat===0&&r.arm==='leanGlasses'&&r.mode==='on').firstAttackAudit=[{why:'first-attack-denial-fund-active-v2'}];
  s=summarize(rows);assert.equal(s.groups.find(g=>g.cohort==='diagnostic'&&g.arm==='leanGlasses').modes.on.activationCells,1);
  rows.find(r=>r.cohort==='diagnostic'&&r.seed===2407685044&&r.seat===0&&r.arm==='leanGlasses'&&r.mode==='on').deckHashes=['changed','drago-v6'];
  assert.throws(()=>summarize(rows),/paired deck/);
});
