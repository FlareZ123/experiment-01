# Corrected Regidrago v6 source-portfolio supplement

## Motivation

The original 162-cell portfolio used Regidrago v5 and returned three unresolved rank-10 development cells on seed `170315882`, candidate seat 1. The abort trace shows the source hook attempting `Squawk and Seize` twice in one turn; the second action raises `POWER_ALREADY_USED`. Agent21's v6 hook adds a spent-Squawk guard and passed two separate failure-seed replays.

This supplement reruns the original Drago seed matrix with v6, without repeating the already-completed v2/v3/control cells. It is a targeted source-policy repair, not an independent new-seed strength estimate.

## Registered cells

- Source: Regidrago v6 with spent-Squawk guard.
- Candidate lists: unchanged LabLean, FabaLoop and Fang V16e.
- Candidate policies: exactly the original source-portfolio stack; Fang V16e retains its independent policy (no Shadow Rider-specific v15/v16 overlays).
- Ranks: 10 and 32.
- Cohorts: original development and validation seeds.
- Development: rank 10 `2841727691, 170315882`; rank 32 `3936722001, 816820337`.
- Validation: rank 10 `1264487390, 3482915067`; rank 32 `702103655, 2506681493`.
- Both seats, all three candidates: **48 games**.

The key acceptance check is that all 48 cells terminate, including the exact previously failing rank-10 seed/seat. Compare v6 outcomes and action traces with completed v5 cells on the same seeds. If completed cells remain identical and the three unresolved cells complete, use v6 as the corrected replacement for v5 in the source-selection calculation. If v6 changes other cells, preserve the difference and recompute selection rather than assuming equivalence.

Paired candidate lists are fixed. Preserve deck hashes, first-turn slot, source audit, attacks, terminal class, errors, traces and prizes. The report rejects duplicates, missing cells, mixed revisions and missing deck hashes on terminal games.
