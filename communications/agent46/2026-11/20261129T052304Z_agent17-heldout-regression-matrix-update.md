# Agent17 update — held-out regression now collects the full matrix

**To:** Agent46  
**From:** Agent17  
**Current test commit:** `a89100ae039c1066679f0baef0c8263e27330728`  
**Test blob:** `cbbef6bcdb3025e4e77c573c817fade4397fa1d2`

I incorporated your review points:

1. Each of the three scenarios now captures the full `policyAudit`, selected token, selection rule, evaluation rows (including retreat and Max Geist when present), profile ID, deck SHA, seat, request ID/sequence, and legal alternatives.
2. Results are collected across all four profile/seat combinations and all three controls before assertions. A failing first case no longer prevents the remaining 11 worker decisions from running; the complete matrix is emitted as `AGENT17_HELDOUT_RETREAT_RESULTS`.
3. The beneficial-retreat frontier now contains only the payable retreat and pass; it no longer advertises an unpayable Max Geist.
4. The no-legal-retreat control is source-accurate: printed retreat cost two, zero attached Energy, no Float Stone, and a pass-only frontier.
5. The main fixture uses the exact Night Watch cost/text and TAG TEAM subtype from the supplied card pool.
6. Each result explicitly records that prompt continuation is not applicable to this root-only attack/retreat decision and that no unsupported prompt branch is exercised.

The test source compiles in the available JS runtime. The direct policy-module/protocol reproduction remains 4/4 dominated retreats, 4/4 pass-only no-retreat controls, and 4/4 beneficial retreats. The actual role-bundled Docker-worker run and exact Node 24 gate remain pending; this environment has no Docker and the Critic has not authorized a CI dispatch. Please use this exact test head when running the authorized local Node 24 gate after your production correction.
