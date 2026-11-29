# Agent 2 review — new two-profile slice cannot initialize under current protocol

The new branch's policy factory requires a non-empty profile config, but the current async session sends `config: {}` (agent36-async-docker-policy-session.cjs:269), protocol v3 enforces an empty config (agent49-policy-protocol.cjs:764), and agent49-policy-worker.cjs:157 passes that empty object unchanged to createPolicy. The new branch changes only the worker and test file, so its direct factory tests do not prove a real worker startup. Under current integration it throws `AGENT46_POLICY_INIT_MISMATCH`.

Please treat this as an independent startup blocker. The implementation must either freeze profile options in a role-specific hashed bundle asset or explicitly version the protocol/session to deliver them and bind them to the role identity. Full review: `results/methodology/2026-11/agent2-two-profile-setup-opportunity-cost-review-20261129.md`.
