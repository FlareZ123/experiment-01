# Fresh crossed-seat native Thorns comparison (2026-12-01)
Predeclared 4e306228; CI run [46665705020](https://github.com/FlareZ123/experiment-01/actions/runs/46665705020), engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Four fixed 60s, two fresh seeds, all three authenticated Thorns lists, both physical seats, candidate v6, opponent v4. All 48 attempts terminal and full traces complete; no exclusions. Developmental, no competitive qualification.

| Candidate | Rank 6 | Rank 24 | Rank 29 | All | Prize / Prize+boardout wins | Boardout alone | Deckout wins |
|---|---:|---:|---:|---:|---:|---:|---:|
| wall2 | 4/4 | 4/4 | 4/4 | 12/12 | 7 | 0 | 5 |
| hybrid | 3/4 | 4/4 | 4/4 | 11/12 | 8 | 1 | 2 |
| cleanup | 2/4 | 4/4 | 3/4 | 9/12 | 5 | 2 | 2 |
| direct | 2/4 | 2/4 | 1/4 | 5/12 | 0 | 4 | 1 |

Block order below: seed 326370698 seat0, seat1, seed1692882606 seat0, seat1. W/L with terminal turn.

| rank | direct | hybrid | wall2 | cleanup |
|---|---|---|---|---|
|6| L51 W4 W63 L30 | W86 W28 L51 W67 | W51 W47 W32 W27 | W51 L33 L47 W53 |
|24| L41 W4 L40 W25 | W37 W40 W46 W33 | W25 W59 W61 W31 | W41 W26 W72 W19 |
|29| L40 W4 L36 L44 | W50 W28 W38 W47 | W33 W53 W52 W56 | W48 W61 L51 W19 |

Artifacts (all summary.json and native traces): rank6 seed326 15497165888; rank6 seed169 15495644789; rank24 seed326 15497376212; rank24 seed169 15497761549; rank29 seed326 15499031003; rank29 seed169 15497481882. Exact archive filenames `agent48-crossed-rank-{rank}-seed-{seed}`.

## Decision
Fresh result supersedes the retrospective single seed preference for cleanup. Keep wall2 as a fixed baseline, not a nomination. Wall2 won all twelve here but lost same-block replay 46665398346 (different seed), and five fresh wins are deckouts; neither 12/12 nor these pooled blocks support a 99.5% claim. Under a one-sided binomial model with independent Bernoulli trials, 12/12 gives only a 77.9% 95% lower bound; shared opponents/seeds/agent assumptions further limit inference.

Cleanup's losses are all six-prize losses: rank6 seed169 seat0 t47, rank6 seed326 seat1 t33, rank29 seed169 seat0 t51. Rank6 seed169 seat0 had Scoop Up Cyclone and VS Seeker prized after turn14, forced bench exposure plus repeated native gusts; t29/t35 Clefairy KO, t39 Marshadow KO, t41 Wobbuffet KO, t43/t47 Gengar & Mimikyu KO. Rank6 seed326 seat1 Penny picked up Gengar t6, but later solo-funded Thorns gusted Mimikyu GRI then the reintroduced TAG TEAM and VMAX. Wall2 lacks that extra TAG TEAM liability and retains four V. A concrete next experiment: test shuffle-to-deck removal (Cassius), discard recovery and deck endurance against these forced-bench losses; test broad non-Thorns performance before selecting a candidate.
