'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {barrierThreat,selectLowPrize}=require('../simulation/twinleaf/2026-12/agent48-bench-barrier.cjs');
const state={source:[{name:'Pikachu',energy:['Unit Energy LPM']},{name:'Voltorb',energy:[]}],discard:['Reversal Energy','Reversal Energy','Counter Energy','Counter Energy','Unit Energy LPM'],sourcePrizes:6,candidatePrizes:6};
test('real visible Raichu burst triggers Bench Barrier, not weak arbitrary Energy',()=>{
 assert.deepEqual(barrierThreat(state),{raichu:true,dragon:false,threat:true,packets:12});
 assert.equal(barrierThreat({...state,discard:[]}).threat,false);
});
test('Kyurem actual damage is distinct from Dragapult damage counters',()=>{
 const s={...state,source:[{name:'Regidrago VSTAR',energy:[]}],discard:['Kyurem']};
 assert.equal(barrierThreat(s).dragon,true);
 assert.equal(barrierThreat({...s,discard:['Dragapult ex']}).threat,false);
});
test('protect the Mime and multi-prize engine; prefer Wobbuffet vs Electrode',()=>{
 const b=['Shadow Rider Calyrex VMAX','Mr. Mime','Girafarig','Mimikyu','Wobbuffet'];
 assert.equal(selectLowPrize(b,true).i,4);
 assert.equal(selectLowPrize(b,true,i=>i!==4).i,3);
 assert.equal(selectLowPrize(b,false).i,3);
 assert.equal(selectLowPrize(['Shadow Rider Calyrex VMAX'],true),null);
});
