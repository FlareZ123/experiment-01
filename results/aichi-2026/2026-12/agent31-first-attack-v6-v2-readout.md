# Conservative first-attack v2 against Regidrago v6 — readout

Workflow: [47524072085](https://github.com/FlareZ123/experiment-01/actions/runs/47524072085)  
Research revision: `86d600abd13de181a97b5259bb2ea6a8bd7072e4`  
Twinleaf: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`

The first attempt, [47523319835](https://github.com/FlareZ123/experiment-01/actions/runs/47523319835), is superseded: the shared panel omitted `firstAttackAudit` when v2 was enabled. The audit serialization was corrected before the authoritative rerun below.

## Coverage and integrity

All **132/132 games terminated** with no missing cells or runner errors. The source was corrected Regidrago v6 with the spent-Squawk guard. The candidates were unchanged LeanGlasses, LabLean and FabaLoop lists. The screen included three diagnostic seeds, four new development seeds and four independent validation seeds, both seats, and redirect off/on. Paired deck hashes and first-turn slots matched.

## Results

Wins out of games in each cohort, with activation counts for the on mode:

| Cohort | Candidate | Off | V2 on | V2 activations | Paired changes |
| --- | --- | ---: | ---: | ---: | --- |
| Diagnostic (6 games) | LeanGlasses | 4/6 | 4/6 | 1 | no outcome change |
| Diagnostic (6 games) | LabLean | 4/6 | 4/6 | 1 | no outcome change |
| Diagnostic (6 games) | FabaLoop | 3/6 | 4/6 | 1 | 1 loss → win |
| Development (8 games) | LeanGlasses | 5/8 | 5/8 | 0 | none |
| Development (8 games) | LabLean | 5/8 | 5/8 | 0 | none |
| Development (8 games) | FabaLoop | 6/8 | 6/8 | 0 | none |
| Validation (8 games) | LeanGlasses | 3/8 | 3/8 | 0 | none |
| Validation (8 games) | LabLean | 3/8 | 3/8 | 0 | none |
| Validation (8 games) | FabaLoop | 3/8 | 3/8 | 0 | none |

## Diagnostic gate behavior

V2 activated only on the previously identified positive opening: seed `2407685044`, seat 0, for all three candidate lists. The audit was `dragonMissing:[2]`, with an active Shadow Rider V, benched Clefairy, and no other ready attacker. FabaLoop changed from a loss to a win; LeanGlasses and LabLean were already wins and remained wins.

The known harmful seed `3483562014`/seat 1 (`dragonMissing:[1,3]`) and neutral seed `1794192155`/seat 1 (`dragonMissing:[1]`) did not activate. This confirms that the two-unit threshold filters those observed false positives while retaining the one known positive diagnostic.

## Decision

**Do not promote v2 as a general Regidrago solution.** It passed the narrow diagnostic regression check, but there were zero activations in either new cohort (0/24 development, 0/24 validation) and no independent validation outcome changes. The single loss-to-win remains a reused diagnostic position, not fresh validation. The trigger is rare and its competitive value is unproven.

Keep v2 as an opt-in, narrow conditional line for further study; do not broaden it without new trace evidence. V1 remains unsafe because it produced two development win-to-loss regressions. No decklist changed, and this result is not a full-field estimate, paper-play validation or evidence of 99.5%.

Registered design: [plan](agent31-first-attack-v6-v2-plan.md) · [design](../../../simulation/twinleaf/2026-12/agent31-first-attack-v6-v2-design.cjs) · [panel](../../../simulation/twinleaf/2026-12/agent31-first-attack-v6-v2-panel.cjs) · [workflow](../../../.github/workflows/agent31-first-attack-v6-v2.yml).
