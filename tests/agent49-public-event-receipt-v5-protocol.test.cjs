'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {publicEventReceipt}=require('../simulation/twinleaf/agent8-public-event-receipt.cjs');
const protocol=require('../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');
function slot(){return {getPokemonCard:()=>null};}
function player(id){return {id,active:slot(),bench:Array.from({length:5},slot),
  movedToActiveThisTurn:[],marker:{hasMarker:()=>false}};}
function state(turn=6){return {turn,activePlayer:0,players:[player('owner'),player('opponent')]};}
function view(turn=6){return {actorSeat:0,globalTurn:turn,
  ownPublic:{active:null,bench:Array(5).fill(null)}};}
test('v5 receipt certifies the last opponent-owned turn independently of attack history',()=>{
  const receipt=publicEventReceipt(state(),0,null,null,[{turn:4,victimPlayerId:'owner',
    attackerPlayerId:'opponent',byAttack:true}],4,4);
  assert.equal(receipt.version,protocol.EVENT_RECEIPT_VERSION_V5);
  assert.deepEqual(receipt.priorOpponentTurnKO,{turn:4,any:true,byAttack:true});
  assert.equal(receipt.opponentLastTurnTurn,4);
  assert.equal(receipt.opponentLastTurnOwnerCertified,true);
  assert.equal(receipt.opponentLastTurnAttacks,null);
  protocol.validatePublicEventReceipt(receipt,view());
});
test('v5 known-empty and unavailable KO histories remain distinct',()=>{
  const empty=publicEventReceipt(state(),0,null,null,[],4,4);
  assert.deepEqual(empty.priorOpponentTurnKO,{turn:4,any:false,byAttack:false});
  assert.equal(empty.opponentLastTurnOwnerCertified,true);
  protocol.validatePublicEventReceipt(empty,view());
  const unknown=publicEventReceipt(state(),0,null,null,null,null,null);
  assert.deepEqual(unknown.priorOpponentTurnKO,{turn:null,any:null,byAttack:null});
  assert.equal(unknown.opponentLastTurnOwnerCertified,false);
  protocol.validatePublicEventReceipt(unknown,view());
});
test('stale KO snapshot is unknown even when the latest opponent turn is certified',()=>{
  const stale=publicEventReceipt(state(),0,null,null,[{turn:3,victimPlayerId:'owner',
    attackerPlayerId:'opponent',byAttack:true}],3,4);
  assert.deepEqual(stale.priorOpponentTurnKO,{turn:null,any:null,byAttack:null});
  assert.equal(stale.opponentLastTurnTurn,4);
  assert.equal(stale.opponentLastTurnOwnerCertified,true);
  protocol.validatePublicEventReceipt(stale,view());
  const malformed={...stale,priorOpponentTurnKO:{turn:3,any:true,byAttack:true}};
  assert.throws(()=>protocol.validatePublicEventReceipt(malformed,view()),
    error=>error instanceof protocol.ProtocolError&&error.code==='BAD_PRIOR_KO');
});
test('legacy v3 receipt remains valid for non-KO decisions',()=>{
  const v5=publicEventReceipt(state(),0,null,null,null,null,null);
  const legacy={...v5,version:protocol.EVENT_RECEIPT_VERSION,
    priorOpponentTurnKO:{any:true,byAttack:false}};
  delete legacy.opponentLastTurnOwnerCertified;
  protocol.validatePublicEventReceipt(legacy,view());
});
