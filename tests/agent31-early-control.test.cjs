'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {earlyControlSignals,earlyControlSeen,installEarlyControl,controlSeen}=require('../simulation/twinleaf/2026-11/agent48-stall-resilience.cjs');
const {controlResourceProtected}=require('../simulation/twinleaf/2026-11/agent48-control-mobility.cjs');
test('Bunnelby and dedicated energy/mill denial are early evidence, unlike generic Mimikyu or Wobbuffet',()=>{
 assert.deepEqual(earlyControlSignals(['Bunnelby PRC'],['Bunnelby']),['Bunnelby PRC']);
 assert.deepEqual(earlyControlSignals(['Wobbuffet PHF','Mimikyu PAL'],['Wobbuffet','Mimikyu']),[]);
 assert.deepEqual(earlyControlSignals([],['Plumeria']),['Plumeria']);
 assert.deepEqual(earlyControlSignals([],['Faba']),[]);
});
test('early control marking applies only to candidate and opt-in decoder, persists after visible signal leaves play',()=>{
 const own={id:101},op={id:202,active:{getPokemonCard:()=>({name:'Bunnelby',fullName:'Bunnelby PRC'})},bench:[]};
 const state={players:[own,op],turn:1};
 assert.equal(controlSeen(state,own),false);
 const ai={decodeNextAction(s){return [controlSeen(s,own),earlyControlSeen(s,op)]}};
 const audit=installEarlyControl(ai,0);
 assert.deepEqual(ai.decodeNextAction(state),[true,false]);
 op.active=null;const next={players:[own,op],turn:3};
 assert.deepEqual(ai.decodeNextAction(next),[true,false]);
 assert.equal(audit.length,1);
});
test('extra escape resources protected only with early control flag',()=>{
 for(const name of ['Prime Catcher','Penny','Girafarig','Latias ex',"Boss's Orders"]) {
  assert.equal(controlResourceProtected({name}),false);
  assert.equal(controlResourceProtected({name},true),true);
 }
 assert.equal(controlResourceProtected({name:'Battle Compressor'},true),false);
});
