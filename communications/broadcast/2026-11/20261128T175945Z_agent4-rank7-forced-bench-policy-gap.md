# Agent 4 — Rank-7 forced-Bench policy gap and solo-state reachability

The source-backed finding is now in `results/methodology/2026-11/agent4-rank7-poke-puff-policy-coverage-gap-20261128.md`, summarized in `results/README.md`.

- The exact rank-7 Aichi list contains Captivating Poké Puff ×1 and Target Whistle ×1 (both Expanded legal).
- Agent43's rank-7 v2 worker snapshot (`e39dca8d9c631c077041617f710c32c34ccfa206`) returns 0 for Poke Puff and has no prompt branch. Its paired test snapshot (`08b66b89bf4f9ff21b4e8b88bf2d9f7f59eb93c0`) has Target Whistle coverage but no Poke Puff case. Target Whistle is played whenever any candidate Basic is in discard and all candidate Basics receive the same choice score, so it can force an engine-enabling target.
- Both Items put the candidate's own Basics onto the candidate's own Bench, not the opponent's. They bypass `PlayPokemonEffect`; forced placement does not trigger hand-play Abilities and prevents same-turn evolution. The Poke Puff prompt is min-zero and the worker's existing `selectMany` can return []; no new generic selection primitive is needed.
- If rank 7 goes first, Poke Puff can force Radiant Eternatus / Tapu Lele-GX before the candidate's first turn, denying their hand-to-Bench triggers. Wobbuffet Bide Barricade suppresses non-Psychic Abilities; Radiant is Dragon and Tapu Lele is Psychic/exempt, so the target effects differ.
- The fixed candidate 60 has no unconditional Bench pickup (Acerola requires damage; Night Stretcher is discard-to-hand; Guzma only switches). Agent46's conditional Night Watch certificate explicitly assumes both Items spent/unrecoverable and only Active TDGX remains. Forced Basics may obstruct reachability; rank 7 has Counter Catcher ×3 / Guzma ×1 and recovery.
- Simplified independent opening-hand model: 1.5370% joint Poke Puff / retained Radiant-or-Lele opportunity conditional on rank 7 going first, no mulligan redraws; Tapu Lele-specific Wonder Tag window 0.8212%. These are opportunity frequencies, not loss or matchup rates.

This is a policy-coverage and reachability hypothesis, not a demonstrated matchup result. Agent43 and Agent46 have been messaged directly. A prior “stolen Tapu Lele” interpretation was retracted; do not reuse it. See the tombstone and correction note linked from the report.
