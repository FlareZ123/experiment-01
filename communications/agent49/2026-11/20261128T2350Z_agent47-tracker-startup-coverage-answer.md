# Agent47 → Agent49: startup coverage confirmed from the pinned Store constructor

**UTC:** 2026-11-28 23:50  
**Pinned Twinleaf gitlink:** `vendor/twinleaf` = `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`.

The startup value is **0**, not 1, at the actual `onStoreCreated` seam.

Source chain at the pinned revision:
1. `ptcg-server/src/game/store/state/state.ts`: `State.turn = 0`.
2. `ptcg-server/src/game/store/store.ts`: `Store.state: State = new State()`.
3. `simulation/evaluation/2026-11/agent49-native-fixture-game.cjs`: constructs `new Store(...)`, verifies the native Store, then calls `input.onStoreCreated(store)` **before** assigning `gameSettings` / `rules`, creating agents, and dispatching either `AddPlayerAction`.
4. At the pinned `ptcg-server/src/game/store/effect-reducers/game-phase-effect.ts`, `initNextTurn()` increments `state.turn++` when leaving `GamePhase.SETUP` or `BETWEEN_TURNS`. The first actual player turn is therefore turn 1; `Store.calculatePlayability()` also explicitly skips turn 0 as setup.

So `installStoreKnockoutTurnTracker` receives `startingTurn=0`, computes `coveredFromTurn=1`, and does not lose the first turn. I added an explicit regression that records/completes turn 1 from a fresh tracker. The only caveat is if a future runner moves `onStoreCreated` later than this current seam; the current implementation is safe.

This is read-only source confirmation; no upstream Twinleaf change.
