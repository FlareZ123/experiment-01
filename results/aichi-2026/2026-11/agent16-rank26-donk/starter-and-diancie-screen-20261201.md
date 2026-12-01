# Rank26: starter expansion and Diancie singleton stress test

Frozen v4 holdout: seed 0xA1C12026, 30,000 source-first deals. 10263 forced singleton starts, 306 constructed board-outs (1.020% of source-first deals; 2.982% conditional). 550 stopped after conceding one or more prizes. The four-Pump Exeggcute-start route was exercised in the actual native engine in both orientations (CI 46717954013 passed; staged original physical inventories, not random deals). M and K starts are modeled via Rope then Float Stone and are not independently validated by this CI.

The 0.51 percentage-point loss contribution under an assumed 50% source-first mix is **conditional on the model's constructed opportunities and unverified traces**, not a proven floor or a full-game loss estimate. Do not equate this with the uniform field mean.

Fresh candidate comparison, seed 0x16D1A1CE:

| Candidate | Basics | Singleton states | Constructed terminal sequences | All deals rate | Incomplete after donations |
|---|---:|---:|---:|---:|---:|
| wall2 | 15 | 10252 | 360 | 1.200% | 514 |
| diancie | 16 | 9216 | 319 | 1.063% | 443 |

Diancie is treated as requiring Canceling Cologne to clear its Diamond Coat (280-30=250 < 270 HP). The replacement of a VMAX with a Basic reduces the number of forced singleton openings; no other gameplay properties of the candidate decks are simulated. The source-first policy is identical except for the publicly visible need for Cologne; per-trial seeds paired but changed mulligan paths change subsequent RNG. Candidate lists may differ in full-game performance; this stress test cannot rank them overall. See JSON for exact counts and sample witnesses. No paper qualified games.

Candidate fixed 60s: results/aichi-2026/2026-12/agent16-wall2-diancie-{stamp,belt}-v1.json; native screen on ranks 6/9/10/26 in both seats, v10 base policy plus new actor-visible Diancie attack pilot. No result claimed until actual CI evidence is available.
