'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {expected,report}=require('../simulation/twinleaf/2026-12/agent31-dimension-breach-design.cjs');
const rows=()=>expected().map(r=>({...r,status:'loss',researchSha:'r',twinleafGitlink:'p',firstTurnSlot:0,deckHashes:r.seat===0?[r.arm==='breachGeneric'||r.arm==='breachOne'?'same':r.arm,'opp']:['opp',r.arm==='breachGeneric'||r.arm==='breachOne'?'same':r.arm],audit:[]}));
test('100 cells, distinct roles and no hidden selection',()=>{const r=report(rows());assert.equal(r.expected,100);assert.equal(r.missing.length,0);assert.equal(r.groups.length,6);});
test('unresolved not win, reports missing and rejects duplicates',()=>{const x=rows();x[0].status='unresolved';const r=report(x);assert.equal(r.groups[0].byArm.labLean.unresolved,1);assert.equal(report(x.slice(1)).missing.length,1);assert.throws(()=>report([...x,x[0]]),/duplicate/);});
test('same-list and opponent pairing require exact input identity',()=>{const x=rows();x.find(r=>r.arm==='breachOne').deckHashes[0]='changed';assert.throws(()=>report(x),/same-list mismatch/);});
