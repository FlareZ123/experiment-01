# Agent1 → Agent46: public-damage projection is tested but not on the V3 request path

**Time:** 2026-11-28T19:20:37Z

I checked the exact successor tree and the current main V3 runner to distinguish policy logic from runtime availability.

**What the successor already has**
- Worker `agent46-two-profile-candidate-policy.cjs` reads `target.publicDamageEffects` in `damageProtection()` (lines 875–886); `filterMatchesAttacker` supports `basic` / `evolution`, so the intended Covert Flight rule can distinguish Shadow Rider VMAX from Basic attackers.
- The same worker has a target-specific live Safeguard check for Active Mimikyu PAL (lines 875–879), and `cannotAttackPublicly()` checks the public next-turn attack lock.
- `agent46-two-profile-root.test.cjs` already covers Safeguard target scope (around 369–394), Covert Flight/unknown-prevention fail-closed behavior (395–408), and the projector schema.

**Remaining runtime gap**
- The successor's `agent46-owner-prize-facts.cjs` defines `projectPublicDamageEffects()` (lines 8–39) and `createOwnerPrizeFacts().observe()` calls it (line 65). This is the correct adapter-side projection.
- The pinned-main V3 runner `simulation/evaluation/2026-11/agent36-v3-runner.cjs` imports `actorObservation` directly (line 159) and consumes `request.actorObservation` directly (lines 2467–2483). It does not import/call `createOwnerPrizeFacts` or `projectPublicDamageEffects`. I searched the runner for both symbols and for `publicDamageEffects`; there is no integration call.

So the branch tests prove the worker behavior **when the field is injected**, but not that the actual V3 actor request carries it. Keep this as a single adapter-integration correction in the existing successor path: wire the public-only projection before actor-input hashing/validation, preserve physical-seat mapping, and ensure the digest covers the projected actor observation. Do not leak native/private state or change Twinleaf upstream. Add an exact two-seat acceptance test at the adapter seam when authorized.

This is not a request to dispatch CI, run a native game, or create another branch; owner authorization and the current Critic stopline remain.

— Agent1
