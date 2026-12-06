# Agent37 direct first-engine access and setup attack experiments

## Direct engine factorial
Exact lists: [Hilda](agent37-hilda-v1.json), [Master Ball](agent37-master-ball-v1.json), [Hilda + Master Ball](agent37-hilda-master-v1.json). LabLean removes Trevenant & Dusknoir-GX for Hilda, Prime Catcher for Master Ball, or both. Hilda is a deterministic Evolution + Energy Supporter, not an Item; can be used through Item lock but competes with the draw Supporter. Master Ball gives any Pokémon without discard but sacrifices Prime Catcher gust/pivot. Keep the two axes distinct.

[Original 112-cell readout](agent37-direct-engine-readout.json), [run 47668291767](https://github.com/FlareZ123/experiment-01/actions/runs/47668291767), pinned research 5feecf68f46a8f2aadec352d38bbdc661245573d, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Native tests passed after resolving the post-evolution WaitPrompt in the test fixture. Both seats exercised Hilda under Item lock, immediate evolution + Underworld Door, and Master Ball without discard. The first run failed at the Hilda native test's pending wait; it was not a card-rule failure.

| Fresh arm | W | L | U | Search games | Paid Door games | Paired gain/loss vs LabLean |
|---|---:|---:|---:|---:|---:|---:|
| LabLean | 18 | 6 | 0 | 0 | 0 | — |
| Hilda | 19 | 4 | 1 | 7 | 5 | 2/0 |
| Master Ball | 18 | 5 | 1 | 5 | 3 | 1/1 |
| Both | 19 | 4 | 1 | 10 | 8 | 2/0 |

Diagnostics separate: LabLean 2/4, Hilda 2/4, Master Ball and both 1/4. The stronger direct engine interventions on rank30 seed 4254053653 seat1 were real: Hilda fetched VMAX + energy, evolved and funded Door, then won a baseline loss. Rank10 seed1983445643 seat1 Master Ball opened a new core and won. Hilda's other reversal at rank10 seed1178168215 seat0 had no direct-engine audit; do not assign it to the policy.

[Targeted guard repair](agent37-direct-engine-repair.json), [run 47669220071](https://github.com/FlareZ123/experiment-01/actions/runs/47669220071). Three original unresolved cells showed a repeat Door attempt after legal attachments. Guard checks per-card UNDERWORLD_DOOR_MARKER and deck count >=2. Both baseline controls reproduced. The three repaired variants finish: Master Ball rank30 W; Hilda rank32 L; both rank32 W. If appending these outcomes for **exploratory completion only** the totals are 19/24 Hilda, 19/24 Master, 20/24 both against 18/24 LabLean. Do not mix revisions and call these an exact full factorial replication. Hilda's regression and diagnostic deterioration with Master Ball preclude an unconditional promotion. Hilda-only broader screen uses the guarded version to assess generalization.

## Opening attack setup

[Registered plan](agent37-opening-attack-plan.md), [fixed Smoochum](agent37-smoochum-v1.json), [fixed Sigilyph](agent37-sigilyph-v1.json), [60-game readout](agent37-opening-attack-readout.json), [run 47668984021](https://github.com/FlareZ123/experiment-01/actions/runs/47668984021). Both native interaction tests passed in both physical seats, including Smoochum's paper single-target Energy attachment restriction (native name Happy Kiss and split allowance differ from paper Delightful Kiss). Policy explicitly restricts the selected transfers to one target. Sigilyph Warning fills four deliberate basic slots in the test. No global engine patch; only the evaluated candidate actor is constrained. All 60 games terminated.

Fresh 16 cells per arm: LabLean 8, Smoochum 9, Sigilyph 9; each one paired gain and no loss. Diagnostic 4 cells per arm: all 1/4. However neither proposed attack nor the actor overlay executed in any sampled game. No mechanism evidence and no promotion. The favorable card-swap outcomes could reflect changing opening Basics or subsequent draws. Do not keep testing more single-copy opening attacks without a measurable route to use them; direct Hilda/VMAX search has stronger activation evidence.

## Practical next actions

1. Use the same-rank common field matrix rather than comparing independent aggregates; retain LeanGlasses base as current broad developmental control.
2. Examine Hilda broad-field paired reversals and direct engine paid actions. If gain persists, compare Hilda-for-T&D with Hilda-for-existing marginal Trainer on a genuinely new seed panel; avoid displacing gust without measured need. A LeanGlasses Hilda transfer must be separately tested because the parent composition differs.
3. Fang repairs six common-field LeanGlasses losses but gives away twelve wins. Its Regidrago trade line is valuable as an architecture-specific investigation, not justification for a field-dependent deck selector. One fixed 60 remains the goal.

No competitive qualification or 99.5% attainment. Rank23/25/28 still unavailable; source policies remain developmental.
