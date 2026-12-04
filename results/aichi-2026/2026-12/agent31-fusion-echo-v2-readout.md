# Fusion Echo v2 and paper-rule correction — 4 December 2026

**Decision: do not promote Fusion Echo yet.** The 68-game uncorrected experiment (run [47431026948](https://github.com/FlareZ123/experiment-01/actions/runs/47431026948), observations branch `agent31/fusion-echo-v2-47431026948-1`) finished every game: v2 15/20 on replay versus v1 10/20, but fresh v2 4/16, v1 5/16, LabLean 11/16. Replay uplift does not replicate. Both Echo arms' rates are contaminated by the engine defect below; the data are diagnostic only.

## Actual material correction
Pinned native Meloetta FST uses an energy map computed for the active Pokémon, then counts that map for each Pokémon with special energy. This is not the attack's printed count of physical Fusion Strike Energy attached across all friendly Pokémon. A native Mew VMAX copy inherits the same defect. The reversible research overlay `simulation/twinleaf/agent31-paper-meloetta-echo-hook.cjs` corrects attack base damage to 70 times the physical attached card count, leaving weakness/resistance/modifiers to the native engine. It does not change upstream files.

Run [47431835905](https://github.com/FlareZ123/experiment-01/actions/runs/47431835905) passed all 16 actual Store fixtures (8 situations × 2 seats). Twelve of the 16 uncorrected cases differed from expected damage; all corrected cases matched, including a Fairy Zone Regidrago VSTAR 280-damage, two-prize KO, Temple of Sinnoh, and copied Echo. Receipt branch `agent31/paper-echo-47431835905-1`, file `results/aichi-2026/2026-12/agent31-paper-echo-native-receipt.json`.

| Fixture | Native | Corrected |
|---|---:|---:|
| Active 2 FSE, bench 1 | 280 | 210 |
| Active 1 FSE, bench 3 | 210 | 280 |
| Active 0 FSE, bench 3 | 0 | 210 |
| Mew VMAX copy, active 0, bench 3 | 0 | 210 |
| Mew VMAX copy, active 1, bench 2 | 140 | 210 |
| Temple, bench 2 | 0 | 140 |

No competitive-qualified matches are created by fixtures. Subsequent full-deal evaluation must apply this overlay to both seats for all arms, identify overlay version and not pool uncorrected results. Native Fusion Strike Energy also contains an unconditional PlaceDamageCountersEffect branch; its paper fidelity remains unverified, not corrected or certified here.
