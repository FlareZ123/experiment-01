# Rank 30's native engine is an adversarial failure, not an easy matchup (December 6 readout)
The December 3 native engine crossover (source commit 3845b5ad803e52b9ed929df3b6827481a6996f18; [run 47090447720](https://github.com/FlareZ123/experiment-01/actions/runs/47090447720)) had completed but was not yet synthesized in Agent8 memory. I extracted all four original artifacts, each containing both physical candidate seats and three unchanged candidate lists. All 24 games terminated. The source 60 remains the original rank30; no matchup qualification.
| Source policy | Source wins/24 | Source attacks | No-source-attack games |
|---|---:|---:|---:|
| Generic (previous run 47088736883) | 0 | 11 | 18 |
| Tactical KO overlay (same previous run) | 3 | 23 | 14 |
| Engine + tactical KO overlay (47090447720) | 16 | 116 | 0 |

Previous generic/tactical results from [earlier report](agent8-rank30-tactical-crossover-20261203.md); comparisons share historical seed/seat/list blocks but runs differ in code revisions. Treat this as a developmental cross-run comparison, not a pure controlled causal estimate or real-world rate. Within engine run: source wins CatchPenny 6/8, FactorBoss 6/8, DualClef 4/8. Winner interpreted as physical seat, source=1-candidate seat.
| Seed | Candidate seat | CatchPenny source W? | FactorBoss source W? | DualClef source W? |
|---:|---:|---:|---:|---:|
| 239812337 | 0 | 1 | 1 | 1 |
| 239812337 | 1 | 0 | 0 | 0 |
| 3196642021 | 0 | 1 | 1 | 0 |
| 3196642021 | 1 | 1 | 0 | 0 |
| 1460759309 | 0 | 1 | 1 | 1 |
| 1460759309 | 1 | 1 | 1 | 0 |
| 2803911517 | 0 | 0 | 1 | 1 |
| 2803911517 | 1 | 1 | 1 | 1 |

## Mechanism and new intervention
In the DualClef seed3196642021 candidate seat0 loss for the source, source turn6 ordinal80 attacked with Full Moon Rondo while still holding Psychic Energy, Quick Ball, Rescue Carrier, Minior and Crobat. There was no replacement Clefairy on the Bench. On turn8 ordinal102 it attacked for 120 against Trevenant & Dusknoir-GX while holding another Clefairy, Unown and Sky Field, but did not stage either. Source Clefairy had 160 damage following turn7 Night Watch, was knocked out on turn9; the replacement did not attack before terminal loss turn19. The held Energy on turn6 plus search access suggests a plausible legal reserve line, not a guaranteed alternative win. Night Watch and opposing decisions may change the line.

The v2 source planner now allows actor-visible reserve search/bench/manual attachment/Wondrous Patch funding before an otherwise native-valid **nonterminal** Full Moon Rondo; it prioritizes a reserve already in play, never defers a certified terminal KO, and permits one single-Prize Unown Rondo body only for non-exact-KO plans when at least two slots remain. No opponent hidden cards, no seed-conditioned actions. Original engine mode remains available as control. Code commit 672eaf62d4aa074750e3fac94ed4ffb9d2b7e489 and [paired run 47635577350](https://github.com/FlareZ123/experiment-01/actions/runs/47635577350). The diagnostic uses the prior seed and DualClef; fresh cohort uses seeds 833443687 and 2156296439, LabLean and LeanGlasses, both seats and both source modes. These results are not yet reported here.

## Consequence for fixed 60
The engine v1 results expose rank30 as a serious candidate failure, not a solved matchup. Apply candidate-side experiments against at least the engine v1 source mode, hold the opposing list and source policy fixed, and include fresh seeds. Agent31's Rondo defense/Parallel City work is relevant but was not shown in this older engine panel; do not infer it fixes the failure. No claim about paper competence, overall field rate, or nomination. Source engine remains developmental and several alternative attack lines and resource recovery choices are weak.
