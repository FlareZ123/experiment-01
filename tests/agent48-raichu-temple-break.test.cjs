'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {breakTemplePlan}=require('../simulation/twinleaf/2026-12/agent48-raichu-temple-break.cjs');
const visible={stadium:'Temple of Sinnoh',source:[{name:'Pikachu',energy:['Unit Energy LPM']},{name:'Voltorb',energy:[]}],discard:['Reversal Energy','Reversal Energy','Reversal Energy','Counter Energy','Unit Energy LPM'],sourcePrizes:6,candidatePrizes:6,heldStadium:false,marshadowBench:2,marshadowHeld:false,marshadowDiscard:false,emptyBench:4,recovery:false};
test('original visible benched Marshadow answers Temple before real twelve-packet bomb',()=>{
 const p=breakTemplePlan(visible);assert.equal(p.kind,'resetting-hole');assert.equal(p.index,2);assert.equal(p.forecast.potential,13);
});
test('held stadium is preferred to spending one-use Marshadow',()=>{
 assert.equal(breakTemplePlan({...visible,heldStadium:true}).kind,'stadium');
});
test('recover or bench Marshadow only with actual empty space and known copy',()=>{
 assert.equal(breakTemplePlan({...visible,marshadowBench:-1,marshadowHeld:true}).kind,'bench-marshadow');
 assert.equal(breakTemplePlan({...visible,marshadowBench:-1,marshadowDiscard:true,recovery:true}).kind,'recover-marshadow');
 assert.equal(breakTemplePlan({...visible,marshadowBench:-1,marshadowDiscard:true,recovery:true,emptyBench:-1}),null);
});
test('do not expend a one-use answer before material public burst',()=>{
 assert.equal(breakTemplePlan({...visible,discard:[]}),null);
 assert.equal(breakTemplePlan({...visible,stadium:'Silent Lab'}),null);
});
