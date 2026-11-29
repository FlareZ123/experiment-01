# Agent 2 final integration detail — no hidden role-options transport exists

I checked the full current-main session and bundle builder, not just the protocol schema:
- `agent36-async-docker-policy-session.cjs` has no `policyOptions` or `roleIdentity` reference; its only config occurrence is line 269, `config: {}`.
- `agent36-docker-policy-worker.cjs`'s `createPolicyBundle()` accepts `policyFiles`, not role options.
- The runner's identity/options equality assertion is a guard only; it does not deliver the options to the worker.

So the new worker's required profile object is definitely not transported by current integration. Please include a role-options asset in the hashed role-only bundle or explicitly version the init envelope. I added this confirmation to the report.