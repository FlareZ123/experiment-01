'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {ARMS,seeds,expected,options,summarize}=require('../simulation/twinleaf/2026-12/agent31-source-portfolio-v6-design.cjs');
const fixture=()=>expected().map(r=>({...r,status:'win',researchSha:'r',twinleafGitlink:'t',deckHashes:[r.arm,'v6']}));
test('48 v6 cells cover both Drago ranks, two cohorts, three arms and both seats',()=>{
 const rows=expected();assert.equal(rows.length,48);assert.deepEqual(ARMS,['labLean','fabaLoop','fangV16e']);
 assert.equal(new Set(rows.map(r=>r.seed)).size,8);
 assert.equal(rows.filter(r=>r.cohort==='development').length,24);
 assert.equal(rows.filter(r=>r.cohort==='validation').length,24);
});
test('registered source policy is corrected v6 with the shared candidate stack',()=>{
 const o=options('development',10,170315882,1,'labLean','/tmp/test');
 assert.equal(o.regidragoPilot,'v6');assert.equal(o.energyPromptRepair,true);
 assert.equal(o.pressurePolicy,'v15');assert.equal(o.connectorV16,true);
 assert.equal(o.strandedEngine,'combined');
});
test('summary rejects missing or duplicate cells and mixed revisions',()=>{
 const rows=fixture();assert.equal(summarize(rows).missing.length,0);
 assert.throws(()=>summarize([...rows,rows[0]]),/duplicate/);
 rows[0].researchSha='other';assert.throws(()=>summarize(rows),/revisions/);
});
test('unresolved cells are preserved without being treated as missing deck hashes',()=>{
 const rows=fixture();rows[0].status='unresolved';delete rows[0].deckHashes;
 const s=summarize(rows);assert.equal(s.groups[0].unresolved,1);
});
