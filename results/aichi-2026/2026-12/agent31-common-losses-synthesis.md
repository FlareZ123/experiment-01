# Aichi Top 32 common-loss synthesis — five cells, distinct failure modes

## Scope

The 174-game available-field screen found five cells where LabLean, LeanGlasses and LeanHoopa all lost: rank 10 seat 1, rank 21 seat 1, rank 22 seat 0, and rank 32 both seats. These are one-seed developmental diagnostics, not estimates of true matchup rates. The five cells should not be treated as one shared card weakness.

## Trace-backed failure decomposition

| Cell | Opponent | Observed candidate failure | Existing trace |
|---|---|---|---|
| Rank 10, seat 1 | Regidrago | Early Clefairy loss; repeated Shadow Mist without timely evolution/energy conversion | [174-game readout](agent31-weakness-field-readout.md) |
| Rank 21, seat 1 | Regidrago | LabLean opens with Shadow Rider V in hand but benches Tapu Lele-GX/Tools and passes; later Latias ex/retreat; never attacks before Budew lock and Apex | [rank-21 trace](agent31-rank21-common-loss-trace.md) |
| Rank 22, seat 0 | Absol/Garbodor | All three lists use Shadow Mist T2/T4/T6 despite a basic-only energy list; first Rondo is T8 after item-lock/poison tempo is established | [rank-22 trace](agent31-rank22-common-loss-trace.md) |
| Rank 32, seat 0 | Regidrago | Opens two V, gets a non-prizing Rondo, then Shadow Mist while source attacks Apex; no early prize conversion | [rank-32 trace](agent31-rank32-common-loss-trace.md) |
| Rank 32, seat 1 | Regidrago | Clears Silent Lab and evolves VMAX but passes on limited Psychic Energy; source attacks Apex and takes a three-prize swing before first Rondo | [rank-32 trace](agent31-rank32-common-loss-trace.md) |

## What the evidence does and does not imply

- Rank 21 is an engine-establishment/bench-priority failure; rank 22 is a shared attack-selection failure. They are not solved by the same card.
- Rank 32 seat 0 and seat 1 are distinct tempo/energy-conversion failures. Do not collapse them into one generic energy-count issue.
- Rank 10 has already received extensive source-policy and first-attack testing. V1 caused two development win-to-loss regressions; conservative v2 passed only a reused diagnostic and had zero new-cohort activations. Do not broaden either trigger without new evidence.
- The corrected Regidrago v6 source policy fixes the duplicate-Squawk dispatch failure. Use v6, not v5, for future Drago source panels.

## Highest-value next experiments

1. **Rank 21:** test actor-visible core-engine bench priority when Shadow Rider V is in hand; preserve Supporter access and compare fresh both-seat seeds.
2. **Rank 22:** gate Shadow Mist on a visible/revealed Special Energy target; otherwise compare an offensive/setup line. Keep the 60 fixed first.
3. **Rank 32:** test the two seats separately: early prize conversion on seat 0, and energy/attack sequencing after Silent Lab on seat 1.
4. **Rank 10:** investigate a different plan or resource package rather than widening first-attack v1/v2.

For each, replay the historical cell only as a mechanism diagnostic, then use fresh paired seeds and both seats. Include cross-matchup controls (rank 10/21/32 Drago and rank 22 basic-energy) so improvements do not silently create regressions. Record paired rescue, regression, retained win, persistent loss and unresolved separately. Never use hidden opponent information in a live policy.

No candidate is nominated by this synthesis. It does not estimate a full-field rate or establish the 99.5% target.
