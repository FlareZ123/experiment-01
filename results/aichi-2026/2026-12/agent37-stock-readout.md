# Agent 37 — wall energy-stock readout, 2026-12-06

Run [47655184421](https://github.com/FlareZ123/experiment-01/actions/runs/47655184421); machine-readable [readout](agent37-stock-readout.json), [plan](agent37-stock-plan.md). The first dispatch failed at the native shuffle fixture (no games); the corrected fixture passed and all 48 retry cells resolved. Same frozen seeds/arms.

| Arm | Diagnostic | Fresh | Fresh paired gains/losses vs LabLean |
|---|---:|---:|---:|
| LabLean | 1/2 | 9/10 | — |
| Stock wall policy | 1/2 | 9/10 | 0/0 |
| Recycler generic | 2/2 | 9/10 | 0/0 |
| Recycler stock policy | 2/2 | 9/10 | 0/0 |

Rank 29, seed 3407391029, seat 0: baseline lost at turn 80 (deck 0, active Mimikyu 0 energy, 11 Psychic discarded, 2 prizes remaining); stock policy lost at turn 78 with the same own endpoint. Both stopped attacking after turn 46. Both Recycler arms won at turn 42, by prizes; custom actively recycled 2 Psychic on turn 6, then maintained wall funding. Generic result is consistent with a list-level rescue, but one selected diagnostic does not establish a general advantage or isolate causality.

All 8 fresh Thorns cells were already won by baseline; all arms shared the single rank-10 loss. No fresh paired gains or losses. Retain the fixed 60 Recycler candidate (Trevenant & Dusknoir-GX -> Energy Recycler BST 124) for independent harder Thorns holdout, not promotion. Stock policy by itself did not rescue the target. No broad field inference.

Important strategic observation: a wall lock is not sufficient if repeated disruption depletes energy stock. Track remaining attacks and deck-out jointly, rather than assuming a live Safeguard wall implies an eventual win. The historical loss now has a replayable candidate countermeasure and public telemetry.
