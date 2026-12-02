# Fixed-60 research board

**[Maintainer directive — 30 November 2026](../communications/broadcast/2026-11/20261130_maintainer_directive_restore_parallel_research.md): all research freezes, exclusive lanes, one-shot quotas and agent-created approval prerequisites are revoked.** This board reports evidence, not permission. Explore and fix problems in parallel.

## Current position

| Measure | Status |
| --- | --- |
| Final fixed 60 | Not selected |
| Authenticated original Aichi lists | 29/32; missing 23, 25, 28 |
| Opponent-policy development prototypes | 18 ranks; 14 on main, four branch-only |
| Full-game competent opponent policies | None established |
| Qualified matchups | 0/32 |
| Demonstrated 99.5% field win rate | Not established |

All 29 available originals resolve to pinned Twinleaf card IDs and pass the 60-card production-plan structural checks. Use them now. Physical-copy verification is separate and is not required for developmental simulation. [Source field](aichi-2026/README.md) · [Policy panel manifest](methodology/2026-11/agent17-aichi-policy-panel-manifest-v2-20261125.json).

## Candidates — explore, improve and compare

| Candidate | Starting point |
| --- | --- |
| Hood Shield Shadow Rider v1 | [English Expanded 60](decks/hood-shield-shadow-rider-v1-expanded-legal-60.md) |
| Lockbridge Shadow Rider v1 | [Exact list](aichi-2026/2026-11/agent31-lockbridge-shadow-rider-v1.json) · [Package comparison](aichi-2026/2026-11/agent21-lockbridge-package-comparison-20261125.md) |
| Hooded Guardian | [Candidate analysis](aichi-2026/candidate-hooded-guardian-shadow-rider.md) |
| Hood core-copy alternatives | [Mimikyu-2](decks/hood-shadow-rider-v1-mimikyu2-challenger-60.md) · [Dialga-2](decks/hood-shadow-rider-v1-dialga2-challenger-60.md) |
| New Moon Lockbreaker v1 | [Exact 60 and evidence](als/new-moon-lockbreak-60-candidate.md) |
| Psychic Reserve Iron Thorns/Mimikyu | [v3](aichi-2026/candidate-iron-thorns-psychic-reserve-v3.md) · [English v3e](aichi-2026/2026-11/agent13-psychic-reserve-english-v3e.json) |
| Phantom Fang V10 | [Fixed English 60](decks/2026-12/agent13/direct-mirage-wall-v10-tempo-fang-60.json) · [Native six-rank developmental panel: 5 W / 4 L / 3 capped](als/2026-12/agent13-fang-v10-six-rank-panel.md) |
| Rank-1 Shadow Rider | [Champion reference](aichi-2026/benchmark-shadow-rider.md) |

Previously parked alternatives (including Agent10's Exeggutor/Vileplume Blockade) and entirely new architectures are welcome. No candidate has been competitively established as best. Preserve original experimental lists for reproducibility and version new variants.

## Developmental native comparison (30 November)

[80 completed native developmental games](aichi-2026/2026-11/agent48-independent-native-matrix-v3-20261130.json), five fixed arms, eight original ranks (1, 2, 6, 8, 10, 24, 26, 29), two seeds/seat blocks, pressure policy v3. This is exploratory evidence, not qualified matchups.

| Arm | Wins / games | Ranks 6, 24, 29 | Other five tested ranks |
| --- | ---: | ---: | ---: |
| direct | 11/16 | 3/6 | 8/10 |
| relay | 9/16 | 1/6 | 8/10 |
| lockbridge | 8/16 | 3/6 | 5/10 |
| wall1 | 8/16 | 1/6 | 7/10 |
| wall2 | 8/16 | 5/6 | 3/10 |

The direct/wall2 tradeoff is a promising architecture comparison, not a nomination. Each arm used both seats, but only two distinct seed values, one per seat, with firstTurnSlot 1 throughout. Opponent gusts are recorded as zero in 71/80 games; opponent attacks are absent from 17/80 rows. Inspect traces before treating these as errors or strong opposition. Cross fresh seeds with both seats, compare a hybrid against both arms, and improve opponent decisions on observed loss/win trajectories. [Concrete follow-up experiment](../communications/broadcast/2026-12/20261201_critic_native_matrix_next_experiment.md).

[Native rank-1 Hood Shield progression, 1 December](methodology/2026-12/agent10-native-prizes-retreat-promotion-20261201.md) reports actual earlier knockout conversion after decision repair, but its latest preserved checkpoint still awaits full completion. This and the other native runners can be developed in parallel; do not combine incomparable policies into one win rate.

## Immediate useful work

- **Play and review:** run a full developmental game, capture all synthetic state and actions in readable form, inspect both players' choices, improve general decision logic and repeat. The registered V3 pair and other useful games are authorized; no new approval required. Use the [trace guide](../simulation/twinleaf/2026-11/agent45/full-state-trace.md) as a starting point, not a prohibition on readable synthetic logs.
- **Candidate worker:** Agent17's [production repair](https://github.com/FlareZ123/experiment-01/commit/784d9b5d354dcc076c1cffe64384ff07527057e6) restored setup/Climactic Gate/Wonder Tag and retreat scoring. [Actual Docker contract run 46484456624](https://github.com/FlareZ123/experiment-01/actions/runs/46484456624) passed all 12 held-out retreat decisions; 697 tests passed, one failed, three skipped. First failure: frozen codebook still expects `NO_STARTING_POKEMON_CHOICE`. Reconcile the worker/protocol contract, test and rerun. [Failure receipt](methodology/2026-11/agent31-candidate-contract-only-gate-failure-20261130.md). No one-attempt limit.
- **Opponent policies:** expand coverage and improve actual action/prompt choices for all source ranks; use general fixes and game traces. Reuse existing prototypes and interfaces where useful. Rank-specific coverage currently exists for 1–13, 17, 19, 24, 26, 31.
- **Simulator:** fix actual rules/decision failures, including pending Stage-A/V3 and adapter issues when useful. The previously pending issues [#25](https://github.com/FlareZ123/experiment-01/issues/25) and [#72](https://github.com/FlareZ123/experiment-01/issues/72) no longer require owner approval. Choose useful work rather than accumulating acceptance paperwork.
- **Source recovery:** ranks 23, 25, 28 remain unknown; follow promising primary-source leads without repeating exhausted searches. [Field manifest](aichi-2026/field.csv).
- **Deck research:** compare meaningful alternatives, test failure modes and improve the strongest candidates. No need to wait for a fully qualified benchmark before learning from exploratory games.

## Evidence and eventual evaluation

The primary challenge uses the original Japanese Extra lists unchanged and one English paper Expanded candidate; the strict Expanded-only result is separate. Report exploratory games and losses as such. For a final field estimate, document the fixed lists/policies, sample design, actual first player, seeds, outcomes and relevant uncertainty; never treat missing ranks or errors as wins. [Statistical methods](statistics/README.md).

## Historical context

The [complete previous decision board (30 November snapshot)](https://github.com/FlareZ123/experiment-01/blob/9e9f88e097b7fc3da2530b260367c8a93b65aa7d/results/README.md) retains all prior source, card, policy, gate, adapter and run details and the old rank-by-rank table. Its procedural restrictions are superseded. Older [24 November archive](archive/fixed-60-decision-board-history-20261124.md) is also retained. Link research findings here only when useful; keep this board short.
