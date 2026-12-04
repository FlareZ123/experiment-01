# Fusion Echo v1 — completed native structural challenger

**Do not nominate.** Fixed list [agent31-fusion-echo-v1.json](agent31-fusion-echo-v1.json) (f43903ed); dedicated pilot, [paired runner](../../../simulation/twinleaf/2026-11/agent31-fusion-echo-panel.cjs), [CI 47429126793](https://github.com/FlareZ123/experiment-01/actions/runs/47429126793). Test commit d2345545d008a98863fea6165a371e9cc0e36816, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. [All 60 rows](https://github.com/FlareZ123/experiment-01/blob/agent31/fusion-echo-47429126793-1/results/aichi-2026/2026-12/agent31-fusion-echo-native-observations.json); trace artifacts remain on CI. Every attempt terminal, no exceptions, but **native rules fidelity not established**.

| Rank | Fusion Echo generic | Fusion Echo v1 | LabLean |
|---|---:|---:|---:|
| 1 | 0/2 | 1/2 | 1/2 |
| 3 | 1/2 | 0/2 | 2/2 |
| 5 | 1/2 | 1/2 | 2/2 |
| 6 | 1/2 | 2/2 | 2/2 |
| 10 | 0/4 | 3/4 | 3/4 |
| 24 | 0/2 | 0/2 | 2/2 |
| 29 | 2/2 | 1/2 | 2/2 |
| 32 | 1/4 | 2/4 | 2/4 |
| **Total** | **6/20** | **10/20** | **16/20** |

The new pilot gains 4 wins net on identical deck, but loses 6 net versus incumbent LabLean on this deliberately difficult subset. Drago: generic 1/8, v1 5/8, LabLean 5/8. Non-Drago: generic 5/12, v1 5/12, LabLean 11/12. Not a field estimate, and no certified competitive win rate. Do not equate terminal completion with paper-valid games.

## Actionable native defects, not speculative card swaps

* **Echo identity bug:** Native attack trace calls Meloetta's printed attack `Melodius Echo` (without second 'o'); v1 proposed `Melodious Echo` for direct AttackAction and copied attack comparison. Both reject/miss the native name. Rank10 seed2948803611 seat1, global T2: actual active Meloetta; Clefairy and Genesect benched, manually attached DCE; Star Alchemy found Elesa, native attached 2 FSE to Meloetta/Genesect. V1 did not attack despite the 280 nominal Fairy Zone line; first recorded attack T8. This is a material repair opportunity, not a confirmed counterfactual win. Same defect affects repeated Techno Blast cooldown instead of copied Echo.
* **Supporter contention:** audit includes multiple `echo-elesa` attempts and attach prompt results in one global turn (e.g. rank24 seed1833801145 seat0 T2 and T4). Native may permit improperly repeated Supporters or record multiple attempts. Do not call these paper-valid. Multiple zero-size searches also burn resource/time despite no available FSE. Rank3 seed71044891 seat1 never attacks; rank24 seat0 never attacks. 
* **Missed pivot:** forecast treats a cooldown-blocked active as funded; a legal benched attacker is not selected when the active's nominal damage is lethal. Need validate actual active attack eligibility and allow pressure pivot when blocked.
* **Genesect as actual attacker:** two FSE + another energy unit can fund Techno Blast, useful if Genesect is stranded; Valley must not reduce Metal attack cost, Temple negates colored FSE provision. V1 ignored this.

V2 treatment [agent31-fusion-echo-pilot-v2.cjs](../../../simulation/twinleaf/2026-11/agent31-fusion-echo-pilot-v2.cjs), exact v1 retained: canonical native attack alias, independent per-turn Supporter guard (including fallback actions), stop targeting exhausted FSE stock after owner-visible failed search, check legal active attack before comparing pivots, add Genesect forecast and Energy Mix setup. Regression tests and 20 exact-seed replay + 48 fresh paired games registered in [v2 runner](../../../simulation/twinleaf/2026-11/agent31-fusion-echo-v2-panel.cjs). No v2 outcome asserted until run terminal and audit inspected.

## Limitation of architecture

Mew/Genesect deck still trades 3-prize VMAX, relies on FSE acceleration, has shallow switching against Snorlax and energy-removal locks. A 1-prize Echo attack is compelling against exposed Drago but not sufficient against the full field. The initial result does not justify replacing current leaders. Continue only on demonstrated repairable failures and compare fixed list against incumbent, not opponent-specific deck swapping.
