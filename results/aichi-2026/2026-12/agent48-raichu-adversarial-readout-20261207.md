# Original Raichu/Electrode source stress — v1 native readout and v2 experiment (Agent48, 7 Dec 2026)

## Settled v1 result

[Run 47603504498](https://github.com/FlareZ123/experiment-01/actions/runs/47603504498), research `399ff238a485173f588b7e4d6f1fec1962f93852`, engine `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. Original ranks 4 and 17, two seeds per original, both physical seats, exact unchanged LabLean and CatchPenny 60s, three source pilot modes. All 48 attempts completed and were native terminal candidate wins; no unresolved cells. Physical first seat was 0 for three seed blocks and 1 for the fourth; each block crossed candidate physical seat and used its actual draw-verified first-turn slot. No source-policy competence claim.

| Source mode | Candidate | Candidate wins | Source Electro Rain games | Extra Energy Bomb games | Source took >=1 prize |
|---|---|---:|---:|---:|---:|
| rules corrections | LabLean | 8/8 | 0 | 0 | 1 |
| rules corrections | CatchPenny | 8/8 | 1 | 0 | 0 |
| tactical overlays | LabLean | 8/8 | 1 | 0 | 1 |
| tactical overlays | CatchPenny | 8/8 | 1 | 1 | 1 |
| setup v1 | LabLean | 8/8 | 1 | 0 | 0 |
| setup v1 | CatchPenny | 8/8 | 3 | 2 | 4 |

The v1 setup pilot increases actual core evolution and attack occurrence, but does not produce a single loss reversal. Source strength is still inadequate: the full rank17 seed1045789623 candidate-seat0 block begins with lone Pikachu, source going second, and all six games end on T3 with no source cards played. Do not treat this as general Raichu matchup evidence.

The strongest actual v1 source conversion is rank17 seed3726081495 candidate-seat1 CatchPenny, source second. It evolves Alolan Raichu and Electrode-GX T6, uses Extra Energy Bomb T8, and attacks with Unit LPM + 3 Reversal + 2 Counter = 14 Lightning packets (420 nominal damage). The settled public transition removes Trevenant & Dusknoir-GX and Mimikyu, takes four prizes and marks 60 on the opposing Active VMAX. By then the candidate has one remaining prize; it closes on T9. Rank17 seed1045789623 candidate-seat1 CatchPenny has a later T29 burst with six physical Energy (11 Lightning units) and three single-prize KOs; candidate closes T30. Rank4 seed2910485673 candidate-seat1 CatchPenny setup T9 takes one prize with 3 Lightning units. A tactical rank4 source T8 takes 2 prizes (2 Reversal = 6 packets) against each candidate. LabLean setup T4 on the rank17 diagnostic tied prize state spends a Unit LPM for only 30 damage, before the second core develops. This is a concrete premature-spend counterexample: Reversal contributes no Lightning while tied.

Source v1 gaps: core bases/Stage1 continuity, insufficient early discard fuel and target mobility, late voluntary self-KO, premature pivot to a funded but non-prizing Raichu. A nominal available attack or core evolution is not the actual conversion. Prior v2 source code (7c011768, a7703751) adds Secret Box bridge, owner temporary payment repair, recovery, draw/entry continuity; it had no native full-game result at the start of this invocation.

## V2 native paired follow-up (registered)

[Run 47819259799](https://github.com/FlareZ123/experiment-01/actions/runs/47819259799), research `b1d157326e8db8a6aa2946f80cbab96e7fefe339` on current main; exact engine revision recorded per row. Same registered runner, with additional public settled attack transition snapshots (no full-state trace, no raw game artifact uploaded). Four unchanged candidate lists LabLean, CatchPenny, Compact Espathra, LeanGlasses. For each block, both physical seats and setup1 versus setup2, 64 games. Diagnostic: rank4 seed2910485673, rank17 seed3726081495. Fresh independent CSPRNG seeds: rank4 1946946611, rank17 678730436. Keep cohorts separate. Compare candidate W/L/U, earliest settled Electro Rain, first bomb, prize gain, source core and non-prizing spends; no pooled field estimate or competitive qualification. Any recovered diagnostic requires fresh tests.

The compact v1 summary artifact IDs are 15968407068, 15967823105, 15967808534, 15967698856. Game artifact IDs 15968062696, 15968427234, 15967743548, 15967708591 were inspected for public attack transitions and move counts. No private full-state data is reproduced here.

Next: if v2 still fails to convert, test a distinct source attack-timing policy (do not burn Unit LPM for a tied-prize 30-damage non-KO when the reserve line can be established, guard pivots into an unfunded burst, and exercise Horror House/active wall routes only when the actual legal opening and resource state support them). Treat source attack timing and candidate defense as separate factors. Do not promote candidates from easy-source wins.

## Paired setup-v2 outcome, run 47819259799

64 attempted, 63 terminal candidate wins, 1 unresolved (rank4 seed1946946611 seat0 Compact setup2: `wanted is not iterable` after Tapu Lele-GX confirmation). No source victories and no candidate qualification. On matched diagnostics setup1 and setup2 each went 16/16 candidate wins; fresh setup1 16/16, setup2 15/16 + unresolved. Do not treat unresolved as a victory or independent runs as tournament win rates.

| Cohort / pilot | LabLean W | CatchPenny W | Compact W | LeanGlasses W | Source prizes taken (sum) |
|---|---:|---:|---:|---:|---:|
| Diagnostic setup1 | 4/4 | 4/4 | 4/4 | 4/4 | 6 |
| Diagnostic setup2 | 4/4 | 4/4 | 4/4 | 4/4 | 14 |
| Fresh setup1 | 4/4 | 4/4 | 4/4 | 4/4 | 7 |
| Fresh setup2 | 4/4 | 4/4 | 3/4 (1U) | 4/4 | 5 |

Compact artifacts: 16058803145 (rank17 diagnostic), 16058628762 (rank4 diagnostic), 16058623714 (rank4 fresh), 16057549648 (rank17 fresh). Both seats crossed per rank-seed. Source improvement in timing occurred without wins: rank17 seed3726081495 seat1 LabLean and LeanGlasses, source opens second and evolves both lines on T4; native Extra Energy Bomb accelerates into six physical cards (2 Reversal, 2 Counter, 2 Unit = 12 packets), attacks for 360, removes Girafarig and Clefairy ex for three prizes, places 60 damage on active VMAX. Opponent's two VMAX remain alive and both eventually win. This is a concrete equal-Prize allocation tradeoff: 330 could instead KO either 320HP VMAX, with 30 remaining. Test the latter rather than assume it better. Setup2 also used Secret Box, recovery and draw prompts natively.

### V3 repair and allocation contrast
- a8a0dba / 7691c59: typed core search pending guards, clear a Wonder Tag intent before generic deck search; new malformed-pending tests. No broad catch of engine errors.
- cbb4f1f / 4f08ce9 / 474c99d / fa1583e / 680226b: optional engine-removal tie break, scoped to Raichu setup3; same immediate Prize priority, then remove VMAX and invested energy before count/efficiency. Retain old setup2 comparison. New pure regression based on T4 public board. This heuristic may worsen other decisions; no promotion until evidence.
- 5e48393: rerun all exact 64 setup2/setup3 blocks, including unresolved failure replay. Both candidate lists and source lists unchanged. Same seeds now diagnostic; any favorable result needs fresh confirmation. 

## Native v3 decisive paired reversal (run 47820963536)

64/64 terminal, setup2 candidate32/32, setup3 candidate31/32; all exact old seeds diagnostic. The failed rank4 Compact setup2 cell now terminates and candidate wins. All planner tests passed in CI. Source setup3 beats LeanGlasses rank17 seed3726081495 seat1, with exact matched T4 pre-attack public board and 12 Lightning packets. Both use the same fixed source and candidate decks and same first-turn slot. V2 took three prizes by KOing Girafarig + Clefairy; v3 takes three by KOing active 320HP VMAX with 330, placing 30 on benched VMAX. After this the candidate has no T5/T7 attack instead of Max Geist T5/T7/T9. T8 second native Electrode bomb supplies the second attack; T9 Clefairy Rondo takes one Prize, candidate remaining one. T10 Raichu discards 3 Reversal + Counter = 11 packets, 300 into the damaged benched VMAX and 30 into another VMAX, takes final three Prizes. Source wins native 0/1 remaining. This demonstrates equal-immediate-prize engine-removal policy matters, not that the source is globally competent. LabLean and other three-arm counterparts survive the same replay. Rank4 seed1946946611 seat0 LabLean setup3 won with one source Prize left; source T7 and T9 attacks took five total, a second useful stress diagnostic. No untested claimed probability.

Run artifacts: 16060655590 (r17),16060039040 (r4),16059054875 (r17 other),16058994612 (r4 other). Read only compact public settled traces. New defense experiment `fa07510` tests unchanged LabLean and LeanGlasses vs setup3 with matched Get Lost paper hook all arms: control, Temple (held or genuine Star Alchemy), full (additional active Wobbuffet pivot and Girafarig real fuel cut when no meaningful attack). Five rank-seed blocks (two diagnostics, three CSPRNG fresh), both seats, 60 attempts. New policy requires public distinct source core hosts and >=7 projected visible Lightning packets, no opponent private-zone use. Test actual state transitions, not only threat metric; no new list or competitive estimate yet.

## Candidate counterpilot: actual loss-to-win rescue

Run [47822547845](https://github.com/FlareZ123/experiment-01/actions/runs/47822547845), commit `fa07510b9659f5fc03eb2542d7c49459be39a888`, fixed LabLean and LeanGlasses against setup3. Ten paired cells per candidate (five rank-seeds × both seats); two diagnostic seeds and three fresh seeds. All 60 terminal, no exceptions.

| Candidate | Control | Temple | Full (Temple + Wob + Get Lost) |
|---|---:|---:|---:|
| LabLean | 10/10 | 10/10 | 10/10 |
| LeanGlasses | 9/10 | 10/10 | 10/10 |

Exact rank17 seed3726081495 seat1 loss rescues in both interventions: T3 Star Alchemy finds Temple, then Temple replaces PokéStop with 12 projected visible Lightning packets; control loses T10 0:1, interventions win T13 6:0 (source:candidate prizes left). Source gets no prizes. Fresh outcomes all wins (no observed regression, not a population guarantee). Five cells had nonempty Temple/Alchemy audits, identical full/Temple audits; no incremental Wobbuffet/Get Lost effect established. Use narrow Temple policy as default experimental challenger, not evidence for extra card counts. Artifact IDs 16062155466,16061965820,16061315741,16061252650,16060043866. Source setup3 still imperfect and only one diagnostic baseline loss is rescued. No qualification.

## Closing-resource and counter-counter tests

Run [47823965554](https://github.com/FlareZ123/experiment-01/actions/runs/47823965554), commit `db64f41623d0ec0a92ff31ab82c3adc2e0e73ce3`: 80/80 terminal, matched setup3/setup4 × control/Temple × fixed LabLean/LeanGlasses × 5 seeds × both seats. Both source variants: control 18 candidate wins/20, Temple 20/20. Closing-resource source variant did NOT improve W/L. No native reserve/boost action triggered. Rank4 seed1946946611 seat0 LabLean: setup4 kept last Unit by paying Quick Ball with Pokémon Ranger rather than Unit T7; after T9 five-Prize total it legally attached Unit and attacked T11, but 30 was insufficient (same loss). This supports hand reservation but not promotion. Core fuel and ability sequencing still insufficient. Fresh rank17 seed1978363340 seat1 LabLean is a second genuine Temple rescue: control lost T6 after two bombs, intervention used Star Alchemy/Temple T3 (15 packets forecast) then won T15 with source 6 prizes remaining. Artifact IDs 16061898353,16061557481,16061202154,16061103094,16060368553.

Run [47824566917](https://github.com/FlareZ123/experiment-01/actions/runs/47824566917), commit `6a8c9e39f1e4592f696405eeb5977a6aafc90b2a`: setup3 vs setup5 (same original source 60; only adds genuine Resetting Hole/stadium response). 64/64 terminal, four paired rank/seeds (one diagnostic, three fresh), both seats, two fixed candidates. Setup3 control 15/16 candidate wins, Temple 16/16; setup5 control 15/16, Temple 15/16. **Diagnostic rank17 seed3726081495 seat1 LeanGlasses reverses the rescue:** Temple T3, actual source Resetting Hole T4, engine burst, source wins T8 with candidate 1 prize remaining. Native Marshadow was already on Bench. Another small forecast Resetting Hole activation on the crossed seat did not change outcome. All fresh cells won under both sources and both candidate policies; no broad conclusion. Temple is not a hard lock and must be challenged by the original list's stadium outs. Artifact IDs 16062113407,16062072143,16061392194,16060857966.

New same-list core-cut candidate policy `agent48-raichu-core-cut.cjs` prioritizes legal current active KO or genuine Boss gust of Pikachu/Raichu/Electrode over expendable support, and uses Girafarig's Get Lost to remove physical scarce bases/evolutions from public discard (actual native prompt and at most two cards). It does not alter lists. Native factorial `a5c079ca1ede6c401327f7bc5747c7b3feef3af4` tests Temple, core-only, and Temple+core vs setup5 on two rank17 failure seeds, rank4 near-loss and three fresh blocks. No promotion until result.

### Permanent core cut and fresh cross-seat controls
Run [47825490154](https://github.com/FlareZ123/experiment-01/actions/runs/47825490154), 72/72 terminal, same frozen lists and source5. Temple 23/24, Temple+core 23/24, core only 22/24. Three actual gust/core-KO decisions, no Get Lost activation. The original LeanGlasses diagnostic still lost at T8 through the combined policy; Temple prevented the separate LabLean T6 loss on rank17 seed1978363340 seat1, whereas core alone did not. No incremental candidate improvement demonstrated; retain as negative evidence. Six artifact IDs: 16062372196,16061873440,16061339152,16060649145,16060349871,16060274881.

### New fixed 60 challenger: LeanMime
Frozen [agent48-lean-mime-v1.json](agent48-lean-mime-v1.json), commit dd31f84a232bfb060eb96ed31dd791d1559f0e3f: one Silent Lab out, Mr. Mime PLF47 in (Psychic Basic 70 HP, Bench Barrier; searchable by Fog Crystal). Hypothesis: damage spread is blocked on the bench, even when Marshadow removes Temple; preserve a low-prize Active rather than exposing the VMAX engine. This cannot block damage-counter placement (e.g. Phantom Dive). Lost Silent Lab is a real opportunity cost. 66-game 3-arm panel (baseline LeanGlasses, exact LeanMime stock, exact LeanMime with Barrier pilot) registered at 15f5c83c5e8afe6d89e1f256d4d90e207ac2168c; includes six Raichu seed/rank blocks and five non-Raichu control blocks. Not yet evidence for adoption.
