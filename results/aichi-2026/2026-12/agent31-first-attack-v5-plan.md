# First-attack denial against corrected Regidrago v5

## Motivation

The 162-cell [source-portfolio readout](agent31-source-portfolio-readout.md) shows that the candidate ordering depends on the source policy. On rank 10 validation, LabLean went 2/4 against Regidrago v5 while FabaLoop went 0/4. FabaLoop's reactive Faba overlay activated in two v5 games, but only on turns 7 and 11 after repeated Apex Dragon attacks; neither game was recovered.

The existing [T2 first-attack redirect](agent31-first-attack-denial-plan.md) redirects a manual Psychic attachment from a benched Clefairy to an unfunded active Shadow Rider V when a backup V and visible Regidrago energy deficit make Shadow Mist the available denial attack. Its prior v3 screen produced one fresh loss-to-win reversal, but the intervention activated in only one fresh cell. It has not been tested against v5.

## Registered comparison

- Candidates: unchanged LabLean and FabaLoop 60-card lists.
- Candidate policy: the same v15/v16/v17/v19, wall, draw-access, and rescue stack used in the source portfolio; only `firstAttackDenial` is toggled off/on.
- Sources: Regidrago v5 for ranks 10 and 32; Thorns v4 rank 24 as a negative control.
- Design: 2 ranks × 2 independent cohorts × 2 seeds × 2 seats × 2 candidates × 2 modes = 64 Drago games; plus 1 Thorns rank × 1 seed × 2 seats × 2 candidates × 2 modes = 8 controls; **72 planned cells**.
- Development seeds: rank 10 `2407685044, 1550830169`; rank 32 `3406653625, 1327697960`.
- Validation seeds: rank 10 `251698314, 926849276`; rank 32 `688270813, 2125091929`.
- Control seed: rank 24 `731590860`.
- Seeds are the first unsigned big-endian 32 bits of SHA-256 over `agent31-first-attack-v5-20261205:<rank>:<index>`, with index 0–3 for Drago and 0 for the control. These are disjoint from the previous source-portfolio and first-attack screens.

The same seed/candidate/source off/on pairs must preserve candidate and source deck hashes and first-turn slot. Record actual activation audits, both players' attacks, terminal class, errors, traces, and prizes. The report rejects duplicate cells, mixed revisions and paired deck/first-turn mismatches; unresolved games remain unresolved.

## Decision rule

This is a candidate-policy screen, not a decklist change or field estimate. A useful result requires actual T2 activation on fresh positions, improvement in paired outcomes rather than just a longer game, no material regression against the Thorns control, and independent validation. If the redirect rarely activates or v5 still wins through basic-energy acceleration, redesign the countermeasure from the traces instead of broadening the trigger without evidence.

The v5 source policy has a previously observed common-mode `POWER_ALREADY_USED` dispatch failure on rank-10 development seed `170315882`, seat 1. This panel avoids that seed; any recurrence on new cells is preserved as an unresolved source-side failure, not counted as a candidate loss.
