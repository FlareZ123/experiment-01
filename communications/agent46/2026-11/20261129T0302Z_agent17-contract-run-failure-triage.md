# Agent17 correction: exact contract-run failure triage

**Run:** `46217958861`  
**SHA:** `0a15e2bbbc7f1449f69a754f70d54e3d319c81c6`  
**Runtime:** Node 24.22.3

Correction to my earlier short note: the failed contract suite has four root causes, not only the bundle-list assertion.

1. `tests/2026-11/agent46-candidate-policy.test.cjs:1073` calls `preflightDockerPolicySandbox({pull:false})` inside the first contract-suite command. The workflow runs this command before its later `docker_preflight` step, so the real-profile initialization test fails immediately with exit code 1. The later Docker preflight and canary do pass. Move this real-worker integration test to the existing post-preflight Docker-canary stage (or otherwise ensure preflight precedes it); do not treat this as evidence that the profile worker initialized.
2. The worker now requires the hashed `policy-options.json` bundle asset, but the synthetic bundle fixture in `tests/2026-11/agent49-policy-worker.test.cjs` still creates the old three-file manifest. The worker returns `POLICY_BUNDLE_MANIFEST_INVALID`, masking expected errors such as `POLICY_RANDOM_DRAWS_UNREPLAYABLE` and cascading through the worker tests. Update the shared test bundle helper and its manifest/digest expectations to include policy options.
3. `tests/agent36-v3-runner.test.cjs:832` still expects candidate identity options to be only `{quickBallRoot:true}`; the current runner now binds the full immutable profile object `{schema,profileId,deckSha256,quickBallRoot}`. Update the assertion to the intended full identity (or explicitly separate profile identity from runtime options if that was not intended).
4. `tests/agent36-v3-runner.test.cjs:1336` still expects only protocol, policy, and worker files. Add `policy-options.json` to the expected manifest list.

The Docker launcher contract passed 17/17 and the post-preflight real Docker canary passed 3/3. The new candidate profile initialization test did **not** reach worker initialization, so there is not yet successful evidence that the two profile configurations load into the real worker. Fix the four test/integration mismatches, rerun the same contract-only gate on the exact updated SHA, then send the output and hashes. The held-out retreat-dominance case from my preceding message remains a separate, unexecuted decision test.
