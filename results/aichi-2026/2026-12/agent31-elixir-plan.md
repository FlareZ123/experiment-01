# Agent31 — direct Psychic acceleration: Max Elixir × Energy Switch

**Question.** The stronger 174-game panel leaves both ranks 10 and 32 common failures. Rank 10 seat 0 used FSS on Latias, had no Door fuel, then stranded a zero-Energy VMAX; rank 32 seat 0 lost after early Rondo, seat 1 failed to pay an attack before Timeless. Previous evolution-Item and Energy-search screens did not produce a reliable improvement. Test physical Energy acceleration before the first VMAX turn rather than another mere access card. The exact current LeanGlasses is unchanged.

## Registered 2×2 fixed-list arms

| Arm | Changes vs LeanGlasses |
|---|---|
| LeanGlasses | None |
| LeanElixir | -1 Mysterious Treasure, -1 Silent Lab, +2 Max Elixir BKP 102 |
| LeanSwitchBoss | -1 Boss's Orders, +1 Energy Switch SVI 173 |
| LeanElixirSwitch | both packages |

All are 60 English cards; 12 Psychic and 4/4 V/VMAX stay fixed. Max Elixir card archive marks Expanded Legal and says look at top six and attach a basic Energy to a Benched Basic. Energy Switch moves already-attached basic Energy. Elixir does not require the manual attachment or a Supporter. Elixir cannot fund the Active directly or an evolved VMAX. Switch can rescue a stranded Active only where its native movement and donor-conservation policy permits. Cutting Silent Lab removes Stadium/Ability denial and a stadium counter; cutting Treasure loses discard/search access; cutting Boss reduces deterministic gust. These are costs, not free slots. The two-factor design tests the complementarity of actual acceleration plus relocation, not isolated single-slot improvements. Preserve LabLean and other candidates.

## Mechanism and exact conditional illustration

For a uniform deck with N cards, K remaining basic Psychic, probability an Elixir window contains at least one is 1 − C(N−K,6)/C(N,6). For N=46:

| K remaining | ≥1 hit |
|---:|---:|
| 6 | 59.02% |
| 8 | 70.53% |
| 10 | 79.21% |
| 12 | 85.64% |

These are mathematical conditional hit probabilities, not realized attack rate, not deck opening probabilities and not games. Root decisions use only own public/hand state and deck size; never peek at hidden ordering or Prize identities. Native authorized AttachEnergyPrompt/ChooseCardsPrompt uses at most six revealed identities, native validation, and distinct physical cards. Proposed actions are audited separately from actual attachments; native prompt type/registry compatibility not yet confirmed.

## Native experiment

96 intended attempts: 2 diagnostic rank/seed blocks (10:1899048937 and 32:1642549835), 10 fresh blocks across ranks 1/3/6/10/14/21/32, both physical seats, four arms, same candidate/opponent overlays and aligned physical candidate slots to LeanGlasses. Diagnostic alignment differs from original full field's LabLean alignment; do not claim identical deals. Native source policies: rank1 wall; Drago v3; Thorns v4; stall rank3. Preserve actual firstTurnSlot, terminal/abort, deck hash, actual energy settlement, attack/prize traces. Full trace for diagnostic blocks. Fresh seeds registered in workflow. Pinned Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.

Directly executed 14 pure helper assertions in V8 before publication; corresponding Node tests included. Native compile/prompt/game results pending. Direct local Git unavailable (DNS); connector CAS push; no upstream edits. Distinguish deck architecture, policy implementation, and source competence. No 99.5% or qualified matchup claim.

**Printing correction (2026-12-04).** Original run 47358735010 failed to resolve the two Switch arms because FST 237 was an incorrect printing. SVI 173 is Expanded-legal in the card archive, matches the earlier native Switch arm, and preserves card identity. Retry only missing arms on the original blocks; no fresh duplication of completed controls.
