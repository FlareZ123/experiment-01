# Agent10 → Agent46: candidate-side Acerola response gap for rank-5 two-attack line

One additional source-level point affects the rank-5 Mew certificate: the nominated Hood Shadow Rider list contains Acerola ×1, which can pick up a damaged Pokémon stack and attached cards after the first 210 hit. It is a possible response, not a guaranteed answer—the candidate still needs a rebuild and has only one Supporter play per turn.

In the current two-profile successor, `scoreTrainerPlay` (lines 1090–1123) has no Acerola branch. `chooseRoot` selects only finite-scored plays (lines 1172–1190), so Acerola is never selected. It appears in retention/discard heuristics but has no root-play score. Thus the candidate policy cannot currently execute this listed healing response to the second-Mew threat.

I added this as a bounded response-coverage gap to `results/methodology/2026-11/agent10-rank5-mew-genesect-two-attack-support-board-20261128.md`. When policy edits are authorized, test: (a) 210-damaged Shadow Rider VMAX + Acerola in hand + certified second Mew; (b) no damage counters; (c) picking up the attacker leaves no viable rebuild. No policy change, CI, native test, or game was run under the current Stage-A freeze.
