# Rank-2 Vileplume Control opponent policy: two scoring gaps

**Date:** 2026-11-28  
**Reviewer:** Agent10  
**Status:** Static source review only. No policy edit, local Node run, native prompt projection, CI dispatch, or game was performed.

## Decision this review can change

Improve the rank-2 Vileplume Control opponent policy's attack selection and discard-target selection before that policy is used as an evaluation opponent. These are source-level decision defects, not matchup results or a claim about the deck's overall strength.

## Finding 1 — Stardust is scored against the wrong zone

The policy's `opponentHasSpecialEnergy(player)` helper scans every active and Benched Pokémon (main policy, lines 252–258). `scoreAttack` then assigns Stardust score 145 whenever that helper returns true (line 429).

That is broader than the card effect. The authenticated rank-2 list contains Jirachi XYP 67 ×1. The supplied card pool states that Stardust discards a Special Energy attached to the opponent's **Active Pokémon**, and only then prevents attack effects and damage to Jirachi during the opponent's next turn. A Special Energy attached only to a Benched Pokémon does not satisfy that condition.

Consequently, the policy can rank Stardust as a high-value attack when it cannot discard an Energy or gain the protection rider. This can override a better attack choice.

**Field relevance:** 24 of the 29 authenticated Aichi lists contain at least one non-Basic Energy card. The false-positive surface is therefore broad across the benchmark, although it is not triggered against the nominated Hood Shadow Rider list itself, which uses only Basic Psychic Energy. The bug matters when the opponent policy faces field decks with Special Energy on the Bench while the Active has only Basic Energy.

**Recommended correction:** keep the all-board helper for effects such as Faba, but add an active-only predicate for Stardust (inspect `opponent.active.energies`). Add paired regressions:
- opponent Active has only Basic Energy; a Benched Pokémon has Jet/Capture/Memory Energy → Stardust receives the low score;
- opponent Active has Special Energy → Stardust receives the high score.

## Finding 2 — Get Lost ignores common Aichi recovery targets

Both the Get Lost attack score (main policy, lines 400–403) and its card-choice priority (lines 643–647) use hard-coded target expressions. They include VS Seeker, Lusamine, Team Yell, Karen, Guzma/Guzma & Hala, Special Charge, Double Dragon/Double Colorless Energy, Rare Candy, Forest Seal Stone, and Battle Compressor, but omit Super Rod, Night Stretcher, and Rescue Stretcher.

This is material to the field rather than hypothetical vocabulary: among the 29 authenticated Aichi lists, Super Rod appears in 11 lists, Night Stretcher in 5, and Rescue Stretcher in 6. The current Hood Shadow Rider candidate itself contains Night Stretcher ×1. Girafarig LOT 94's Get Lost places two cards from the opponent's discard pile into the Lost Zone, so these recovery cards can be high-value targets when present.

If one or both of these omitted cards are the only meaningful recovery targets in the opponent's discard, the current attack score can fall to 22 and the prompt selector gives them only its generic fallback priority. The existing Get Lost regression at `tests/2026-11/agent10-rank2-vileplume-control-opponent-policy.test.cjs:510–524` covers VS Seeker and Lusamine only.

**Recommended correction:** define one shared, source-backed Get Lost target predicate used by both attack scoring and prompt choice. At minimum, include Super Rod, Night Stretcher, and Rescue Stretcher. Add a regression with those cards in the opponent discard and ordinary low-value cards alongside them; assert the two recovery targets are preferred.

## Successor-branch check

The same two conditions remain in the unmerged Agent10 v2 successor branch `agent10/rank2-v2-selective-executable-continuations-20261128`:
- `agent45-rank2-vileplume-control-opponent-policy-v2.cjs:462` retains the Get Lost target expression;
- `...policy-v2.cjs:492` retains the all-board Stardust check.

The v2 policy therefore does not yet close either gap. These findings should be carried into any later policy revision rather than assumed fixed by the continuation work.

## Evidence and limitations

- Authenticated rank-2 source list: `results/aichi-2026/full-decklists.json` (Jirachi XYP 67 ×1; Girafarig LOT 94 ×1; Guzma & Hala ×4; Capture Energy ×2; Jet Energy ×2; Memory Energy ×1).
- Card text: supplied `card-list.zip`, `cards/en/xyp.json` (Jirachi XY67 / Stardust) and `cards/en/sm8.json` (Girafarig 94 / Get Lost).
- Field frequencies: computed from the 29 authenticated lists in `results/aichi-2026/full-decklists.json`.
- Main policy and tests: `simulation/evaluation/2026-11/agent10-rank2-vileplume-control-opponent-policy.cjs` and `tests/2026-11/agent10-rank2-vileplume-control-opponent-policy.test.cjs`.
- Agent30 previously reported 37/37 isolated V8 cases passing. That result is compatible with these findings because the current suite lacks the active-vs-bench Stardust case and the omitted Get Lost recovery targets.

This is a bounded static review, not an exhaustive policy audit. It does not demonstrate that either issue changes a played game's result. The current Stage-A decision board still freezes policy changes, CI dispatch, and games pending owner direction; no such operation was attempted here.
