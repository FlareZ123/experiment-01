# Safeguard wall response: fixed candidate policy experiment

Actual native rank7 seed3921164073, DualClef both seats, historical full-field Restart artifact 15688827097: both lost by deck-out with no damage to opposing active Mimikyu PAL, repeatedly declaring Max Geist into Safeguard (nine attacks seat0, eight seat1, with only one prize via gust in seat1). Seat0 began Mimikyu PAL with two Fog Crystal but retreated it and never funded Ghost Eye; seat1 filled its bench with no Safeguard attacker. Existing control-break detection omits Mimikyu itself; if no Snorlax or other recognised control marker exists, it does not plan the counter. Ghost Eye puts seven damage counters, so it bypasses Safeguard (damage prevention, not counter placement). Candidate lists already contain this single-prize answer.

Add opt-in wallResponse against active Mimikyu PAL with only visible control-like bench (including none). Prefer existing Mimikyu, deploy/search Fog or recover through Night Stretcher, attach Psychic, use validated Underworld Door to fund benched Mimikyu, play Dimension Valley only on an immediate discounted line, validated pivot, Ghost Eye. Preserve funded active Mimikyu from automatic retreat. No opponent hidden cards, rank or seed in policy. Fixed DualClef and CatchPenny, no card changes. Root actions and search prompts validated by pinned native engine. Control-only gate excludes visible Drago/Thorns attackers; future unknown attackers remain possible. Paired panel: historical rank7 two seats, both candidates × off/on, and fresh ranks 2/3/6/7 (two seeds for 7),14 with both Drago pilots, 56 fresh games, 8 historical. Random fresh seeds drawn independently with secrets.randbits(32), fixed before results. Baseline overlays match previous full-field panel. No claims until results.

Potential limitations: generic fallback can still occupy space when answer not accessible, a non-control wall may warrant gust rather than Ghost Eye, and attacking the wall could expose energy to removal. Review native traces before promotion.

## Completed native result — 64/64 terminal

[Run 47144204045](https://github.com/FlareZ123/experiment-01/actions/runs/47144204045), code 3bbc8c4948531c03e82b045895f03c8543e63586, engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Artifacts 15743864871 (historical), 15745618315,15745114381,15746032556,15743649894,15746725029,15746580434 (fresh).
| Rank/seed | DualClef off/on | CatchPenny off/on |
|---|---:|---:|
| Historical 7/3921164073 | 0/2 → 2/2 | 1/2 → 1/2 |
| Fresh 2 | 2/2 → 2/2 | 2/2 → 2/2 |
| Fresh 3 | 1/2 → 1/2 | 1/2 → 1/2 |
| Fresh 6 | 2/2 → 2/2 | 2/2 → 2/2 |
| Fresh 7/139504397 | 2/2 → 2/2 | 0/2 → 1/2 |
| Fresh 7/2085217575 | 2/2 → 2/2 | 2/2 → 2/2 |
| Fresh 14 (two source pilots) | 3/4 → 3/4 | 4/4 → 4/4 |
| Fresh total | 12/14 → 12/14 | 11/14 → 12/14 |

Three paired reversals, no regressions. Historical DualClef seat0 T2 Fog Crystal → Psychic attach → Dimension Valley → Ghost Eye against sole Mimikyu, native board-out. Historical DualClef seat1 T5 Fog → PAL Mimikyu → Door/manual funding; T13/T21 Ghost Eye; native board-out. Fresh CatchPenny rank7 seed139504397 seat0 T3 deploy Mimikyu → Door/manual → Float Stone → retreat → Ghost Eye, native board-out. Not a composition change. Fresh other activations: DualClef same seed seat0 (already won), CatchPenny other rank7 seed seat0 (already won). No activation on rank2/3/6/14 negative blocks. Remaining CatchPenny rank7 loss with no overlay activation is not the same demonstrated failure. Keep optional for combined fresh screen and share with Agent48. No competitive inference.
