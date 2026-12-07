# Full Moon Star V2 — actual early route settlement, no promotion

[Workflow 47759434752](https://github.com/FlareZ123/experiment-01/actions/runs/47759434752) passed the native and pure route gates; 54/54 terminal, same nine registered blocks as V1. These are all retrospective policy-development cells, not fresh qualification. The unchanged LabLean control reproduced 12/18.

| Arm | Wins/18 | Paired gains–regressions vs LabLean | Actual Moon settlements | Policy audit rows |
|---|---:|---:|---:|---:|
| labLean | 12 | 0–0 | 0 | 0 |
| moon1V2 | 11 | 2–3 | 3 | 59 |
| moon2V2 | 11 | 2–3 | 4 | 70 |

## Mechanism evidence from public attack histories and action audits

- Rank10 seed1218966914 seat0: baseline never attacks, loses T11. Moon1 V2 completes a **one-connector Arven route** at T2, settles three Psychic to one host, Rondo T4/T6, Max Geist T8/T10, wins T10. Moon2 settles three at T2 and another three at T4 after a Fog+Seal sequence, then Rondo T6, Max Geist T8, Astral Barrage T11; loses T12. This is actual native rescue with meaningful settlement for Moon1, not simply a shuffled-slot win; repeat acceleration is a concrete competing explanation for Moon2's loss, not proven causation.
- Rank10 seed1231340873 seat1: both V2 win T14, baseline loses T5. Both spend Treasure T2 but requested search receives zero; route aborts, never uses Full Moon Star. Do not attribute this gain to acceleration (search/shuffle/policy divergence).
- Rank32 seed1604686376 seat0: three connectors (Fog→Wonder Tag→Arven) then T2 Moon attaches three to one host; T4 Rondo, T6 Energy Drive, loss T9 in both. Baseline also loses; Moon1 generic had won V1 on this cell. High-cost setup did not improve the matchup.
- Rank31 seed1174772327 seat0: four connectors incl Treasure, Wonder Tag, Arven, Star Alchemy. Three Energy T2, but Shadow Mist T4/T6, later Astral Barrage, first Max Geist T18 (Moon1) or T12 (Moon2), wins T20/T18; baseline first Max Geist T4, wins T14. No evidence that this expensive acceleration is desirable.
- Rank30 and rank31 additional route intents never settled an attack. Exact sequences and hashes are preserved in allowlisted workflow artifacts 16032299848, 16032764839, 16033277704, 16032434577, 16034190564. No hidden hand/deck/prize snapshots captured.

**Decision:** retain incumbent; V2 makes route execution real but does not outperform it. A narrow, falsifiable V3 should spend at most one connector, only in first legal attack window, never repeat the acceleration attack, and require a near-term damage host (Clefairy, VMAX or V with held evolution). This is derived from the opportunity cost of the observed multi-connector and repeated attack lines, not rank/seed conditions. Check it on independent new seeds, not more repeated optimization of these nine blocks.

[Log-derived cells](agent31-moon-v2-readout.json) · [V1](agent31-moon-v1-readout.md) · [V2 plan](agent31-moon-v2-plan.md).
