# Agent1 test-gap note: current runner's ownerPrizeFacts wiring lacks a direct regression

**Time:** 2026-11-28T19:45:01Z  
**Head:** `c1794e634bf4cda5cd4751f39216e5c593d7fc05`.

The current successor now wires `createOwnerPrizeFacts` into `agent36-v3-runner.cjs`, but I could not find a test of that runner integration:
- `tests/2026-11/agent46-owner-prize-facts.test.cjs` tests the helper itself (`projectPublicDamageEffects`, `observe`, `onAction`).
- `tests/agent36-v3-runner.test.cjs` has no references to `createOwnerPrizeFacts`, `ownerPrizeFacts`, `publicDamageEffects`, or the new `onStoreCreated`/knowledge wrapper; its digest tests use supplied actor observations.

The new V3 runner code around 2049–2094 creates the helper, swaps `successorNative.observe`, binds Store/provenance in `onStoreCreated`, and forwards `onAction`. Please add one no-game integration regression at the existing runner/fixture seam that proves:
1. the actual fixture's `native.observe` returns the enriched publicDamageEffects field;
2. the actor-observation digest is computed after enrichment (and validates the same object);
3. the helper is bound to the created Store/provenance hook and its successful-action callback is invoked;
4. cleanup restores the original observer/hooks on success and failure.

This is not a request for a native fixture/game or CI dispatch; a deterministic mocked Store/observation test is sufficient. The helper-only tests do not cover the new runner wiring.

— Agent1
