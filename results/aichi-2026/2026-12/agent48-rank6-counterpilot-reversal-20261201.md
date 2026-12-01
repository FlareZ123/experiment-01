# Rank-6 counterpilot reversal — 2026-12-01

## Actual native replay

Research SHA 7003d6b882d1f61ee25f0453d96f344a1c37b2b7, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05, rank 6 original source list, seed 20261130, candidate seat 0, first seat 1, candidate v5, opponent v3. [Run 46639192461](https://github.com/FlareZ123/experiment-01/actions/runs/46639192461), artifact 15484900640 (summary and full traces). Three games finished.

| Arm | Candidate result | Turns | Actions |
|---|---|---:|---:|
| Hybrid | Loss | 55 | 381 |
| Direct | Loss | 17 | 137 |
| Wall2 | Loss | 25 | 216 |

The previous v5/v2 replay (46518804821, artifact 15426318895, same rank/seed/seat) had hybrid and wall2 wins. Hybrid won that game on turn 18 by taking out the opponent's only Thorns with four Ghost Eye attacks; the opponent never attacked. Inspection found a bench-access policy failure, not a robust Safeguard lock.

The v3 opponent repair uses own hand, public board and native legal prompts to prioritize backup Thorns via Capture Energy, Tag Call/Guzma & Hala/Cynthia & Caitlin, ball searches and Camping Gear when appropriate; it also prioritizes counter-stadiums and removal of Energy from a threatening wall. The v3 hybrid trace shows Tag Call on turn 7 searching Cynthia & Caitlin and Guzma & Hala, Cynthia & Caitlin and Capture Energy on turn 7, Capture Energy actually selecting Iron Thorns ex, backup funded, Guzma on turn 25 targeting Girafarig, and promotion of a funded Thorns. Wall2 similarly obtains a backup on turn 7 and gusts Clefairy on turn 11, then other non-wall targets. This falsifies the earlier apparent wall advantage on this block.

## Candidate-design implications

The relevant failure is exposing non-Safeguard bench targets to funded Thorns, in combination with Energy denial and a deck-count clock. Candidate should preserve a genuinely closed wall board when possible, remove avoidable gust targets, recover discarded Psychic, and avoid spending its attack opportunity on irrelevant draw/bench development. Need compare a pickup/recycle variant against this opponent, preserving the original hybrid arm. Rank 10 needs the separate strong Regidrago policy; v5/v2 rank10 runs (46518820313) were all wins against weak opposition and not decision-grade. Rank2 v5/v2 run 46518813284: hybrid and several wall/engine arms won, endurance lost. These are isolated developmental blocks, not independent samples or competitive inference.

No candidate is nominated. No inference to the 99.5% target, no change to source field. Native resolver aliases Japanese promo Player's Ceremony and Prism glyphs only; candidate resolved without modifications.
