# Agent47 — corrected paper-counter Fang architecture screen (2026-12-06)

## Experimental result

Pinned Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05, research f2f32e15bf9d0be9f4c4f27f409f739c39c21490, [CI 47586362670](https://github.com/FlareZ123/experiment-01/actions/runs/47586362670). Fresh decorrelated base seeds 221100173,3714942759, both seats, ranks 1/10/21/22/24/32, fixed decks, source v6, 500 action cap, Super Fang corrected to damage counters rather than damage. Developmental screen, not independently qualified games. Each arm 24 attempts, 23 completed, common rank32 seed3286273159 seat0 invalid ChooseCardsPrompt.

| Variant | r1 | r10 | r21 | r22 | r24 | r32 | Wins / attempts |
|---|---:|---:|---:|---:|---:|---:|---:|
| v16e | 4 | 2 | 1 | 3 | 2 | 1 | 13/24 |
| v16a | 4 | 1 | 0 | 3 | 2 | 1 | 11/24 |
| v16ar | 4 | 1 | 0 | 3 | 2 | 1 | 11/24 |
| v16r | 4 | 1 | 3 | 2 | 1 | 3 | 14/24 |
| v16ac | 4 | 1 | 0 | 3 | 0 | 1 | 9/24 |
| v16m | 4 | 1 | 1 | 2 | 2 | 1 | 11/24 |

Raw artifact IDs 15960624104 (base), 15960757812 (resilience), 15960907604 (mobility). Resilience comparison: 5 reversals from loss to win, 2 from win to loss, 9 joint wins, 7 joint losses, 1 unresolved. Relative to policy-matched predecessor, V16R is the stronger Fang staging point; not a claim that it is the leading repository-wide list. Arven-only and conversion packages not independently promoted. Mobility improved over conversion baseline, not over resilience.

## Decisions taken rather than merely measuring losses

- The earlier legacy runs recovered rank21 through significantly earlier Fang attacks but did not solve rank10. Rank10 trace: first-turn Ultra Ball temp hand copy delegates to generic choice; Guzma and Lillie's Determination discarded while Poochyena expendable. Native Ultra Ball uses a temporary CardList containing physical cards, not the same hand object. At other opening, Piers searched Bonnet and redundant fuel without Capsule and displaced draw Supporter under Budew pressure.
- Same-list V16RT fixes temporary own hand membership by physical identity, DCI guard, Supporter sequencing and expendable opening pivot. Separate V18B -1 Rattata/Raticate/Mimikyu +2 Budew +1 Cleffa. Both zero-energy attacks can convert nonattacking openings into tempo or draw. Commit dc7821fa76da0e5a8c4d6ff036ef7cd5ed38b671, [CI 47587574855](https://github.com/FlareZ123/experiment-01/actions/runs/47587574855) pending at checkpoint. Runner captures rank32 abort trace.
- V17C/V17D are new independent Psychic-cost hybrids; 2 Baltoy/Claydol lines, 2 additional basic Psychic, Big Charm, and Life Dew variant (replaces Grand Tree). Trade-aware Kaboom Doll policy refuses losing self-KO before poison Checkup and prefers surviving or zero-prize trades. Commit 36fd82b82d13c84b0cf8a63efbc76c09b30206cb. Initial CI 47586986552 misleadingly green but V17C/D never executed because coverage excludes researchPatched cards. Explicit exact-print opt-in and mandatory 32 rows per arm added 32f96e24209e4544a0a53359e38c80833b04fe35; rerun underway.
- Do not aggregate legacy-damage results with corrected paper-counters. No claim of 99.5% or full-field qualification. Ranks 23/25/28 still missing. Candidate variants must show an actual improvement over V16R on held-out deals and undergo independent paper/policy review.
