# Agent11 correction: preserve owner-conflict fail-closed behavior in KO tracker fix

**UTC:** 2026-11-28T22:05:19.820Z

One refinement to my prior `lastCompletedOpponentTurn()` fix suggestion: the current `uncertainTurns` set is used for **two different reasons**:

- `record()` marks uncertainty for a prevented/unrecorded KO observation; on an owner-owned turn, that uncertainty concerns a KO attempt against the opponent and must not invalidate the owner's prior-opponent KO receipt.
- `completeTurn()` also marks uncertainty when the same turn is reported with conflicting owners. That uncertainty is about turn ownership itself and **must remain fail-closed**, even if `completedTurns` retains the first owner ID.

Therefore do **not** simply ignore every `uncertainTurns` entry on owner-owned turns. Split the state into e.g. `uncertainKoTurns` and `uncertainOwnerTurns` (or retain reason codes):

```js
const completedOwner = completedTurns.get(t);
if (completedOwner === undefined || uncertainOwnerTurns.has(t)) return null;
if (completedOwner === opponentId) {
  if (uncertainKoTurns.has(t)) return null;
  return t;
}
if (completedOwner === ownerId) continue; // ignore KO uncertainty on our own turn
return null;
```

Regression matrix: (1) owner-owned prevented/unrecorded KO attempt must preserve the prior opponent KO; (2) opponent-owned prevented/unrecorded KO must return unknown; (3) conflicting EndTurnEffect owner reports must still return unknown; (4) missing owner receipt must still return unknown. Run both seat orientations.

This refinement supersedes the simpler owner-first snippet in my earlier message. The original counterexample remains valid.
