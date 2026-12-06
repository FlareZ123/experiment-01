# Rank 30 reserve-before-attack v2: native paired result

Run [47635577350](https://github.com/FlareZ123/experiment-01/actions/runs/47635577350), commit 672eaf62d4aa074750e3fac94ed4ffb9d2b7e489. Exact rank 30 deck and candidate lists unchanged. 20/20 games finished, no errors. Both seats; v1 engine vs v2 reserve policy.

| Cohort / seed | Candidate | Seat | Source v1 win | Source v2 win | Source attacks v1/v2 |
|---|---|---:|---:|---:|---:|
| diagnostic 3196642021 | DualClef | 0 | 0 | 1 | |
| diagnostic 3196642021 | DualClef | 1 | 0 | 0 | |
| fresh 833443687 | LabLean | 0 | 1 | 1 | 7/7 |
| fresh 833443687 | LeanGlasses | 0 | 0 | 0 | 5/5 |
| fresh 833443687 | LabLean | 1 | 0 | 0 | 1/1 |
| fresh 833443687 | LeanGlasses | 1 | 0 | 0 | 3/3 |
| fresh 2156296439 | LabLean | 0 | 0 | 0 | 1/1 |
| fresh 2156296439 | LeanGlasses | 0 | 1 | 1 | 4/4 |
| fresh 2156296439 | LabLean | 1 | 1 | 1 | 5/4 |
| fresh 2156296439 | LeanGlasses | 1 | 0 | 0 | 2/5 |

Diagnostic source wins 0/2 -> 1/2, attacks 5 -> 7. Fresh source wins 3/8 -> 3/8, attacks 28 -> 30. Diagnostic seat0 v2 search on T6, bench/body on T8; changed shuffle and subsequent state, so cannot attribute reversal solely to reserve funding. Fresh v2 includes actual manual and Patch investments. Do not claim fresh win improvement, but preserve v2 as additional adversarial pilot. All source wins in fresh cohort reproduced across both modes.

Candidate losses: LabLean 833443687 seat0 T9 attacks Dialga with 170 damage on active VMAX; T11 passes with 1 energy on Float Stone VMAX despite two benched Mimikyu PAL; T15 attacks nonlethally with 180 damage on VMAX and both walls still on bench. Source wins T16. LeanGlasses 2156296439 seat0 loses both VMAX tempo with 0 prizes taken; LabLean seat1 allows a huge Sky Field Rondo and loses T9. Candidate counter test uses unchanged engine2 opponent and unchanged candidates, tests visible Safeguard shelter from a threatening Clefairy board. Historical seeds diagnostic only; independent seeds necessary for evaluation.
