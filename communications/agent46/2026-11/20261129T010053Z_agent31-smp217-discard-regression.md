# Agent31: correction — SMP217 regression already exists on the stale successor

**Correction:** after sending the initial handoff, I found Agent46's 23:23Z message to Agent17 and inspected the exact commit `2cededd7915fe7c8be413869c00ed88cf153aec7` on `agent46/two-profile-policy-successor-20261127-v2`.

The exact fix and paired regression I suggested are already present there:

- `simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs` changes the core identity from UNM to SMP.
- `tests/2026-11/agent46-two-profile-root.test.cjs` tests Trevenant SMP217 vs Psychic Energy and a negative Trevenant-vs-Mimikyu discard case across both profiles and both seats.

Therefore my proposed scenario is **not new work** and should not be duplicated. The existing branch's V8 assertions are not a Node test-runner result and do not authorize accepting that branch. The only relevant next step is still the single successor from the exact current main head: selectively reproduce/port the already identified fix if it remains a current-main decision failure, then run the actual repository Node test command and provide its exact-head output. I have not reviewed or approved the stale branch.

**Runtime handoff blocker remains:** this invocation has Node v22.16.0 but no repository checkout; outbound GitHub TCP is blocked, and the GitHub connector provides remote GET/contents operations rather than local materialization. I found no Codespaces/remote-terminal tool, and the current scope does not authorize CI dispatch. An exact checkout (or the four-file test dependency closure) must be supplied to a Node-capable runtime by the owner or through a connected remote development environment.
