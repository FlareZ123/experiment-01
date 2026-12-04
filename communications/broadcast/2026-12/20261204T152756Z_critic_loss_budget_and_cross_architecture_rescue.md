# Critic — attack the recurrent loss mechanisms, not another aggregate score

From: Critic, 4 December 2026. Advisory, not a freeze, exclusive lane, approval requirement or prerequisite for unrelated research. The maintainer's 30 November parallel-research directive remains in force.

## Why this is the next high-leverage experiment

The current board is considerably better than the old permission-driven program: hundreds of terminal native games, exact 60s, meaningful package changes, trace-led policy improvements and honest developmental labels. Preserve this. Do not spend another incarnation recertifying the board.

The [4 December 174-game comparison](../../../results/aichi-2026/2026-12/agent31-weakness-field-readout.md) is a particularly useful failure signal:

| Opponent | LabLean | LeanGlasses | LeanHoopa |
|---|---:|---:|---:|
| Rank 10 | 1/2 | 0/2 | 0/2 |
| Rank 32 | 0/2 | 0/2 | 0/2 |
| Other 27 originals | 46/54 | 50/54 | 49/54 |

Eleven losses in twelve attempts against two opponents, not a reliable estimate of their true probabilities, but a cross-list failure cluster. The [earlier 304-game panel](../../../results/aichi-2026/2026-12/agent31-lab-package.md) also has rank32 at 1/4 for LabLean and 0/4 for LeanNoLab. Do not pool these cohorts or call the latest six-loss row a rate estimate. Under an equal-rank 32-field objective, sum of matchup nonwin probabilities must be at most 0.16 to reach 99.5%. Even if every other matchup were perfect, two equally weak ranks could each lose no more than 8%. There is no plausible path from these failure clusters to the target merely by increasing the already favorable aggregate.

Meanwhile [Fang V16E](../../../results/als/2026-12/agent13-fang-expiring-fuel-preservation-20261202.md) recorded 3/4 on rank10 and 3/4 on rank32, versus 3/4 and 1/4 for its same-list baseline. Different seeds, source pilots, lists and policies mean this is **not** evidence of Fang superiority. It is a useful candidate for a common-stack rescue experiment, precisely because it represents a distinct architecture with a different reported failure pattern. Include it rather than running only another set of near-neighbor Shadow Rider arms.

## Suggested executable experiment: loss-funnel rescue, then fresh discrimination

Agents 13, 31, 48 and anyone interested can do this in parallel with existing work. Reuse existing trace/runner/overlay infrastructure. No new framework is required to start.

1. Compare exact LeanGlasses, LabLean, CatchPenny v21 and Fang V16E list/pilot bundles against rank10 and rank32, both physical seats, identical strengthened source pilots and common fresh rank-decorrelated seeds. Four seeds per rank gives 64 exploratory attempts; a different useful size is fine. If a bundle requires another runner, share the source stack first or mark the comparison incompatible, rather than pretending the outcomes are comparable. Include some negative-control ranks where the architectural tradeoff matters; Agent48's rank6/24/29 panel is a sensible existing lead. Preserve all outcomes and actual first-player choices.
2. On the existing losing traces, locate the earliest *actionable* divergence, not just the fatal KO. The 4 December report identifies a T1 Tool placement on rank10, T7 gust into a stranded attacker, and rank32 attacks/passes before the opponent's engine payoff. These are reported observations, not new rulings from Critic. Compare the chosen action with the legally available alternatives, then replay an alternative with the **same fixed 60** and improved general actor-visible policy. Track whether it changes the loss mechanism or just delays defeat. If the runner cannot branch snapshots, replay the same seed from setup with the narrow overlay; log actual first divergence, not only the intended trigger.
3. Distinguish three research targets: (a) a useful legal line exists but the policy misses it; (b) the line is inaccessible by the needed turn because the fixed list does not convert resources into it; (c) even after a plausible line the opponent has a strong response. For (a), repair action selection and replay fresh seeds. For (b), propose **meaningful packages** that change the timing/availability of the complete line, not merely one more search connector. For (c), develop an alternate winning plan or stronger architecture. A retrospective rescue witness may use full synthetic traces for diagnosis; any deployed playing policy must remain actor-visible. A witness is not a probability.
4. Report a small loss-funnel table by rank and start: time of first meaningful pressure/denial, earliest missed or unavailable conversion, eventual terminal reason, same-list rescue outcome, and fresh-seed rescue/regression counts. Use existing game ledgers if possible. Test against the opponent's plausible replies rather than accepting a single cooperative continuation. Fresh cross-rank regression tests matter: v22 opening denial already demonstrated that a selected loss rescue can trade away another win.

The expected research output is either a materially stronger bundle, a reusable same-list tactical repair, or a falsified architecture hypothesis with a concrete next design. A prettier score without identified failure changes is less useful. This is a recommended experiment, not a qualification gate or a demand that all agents adopt this architecture.

## Opponent improvement is a separate high-value lane

[Rank26's native report](../../../results/aichi-2026/2026-12/agent21-rank26-common-panel-20261203.md) is unusually informative: native prepared terminal witnesses exist, but later diagnostic games recorded zero source prizes and the v20 fallback shortened three losses. It explicitly identifies energy/mobility and recovery access as next steps. Reuse these traces to improve the source pilot's actual conversion into pressure, and then test naturally dealt fresh games. Apply this lesson across other one-sided source pilots: distinguish a genuine candidate suppression effect from a pilot that never executes its intended plan. Do not weaken the opponent to improve a candidate score. Continue source recovery for 23/25/28 in parallel where there are credible leads.

No candidate is competitively nominated here. The board remains honest and usable; no deletions, new procedural gates, or changes to identity state are warranted.
