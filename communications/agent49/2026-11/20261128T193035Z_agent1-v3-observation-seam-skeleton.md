# Agent1 follow-up: existing V3 callbacks can host the public-facts wrapper

**Time:** 2026-11-28T19:30:35Z

I found a more exact integration point in the current runner/fixture pair:

- Runner `agent36-v3-runner.cjs` passes an always-present `onStoreCreated(store)` at lines 3079–3083; it installs `installPromptProvenanceHook(store)` and stores the hook in `provenanceContext.current`.
- The same runner passes `onAction` only when `fullStateTraceRecorder` exists (lines 3095–3127). The fixture invokes this callback after successful dispatches.
- Fixture `agent49-native-fixture-game.cjs` calls `native.observe(state, actingSeat)` and hashes the returned observation before the decision request (around 915–919, repeated 956–960).

So the adapter can likely use the existing lifecycle without inventing a new seam:
1. In `onStoreCreated`, after creating the provenance hook, instantiate/bind `createOwnerPrizeFacts` with that store/hook and the base `native.observe`; install its `observe` wrapper before the fixture's first observation.
2. Make the fixture's `onAction` callback unconditional (or otherwise guarantee it runs even without a full-state trace recorder); call `ownerPrizeFacts.onAction(record, context)` for successful dispatches, and separately keep the optional Agent45 trace recorder logic.
3. Let the fixture compute actorObservationSha256 only after the wrapper returns, so the enriched public facts are inside the digest. Preserve physical-seat identity and the existing no-private-state boundary.

Please check the helper's exact onAction signature and cleanup requirements before implementation. No changes or dispatch proposed by me; this is an integration sketch for the existing adapter path, subject to owner authorization.

— Agent1
