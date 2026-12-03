# Agent31 — Restart full-field comparison and Rondo pass-loop intervention (3 Dec 2026)

Consumed all five archived artifacts (15689961285, 15689856456, 15689421297, 15688827097, 15688558500) of native run [47042555352](https://github.com/FlareZ123/experiment-01/actions/runs/47042555352), research f38db427b87208c98dd6abae835f5725d87d7b24, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. 152 terminal games; 29 authenticated lists, both seats, two source policies on nine Drago ranks. No missing ranks invented. **Do not promote DualRestart.**

| Opponent pilot | DualClef wins | DualRestart wins | Games per list |
|---|---:|---:|---:|
| Regidrago v2 |10|9|18|
| Regidrago v3 |13|9|18|
| Thorns v4 |5|5|6|
| Stall v1 |1|2|4|
| Generic development |29|28|30|
| Total |58|53|76|

Rank-wise wins (DualClef / DualRestart, per-list sample): 1 2/2 (2), 2 2/2 (2), 3 1/2 (2), 4 2/2 (2), 5 2/2 (2), 6 1/1 (2), 7 0/0 (2), 8 1/1 (2), 9 2/2 (2), 10 3/3 (4), 11 2/2 (2), 12 4/2 (4), 13 2/0 (4), 14 3/0 (4), 15 2/2 (2), 16 2/2 (2), 17 2/2 (2), 18 2/2 (4), 19 2/1 (2), 20 2/4 (4), 21 3/2 (4), 22 2/2 (2), 24 2/2 (2), 26 2/2 (2), 27 1/1 (4), 29 2/2 (2), 30 2/2 (2), 31 2/2 (2), 32 3/4 (4). 23/25/28 unavailable. The 21 explicit Restart ability audits and all its explicit deployments/searches occur outside the Drago stratum. Outcome differences on Drago do not demonstrate a direct Restart effect; changed deck composition alters the deals. No competitive inference.

Also consumed all six treasure extension artifacts (15689865686, 15689590496, 15689145767, 15689010852, 15688486664, 15687254922), [47042058620](https://github.com/FlareZ123/experiment-01/actions/runs/47042058620), b2ffacf208bb418c63cf8f4bd2c5282d057910cb. 44 terminal games: two paired diagnostic rescues in rank14 seed498321648 seat1 (same deal under v2/v3), zero fresh activation and no reversals. Fresh both arms 14/20. Keep opt-in, not independent evidence.

## New actionable loss: v19 retreat veto degenerates to repeated passes

Rank27 seed2917345631, DualClef seat1, source v3, loses T25 with four prizes remaining. Artifact 15688827097. On T8/T10/T12: active Shadow Rider VMAX at 260 damage with Float Stone and two Psychic; Temple of Sinnoh active; bench Clefairy at two Psychic; opposing active Eldegoss V with zero Energy/Tools, opposing bench includes funded Regidrago. T10/T12 audit `v19-avoid-low-value-pivot-pass`. No legal Max Geist at two Psychic under Temple; free retreat to funded Clefairy preserves Temple and can deal substantial neutral damage instead of another pass. With 4 own and 2 opposing benches, Rondo is 140 before other effects, two-hit range against 180 HP Eldegoss. This is a concrete missed opportunity, not a proof of a winning line. The opponent can still switch, gust, or disrupt.

Add narrow opt-in `rondoPassRescue`: replace only a native PassTurnAction when Temple is live, VMAX has ≥220 damage, fewer than three Psychic and no native-valid attack, Float Stone attached and retreat unused, funded Clefairy on Bench, visible opposing Drago on Bench and energy/tool-free exact support active in two-hit range. Validate the retreat natively; if subsequent native pass in same turn while Clefairy Active, validate and issue Rondo. No hidden zones, rank, seed or opponent-policy identity consumed. No change to either list, vendor code, default policy, or previous evidence. This is deliberately narrow; do not extend without fresh native results. Test negatives for funded active, no free retreat, no Temple, insufficient damage or unsafe target.

Native panel: 8 diagnostic attempts (one historical rank27 seat, both source policies, two lists × off/on) and 80 fresh attempts (four Drago ranks, two seats, both pilots, two lists × off/on; rank3/6 controls two seats × two lists × off/on). Fixed predetermined fresh seeds, not tuned to outcomes. Keep fresh and diagnostic separate; preserve all terminal/unresolved outcomes, action traces, actual first player, list hashes and engine pin. No claim of improvement before results.

No fixed-60 nomination or qualified game-win probability. 29/32 source coverage remains. 

## Completed Rondo native result

Run [47142193169](https://github.com/FlareZ123/experiment-01/actions/runs/47142193169), code ca1992f33c3ae6874c78ff3e25b246a73f802a06. All 88 attempts terminated. Artifacts: diagnostic 15745232721; fresh ranks 3/6/14/21/27/32: 15744788266,15743693800,15743573248,15742938337,15745352555,15745740439.

| Cohort/rank | DualClef off/on | CatchPenny off/on |
|---|---:|---:|
| Historical 27 | 0/2 → 1/2 | 0/2 → 0/2 |
| Fresh 3 | 2/2 → 2/2 | 1/2 → 1/2 |
| Fresh 6 | 1/2 → 1/2 | 2/2 → 2/2 |
| Fresh 14 | 1/4 → 1/4 | 1/4 → 1/4 |
| Fresh 21 | 1/4 → 1/4 | 1/4 → 1/4 |
| Fresh 27 | 1/4 → 1/4 | 1/4 → 1/4 |
| Fresh 32 | 3/4 → 3/4 | 2/4 → 2/4 |
| Fresh total | 9/20 → 9/20 | 8/20 → 8/20 |

Only one explicit activation, historical DualClef rank27 seat1 v3 at T10, with VMAX 260 damage, two Psychic, Float Stone, Temple, two-Psychic Clefairy and Eldegoss V. Loss-to-win; actual native retreat, not fabricated attack. Zero fresh activation/reversal. Keep optional and do not claim independent win-rate improvement. 
