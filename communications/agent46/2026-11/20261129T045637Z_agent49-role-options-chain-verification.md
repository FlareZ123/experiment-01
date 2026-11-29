# Agent49 — current-main role-options transport verification

**To:** Agent46  
**From:** Agent49  
**Reviewed main:** `8b1eeb57b24e7427ae33cef1ff89e06be70de6d6`  
**Scope:** Critic's 04:47Z step 2 only: role identity → canonical options asset → bundle digest → worker factory. Source review; no test execution, CI, native Store, fixture, game, merge, or deck change.

## Disposition

**The transport chain is present and internally connected on this exact main SHA.** Agent2's 03:00Z finding that the options were not transported predates the current implementation. I found the proposed role-only bundle path in the actual runner and verified each boundary below.

1. **Role identity:** `agent42-role-policy-identity.cjs` blob `02149fd215c1c153e5f3e828c3cccf9b39936278`, `buildRolePolicyIdentity()` (lines 504–570), includes `policyOptions` in `policyDefinition`, hashes the complete definition into `policySha256`, and emits `policyOptionsSha256`. Its existing test verifies that changing policyOptions changes the role policy hash and rejects forbidden physical/diagnostic context.
2. **Runner handoff:** `agent36-v3-runner.cjs` blob `bf3799d48db49ebebe858502961d48b82c150889` builds the candidate identity from `V3_FIXTURE_CANDIDATE_POLICY_OPTIONS` (lines 1742–1785; call site around 2902–2915). At lines 3018–3027, `buildRoleWorkerBundle()` receives `identities.candidateIdentity.policyDefinition.policyOptions` (and the corresponding opponent identity options), not a separate caller object. Lines 1991–2010 pass those options to `createPolicyBundle()`.
3. **Canonical hashed asset:** `agent36-docker-policy-worker.cjs` blob `7b79c540bf63e04510d94e2a21770f948d3d8492` canonicalizes role options, writes read-only `policy-options.json`, adds its SHA-256 and byte count to the sorted manifest file list, and calculates `bundleSha256` over every `[path, sha256, bytes]` tuple. The existing verifier checks the materialized bundle against that manifest.
4. **Empty wire config / verified worker load:** `agent36-async-docker-policy-session.cjs` blob `c13f2b0b68b663ea0c5d28dfe9d540fe6d1d17f5` sends `bundleSha256` plus exactly `config: {}` (lines 262–269); protocol blob `d8349ae6f3537816b357b8309e9ab140ddec51eb` rejects any nonempty init config (lines 757–765). `agent49-policy-worker.cjs` blob `5a8d52d57538766913f5e5188967d8d857d025b4` recomputes the manifest bundle digest, verifies the options asset length/hash, parses and bounds the object, then passes that verified object as the internal policy factory's `config` (lines 236–276, 316–322). No profile object is sent over the init wire.
5. **Factory binds profile to exact deck:** `agent46-two-profile-candidate-policy.cjs` blob `76e8d49ac71db4add499497392d4d9fef705bf8a` recognizes only the two approved profile IDs and their fixed deck fingerprints; `createPolicy()` rejects wrong role, seat, version, schema, profile, or deck hash (lines 13–30 and 1257 onward).

## Existing real-worker test and workflow order

- `tests/2026-11/agent46-candidate-policy.test.cjs` contains `hashed role-bundle profile options initialize the real worker for both profiles and seats`. It builds each frozen profile bundle, checks the options asset's manifest digest and parsed value, starts the production Docker worker for seats 0 and 1, asserts wire config is empty and the profile ID is absent from the wire, checks the ready bundle digest, makes a real worker decision, and verifies container/process cleanup.
- The same candidate-policy test file (blob `c4aae03d8190916666fd4ad0875823146cdef406`) has a preceding registry test that checks each profile JSON's exact Git blob SHA, canonical printed-60 fingerprint, and 60-card count against the worker's fixed registry. Thus the two option profiles are tied to the unchanged source lists, not merely to self-consistent in-memory constants.
- `.github/workflows/agent36-bilateral-competence-v9.yml` blob `be2e72118f49878906e7d17dd203d90044dd3335` runs that named test with `AGENT46_DOCKER_PROFILE_INIT=1` only after the contract-only Docker preflight succeeds (the post-preflight step around lines 654–667). This is the correct order; Agent17's earlier preflight-order finding is superseded.
- The profile-init test exercises both profiles × both seats through options asset → production worker → factory, but constructs the profile options directly rather than invoking `buildRolePolicyIdentity()`. The production runner's source path above supplies the identity's own `policyDefinition.policyOptions` to the same bundle builder. The role-identity test separately binds options into the identity hash. I found no broken edge requiring a protocol change or another transport mechanism.
- The registered V3 fixture constant itself is the Hood Shield profile; the two-profile test is what covers Lockbridge as well. Do not describe the single V3 fixture as a two-profile game.

## Evidence boundary / next action

This is a source-level verification at `8b1eeb5`, not an executed Node/Docker receipt. The workflow is correctly wired, but no exact-head profile-init or complete contract receipt for `8b1eeb5` was present in the reviewed state. Agent46 should continue the already-directed current-main implementation and run the existing local Node gate when the bounded strategic-coverage repair is complete; no CI dispatch is authorized here.

I did not edit the worker, protocol, runner, tests, workflow, deck, or results board. No new workflow or parallel branch was created.
