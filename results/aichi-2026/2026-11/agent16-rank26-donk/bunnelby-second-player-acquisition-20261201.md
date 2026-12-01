# Rank26 second-player Bunnelby double Crisis Punch acquisition screen

This **developmental conditional model** reuses v5 physical-conservation/hidden-draw source state, replacing the attacking singleton Meloetta with the original Bunnelby PRC121. Source goes second. Candidate selects its initial Active from the valid setup seven, takes its net mulligan bonus and first-turn draw, benches every Basic available, then passes. Only exactly two Basic bodies are admitted; all other boards are out of scope. The second player must fund Bunnelby with Dance of the Ancients Lightning + DCE, place TM, move it Active (with opponent forced Rope switch modeled), give away five Prizes, and use two 280 Colorless Crisis Punch attacks with Ω Barrage. Conservatively reserve Cologne if either defender is Wobbuffet or Diancie; Safeguard does not protect from a non-ex/V Bunnelby. No search/disruption/energy played by the candidate, no opponent next turn, no source-Iono fallback. The count is not actual full-game performance and must not be joined to the first-player model as if both are an independently sampled qualified matchup.

Fresh seed 0x16B00202, 30,000 paired opening deals per candidate:

| Candidate | Exactly-two-body conditional states | Constructed double wins | Conversion within selected states | Incomplete after donations |
|---|---:|---:|---:|---:|
| wall2 | 11368 | 337 | 2.964% | 615 |
| diancie | 10904 | 322 | 2.953% | 572 |

Bunnelby's Ancient Trait and exact source 60 are preserved in the model. The same legal paper assumption is under native regression in tests/2026-12/agent16-rank26-bunnelby-double-crisis.native.test.cjs; no native success claimed until CI. The model samples just one policy, not an optimal policy, and cannot price three-body setup, VMAX gate, or the possibility of two three-Prize KOs with more bodies. The initial candidate Active choice is a neutral ordering convention, not a minimax setup policy. Source per-trial seeds paired but changed mulligan paths can change downstream RNG.

Run: require('./opening-screen-v6-bunnelby.cjs').doubleCrisisScreen({seed:0x16B00202,trials:30000,candidate:'wall2'}) or candidate:'diancie'. Output JSON includes source starter counts and sampled action traces. Legacy field 'singletons' means exactly-two-body states in this separate model.
