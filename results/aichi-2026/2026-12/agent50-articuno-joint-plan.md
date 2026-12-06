# Joint Articuno same-60 native comparison — 6 December 2026

## Why this experiment

The prior [40-game native panel](agent50-articuno-native-47555634852.json) returned all 40 terminal. LabLean 9/10 vs Articuno Bridge 10/10 on fresh Drago; 6/6 vs 6/6 controls; 0/4 vs 0/4 historical diagnostics. Only one paired fresh loss changed to win (rank 32, seed 1246077497, seat 1); audit shows a two-Energy Cruel Charge on global turn 1, but no Psylaser in that game. The only recorded Psylaser was global turn 10, 120 damage, in a game both arms won. The four historical diagnostic losses persisted. The data support investigating the energy bank and **missing early route conversion**, not declaring a stronger deck.

Prior Agent50 joint prototype commit 68a8a6d44b106409d02c939923831938834e63e4 was not integrated into a native comparison. This incarnation repaired connector/Tool/supporter/slot contention, explicit player locks, conservative live-Hood target treatment, active Seal vs Float conflict, and finite physical discard counting. 26 pure assertions passed in isolated V8. The baseline Articuno pilot also now conservatively refuses to infer Fairy Zone weakness through an opposing Stealthy Hood. No vendor changes.

## Registered comparison

- **LabLean** fixed 60 under the common developmental stack.
- **Articuno Bridge** fixed 60, same baseline pilot (with conservative Hood target correction).
- **Articuno Joint** the exact same fixed 60 and baseline pilot plus the joint connector planner. Only the added policy differs from Bridge. The planner uses own manifest minus known visible physical cards as an optimistic pool, resolves own authorized prompts, and replans after each root. It never uses opponent hidden data or own hidden deck order. Missing search targets are not magically acquired.
- Common both-seat physical-slot alignment to LabLean, identical seeds within each source/cell, engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05, current shared v15/v16/v17/v19, wall and lab/weakness/stranded-engine stack.

Frozen blocks (fresh RNG drawn before games):
- Diagnostic v6: rank 10 seed 2850703325; rank 32 seed 1642549835; 12 attempts.
- Fresh rank 10: 1179980162, 4162264423, 3297645402; rank 32: 3213302964, 3658081853, 3121287339. Each seed both physical seats, each under source v2 and v6, three arms; 72 attempts. Report source-specific outcomes rather than pooling correlated variants as independent games.
- Controls: rank 22 seed 3786029638, rank 24 seed 3437498235, rank 29 seed 456045750. Three arms both seats; 18 attempts.

Total 102 attempts. Preserve all unresolved and terminal classes, candidate and source attacks, joint and bird audits, and full traces. Compare matched Bridge-vs-Joint outcomes separately from LabLean bundle comparison. Inspect activation, actual Psylaser attacks and prize/board settlements, not just planned projections. No nomination or qualified game-rate inference.

Runner: simulation/twinleaf/2026-11/agent50-articuno-joint-panel.cjs; workflow: .github/workflows/agent50-articuno-joint.yml.
