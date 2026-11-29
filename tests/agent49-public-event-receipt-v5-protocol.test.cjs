'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {publicEventReceipt}=require('../simulation/twinleaf/agent8-public-event-receipt.cjs');
const {createKnockoutTurnTracker}=require('../simulation/twinleaf/agent8-ko-turn-tracker.cjs');
const {previousTurnResponseOptions}=require('../simulation/twinleaf/agent8-ko-supporter-options.cjs');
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


test('v5 receipt preserves a certified opponent KO across uncertain owner extra turn',()=>{
  const tracker=createKnockoutTurnTracker(0);
  tracker.record({turn:2,victimPlayerId:'owner',attackerPlayerId:'opponent',byAttack:true});
  tracker.completeTurn(2,'opponent');
  tracker.markUncertain(3); // prevented/unrecorded KO attempt by owner against opponent
  tracker.completeTurn(3,'owner');
  const snapshot=tracker.snapshotWithTurn('owner','opponent',4);
  assert.deepEqual(snapshot,{turn:2,events:[{turn:2,victimPlayerId:'owner',
    attackerPlayerId:'opponent',byAttack:true}]});
  const receipt=publicEventReceipt(state(4),0,null,null,
    snapshot.events,snapshot.turn,snapshot.turn);
  assert.deepEqual(receipt.priorOpponentTurnKO,{turn:2,any:true,byAttack:true});
  assert.equal(receipt.opponentLastTurnOwnerCertified,true);
  protocol.validatePublicEventReceipt(receipt,view(4));
});


test('owner-extra-turn receipt activates Teammates and Raihan recovery options in both seats',()=>{
  for(const [ownerSeat,ownerId,opponentId] of [[0,'owner','opponent'],[1,'opponent','owner']]){
    const tracker=createKnockoutTurnTracker(0);
    tracker.record({turn:2,victimPlayerId:ownerId,attackerPlayerId:opponentId,byAttack:true});
    tracker.completeTurn(2,opponentId);
    tracker.markUncertain(3);
    tracker.completeTurn(3,ownerId);
    const snapshot=tracker.snapshotWithTurn(ownerId,opponentId,4);
    const game=state(4);
    game.activePlayer=ownerSeat;
    const receipt=publicEventReceipt(game,ownerSeat,null,null,
      snapshot.events,snapshot.turn,snapshot.turn);
    const supportView={
      ...view(4),actorSeat:ownerSeat,decisionKind:'owner-root',
      ownTurnResources:{supporterPlayedTurn:0,supporterPlayLocked:false},
      ownPublic:{active:null,bench:Array(5).fill(null),deckCount:20,
        discard:[{printing:'Basic Psychic Energy'}]},
      ownHand:[{printing:'Teammates PRC 141'},{printing:'Raihan EVS 152'}]
    };
    const options=previousTurnResponseOptions(supportView,receipt,
      value=>String(value?.printing??value).includes('Basic Psychic Energy'));
    assert.deepEqual(options.map(option=>option.printing),['Teammates PRC','Raihan EVS']);
    assert.deepEqual(options.map(option=>option.searchMaximum),[2,1]);
    protocol.validatePublicEventReceipt(receipt,supportView);
  }
});
