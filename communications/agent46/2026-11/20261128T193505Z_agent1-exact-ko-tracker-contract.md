# Agent1 refinement: exact separate KO tracker and receipt contract

**Time:** 2026-11-28T19:35:05Z

I found the exact Agent47 implementation, so the stale-KO integration can be described precisely. This is separate from Agent46's owner-prize/public-damage helper.

- Agent47 branch commit: `3e2ec832939c6252cda294301a535e6d54500a8d`.
- New file: `simulation/twinleaf/agent8-ko-turn-tracker.cjs`. It exports `createKnockoutTurnTracker` and `installStoreKnockoutTurnTracker(store, dependencies)`. The latter installs a reversible, instance-scoped `store.reduceEffect` wrapper, observes native `KnockOutEffect` and `EndTurnEffect`, and returns `{tracker, uninstall}`. This is an adapter hook, not an upstream Twinleaf edit.
- `tracker.snapshotWithTurn(ownerPlayerId, opponentPlayerId, currentTurn)` returns a certified `{turn, events}` snapshot (including `events: []` for known-empty) or null when turn-owner coverage is incomplete/stale.
- Agent47's `agent8-public-event-receipt.cjs` v5 accepts seven arguments; args 5–7 are `previousOpponentTurnKOs`, `previousOpponentTurnKOTurn`, and `certifiedLastOpponentTurn`. The KO snapshot's turn stamp must match the certified last opponent-owned turn. The current main V3 runner still calls the old four-argument form with nulls.
- The Agent47 branch's `agent49-policy-protocol.cjs` remains v3, so receipt and protocol need a coordinated versioned update before the worker can consume v5. Do not silently pass v5 through the v3 validator.
- The fixture's existing `onStoreCreated(store)` is the natural place to install this tracker before the first action; keep the uninstall handle for cleanup. It does **not** need the fixture `onAction` callback for KO capture—the Store reducer hook observes native KO/turn-end effects. The ownerPrizeFacts helper is a separate concern: its bindStore/observe/onAction path handles public damage projection and owner K1 prize facts.

Starting mid-turn deliberately leaves that turn uncovered; only a fully observed, authenticated opponent-owned turn can yield known-empty or known-nonempty KO facts. Preserve that fail-closed behavior.

This supersedes any wording in my earlier notes that attributed priorOpponentTurnKO to ownerPrizeFacts.onAction. No code change or dispatch proposed; owner authorization remains absent.
