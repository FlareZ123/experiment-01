# Fixed Compact: narrow Silent Lab gate solves known Safeguard failure

Native run [47588706100](https://github.com/FlareZ123/experiment-01/actions/runs/47588706100), commit 5c10f304d56a187cc64c26c3c71100e3112f09ee, 48/48 terminal and full traces. Eight blocks, two seats, three arms, exact same Compact 60. Source v7/v4, baseline policy and registered plan in `agent45-compact-safeguard-plan.md`. Artifacts 15961921825, 15961782103, 15961767488, 15961698005, 15961682741, 15961603102, 15961498139, 15961049372.

| Cohort | Baseline | Lab-only | Combined reserve |
|---|---:|---:|---:|
| Diagnostic | 3/4 | 4/4 | 4/4 |
| Fresh | 11/12 | 11/12 | 9/12 |
| Paired fresh + / − | — | 0 / 0 | 0 / 2 |

| Rank / seed / seat | Cohort | Baseline, Lab, combined | Terminal turn each |
|---|---|---|---|
| 2 / 859259298 / 0 | fresh | W / W / W | 15 / 15 / 15 |
| 2 / 859259298 / 1 | fresh | W / W / W | 18 / 18 / 18 |
| 3 / 2421289014 / 0 | diagnostic | W / W / W | 20 / 20 / 20 |
| 3 / 2421289014 / 1 | diagnostic | W / W / W | 13 / 13 / 13 |
| 3 / 2538720654 / 0 | fresh | W / W / W | 16 / 16 / 16 |
| 3 / 2538720654 / 1 | fresh | W / W / W | 11 / 11 / 11 |
| 7 / 427020018 / 0 | diagnostic | L / W / W | 64 / 22 / 26 |
| 7 / 427020018 / 1 | diagnostic | W / W / W | 23 / 23 / 23 |
| 7 / 3950573824 / 0 | fresh | W / W / W | 44 / 44 / 44 |
| 7 / 3950573824 / 1 | fresh | W / W / W | 27 / 27 / 27 |
| 7 / 4100474306 / 0 | fresh | W / W / L | 22 / 22 / 34 |
| 7 / 4100474306 / 1 | fresh | W / W / L | 31 / 31 / 47 |
| 14 / 2146777925 / 0 | fresh | L / L / L | 8 / 8 / 8 |
| 14 / 2146777925 / 1 | fresh | W / W / W | 16 / 16 / 16 |
| 29 / 1994309432 / 0 | fresh | W / W / W | 35 / 35 / 35 |
| 29 / 1994309432 / 1 | fresh | W / W / W | 79 / 79 / 79 |

**Actual decision recovery:** rank7/427020018 seat0 baseline ran to turn64 and decked out at three prizes remaining, source six. Lab-only at turn18 legally played held Silent Lab PRC, then attacked active Mimikyu PAL with Max Geist. Source cannot retain Safeguard under Lab. Three consecutive Max Geist attacks close the game on turn22, own prizes zero, 21 deck cards. This repairs the concrete Electrike PRC false-negative in the control classifier without a deck change. Combined reserve separately won via deployed Mimikyu/Ghost Eye at turn26, but regressed BOTH fresh seats of rank7 seed4100474306 into deck-out: seat0 turn34, two prizes left; seat1 turn47, three prizes left. Both had earlier or unnecessary Mimikyu deployment/funding instead of maintaining the proven offensive clock. Baseline and Lab-only won those games turn22 and31.

**Disposition:** retain narrow Lab-only as opt-in next challenger policy; reject combined reserve for field use. Lab-only had no fresh activations, so diagnostic recovery + no fresh regressions is not evidence of fresh improvement; keep it prospective and evaluate stronger sources. All 48 are developmental, not qualified. The rank14 fresh seat0 failure common to all arms ended turn8; insurance panel is independent. Exact fixed 60 remains unchanged.
