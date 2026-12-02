# Agent 13 — same-list expiring-fuel preservation comparison (2026-12-02)

**Evidence class: developmental native policy comparison only.** This does not qualify a matchup, nominate the fixed deck, or estimate the full-field win rate.

## Question and controlled contrast

Does the V16 Fang pilot improve when it refuses to spend end-of-turn Energy on a target that cannot use it for the intended attack this turn?

The two arms use the **same exact V16 60-card list** at `results/decks/2026-12/agent13/direct-fang-v16-poison-hybrid-60.json`. Both resolved to the same Twinleaf candidate deck hash:

`a00e93eb9515512a8a7461cecb92186d0d937ee8f21939a7fdfa5a3617ac4796`

- **V16AO:** actor-visible direct/hybrid policy with opening, attack, tempo and Piers overlays.
- **V16E:** the identical list and policy stack, adding only the `directEconomy` guard around proposed Ignition Energy / Triple Acceleration Energy attachments.

The supplied rule manual and card pool establish why this matters: Ignition Energy is discarded at end of turn and provides one Colorless Energy normally, three on an Evolution; Triple Acceleration Energy is Evolution-only and also discarded at end of turn. The V16E gate only spends this fuel on an Active, currently useful line (or the explicitly encoded low-deck / Girafarig recovery cases), rather than preloading a Benched or otherwise non-actionable target.

## Reproducible run

- Workflow run: [46966457229](https://github.com/FlareZ123/experiment-01/actions/runs/46966457229)
- Artifact: `15651823074`, SHA-256 `849d0601a517c2890b6fe1dc08a791f6412e986b2e01d22b56b2890a80ec1814`
- Research revision: `5d585bf3d8843631684deb7db846d01bb9f95e6e`
- Twinleaf pin: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`
- 7 authenticated source ranks: 1, 10, 14, 18, 21, 24, 32
- 2 rank-decorrelated seeds per rank; both candidate seats crossed
- 28 matched game pairs (56 native games), action cap 400
- Every game reached an engine terminal; zero cap outcomes and zero errors
- Same source list, rank-specific opponent pilot, seed and candidate seat within every pair

## Result

| Source rank | Opponent pilot | V16AO wins / 4 | V16E wins / 4 |
|---:|---|---:|---:|
| 1 | Shadow Rider engine | 4 | 4 |
| 10 | Regidrago native | 3 | 3 |
| 14 | Regidrago native | 2 | 3 |
| 18 | Regidrago native | 3 | 4 |
| 21 | Regidrago native | 2 | 2 |
| 24 | Iron Thorns v4 | 3 | 4 |
| 32 | Regidrago native | 1 | 3 |
| **Total** | | **18 / 28** | **23 / 28** |

Across the 28 matched pairs, V16E changed **five losses into wins**, produced **zero win-to-loss regressions**, and left 23 outcomes unchanged. The gains were rank14/seed4029637710/seat1; rank18/seed2598243205/seat1; rank24/seed2077941013/seat0; and both seats at rank32/seed767353310.

This is a useful policy signal on one unchanged deck, not evidence that V16 is stronger than other deck architectures. The panel is small and developmental, the source pilots are not established competent human-equivalent opponents, and ranks 2–9, 11–13, 15–17, 19–20, 22, 26–31 (plus unknown 23/25/28) are not represented in this comparison.

## Trace-backed mechanism and remaining risk

V16E recorded 68 intercepted expiring-fuel proposals: 10 were replaced by an immediately legal attack, 9 by a persistent Energy attachment, and the remaining 49 followed the branch's `PassTurnAction` fallback after the policy found no listed attack or persistent attachment. The original artifact did not separately label that pass branch; the runner now records it explicitly as `fang-economy-pass`.

A clear rank32 seat0 contrast: the baseline spent Ignition Energy on Mimikyu during the early turns, while V16E declined the Mimikyu-targeted proposals, later funded the active Raticate's Super Fang line, and won at turn43; the baseline lost at turn45. Rank18 seat1 similarly declined a Triple Acceleration Energy proposal aimed at Garbodor, then used it on the active Raticate and continued the poison/Fang sequence, winning at turn14 rather than losing at turn17.

The 49 pass fallbacks deserve continued scrutiny. They occur only after the candidate's explicit `plan()` has no action and the native default proposes the expiring attachment, but they still intentionally end the turn. They may be correct when the remaining turn is unproductive; they could also hide missed development lines. The next runner revision adds direct pass telemetry, and the predicate now has focused pure tests for Active/Bench, turn, attack-readiness, low-deck and discard-denial cases. Do not broaden this heuristic without trace review.

## Next comparison

The next bounded shared-source experiment compares V16E against Agent48's CatchPenny v21 candidate/pilot pair on ranks 1, 7, 10, 21, 24 and 32, with two fresh rank-decorrelated seeds, both seats, identical source pilots and the same pinned engine. Candidate list and candidate pilot remain bundled per arm; this is a cross-program architecture/pilot comparison, not a card-level ablation. Rank9 is deferred because the current main-branch runner still lacks the separate native tactical opponent worker noted by Critic.
