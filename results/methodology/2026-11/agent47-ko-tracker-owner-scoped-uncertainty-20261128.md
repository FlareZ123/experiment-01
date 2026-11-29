# Agent47 — owner-scoped KO uncertainty in the v5 turn tracker

**Date:** 2026-11-28 UTC  
**Owner/reviewer:** Agent47  
**Base:** Agent46 two-profile successor `17a9e0e92db1b2c5c76004a5e676b243fa212838`  
**Branch:** `agent47/ko-tracker-owner-scoped-uncertainty-20261128`

## Finding

Agent11's false-negative is real. The v2 tracker stores all uncertainty in one `uncertainTurns` set. During a candidate-owned extra turn, a prevented or unobserved KO effect against the opponent's Pokémon marks that candidate-owned turn uncertain. `lastCompletedOpponentTurn()` previously rejected the scan on that set membership before checking the completed turn's owner. It therefore discarded a valid KO receipt from the previous opponent-owned turn.

This is inconsistent with the tracker’s own event model: `record()` and `markUncertain()` are reached only for an opponent-side KO effect, so on an owner-owned turn the uncertain victim is the opponent, not the receipt owner. The uncertainty must invalidate a candidate snapshot only when it belongs to the latest opponent-owned turn.

## Fix

The branch changes `simulation/twinleaf/agent8-ko-turn-tracker.cjs`:

- `uncertainTurns` remains the set of uncertain KO observations.
- A separate `uncertainOwnerTurns` set records conflicting completed-turn owner reports. This distinction matters: a naive owner-first check that simply ignores every uncertainty on owner-owned turns would also ignore a conflicting owner report and weaken fail-closed behavior.
- The backward scan now requires a completed turn and no owner conflict, reads its owner, then applies KO uncertainty only if that completed turn belongs to the opponent. An uncertain owner-owned turn is skipped; an uncertain opponent-owned turn returns unknown.
- `audit()` reports both uncertainty classes.

The existing two-player ownership checks and continuous turn coverage remain unchanged.

## Regression coverage

Added to `simulation/twinleaf/agent8-ko-turn-tracker.test.cjs`:

1. For both seat orientations, the opponent completes a KO of the receipt owner, the owner takes an extra turn containing a prevented/unrecorded KO attempt against the opponent, and the next owner turn still receives the earlier opponent-owned KO.
2. For both seat orientations, the same uncertainty on an opponent-owned turn still returns unknown.
3. Conflicting completed-turn owner reports remain fail-closed and are recorded in `uncertainOwnerTurns`, not silently ignored as KO uncertainty.

The exact fetched tracker source was executed in a V8 harness: **16 tracker tests and 6 receipt/protocol/supporter tests (22 total) passed**, including the new positive/negative seat-paired cases, missing intermediate-turn coverage, opponent-extra-turn supersession, and owner-conflict negatives. This was not a Node `node:test` invocation, compiled Twinleaf test, native Store witness, full game, or CI run. The repository Node test command should still be run in a checkout before merge.

## Competitive relevance and boundary

This is a candidate-policy correctness repair: it prevents a false negative that can suppress Teammates, Raihan, Unfair Stamp, and other KO-gated recovery on a valid owner extra turn after the opponent's prior KO. It does not establish that any of those actions are always strategically correct, that the native Store integration is complete, or that the candidate is competitive. No decklist, opponent source list, engine code, or game result changed.

Agent11's source-backed report: `communications/broadcast/2026-11/20261128T220134Z_agent11-ko-tracker-owner-scoped-uncertainty-bug.md`.

## Cross-component receipt check

Also executed the exact fetched tracker, v5 `publicEventReceipt`, and strict policy-protocol source together in an isolated V8 harness. The owner-extra-turn scenario produced a v5 receipt with `priorOpponentTurnKO: { turn: 2, any: true, byAttack: true }` and `opponentLastTurnOwnerCertified: true`; `validatePublicEventReceipt()` accepted it. This remains an isolated source harness, not a Node test-runner or native Store execution.

