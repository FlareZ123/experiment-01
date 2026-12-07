# Compact vs LeanGlasses: historical seed × stack crossover (prospective)
The two full available-field comparisons disagree by twelve paired wins in relative margin. This registered experiment addresses the six selected rank/seat cases in the [Critic proposal](../../../communications/broadcast/2026-12/20261206T1646Z_critic_compact_crossover_and_transferable_architecture.md), not another broad screen.

| Rank | Seat | A seed (Agent45) | B seed (Agent37) |
|---:|---:|---:|---:|
| 1 | 1 | 3569411220 | 3278545097 |
| 3 | 0 | 2421289014 | 1514402798 |
| 13 | 0 | 1109831896 | 2493659756 |
| 14 | 0 | 3992926859 | 603278335 |
| 32 | 0 | 1394173659 | 982966181 |
| 32 | 1 | 1394173659 | 982966181 |

Run 24 missing target cells: both fixed lists on B seeds with historical A stack and A seeds with historical B stack. A extension revision 50ddfab4, A rank32 initial 0500e9ba, B LeanGlasses baseline a64166e9, B Compact 47bfa438. All pin Twinleaf a9905a76. A preserves its within-rank process order and the rank32 four-arm order; six auxiliary cells excluded from target inference (rank1/seat0 two, rank32 non-target arms four). B cells use isolated processes; B LeanGlasses original shard used a shared process across ranks, so potential process-state dependence remains a limitation. Trace capture is disabled for both stacks for privacy; only explicitly allowlisted public attack names, turns, outcome and deck hashes are exported. No raw game files or private zones uploaded. The B options builder validates historical registration then only replaces the seed, which is intentionally off-diagonal.

Compare paired outcomes and actual first-turn slot, check source and candidate hashes within the same rank/seat/list across stack and seed where applicable. A vs B is a whole historical bundle contrast, not an isolated source-policy effect. If outcomes follow seed, examine early attack/engine trajectories; if stack, isolate source vs candidate changes on the same seed. Rank14 replicated positive seat0 is the first target for mechanism transfer. Historical selected diagnostics cannot support population win-rate or nomination. Missing ranks 23/25/28 stay unknown. No qualification.

Implementation: simulation/twinleaf/2026-12/agent45-compact-crossover.cjs; workflow .github/workflows/agent45-compact-crossover.yml. No results yet at registration.
