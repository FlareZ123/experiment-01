# First-attack v1 expansion against Regidrago v5 — readout

Workflow: [47522052199](https://github.com/FlareZ123/experiment-01/actions/runs/47522052199)  
Research revision: `9d5eef9e4303185555908c6934fce95e5c427140`  
Twinleaf: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`

## Coverage

All **96/96 games terminated** with no missing cells or runner errors. The panel used rank-10 Regidrago v5, three unchanged 60-card lists (LeanGlasses, LabLean, FabaLoop), four development and four independent validation seeds, both seats, and redirect off/on. Paired games preserved deck hashes and first-turn slots.

## Outcomes

| Cohort | Candidate | Redirect off | Redirect on | Activations on | Paired changes |
| --- | --- | ---: | ---: | ---: | --- |
| Development | LeanGlasses | 5/8 | 4/8 | 1 | 1 win → loss |
| Development | LabLean | 5/8 | 5/8 | 0 | none |
| Development | FabaLoop | 5/8 | 4/8 | 1 | 1 win → loss |
| Validation | LeanGlasses | 5/8 | 5/8 | 1 | none |
| Validation | LabLean | 5/8 | 5/8 | 1 | none |
| Validation | FabaLoop | 5/8 | 5/8 | 1 | none |

Both development regressions occurred on seed `3483562014`, seat 1. The redirect activated for LeanGlasses and FabaLoop and changed each paired win into a loss. LabLean did not activate on that opening. The validation activation occurred on seed `1794192155`, seat 1, for all three candidates; it changed no win/loss outcomes.

## Why v1 is unsafe

The harmful development audit reported `dragonMissing:[1,3]`. The source had already attached a Double Dragon Energy to a benched Regidrago V on its first turn; it needed only one more unit to fund that attacker. The candidate redirected its T2 Psychic attachment from benched Clefairy to active Shadow Rider V and spent turns 2/4/6 using Shadow Mist, but this did not prevent the source's energy line. The source evolved the funded Regidrago, used Legacy Star, and continued attacking; the candidate lost after giving up early Full Moon Rondo pressure.

The neutral validation audit reported `dragonMissing:[1]`: again, only one visible energy unit was missing. The earlier positive development reversal in the initial 72-game screen had `dragonMissing:[2]`. Thus the evidence distinguishes a useful-looking two-unit deficit from observed one-unit false positives. The old v1 gate only required every visible Drago to be nonzero short; it did not require the missing amount to be large enough for Shadow Mist to plausibly interrupt the energy route.

## Decision and next test

**Do not use first-attack v1 by default.** Across this expansion it produced two paired win-to-loss regressions, no validation improvement, and one validation activation per candidate with no outcome change. Combined with the earlier one loss-to-win diagnostic, the intervention is opening-dependent and the v1 trigger is too permissive.

A stricter v2 has been registered: require every visible Regidrago to be at least two energy units short. It preserves the earlier positive diagnostic `[2]` and suppresses the observed harmful `[1,3]` and neutral `[1]` triggers. The v2 screen uses corrected Regidrago v6 with the spent-Squawk guard, includes the three diagnostic seeds plus four new development and four new validation seeds, and adds LeanGlasses. See [v2 plan](agent31-first-attack-v6-v2-plan.md) and [workflow 47523319835](https://github.com/FlareZ123/experiment-01/actions/runs/47523319835). The diagnostic seeds are not validation evidence.

This is a policy experiment, not a decklist change, full-field estimate, paper-play validation or 99.5% claim.
