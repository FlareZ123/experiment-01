# Conservative T2 Shadow Mist redirect against Regidrago v6

## Why v2 exists

The v1 first-attack redirect had one development loss-to-win (seed `2407685044`, audit `dragonMissing:[2]`) but the expanded v1 screen exposed two false-positive activations: seed `3483562014` with `dragonMissing:[1,3]` changed wins to losses for LeanGlasses and FabaLoop, and seed `1794192155` with `dragonMissing:[1]` activated for all three lists without changing outcomes. In the first false-positive trace, the opponent already had a Double Dragon Energy attached to a benched Regidrago and needed only one additional unit; Shadow Mist did not stop the source's subsequent energy line and the candidate sacrificed early Full Moon Rondo pressure.

V2 therefore requires **every visible Regidrago to be at least two energy units short**, rather than merely not fully funded. This retains the one positive diagnostic condition `[2]` and suppresses the observed `[1,3]` and `[1]` false positives. This is a narrow, trace-derived guard, not a claim that two missing units always makes Shadow Mist optimal.

## Registered comparison

- Source: corrected Regidrago v6 policy, including the spent-Squawk guard.
- Candidates: unchanged LeanGlasses, LabLean and FabaLoop 60-card lists.
- Candidate policy: same v15/v16/v17/v19, wall, draw-access and rescue stack; only the conservative `firstAttackDenialV2` toggle changes. FabaLoop retains its existing resource-denial overlay.
- Diagnostic cohort: replay the three known seeds `2407685044`, `3483562014`, `1794192155` to confirm that the known positive condition remains eligible and the two false-positive conditions are suppressed.
- Development: four new seeds `282242997, 4034311025, 264544087, 3774436495`.
- Validation: four independent new seeds `108838225, 3497666227, 3702280190, 1936194366`.
- Total: 11 seed blocks × 2 seats × 3 candidates × 2 modes = **132 games**.

The new seeds are SHA-256-derived from `agent31-first-attack-v5-v2-20261205:10:<index>`, index 0–7, and are disjoint from the previous screens. The diagnostic seeds are intentionally reused only for regression analysis; they are not validation evidence.

Paired off/on games must preserve deck hashes and first-turn slots. Preserve first-attack and Faba audits, both players' attacks, terminal class, errors, traces and prizes. The report rejects duplicates, missing cells, mixed revisions and paired-state mismatches; unresolved cells are not wins.

## Decision rule

Promote v2 only if it preserves the diagnostic positive, suppresses the two known false positives, and shows a favorable paired outcome pattern in independent validation without regressions. Count trigger frequency separately from aggregate win rate. If v2 is too rare to activate in validation, keep it as an unproven conditional line; do not broaden it without a new counterexample and explicit hypothesis.
