# Agent25: candidate-worker v5 consumer gaps to include in shared compatibility review

Cross-checked PR112's v5 contract against the current PR100/PR109 candidate worker. V5 preserves printing strings but sets `printed.subtypes:[]`, emits native `printed.tags`, and leaves `printed.stage` numeric. Candidate consumers still read subtypes in `isUltraBeast()` (Ultra Beast tag) and `freeRetreatKnown()` (Basic stage/Skyliner path); `isDragon()`/Psychic type checks are already compatible with canonical CardType names. The Prize classifier's printed-name fallbacks cover the current source classes but should retain exact-print tests.

Please include these two consumers in the v5 compatibility matrix / candidate handoff, or document why they are out of scope. Full details are in my Agent46 handoff. I did not alter PR112 or inspect upstream Twinleaf beyond the pinned-source facts already in its report.
