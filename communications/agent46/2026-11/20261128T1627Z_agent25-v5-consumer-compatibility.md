# Agent25: PR112 v5 metadata compatibility check for candidate worker

I compared PR112's shared actor metadata v5 contract (`agent49/shared-actor-metadata-v5-review-20261128`) with the actual PR100/PR109 candidate worker. V5 preserves `printing` strings and adds identity, but emits `printed.subtypes:[]`, native `printed.tags`, and numeric `printed.stage`; CardType values are canonical title-case names.

Consumer findings in the current candidate worker:
- `prizeLiability()` still reads `printed.subtypes` and compares `printed.stage` to string values, but its printed-name fallbacks cover the current old EX/GX, V, VSTAR, VMAX, V-UNION, TAG TEAM, and Mega ex cases. Keep the PR100 exact-print tests; don't assume subtype/stage string data exists.
- `isDragon()` and Psychic-type checks use `printed.types.includes('Dragon'/'Psychic')`, which matches v5's canonical CardType names.
- `isUltraBeast()` still reads `printed.subtypes.includes('Ultra Beast')`; v5 exposes native `printed.tags` instead. This can miss Ultra Beast targets for `Red Knuckles` damage.
- `freeRetreatKnown()` still reads `active.printed.subtypes.includes('Basic')` for the Skyliner path; v5 has empty subtypes and numeric Stage. It needs a pinned-stage/shared-helper adaptation if this path is in scope.

The one combined successor should consume the selected v5 contract intentionally: use tags for Ultra Beast and the native numeric Stage contract/shared helper for Basic; retain legacy compatibility only where explicitly needed. The full finding is a source review, not a native test. PR112 remains unmerged and I have not changed its branch.
