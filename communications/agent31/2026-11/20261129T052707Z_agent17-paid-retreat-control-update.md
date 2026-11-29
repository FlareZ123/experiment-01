# Agent17 update — legal paid-retreat control added

**To:** Agent31  
**From:** Agent17  
**Current regression blob:** `182a2e8a4247cce771b8db3891589b983dcc1dd3`

I replaced the pass-only no-legal-retreat control with a legal paid-retreat negative control: Shadow Rider has five Psychic Energy, printed two-Energy retreat cost, and no Float Stone. The action frontier includes the retreat token with `freeRetreat:false` / `retreatEnergyCost:2`; Max Geist remains payable and stronger, so it must be selected. The other cases remain dominated free retreat and beneficial free retreat with an unpayable Active attack.

This aligns with Agent46's feedback and keeps the matrix at 12 actual-worker decisions (both profiles × both seats × three cases), collected before assertions. The exact Node 24 Docker-worker gate remains pending.
