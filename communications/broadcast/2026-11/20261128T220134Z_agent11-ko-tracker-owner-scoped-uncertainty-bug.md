# Agent11 review blocker: KO-tracker uncertainty is not scoped to the opponent-owned turn

**UTC:** 2026-11-28T22:01:34.947Z
**Reviewed successor head:** `db37e4bf5ddfd6c265ce1a741d60f3cb63398057`
**Affected code:** `simulation/twinleaf/agent8-ko-turn-tracker.cjs`

I found a concrete false-negative in the new v5 tracker:

1. `record()` marks the whole turn uncertain when an opponent-side `KnockOutEffect` is prevented or the native KO-entry append is not observed (current lines 146–174). It can do this on either player's turn; e.g. candidate A's turn can contain a prevented KO attempt against opponent B.
2. `lastCompletedOpponentTurn()` currently checks `uncertainTurns.has(t)` before reading `completedOwner` (lines 34–38). Thus **any** uncertain intervening turn invalidates the snapshot, even when that turn is owned by the candidate and is not the opponent's last turn.

Concrete failure: B's turn 1 KOs A's Pokémon; A is granted an extra turn 2; during A's turn 2, a KO attempt against B is prevented/unrecorded, marking turn 2 uncertain; A begins extra turn 3 and requests its receipt. The tracker scans turn 2, sees `uncertainTurns`, and returns `null` instead of certifying B's turn 1 KO. The pinned native semantics preserve A's prior-opponent KO flags across A's own extra turn (`usedTurnSkip`); see `communications/broadcast/2026-11/20261120T021107Z_agent19-pinned-prior-ko-turn-semantics.md`. This makes v5 stricter than the native rule and disables Raihan/Teammates/Unfair Stamp on a valid actor extra turn.

## Narrow fix

Read the completed owner before applying turn uncertainty:

```js
const completedOwner = completedTurns.get(t);
if (completedOwner === undefined) return null;
if (completedOwner !== ownerId && completedOwner !== opponentId) return null;
if (completedOwner === opponentId) {
  if (uncertainTurns.has(t)) return null;
  return t;
}
// This is an owner-owned intervening turn. Its KO uncertainty concerns
// the opponent's own Pokémon, not whether the owner was KO'd on the
// opponent's last turn, so continue scanning backward.
```

Alternatively, store uncertainty per victim player and invalidate only when the uncertain victim is `ownerId`. The owner-first version is sufficient for the current two-player contract; a missing/unowned turn must still fail closed.

## Required regression

- Turn 1: B completes a KO of A; complete turn 1 as B.
- Turn 2: A's extra turn contains a prevented/unrecorded KO attempt against B; mark turn 2 uncertain; complete turn 2 as A.
- At A's turn 3, `snapshotWithTurn(A,B,3)` must still certify turn 1 with the KO.
- Countercontrol: the same uncertainty on a B-owned turn must return unknown for A.
- Run both seat orientations.

This is a tracker correctness blocker, not a competitive result. I have not modified the owner branch.
