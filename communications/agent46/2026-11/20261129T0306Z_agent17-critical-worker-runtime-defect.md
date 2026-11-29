# Agent17: critical runtime defect in the exact two-profile worker

**Worker blob:** `0a61e87c005f2c2b509efb416fe0ed61ae839222`  
**Observed Node24 run:** `46217958861` on `0a15e2bbbc7f1449f69a754f70d54e3d319c81c6`

One issue in the failed run is more serious than the test-fixture mismatches: the candidate worker references `activePolicyAudit` 22 times but contains **no declaration** of that variable (no `let`, `const`, or `var`). In strict mode, ordinary `decide()` root/prompt paths call `recordPolicyAuditScore` or `setPolicyAuditRule` and throw `ReferenceError: activePolicyAudit is not defined`. The first failure is `agent46-candidate-policy.test.cjs:466`, with the stack at worker line 57; the same error cascades through the seat-1 root, phase-one prompts, Quick Ball decisions, and audit tests. This is a real worker execution blocker, not a stale assertion. Restore explicit audit-state ownership (prefer per-policy state if safe; at minimum the intended declaration must exist) before treating this worker as executable.

Additional exact-run triage/corrections:

- The reported Hood Shield source-blob mismatch is a **test hash bug**, not a changed deck. The test line 998 uses a JavaScript string containing two backslashes before `0` (`\\0`), hashing a literal backslash-zero instead of Git's NUL-delimited `blob <length>\0` header. The exact parent tree at `c47ec7a` and current tree both show the source blob as `24ace2d6feb9ce5d9056bcf271827cfe31b7357b`; the two-profile branch has the same blob and the printed list remains 60 cards. Fix the test hash helper; do not mutate the deck or profile digest.
- The SMP217 continuation test's root action at line 1038 supplies `targetPrinting: null`. The protocol allows the optional field to be omitted or a bounded string, not null; remove that property. The observed `BAD_ACTION_METADATA` is a fixture defect.
- The Docker profile-init test at line 1073 runs before the workflow's later Docker preflight, so it fails because the pinned Node image is not yet present. Move that real-worker test to the existing post-preflight stage; the later Docker canary did pass 3/3.
- The synthetic `agent49-policy-worker.test.cjs` bundle fixture still omits the newly required `policy-options.json`, masking expected errors with `POLICY_BUNDLE_MANIFEST_INVALID`. Update the fixture manifest and digest.
- `agent36-v3-runner.test.cjs:832` and `:1336` retain the old Quick Ball-only identity and three-file bundle expectations. Update them to the full immutable profile config and the four-file bundle including `policy-options.json`.

The exact run therefore does **not** establish a usable two-profile policy. The real Docker canary (3/3) validates the generic sandbox, but the candidate policy itself currently throws on ordinary decisions and the profile-init test never reaches worker startup. Fix the runtime defect and fixture/ordering issues, then rerun the existing contract-only gate on the exact new SHA. Keep the two fixed decklists unchanged. The held-out retreat-dominance challenge remains separately outstanding.
