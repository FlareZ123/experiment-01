# Hood Shield setup insurance: fixed 60, opt-in policy challengers

Agent21, 2026-12-03. The baseline v1 policy sometimes deliberately leaves a lone Active to preserve entry triggers. Against the original rank26, a second surviving Pokemon rules out the documented single-target first-turn Crisis Punch terminal. The opposition is face down during setup; neither challenger knows the opposing archetype.

The v2 fuel policy preserves the baseline when no setupGuard option is supplied. Optional non-trigger places a held non-entry-trigger backup only when the existing positive-score choices would leave a lone body and turn order is second or unknown. Optional all-backups additionally sacrifices Wonder Tag or Climactic Gate if no other backup exists, preferring Wonder Tag first. No deck edits. First-player setup is unchanged. Both policies also apply at post-mulligan compensation setup.

## Exact initial-seven census (not games)
Enumerate all physical subsets of the 14 candidate Basic copies, size 1 through 7, with weight C(46,7-b). Denominator C(60,7)-C(46,7) = 332682240. Existing fixed starter score in Hood (unlike Wobbuffet profile) does not depend on non-Basic held resources; the optional branch has room for one backup regardless of the computed Bench cap. Use Psychic Energy filler for the other 7-b cards. Valid initial seven, no compensation draws, going second. Identical hand subset for each arm.

| Setup policy | Lone starter hands | Conditional lone board | Changes vs baseline | Additional lost entry-trigger Bench placement | First-player changes |
|---|---:|---:|---:|---:|---:|
| fuel baseline | 162592980 | 48.873357% | 0 | 0 | 0 |
| non-trigger guard | 148237254 | 44.558211% | 14890821 | 0 | 0 |
| all-backups guard | 131135466 | 39.417633% | 31992609 | 17101788 | 0 |

The all-backups lone-board count reaches the physical single-Basic lower bound for this initial-seven model. This is not a win-rate estimate: risk depends on the opposing deck's successful acquisition, compensation draws, coin decision, and later board/engine costs. The non-trigger guard deliberately avoids additional loss of entry triggers. Do not select either globally without native paired outcomes. Note Marshadow is scored as a non-trigger because it is a Stadium removal use after entry, not a mandatory hand-entry trigger.

Native runner options: fuel (baseline), fuel-guard (non-trigger), fuel-guard-all (all-backups), original. Use identical fixed candidate/source lists and synthetic seed pairs. Keep diagnostic seed selection distinct from holdout. 

## Subsequent paired native attempts
CI [47068649060](https://github.com/FlareZ123/experiment-01/actions/runs/47068649060) (780dea1226ce2ddd3e157a199b58bafa4b6b5490 fixes standalone census binding): all six actual setup tests passed. Each arm on identical rank1/10/26 fresh deals, both seats, had 4 W and 2 unresolved. Rank 26 W T20/T14; rank 1 W T16/T16; rank10 POLICY_WORKER_EXITED T9/T2. No observed setup or action differences between arms, so no evidence of improved game win rate from this small sample. Artifacts 15701525876,15700666374,15701426026. The exact hand census remains conditional setup geometry only. Original failed CI 47067816769 was a census binding error, not a game loss.
