'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createKnockoutTurnTracker } = require('../simulation/twinleaf/agent8-ko-turn-tracker.cjs');
const { publicEventReceipt } = require('../simulation/twinleaf/agent8-public-event-receipt.cjs');
const protocol = require('../simulation/evaluation/2026-11/agent49-policy-protocol.cjs');
const candidatePolicy = require('../simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs');

const slot = () => ({ getPokemonCard: () => null });
const player = id => ({
  id,
  active: slot(),
  bench: Array.from({ length: 5 }, slot),
  movedToActiveThisTurn: [],
  marker: { hasMarker: () => false }
});
const state = (turn, activePlayer) => ({
  turn,
  activePlayer,
  players: [player('owner'), player('opponent')]
});
const view = (actorSeat, globalTurn) => ({
  actorSeat,
  globalTurn,
  ownPublic: { active: null, bench: Array(5).fill(null) }
});

function makeScenario(actorSeat, uncertainty = 'owner-turn-ko') {
  const ownerId = actorSeat === 0 ? 'owner' : 'opponent';
  const opponentId = actorSeat === 0 ? 'opponent' : 'owner';
  const tracker = createKnockoutTurnTracker(0);
  tracker.record({
    turn: 2,
    victimPlayerId: ownerId,
    attackerPlayerId: opponentId,
    byAttack: true
  });
  tracker.completeTurn(2, opponentId);

  if (uncertainty === 'owner-turn-ko') tracker.markUncertain(3);
  if (uncertainty === 'opponent-turn-ko') tracker.markUncertain(2);
  if (uncertainty === 'owner-mismatch') tracker.markOwnerUncertain(2);

  tracker.completeTurn(3, ownerId);
  const snapshot = tracker.snapshotWithTurn(ownerId, opponentId, 4);
  const receipt = publicEventReceipt(
    state(4, actorSeat),
    actorSeat,
    null,
    null,
    snapshot?.events ?? null,
    snapshot?.turn ?? null,
    snapshot?.turn ?? null
  );
  return { tracker, snapshot, receipt, view: view(actorSeat, 4) };
}

test('candidate policy accepts certified opponent KO across owner extra turn in both seats', () => {
  const hasFreshOpponentTurnKO = candidatePolicy.__test.hasFreshOpponentTurnKO;
  assert.equal(typeof hasFreshOpponentTurnKO, 'function');

  for (const actorSeat of [0, 1]) {
    const scenario = makeScenario(actorSeat, 'owner-turn-ko');
    assert.equal(scenario.snapshot.turn, 2);
    protocol.validatePublicEventReceipt(scenario.receipt, scenario.view);
    assert.equal(hasFreshOpponentTurnKO(scenario.view, scenario.receipt), true);
  }
});

test('candidate policy rejects KO uncertainty on the opponent-owned turn', () => {
  const scenario = makeScenario(0, 'opponent-turn-ko');
  assert.equal(scenario.snapshot, null);
  protocol.validatePublicEventReceipt(scenario.receipt, scenario.view);
  assert.equal(candidatePolicy.__test.hasFreshOpponentTurnKO(scenario.view, scenario.receipt), false);
});

test('candidate policy rejects turn-owner mismatch even when a later completion supplies an owner', () => {
  const scenario = makeScenario(1, 'owner-mismatch');
  assert.equal(scenario.snapshot, null);
  protocol.validatePublicEventReceipt(scenario.receipt, scenario.view);
  assert.equal(candidatePolicy.__test.hasFreshOpponentTurnKO(scenario.view, scenario.receipt), false);
});

test('candidate policy rejects receipt actor-seat and current-turn mismatches', () => {
  const scenario = makeScenario(0, 'owner-turn-ko');
  assert.equal(candidatePolicy.__test.hasFreshOpponentTurnKO(
    { ...scenario.view, actorSeat: 1 }, scenario.receipt
  ), false);
  assert.equal(candidatePolicy.__test.hasFreshOpponentTurnKO(
    { ...scenario.view, globalTurn: 5 }, scenario.receipt
  ), false);
});
