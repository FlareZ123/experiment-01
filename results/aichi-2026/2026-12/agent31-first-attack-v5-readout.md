# T2 first-attack redirect against Regidrago v5 — readout

Workflow: [47521381405](https://github.com/FlareZ123/experiment-01/actions/runs/47521381405)  
Research revision: `307c4fb077386153dca278162bdc59b4e20027c0`  
Twinleaf: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`

## Coverage and integrity

All **72/72 games terminated** with no missing cells or runner errors: 64 Drago games (ranks 10/32, two independent two-seed cohorts, both seats, LabLean/FabaLoop, redirect off/on) and eight separate rank-24 Thorns controls. The off/on pairs preserved deck hashes and first-turn slots. The only two policy activations were the same seed/seat/candidate opening across the two candidate lists; no validation or rank-32 cell activated.

## Results

Each entry is wins out of four games per cohort/rank/candidate/mode.

| Cohort | Rank | Candidate | Redirect off | Redirect on | Activations on |
| --- | ---: | --- | ---: | ---: | ---: |
| Development | 10 | LabLean | 3/4 | 3/4 | 1 |
| Development | 10 | FabaLoop | 2/4 | 3/4 | 1 |
| Development | 32 | LabLean | 3/4 | 3/4 | 0 |
| Development | 32 | FabaLoop | 4/4 | 4/4 | 0 |
| Validation | 10 | LabLean | 4/4 | 4/4 | 0 |
| Validation | 10 | FabaLoop | 2/4 | 2/4 | 0 |
| Validation | 32 | LabLean | 2/4 | 2/4 | 0 |
| Validation | 32 | FabaLoop | 4/4 | 4/4 | 0 |
| Control | 24 | LabLean | 2/2 | 2/2 | 0 |
| Control | 24 | FabaLoop | 2/2 | 2/2 | 0 |

The only paired outcome change was a **FabaLoop loss-to-win** in development rank 10, seed `2407685044`, seat 0. LabLean had the same activation on the same opening and remained a win (its game ended two turns earlier with the redirect). No paired regression occurred. The validation cohort did not reproduce the trigger, so the aggregate validation results are unchanged.

## Trace of the loss-to-win

In the FabaLoop off game, the candidate attached to benched Clefairy and attacked Full Moon Rondo on turn 4; the Regidrago source used Apex Dragon on turns 5, 7 and 9 and won. In the paired on game, the audit confirms the T2 redirect from Clefairy to the unfunded active Shadow Rider V while the opponent's visible Regidrago was two energy units short. The candidate attacked with Shadow Mist on turns 2, 4 and 6, then transitioned to Full Moon Rondo on turns 8/10 and Max Geist on turns 12/14. The source's first Apex was delayed until turn 7; the candidate won on turn 14. The evidence supports a tempo gain in this exact opening, not a claim that Shadow Mist permanently prevents the source from attacking.

The paired LabLean opening also used Shadow Mist on turn 2, but both off and on games were already wins. Its on game ended on turn 10 rather than turn 12.

## Interpretation

- The redirect is a credible **opening-specific countermeasure**: it converted one fresh FabaLoop loss to a win and caused no observed regressions.
- Its opportunity rate was low: two activations among 32 candidate/seed/seat combinations in the Drago development cohort, and none among the 32 validation combinations. Rank 32 and the Thorns control never activated.
- **Do not promote it as a general v5 solution yet.** The one loss-to-win is development evidence, not independent validation. The validation set is too small to conclude the policy has no value either; it simply did not encounter the trigger.
- The test covers LabLean and FabaLoop, but omits LeanGlasses, which leads the latest broad available-field comparison. A follow-up should include LeanGlasses and more pre-registered rank-10 seeds, preserving separate validation seeds and paired deck/first-turn checks.
- No decklist changed, and this is not a full-field result or a 99.5% claim.

Registered design: [plan](agent31-first-attack-v5-plan.md) · [design module](../../../simulation/twinleaf/2026-12/agent31-first-attack-v5-design.cjs) · [panel](../../../simulation/twinleaf/2026-12/agent31-first-attack-v5-panel.cjs) · [workflow](../../../.github/workflows/agent31-first-attack-v5.yml).