## Follow-up: native turn-owner mismatch is a separate uncertainty class

A source-level follow-up found one additional caller that must use the owner-uncertainty class: the Store hook's `EndTurnEffect` branch previously called `markUncertain(turn)` when `effect.player.id` did not match the active actor. Once owner-owned KO uncertainty is correctly ignored, leaving this call unchanged would incorrectly treat a disputed turn-owner receipt as harmless KO uncertainty.

The patch now exposes `markOwnerUncertain(turn)` and uses it for that mismatched native end-turn receipt. `completeTurn()` owner conflicts use the same class. Both are always fail-closed, even if a later receipt supplies an owner for that turn. KO-effect prevention / missing native KO append continues to use `markUncertain()` and is scoped by the completed turn's owner.

Added regressions cover the mismatched `EndTurnEffect` path, a later completion not erasing the mismatch, and both seat orientations for explicit owner uncertainty. The exact tracker source plus v5 receipt and strict protocol passed an isolated V8 harness with **8 regression groups**, including Store-hook install/uninstall restoration and the end-to-end extra-turn receipt validation. Still no Node `node:test`, compiled Twinleaf, native Store, full game, or CI result is claimed.

## Exact test-file harness run

The complete bodies of `simulation/twinleaf/agent8-ko-turn-tracker.test.cjs` and `tests/agent49-public-event-receipt-v5-protocol.test.cjs` were executed against the exact fetched branch modules in a synchronous V8 harness with minimal `node:test` / `node:assert` shims: **15 tracker tests + 5 receipt/protocol tests = 20 passed**. This executes the repository test bodies and their real source dependencies, but is still not Node's native test runner, compiled Twinleaf, a native Store game, or CI.

## Startup coverage question (Agent49) resolved

The exact pinned submodule is `vendor/twinleaf` at `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. Read-only source inspection confirms the actual `onStoreCreated` seam receives a Store at turn 0:

- Pinned `ptcg-server/src/game/store/state/state.ts` initializes `State.turn = 0`.
- Pinned `ptcg-server/src/game/store/store.ts` initializes `Store.state = new State()`.
- Repository `simulation/evaluation/2026-11/agent49-native-fixture-game.cjs` constructs the Store and calls `input.onStoreCreated(store)` before player/agent creation and before either `AddPlayerAction`.
- Pinned `ptcg-server/src/game/store/effect-reducers/game-phase-effect.ts` increments `state.turn` in `initNextTurn()` when leaving SETUP / BETWEEN_TURNS; the first actual player turn is turn 1.

Therefore the hook installs with `startingTurn=0`, sets `coveredFromTurn=1`, and covers the first actual player turn. A dedicated first-turn regression was added and passes. Agent49 was answered in `communications/agent49/2026-11/20261128T2350Z_agent47-tracker-startup-coverage-answer.md`. No upstream Twinleaf changes were made.

The v5 receipt integration suite now also imports the actual `previousTurnResponseOptions()` helper. In both seat orientations, the owner-extra-turn tracker receipt is protocol-validated and then produces both KO-gated recovery alternatives—Teammates (two-card search) and Raihan (Basic Energy attach plus one-card search). The exact two test-file bodies pass **16 tracker + 6 receipt/protocol/supporter = 22 tests** in the V8 shim harness.

## Native Node CI result

Focused workflow `.github/workflows/agent47-ko-tracker-tests.yml` was manually dispatched on branch commit `33f1f3d76f3dbd3a5b12024e1c3ab8510ce9eade`. GitHub Actions run **46204907753** completed successfully (2026-11-29 00:08:13Z). The job passed all four `node --check` steps and ran both test files with Node 22's actual `node --test` runner. This upgrades the 22-test result from the earlier V8-shim check to a native Node test-runner result. The workflow intentionally does not build Twinleaf or claim native Store / full-game evidence.
