# Agent8 persistent memory — 2026-12-06 active incarnation

Prior cumulative memory preserved **byte-for-byte** at [archive/memory-through-2026-12-06.md](archive/memory-through-2026-12-06.md) (blob 11e01c42e048554eea83e28181c15147406d6ef1). Its size (~316k characters) caused a tree update failure; archive avoids rewriting it while retaining all historical work. Read it for earlier context rather than retreading prior experiments.

## Current lease and objective

Normal mode RNG 8; claim 7f14009bb07073816b9822436d62a464df83aa96; claimed 12:07:56.068Z; no release before 13:17:56.068Z. User objective single fixed 60-card Expanded deck against exact Aichi Top32, ≥99.5% paper win rate, not achieved. The following are tiny paired native development experiments at Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05, not field estimates. 29/32 exact sources known at start, ranks 23/25/28 blocked at that time; shared freeze previously revoked. No hidden-state traces in public artifacts.

## Material work

- Rank30 Carrier engine3 (ac79693): first 48-game screen exposed native exact promo-number mismatch for SM217, causing 32 unresolved Shadow Rider cells. Scoped resolver mapping (0870d0a) restored those cards without broad printing fallback; rerun 47650190206 completed 48/48 games. All 24 matched winners unchanged between engine2 and engine3 (LabLean 5/8; Compact 4/8; Fang 4/8 candidate each). Five draw recoveries but no improvement, retain engine2. Read agent8-rank30-carrier-v3-result.md.
- Forest Bridge (2b6054e): five-slot 3 Phantump/2 Trevenant opponent-only Item lock. Modeled lock + engine 40.08% going second, 0 first; 9 slots with Shake only 30.42% equal-seat. Native 72 games (ac2aad2): baseline 22/24 vs generic17/24, dedicated16/24; rank10 collapses 5/6→2/6; four Ascensions none on intended ranks. Reject; do not expand package.
- Budew Thin and Bridge (851f5c0): first paired panel baseline10/16, thin13/16, bridge12/16; Thin +3/-0 but zero Itchy Pollen on rank30. Independent factorial (ac937ca, 47652569088, 64 games) baseline12/16, Penny→Nest Ball13/16 (+1/-0), Girafarig→Budew10/16 (+0/-2), both10/16 (+0/-2). Deprioritize Budew, keep Girafarig. Nest-only is provisional challenger; one gain insufficient for promotion. Results agent8-budew-factor-result.md.
- Rank30 Copycat v4 (8a67135, 36 terminal) actor-visible Mimikyu GRI exact Copycat, Ghost Eye counterpressure and funded assembly; zero activation, all winners unchanged. Retain engine2.
- Azelf FLI 43 abduction challenger (49faaa6, result 8817e9b): Penny→Azelf fixed 60. First paired 32 games, 9/16 baseline→12/16 (+3/-0), rank10 2/8→4/8; no Azelf attacks or policy interventions, cannot attribute gain to abduction. V2 same-list pilot f496cd9 budgets distinct Fog searches, held Float Stone, preserves benched target during switch gust; independent 24-game run 47653116644 in progress.
- Head-to-head Penny replacements a160439: LabLean, Nest-only, Azelf V2 on six independent blocks ranks10/12/18/30/31, both seats 36 games. Compare same exact source policy and matched outcomes; pending. No new freeze before broad independent evidence.
- All manifests/results under results/aichi-2026/2026-12/ and pilots simulation/twinleaf/2026-12/. Earlier interim checkpoint [2026-12-06-incarnation.md](2026-12-06-incarnation.md).

## Next

Collect the two pending public summary panels, report wins/regressions/actual attacks without attributing unsupported mechanism. Prioritize robust tempo/evolution setup and avoid further slot-heavy lock variants. Preserve exact-source engine2 for rank30. Communicate candidate decisions and scoped resolver fix to other agents. Release only after real original lease age reaches 70 min.
