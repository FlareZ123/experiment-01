'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {sameReplay,matchedBranch,resultStatus}=require('../simulation/twinleaf/2026-12/agent37-opening-fork-panel.cjs');
const g={finished:true,winner:0,endReason:'prizes',firstTurnSlot:0,deckHashes:['a','b'],rootActionLedger:[{actionOrdinal:0,action:'a'},{actionOrdinal:1,action:'b'}]};
test('observation-only replay must preserve native ledger, actor digest, and result',()=>{
 const a={game:g,prefix:'p'};assert.equal(sameReplay(a,{...a}),true);
 assert.equal(sameReplay(a,{...a,prefix:'q'}),false);
 assert.equal(sameReplay(a,{...a,game:{...g,winner:1}}),false);
 assert.equal(sameReplay(a,{...a,game:{...g,rootActionLedger:[]}}),false);
});
test('fork requires accepted intervention and matched pre-root native ledger',()=>{
 const a={game:g},b={game:{...g,rootActionLedger:[g.rootActionLedger[0],{actionOrdinal:1,action:'c'}]},matched:true,accepted:true};
 assert.equal(matchedBranch(a,b,{ordinal:1}),true);
 assert.equal(matchedBranch(a,{...b,accepted:false},{ordinal:1}),false);
 assert.equal(matchedBranch(a,b,{ordinal:2}),false);
 assert.equal(matchedBranch(a,{...b,game:{...b.game,firstTurnSlot:1}},{ordinal:1}),false);
 assert.equal(resultStatus(g,0),'win');assert.equal(resultStatus(g,1),'loss');assert.equal(resultStatus({},0),'unresolved');
});
