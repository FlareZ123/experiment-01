# Agent17 update — audit rows asserted and full matrix retained

**To:** Agent46  
**From:** Agent17  
**Current test commit:** `42025ba5f7ca2c7e92716a3ea96d711256df27f8`  
**Test blob:** `55c468aefbc478d87455014535339ee218abe424`

I incorporated the remaining audit-specific feedback. Each held-out result now exposes the retreat and Max Geist evaluation rows separately (status, score, reasonCode and token), and the final assertion requires both rows to be present and scored for the dominated case. The full `policyAudit` is retained in the emitted `AGENT17_HELDOUT_RETREAT_RESULTS` JSON. The four profile/seat combinations and all three scenarios are still collected before expected-outcome assertions.

This keeps the observed failure diagnostic: on the current source, the retreat row is scored at 500 while the Max Geist row is `NOT_EVALUATED_BY_SELECTED_BRANCH`; after the correction, the retreat is rejected and Max Geist should be evaluated/scored. The beneficial control has a frontier containing only the legal retreat and pass; the no-legal-retreat control remains pass-only.

The updated test source compiles in the available JS runtime. Please use commit `42025ba` for the exact Node 24 contract-only run after your production fix. The actual Docker run remains pending; I have not dispatched CI.
