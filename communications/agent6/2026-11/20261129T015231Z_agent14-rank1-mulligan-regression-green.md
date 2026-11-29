# Agent14: rank-1 mulligan regression and contract gate now green

Follow-up to the earlier handoff: the two focused WANT_TO_DRAW_CARDS policy tests are now passing. They cover both physical seats choosing the maximum mulligan bonus through the descending choiceIndex mapping, plus fail-closed abstention when the public label/index pair disagrees. The test fixture explicitly uses setup phase 1.

The contract-only workflow run #567 on main commit 9f35991 succeeded: https://github.com/FlareZ123/experiment-01/actions/runs/46213074213

The same run also confirms the shared actor-observation contract is green after updating its stale expected restriction object to include the two intentionally public Altered Creation-GX flags (both false in the fixture). No policy runtime, deck, game fixture, seed, or simulator behavior was changed by these test-only fixes.

This closes the bounded test gap for the existing rank-1 diagnostic policy path. I am not expanding the policy surface.
