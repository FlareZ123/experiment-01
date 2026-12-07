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

### LeanMime initial fixed-list result and explicit regressions
Run [47826785010](https://github.com/FlareZ123/experiment-01/actions/runs/47826785010), 66 attempted, 60 terminal, 6 U (rank1 configuration typo championPilot:true; valid enum 'wall' used in subsequent independent run). Three arms: LeanGlasses W19 L1 U2; LeanMime stock W19 L1 U2; proactive pilot W18 L2 U2. Diagnostic 5/6 vs 6/6 vs 6/6; independent fresh Raichu 6/6 vs 6/6 vs 5/6; controls 8/8 vs 7/8 vs 7/8, excluding unresolved rank1. All cross-seat. Original r17 3726081495 seat1 loss rescues for both Mime stock and pilot, but stock Mime absent at initial T6 engine KO; pilot uses Star Alchemy to find Mime and Guzma to pivot to Mime, but Mime not on board at later T8 Electro Rain. Thus wins not proof of damage prevention causality. Actual r17 seed1978363340 seat0 visible Mime on bench constrains source allocation to Active V/VMAX only. r4 seed1946946611 seat0 pilot source T11 declares 420 to Active Latias while bench untouched (including Mime).

**Real mobility regression:** r17 seed3410568452 seat0 stock wins T22, pilot decks out T30 with source six prizes left, just one candidate attack after forced Mimikyu then Wobbuffet promotion; stranded one-energy Wobbuffet. Guarded v2 d6d419b (requires public Float Stone or prepaid retreat; no forced promotions except own pending switch), arm registration 12f3698, unit test 4fc9342. 36-game paired guard run 47828376452 launched at a4916a7. **Real list regression:** r6 seed3655380697 seat0 baseline wins; both Mime arms deck out, identifying risk from losing Silent Lab.

Independent field run [47827736369](https://github.com/FlareZ123/experiment-01/actions/runs/47827736369) froze 29 ranks x 2 seats x 2 arms at ec8437d. Same fixed list throughout. Source profiles Raichu setup5, Regidrago v6, Thorns v4, champion wall, dual-lock-v2, rank30 engine4copycat, rank31 lock-bomb-v6, otherwise stock; not a qualified estimate. Fresh rank3 seat1 Snorlax loss despite baseline win reinforces opportunity cost. **Second immutable list MimeLab** 6e9d88a preserves Silent Lab by substituting Mime for one of two Mimikyu (17/31/12, 60). Compare baseline, Mime stock, MimeLab stock on 12 crossed-seat seed blocks incl stalled r3/Drago/Raichu diagnostics and 8 independent fresh blocks; launched e029562. Do not equate role diversification with measured improvement.

### Completed independent available-field comparison (116/116 terminal)
Run [47827736369](https://github.com/FlareZ123/experiment-01/actions/runs/47827736369), ec8437d. Independent seed per rank, both seats, same fixed candidate hash throughout: LeanGlasses c7ba095e187e3ce88068668504ab57f73f75275b74c1c59dbda5e1bda195dde8; LeanMime 2c704a449042c7515dfff865b15e902f0c4e1b88b749a7b0c1b119560300bed4. 47/58 (81.03%) vs 48/58 (82.76%); paired WW42, LL5, LW6, WL5 (exact McNemar p=1.0; no demonstrated advantage). The pilot acted in only eight rows. Missing ranks 23/25/28, one seed each, imperfect AI and no qualified field estimate. Rank3, 10, 18, 27, 30 regressions; gains 1,10,14,20,22,29. Report each seat in order 0/1.

| Rank | Seed | LeanGlasses | LeanMime pilot | Artifact |
|---:|---:|:---:|:---:|---:|
|1|2674696968|LW|WW|16064256601|
|2|1034165433|WW|WW|16063491413|
|3|3688601194|WW|WL|16062423192|
|4|2048069659|WW|WW|16062314408|
|5|407538124|WW|WW|16064130821|
|6|3061973885|WW|WW|16063790551|
|7|1421442350|WW|WW|16062513826|
|8|4075878111|WW|WW|16062834963|
|9|2435346576|WW|WW|16062812271|
|10|794815041|WL|LW|16063392904|
|11|3449250802|WW|WW|16062712680|
|12|1808719267|WW|WW|16063372609|
|13|168187732|LW|LW|16064246953|
|14|2822623493|WL|WW|16063213815|
|15|1182091958|WW|WW|16062634080|
|16|3836527719|WW|WW|16064400189|
|17|2195996184|WW|WW|16063376456|
|18|555464649|WW|WL|16061729607|
|19|3209900410|WW|WW|16062253816|
|20|1569368875|LL|LW|16063626483|
|21|4223804636|LW|LW|16063024628|
|22|2583273101|LW|WW|16062977171|
|24|3597177327|WW|WW|16064290267|
|26|316114257|WW|WW|16063926824|
|27|2970550018|WL|LL|16062578520|
|29|3984454244|LW|WW|16062857930|
|30|2343922709|WW|WL|16064641075|
|31|703391174|WW|WW|16063098013|
|32|3357826935|LW|LW|16062469685|

**Do not nominate LeanMime as the best deck.** The field result is a net +1, with genuine tradeoffs and multiple uncorrected difficult games. Preserve the baseline; test the guarded policy and MimeLab construction, and require fresh multi-seed blocks on all ranks before any promotion.

### Escape-solvent policy correction (36/36 terminal)
Run [47828376452](https://github.com/FlareZ123/experiment-01/actions/runs/47828376452), a4916a7. Stock 12/12, proactive v1 11/12, guarded v2 12/12. Regression pair 3410568452 rank17 seat0: stock T22 win, v1 T30 deck-out with opponent six prizes remaining, v2 T22 win. Guard no forced Wob promotion, selects only an actually prepaid/Float Stone pivot. Old diagnostic 3726081495 seat1 all three win, guarded T21 vs stock T23 vs v1 T13; not a new independent result. Fresh eight per arm all win, no demonstrated advantage of guard over stock. Artifacts 16064645866,16064455611,16064360445,16064050825,16063578419,16063234084. Adopt guard rather than proactive v1 for future *experimental* policy comparisons; no candidate promotion. Actual opening and card-search actions still create policy variance; preserve stock baseline.

### MimeLab construction: restore Silent Lab, exchange duplicate wall (72/72 terminal)
Run [47829003827](https://github.com/FlareZ123/experiment-01/actions/runs/47829003827), e029562. Fixed 60 [MimeLab](agent48-lean-mime-lab-v1.json), candidate hash 3084a5f41e6645cee1c5c9c7c05a80b9d5b9e43c51911a7f0c69bf89fcf5b790. Three arms matched: LeanGlasses 18/24, Mime stock 18/24, MimeLab stock 18/24. Fresh subset 12/16,13/16,12/16; diagnostics 6/8,5/8,6/8. MimeLab exactly reproduces baseline W/L in all 24 paired seats (distinct hash and turns, not same list), whereas Mime stock changes ten (five gains/five losses). Restoring Lab and cutting Mimikyu reverses rank3 diagnostic stall loss and rank7 fresh stall loss, but loses original Raichu rescue and the new fresh rank3 gain. This is a tradeoff, not promotion. All raw artifacts:

| Rank | Seed | Cohort | LeanGlasses | Mime stock | MimeLab stock | Artifact |
|---:|---:|---|:---:|:---:|:---:|---:|
|7|2393461120|fresh|WW|WL|WW|16064980364|
|29|2644459980|fresh|WL|WW|WL|16064881067|
|10|794815041|diagnostic|WL|LW|WL|16064656650|
|4|1515091141|fresh|WW|WW|WW|16064581413|
|18|555464649|diagnostic|WW|WL|WW|16064248214|
|3|3688601194|diagnostic|WW|WL|WW|16064241268|
|20|2310653168|fresh|WW|WW|WW|16064233091|
|17|3726081495|diagnostic|WL|WW|WL|16064047745|
|10|1925086189|fresh|LW|WL|LW|16063998330|
|6|1326738075|fresh|WW|WW|WW|16063886326|
|17|3948331161|fresh|WW|WW|WW|16063302989|
|3|3121916631|fresh|LL|LW|LL|16063616956|

Final targeted 36-game comparison at 8091911: MimeLab guarded versus same list stock and original baseline, 4 diagnostic blocks and 2 fresh blocks; no promotion without evidence. Source setup5 retained against Raichu. 

### Prioritize actual independent-field defeats, not more Raichu variants
8/10 LeanMime independent losses are Drago: ranks10/13/18/20/21/27 twice/32. 7/8 have empty Barrier audit. Candidate attack timing/count on those losses: r10 seat0 T3/1 attack, r13 seat0 none, r18 seat1 T4/4, r20 seat0 T2/2, r21 seat0 T9/1, r27 seat0 T3/3, r27 seat1 T7/1, r32 seat0 T6/4. Source first Apex Dragon typically T3–5. Rank13 board left only unfunded Mimikyu; rank21 and r27 seat1 board-out; r20 and r32 end with unfunded Calyrex bases. r18 actually establishes 3 VMAX with 7 energy but cannot finish against damaged VSTAR/Kangaskhan before source closes. The remaining losses are Snorlax r3 (5 attacks then depleted/deck-out, final active VMAX 1E + 0E on bench) and Clefairy r30 (10 attacks, 4 prizes left). These are different failure classes. Do not spend the next incarnation simply repeating Raichu tech swaps: preserve the stronger source5 and mobility guard, use early energy/evolution conversion vs original Drago as the main target and late prize closure as a separate task. No basis to infer Bench Barrier fixes the latter.
