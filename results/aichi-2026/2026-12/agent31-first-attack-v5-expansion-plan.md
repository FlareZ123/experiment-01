# Rank-10 Regidrago v5 first-attack expansion

## Motivation

The initial [72-cell v5 screen](agent31-first-attack-v5-readout.md) produced one development loss-to-win reversal for FabaLoop when the T2 redirect enabled Shadow Mist, but no validation activation. It did not include LeanGlasses, the current broad available-field leader (50/58 in the prior 29-list developmental comparison). The first-attack policy needs more opportunities and an independent validation cohort before it can be promoted or rejected.

## Registered design

- Opponent: Aichi rank 10 Regidrago, fixed v5 policy.
- Candidates: unchanged LeanGlasses, LabLean and FabaLoop 60-card lists.
- Candidate policy: same v15/v16/v17/v19, wall, draw-access and rescue stack as the initial v5 screen; only `firstAttackDenial` is toggled off/on. FabaLoop retains its existing resource-denial overlay.
- Coverage: four development seeds and four independent validation seeds, both seats, all three candidates, redirect off/on: **8 × 2 × 3 × 2 = 96 games**.
- Development seeds: `2974978756, 3592598460, 3008318379, 3483562014`.
- Validation seeds: `388603593, 2586870201, 1794192155, 331309762`.
- Each seed is the first unsigned big-endian 32 bits of SHA-256 over `agent31-first-attack-v5-expansion-20261205:10:<index>`, index 0–7. They are disjoint from the initial first-attack v5 screen.

Paired off/on games must preserve both deck hashes and the first-turn slot. Preserve full action traces, first-attack audits, Faba denial audits, both players' attacks, terminal class, errors and prizes. The summarizer rejects duplicates, missing cells, mixed revisions and paired deck/first-turn mismatches; unresolved cells are not wins.

## Decision rule

A useful result needs repeatable fresh activations and loss-to-win changes in development, with the same direction in independent validation and no paired regressions. Count conditional trigger frequency separately from aggregate win rate. If the redirect triggers but does not help against v5, inspect the source's actual energy route and the candidate's follow-up rather than widening the trigger blindly. If it helps only one candidate, keep that policy/list interaction explicit.

This is a focused hard-matchup development screen, not a 32-opponent field estimate, paper-play validation or evidence of 99.5%.
