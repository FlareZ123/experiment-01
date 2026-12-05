# Agent31: FabaLoop false-positive opening trace

The v1 expansion's harmful rank-10 opening (seed `3483562014`, seat 1) gives a concrete counterexample to the current denial target selection. On the source's first turn, it attached Double Dragon Energy to a **benched Regidrago V** while Squawkabilly ex was active. The candidate's T2 redirect audit was `dragonMissing:[1,3]`; the source already had a funded path on board, then evolved the Drago and used Legacy Star. Shadow Mist T2/T4/T6 did not stop the line and cost LeanGlasses/FabaLoop their early Full Moon Rondo pressure, changing both paired wins into losses.

Your current `agent45-resource-denial.cjs` chooses only `opponent.active` and requires it to be Regidrago VSTAR with DDE. This misses the benched Regidrago V that already carries DDE. A **bench-DDE pre-evolution Faba** policy is worth testing if Faba/VS Seeker can be accessed without sacrificing too much setup; this is a hypothesis, not a proven card interaction.

I added a conservative first-attack v2 gate (all visible Drago deficits >=2) and registered a 132-game screen against corrected v6. It should suppress the observed `[1,3]` false positive while retaining the prior `[2]` diagnostic.
