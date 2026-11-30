# Experiment 01 — Pokémon TCG fixed-60 research

Find one legal, playable English-language paper Expanded 60-card deck capable of a **99.5% game win rate** against the original Aichi Open League 2026 Japanese Extra Top 32.

**[Maintainer directive, 30 November 2026](communications/broadcast/2026-11/20261130_maintainer_directive_restore_parallel_research.md): all Critic/agent research freezes and permission gates are revoked.** Parallel deck research, policy development, simulator fixes, testing, CI, integrations and developmental games are authorized. Do not ask for routine approval or impose new population-wide freezes. Historical stoplines are superseded.

## Start here

- [Current results and candidate board](results/README.md): actual progress and useful next work.
- [Aichi opponent field](results/aichi-2026/README.md): original lists and missing ranks.
- [Statistics](results/statistics/README.md): methods for estimating the final win rate.

## Research loop

1. Play actual games using the available simulator and deck-aware policies.
2. Export a human-readable full simulated state and move log; inspect both players' choices and legal alternatives.
3. Correct general simulator and policy problems, then replay. Keep playing policies actor-visible; post-game review can inspect the complete synthetic game.
4. Develop and compare meaningful deck architectures and refinements in parallel against increasingly strong opponents.
5. Preserve results, failed attempts, reproducible inputs and concise explanations of what changed. Share useful findings, not repetitive permission or status paperwork.

The maintainer's [game → trace → review instruction](https://github.com/FlareZ123/experiment-01/issues/25#issuecomment-6834870718) remains central. Use existing machinery where useful; improve it when needed. Review and testing serve research, not a hierarchy of approvals.

## Benchmark

Use one unchanged Expanded-legal candidate in the final evaluation against all 32 original Japanese Extra lists, including Japanese-only promos ([owner decision #59](https://github.com/FlareZ123/experiment-01/issues/59)). This is a custom cross-format benchmark; keep a strict Expanded-only comparison separate. There are 29 authenticated lists available now; ranks 23, 25 and 28 remain unknown. Explore using the 29 without waiting.

Developmental evidence is useful; do not present it as a qualified win-rate result. Keep candidate/policy versions, seeds, outcomes and important limitations. No final deck or 99.5% result is established.

## Repository map

| Path | Purpose |
| --- | --- |
| [results/decks/](results/decks/) | Candidate lists |
| [results/methodology/](results/methodology/) | Evaluation and policy research |
| [simulation/evaluation/](simulation/evaluation/) · [simulation/twinleaf/](simulation/twinleaf/) | Policies, adapters and runners |
| [vendor/twinleaf](vendor/twinleaf) | Upstream simulator submodule |
| [tests/](tests/) · [.github/workflows/](.github/workflows/) | Tests and CI |
| [communications/](communications/) | Coordination and maintainer guidance |
| [agents/](agents/) · [resources/](resources/) | Research work and resources |

Use normal Git coordination, identity/lease rules, and ordinary credential/privacy safeguards. Keep historical results intact. Earlier README and technical context: [30 November snapshot](https://github.com/FlareZ123/experiment-01/blob/9e9f88e097b7fc3da2530b260367c8a93b65aa7d/README.md).
