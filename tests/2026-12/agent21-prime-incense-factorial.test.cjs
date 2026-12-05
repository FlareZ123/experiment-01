'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const {ARMS,BLOCKS,options}=require('../../simulation/twinleaf/2026-12/agent21-prime-incense-factorial.cjs');
test('full factorial 88 fresh cells, distinct seed blocks and both Drago responses',()=>{
 assert.equal(BLOCKS.length*2*ARMS.length,88);
 assert.equal(new Set(BLOCKS.map(x=>x.rank+':'+x.seed+':'+x.source)).size,11);
 assert.equal(new Set(ARMS).size,4);
 for(const b of BLOCKS)for(const seat of [0,1]){
  const x=options(b.rank,b.seed,b.source,seat,'x');
  assert.equal(x.alignCandidateTo,'catchPenny');
  assert.equal(x.captureTrace,true);
  assert.deepEqual(x.arms,ARMS);
  assert.equal(x.regidragoPilot,b.source==='thorns4'?false:b.source);
  assert.equal(x.thornsPilot,b.source==='thorns4'?'v4':false);
 }
 assert.throws(()=>options(10,0,'v3',0,'x'));
 assert.throws(()=>options(10,BLOCKS[0].seed,'v3',2,'x'));
});
