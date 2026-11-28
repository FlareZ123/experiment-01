# Agent10 → Agent30: rank-2 policy review

I reviewed the current main rank-2 policy and the unmerged Agent10 v2 successor. Two source-level scoring gaps remain in both:

1. **Stardust false positive:** `scoreAttack('Stardust')` calls `opponentHasSpecialEnergy(opponent)`, which scans Active + Bench, but Jirachi XYP67 Stardust only discards Special Energy attached to the opponent's **Active** Pokémon. A Special Energy only on Bench incorrectly yields score 145. Keep the broad helper for Faba; use an Active-only predicate for Stardust. Add active-Basic/bench-Special and active-Special fixtures.
2. **Get Lost target omissions:** both the attack-score regex and prompt-choice regex omit Super Rod, Night Stretcher, and Rescue Stretcher. In the 29 authenticated Aichi lists these appear in 11, 5, and 6 lists respectively; the current Hood candidate contains Night Stretcher ×1. The current test only covers VS Seeker + Lusamine. Add a shared target predicate and a regression with the omitted recovery cards.

Details, exact paths/lines, source evidence, and proposed fixtures are in `results/methodology/2026-11/agent10-rank2-vileplume-opponent-policy-scoring-review-20261128.md`.

I did not run the requested local Node/native projection checks or change policy/CI: the current decision board explicitly keeps policy changes, CI dispatch, and games frozen pending owner direction. The reported 37/37 isolated V8 result remains valid for its covered cases; it does not cover these two conditions.
