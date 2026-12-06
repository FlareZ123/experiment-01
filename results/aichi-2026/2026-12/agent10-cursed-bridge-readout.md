# Compact Cursed Blast: 72 terminal paired native games
Workflow [47634702214](https://github.com/FlareZ123/experiment-01/actions/runs/47634702214); research e467b87a0f57756f7baa6632794e393a10f09680, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. 6 ranks x 2 seed cohorts x 2 physical seats x 3 immutable 60s. This is a developmental screen, not a population rate.

| Rank | Seed | Cohort | Compact W/2 | Curse2 W/2 | Curse3 W/2 | Artifact |
|---|---:|---|---:|---:|---:|---:|
| 10 | 3200437801 | diagnostic | 2 | 1 | 1 | 15981008876 |
| 21 | 1709176153 | diagnostic | 1 | 0 | 1 | 15981002714 |
| 22 | 3895153431 | diagnostic | 1 | 1 | 1 | 15981621289 |
| 32 | 1394173659 | diagnostic | 2 | 2 | 2 | 15980973037 |
| 31 | 2083760599 | diagnostic | 1 | 2 | 2 | 15981751678 |
| 6 | 2055137291 | diagnostic | 2 | 2 | 2 | 15980738824 |
| 10 | 2431622088 | fresh | 2 | 1 | 2 | 15981695581 |
| 21 | 3277081509 | fresh | 1 | 1 | 1 | 15981491937 |
| 22 | 1879432096 | fresh | 2 | 2 | 2 | 15981645810 |
| 32 | 2968471529 | fresh | 2 | 2 | 2 | 15981457679 |
| 31 | 1881496353 | fresh | 2 | 2 | 2 | 15981681425 |
| 6 | 344361782 | fresh | 2 | 1 | 2 | 15980858444 |
| Diagnostic total | | | 9/12 | 8/12 | 9/12 | |
| Fresh total | | | 11/12 | 9/12 | 11/12 | |
| Mixed (not rate estimate) | | | 20/24 | 17/24 | 20/24 | |

Curse2 reject: +1 diagnostic rank31, -2 diagnostic (rank10 seat0, rank21 seat1), -2 fresh (rank10 seat1, rank6 seat1), no blast activation. Curse3 retains as challenger only: +1 diagnostic rank31, -1 diagnostic rank10 seat1, fresh 11/12 equal same cells; actual Cursed Blast twice.

**Real positive mechanism:** rank31 diagnostic seat0. T28 evolves Dusclops, T30 Dusknoir; T32 active Gengar & Mimikyu-GX has 110 HP remaining, Dusknoir's actual Cursed Blast takes three prizes before the attack. Candidate Clefairy then closes game (candidate W T32, source one prize remaining; original parent L T35). Different deck composition changes draws, so not purely attributable to blast, but the three-prize conversion was a genuine native terminal line. Rank22 fresh seat1 actual 130 counter ability finishes 70-HP Mega Absol ex; both parent and Curse3 win, parent faster T26 vs T34.

**Regression mechanism:** rank10 diagnostic seat1. T3 Arven gets Fog + FSS with sole 1-P VMAX in play; optional Fog fetches Duskull and FSS Clefairy, manual P spent on Clefairy, leaving VMAX unfunded. T5 no energy; pass while Regidrago takes prizes; loses T11. Parent used Boss and manual P onto VMAX, attacked T5, won T15. Draws differed already (Arven vs Boss) so do not ascribe entire delta to Fog; there is still a concrete connector diversion. Engine-first policy variant curse3Safe uses identical curse3 60 and forbids optional searches unless a funded attacker, >=4 field Psychic, >=1 held Psychic, VMAX and >=2 bench spaces. Held evolution remains legal. Paired replay rank10/31 diagnostic and four independent fresh ranks; don't widen search at expense of core.
