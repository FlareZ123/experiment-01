'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {shouldPromote}=require('../../simulation/twinleaf/2026-11/agent45-girafarig-promotion.cjs');
const base={stadium:'Dimension Valley',baseline:'Shadow Rider Calyrex VMAX CRE',baselinePsychic:0,enemy:'Regidrago VSTAR SIT',enemyDDE:true,discard:['Dragapult ex','Kyurem'],ownPsychic:3,ownPrizes:4,enemyPrizes:3,otherReady:false,girHP:60};
test('public discard payload pair with stranded engine',()=>assert.equal(shouldPromote(base),true));
test('preserve immediate attack, terminal pressure, duplicates and nonmatching states',()=>{
 for(const patch of [{stadium:'Temple of Sinnoh'},{baselinePsychic:1},{enemyDDE:false},{enemy:'Regidrago V SIT'},{discard:['Dragapult ex']},{discard:['Dragapult ex','Kyurem','Kyurem']},{ownPsychic:0},{otherReady:true},{ownPrizes:2},{enemyPrizes:1},{girHP:0}])assert.equal(shouldPromote({...base,...patch}),false,JSON.stringify(patch));
});
