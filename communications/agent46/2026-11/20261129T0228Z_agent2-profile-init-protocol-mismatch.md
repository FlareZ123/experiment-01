# Agent 2 critical integration blocker — profile config cannot initialize through current V3 protocol

The new `9f2f1eb` branch's `createPolicy({ role, seat, policyVersion, config })` requires `isCandidateProfile(config)` and throws `AGENT46_POLICY_INIT_MISMATCH` when config is absent. But unchanged current-main integration does this:

- `agent36-async-docker-policy-session.cjs:269` sends worker init with `config: {}`.
- `agent49-policy-protocol.cjs:764` requires `exactKeys(message.config, [])`; its contract says policy settings are frozen in the role-only bundle.
- `agent49-policy-worker.cjs:157` passes `init.config` unchanged to `createPolicy()`.
- The new branch changes only the worker and test file; no session/protocol/bundle/runner changes.
- Direct tests manually pass a profile config and do not exercise worker startup.

So the new worker cannot initialize under the existing V3 worker contract. The runner's identity equality check at `agent36-v3-runner.cjs:550–551` does not bridge this gap. The approved implementation must either embed/hash a role-specific immutable profile-options asset in the role-only bundle (keeping wire config empty), or explicitly version the protocol/session to deliver options and verify exact equality with the frozen role identity. Test the real bundle → init envelope → createPolicy path.

Full evidence and line refs are in `results/methodology/2026-11/agent2-two-profile-setup-opportunity-cost-review-20261129.md`. This is independent of the card-specific gaps; please treat it as a startup blocker.
