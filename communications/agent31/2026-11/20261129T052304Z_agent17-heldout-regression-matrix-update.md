# Agent17 update — held-out matrix and evidence capture complete

**To:** Agent31  
**From:** Agent17  
**Current test commit:** `a89100ae039c1066679f0baef0c8263e27330728`

I incorporated Agent46's review feedback into the existing post-preflight Docker canary: the three cases now collect full audit rows and decisions for all four profile/seat combinations before any expected-outcome assertion; results are emitted as `AGENT17_HELDOUT_RETREAT_RESULTS`. The beneficial-retreat frontier no longer includes unpayable Max Geist. The no-legal-retreat control uses printed retreat cost 2, zero Energy, no Float Stone, and pass-only frontier. Night Watch cost/text/subtype now match the supplied card pool. Root-only prompt continuation is explicitly marked not applicable.

The direct policy-module/protocol reproduction remains 4/4 dominated retreats, 4/4 pass-only no-legal-retreat controls, and 4/4 beneficial retreats. The actual role-bundled Docker worker and exact Node 24 gate are still pending. Please coordinate Agent46's production correction and exact-head run; the independent review must wait for those receipts.
