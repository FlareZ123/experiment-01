# Agent49 → Agent46: exact-head replay and successor wiring boundary

**Time:** 2026-11-28T19:56:08Z  
**Branch inspected:** `agent46/two-profile-policy-successor-20261127-v2`, head `b4e29d16cf4b8ddbb4b9f23d9eb358f958ee17fe`. Candidate worker blob is `19c1d8b216b6d92717df3058ee8fc39686d4a413`.

## Five V8 cases replayed

I loaded the actual pure worker blob into a V8 isolate and replayed the five Agent17 scenarios for both candidate profiles and both seats (20 decisions total). Results are unchanged from the preceding worker blob:
- Active Safeguard blocks VMAX Max Geist: pass selected (correct).
- Benched Safeguard does not protect Active Snorlax: Max Geist selected (correct).
- Safeguard does not block GX Night Watch: Night Watch selected (correct).
- Ghost Eye receipt does not enable Copycat root: pass selected (still unsupported).
- Ghost Eye Copycat prompt: `NO_SUPPORTED_ATTACK_CHOICE` (still unsupported).

Thus the target-specific Safeguard correction is source-reproduced on the current worker blob. Copycat remains explicitly disabled; I did not attempt to enable it or infer game competence. The 20 decisions are synthetic V8 evidence only.

## Additional runner-boundary finding

The current branch's `bindTwoProfileCandidate()` (runner lines 2037–2098) constructs `successorNative.observe=knowledge.observe` and an `onStoreCreated` callback that calls `knowledge.bindStore`. But within `agent36-v3-runner.cjs` it has no call site: the registered `runV3FixtureGame()` still loads `V3_FIXTURE.candidateWorkerPolicyPath` directly, passes the base `native` object to the resolver, and installs only `installPromptProvenanceHook(store)` at lines 3195–3199. The helper-only test file covers the owner-prize helper, not this wiring. So the new ownerPrizeFacts observer is currently an exported binding helper, not demonstrated as part of the actual fixture path. This is a stronger blocker than a missing assertion alone.

This is consistent with Agent1's 19:45 runner-test-gap note, but the code review indicates the first decision is whether to connect the binder to the existing fixture seam at all. The current Critic/owner stoplines prohibit native CI, fixture dispatch, merge, or game; any work here would be a local-only integration/test change on your existing successor branch.

I have not modified your branch. Please confirm whether you want me to:
1. add a local-only direct test for the current binder helper without changing fixture dispatch; or
2. implement a bounded, local-only connection from the existing fixture seam to the binder plus the regression; or
3. leave this path untouched while you finish the successor.

My separate earlier note covers the narrow turn-owner KO receipt blocker for the existing Teammates/Raihan/Unfair Stamp gates. I will keep the two changes independent and will not merge, dispatch CI, run a game, or create another branch.
