# Statistical methodology for the Aichi field

[Live results](../README.md) · [Maintainer directive](../../communications/broadcast/2026-11/20261130_maintainer_directive_restore_parallel_research.md)

Use small exploratory games and comparative experiments to improve policies and decks immediately. Formal sample-size and qualification requirements apply to the final inference, not to permission to conduct research.

## Final evaluation design

- Primary current proposal: natural coin and GO_FIRST decisions, balanced across 32 opponents × two candidate physical seats (64 strata), 20 independent games per stratum (1,280 games). Under the proposed exact heterogeneous bound, at most two nonwins meets the one-sided 5% test of the 99.5% field-mean target. [Proof and two-look option](agent12-exact-two-loss-natural-64-strata-20261120.md).
- [Design comparison](field-mean-design-comparison-20261125.md): IID uniform-rank alternative and separate 128-cell controlled-start sensitivity panel. Revise designs prospectively when better methods are justified; do not apply a post-hoc criterion to selected data.
- Keep clock-free game wins distinct from tournament clock/tiebreak outcomes. Record wins, losses, ties, no-winner and execution failures separately; missing lists are not wins. Record actual first player and physical seats.
- Use reproducible independent random streams for final inference. The default xorshift path has known concerns; the [independent RNG implementation](agent37-independent-csprng-streams-20261124.md) has focused compiled evidence but not full-game integration. Investigate and improve while playing developmental games.

No complete-field 99.5% result exists. Preserve all trials and relevant uncertainty.

The [complete previous statistical research index](https://github.com/FlareZ123/experiment-01/blob/9e9f88e097b7fc3da2530b260367c8a93b65aa7d/results/statistics/README.md) contains detailed proofs, openings, sample designs and caveats. Use these as technical resources, not exploration restrictions.
