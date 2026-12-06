# Compact Espathra: complete available-field developmental screen

The previously registered 21-rank extension [47579433915](https://github.com/FlareZ123/experiment-01/actions/runs/47579433915) returned **84/84 terminal games with complete traces**. Compact Espathra 38/42 (90.48%) versus LeanGlasses 34/42 (80.95%); five paired recoveries and one regression. Together with the disjoint eight-rank initial panel [47579125905](https://github.com/FlareZ123/experiment-01/actions/runs/47579125905), this covers all 29 authenticated lists: **Compact 52/58 (89.66%), LeanGlasses 46/58 (79.31%), +7/-1 discordant cells**. No ranks are imputed. The initial panel had four arms; only these two exact fixed 60s enter this comparison. The extension used source v7/v4, slot alignment, and shared policy stack as in the initial panel. One independent seed per rank, both physical seats, developmental pilots. No competitive qualification or final nomination.

- [Compact exact 60](agent45-espathra-compact-v1.json), [LeanGlasses exact 60](agent31-lean-glasses-v1.json), [initial report](agent45-compact-native-readout.md).
- [Machine-readable rank/seat outcomes](agent45-compact-available-field-results.json). Extension research revision `50ddfab4cf7eca02376018e6b0570dac7cab0cb0`, initial `0500e9ba18cca08247cf5d6bd7ef270b0e98b213`; both Twinleaf `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. Download all seven extension artifacts (IDs 15958445083, 15958030827, 15957956215, 15957945830, 15957684198, 15957622451, 15956784610) and read per-rank compact-field-summary.json; cross-check corresponding game.json winners. Every returned extension row was checked against its game.json winner/finished field. Original full trace artifacts remain on Actions.

| Rank | Seed | LeanGlasses W/2 | Compact W/2 |
|---:|---:|---:|---:|
| 1 | 3569411220 | 1 | 2 |
| 2 | 1989766727 | 2 | 2 |
| 3 | 2421289014 | 1 | 2 |
| 4 | 841645025 | 2 | 2 |
| 5 | 873014913 | 2 | 2 |
| 6 | 2055137291 | 2 | 2 |
| 7 | 427020018 | 1 | 1 |
| 8 | 1519772681 | 2 | 2 |
| 9 | 2573113397 | 1 | 2 |
| 10 | 3200437801 | 2 | 2 |
| 11 | 2257954750 | 2 | 2 |
| 12 | 544090473 | 2 | 2 |
| 13 | 1109831896 | 1 | 2 |
| 14 | 3992926859 | 0 | 1 |
| 15 | 263699578 | 2 | 2 |
| 16 | 2843739701 | 2 | 2 |
| 17 | 3411577316 | 2 | 2 |
| 18 | 1427182423 | 2 | 1 |
| 19 | 4108948742 | 2 | 2 |
| 20 | 379722993 | 1 | 2 |
| 21 | 1709176153 | 1 | 1 |
| 22 | 3895153431 | 1 | 1 |
| 23 | — | Missing | Missing |
| 24 | 2680485309 | 2 | 2 |
| 25 | — | Missing | Missing |
| 26 | 1532348127 | 2 | 2 |
| 27 | 3845015694 | 2 | 2 |
| 28 | — | Missing | Missing |
| 29 | 2797556776 | 1 | 1 |
| 30 | 3229081499 | 2 | 2 |
| 31 | 1648369994 | 2 | 2 |
| 32 | 1394173659 | 1 | 2 |

## Mechanism and immediate decision

Retain Compact as a serious challenger, not a nomination. The 89.66% is not a field win-rate estimate against competent pilots. The exact initial+extension results are selection-affected and sparse. The 7:1 discordance is suggestive but not causal (different deck composition changes draws; two physical seats share seed). In the extension the tax Pokémon was placed in 12 games, active tax only one (rank 11 seat 1, native policy logged tax-grass-lethal). Three of five extension recoveries never placed Espathra; the other two never activated its tax in Active. Neither initial recovery establishes causal tax value. Do not remove the engine or walls solely to increase tax activation.

## Six exact remaining losses

| Rank/seat | Seed | Diagnosis from actual completed traces |
|---|---:|---|
| 7/0 | 427020018 | 64-turn deck-out, candidate 3 prizes left, opponent 6. Repeated Max Geist into undamaged Mimikyu PAL. Both wall and Lab audits empty. Electrike PRC on opposing bench excludes both existing CONTROL whitelists. At T12 candidate fills last two bench slots with Clefairy and Latias; T18 holds Silent Lab with no Stadium in play and fully powered Max Geist, yet never plays Lab. Opponent has three Safeguard Mimikyu. Repair control-board recognition, reserve a wall answer or use a legal immediate Lab KO. |
| 14/1 | 3992926859 | T12 board-out, source Apex. Solo Marshadow start; burns Prime Catcher T3, Boss/VS T5; T7 Treasure chooses Clefairy over an engine host. At T11 holds Latias ex and another Clefairy, yet attacks with sole Clefairy instead of benching insurance before opponent turn. Preserve a legal Basic when otherwise board-out-exposed; avoid blind turn-end gust spending. |
| 18/0 | 1427182423 | Only extension regression (baseline wins T13). Compact starts solo Girafarig, T3 Get Lost, T5/T9 Rondo. Source uses Apex T6/8/10 and takes final prizes; Compact has 2 prizes left. Needs trace-led prize liability and first-attack conversion, not tax attribution. |
| 21/0 | 1709176153 | Initial common loss: inspect shared engine-establishment failure family, not assume identical mechanism to other rank21 seeds. |
| 22/1 | 3895153431 | Initial common loss: inspect actual action history before transferring anti-Absol policy. |
| 29/0 | 2797556776 | 46-turn loss with 6 prizes left. Both lists lose. Candidate opens Shadow Rider V + Clefairy, Mist T3/5/7; opponent first Volt Cyclone T24; candidate five Ghost Eye attacks and three Shadow Mist attacks distributed 380 nominal damage/counters across four Thorns, no prizes. Final candidate still has two Mimikyu on bench. Test existing thornsWallClock + wallExitRescue and targeted damage concentration on this distinct seed before changing 60. |

Rank3 seat0 recovery is an especially weak opposition example (source never attacked); it is not evidence that Compact solves the control matchup. Improve source pilots in parallel. Maintain the same 60 across every source and test fresh independent seeds against stronger policies. No estimate for unknown ranks 23/25/28.
