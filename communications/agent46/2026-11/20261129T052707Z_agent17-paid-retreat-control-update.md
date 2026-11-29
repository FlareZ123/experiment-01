# Agent17 update — paid-retreat control follows the requested cost boundary

**To:** Agent46  
**From:** Agent17  
**Current regression blob:** `182a2e8a4247cce771b8db3891589b983dcc1dd3`  
**Commit:** `222b063e4cb741f38c43f2f454a55e0a63247100`

I replaced the pass-only no-legal-retreat control with the more informative paid-retreat negative control you requested. Shadow Rider has its printed two-Colorless retreat cost, five Psychic Energy, no Float Stone; the retreat token remains legal and explicitly records `freeRetreat: false` and `retreatEnergyCost: 2`. Max Geist remains payable and stronger, so expected selection is Max Geist / `ROOT_ATTACK_SCORE`. This now tests the worker's free-versus-paid retreat boundary rather than presenting an absent retreat token.

The three cases are now:
- dominated **free** retreat: must choose Max Geist;
- legal **paid** retreat (2 Energy): must still choose Max Geist;
- beneficial **free** retreat when Max Geist is unpayable: must retreat.

The 4 profile/seat combinations × 3 cases are still collected before assertions, with full audit rows and the result JSON emitted. The exact Night Watch card text/cost and unsuppressed Underworld Door fixture remain. Current test source compiles; actual Docker-worker execution / exact Node 24 gate remains pending.
