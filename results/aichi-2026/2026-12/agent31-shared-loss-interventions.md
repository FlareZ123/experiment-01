# Agent31 — rank 14/32 shared-loss causal interventions (2026-12-03)
  
## Evidence and actual result
Reopened all eight losses in Agent45 v3 source-policy crossover (rank14 seed1017524202 and rank32 seed3498275250, candidate seat1, both unchanged CatchPenny/DualClef lists, source v2/v3). Original artifacts 15674438579 / 15675963077. No new deck or tournament claims.
  
Rank14: both candidates lose all four on turn5 via board-out, taking no prizes. CatchPenny starts lone Tapu Lele-GX, T2 hand Psychic×2/FSS/Penny/Float Stone/Fog Crystal/Prime Catcher; Fog retrieves Clefairy, FSS is placed on non-V Lele (no Star Alchemy), passes. DualClef starts lone Clefairy with Psychic×2/Sky Field/Penny/FSS/Fog/Float; Fog retrieves Shadow Rider V, but no Star Alchemy or draw follows. Both need legal engine host and action conversion, not just another search card.
  
Implemented candidate-only opt-in `thinOpeningRescue` at commit aeccd3ed4c72b5ec4ba4e1932aa644584b823b87. Uses actor-visible hand/board; only reads deck via corresponding validated search prompt. On global T2 against visible Drago, lone non-V and no draw Supporter, seek Fog→V→FSS→Star Alchemy→draw Supporter or Wonder Tag if eligible. Native action validators, no arbitrary prompt hijack. Seven local mock-harness tests passed; native CI [47038580846](https://github.com/FlareZ123/experiment-01/actions/runs/47038580846) succeeded including node tests and all 48 terminal games. Pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.
  
| Block | Baseline W/L | Rescue W/L | Actual activations |
|---|---:|---:|---:|
| Diagnostic rank14 seat1 | 0/4 | 1/3 | 4 |
| Diagnostic rank32 seat1 | 0/4 | 0/4 | 0 |
| Fresh rank14 seed1192679753 both seats | 6/2 | 6/2 | 0 |
| Fresh rank32 seed4075001426 both seats | 5/3 | 5/3 | 0 |
| Total | 11/13 | 12/12 | 4 |
  
Diagnostic rank14 outcomes (candidate seat1):
- CP v2 T5 board-out → T7 prizes loss, 0 prizes taken.
- CP v3 T5 board-out → T9 prizes loss, 3 prizes taken.
- Dual v2 T5 board-out → T7 prizes loss, 0 prizes taken.
- Dual v3 T5 board-out → T27 deck-out victory, 5 prizes taken. Shadow Mist and Energy Drive sequence.
All four execute Fog→V→FSS→Star Alchemy→Lillie's Determination. No regressions in paired sample, but fresh activations = 0, so no independent positive evidence. Deck-out win is developmental and opponent-policy dependent. Preserve opt-in only. Artifacts diagnostic14 15688190644, diagnostic32 15686952335, fresh14 15687132322, fresh32 15687711526; per-seat summary and full game/trace files.
  
## Second causal intervention: exit Tool allocation
Rank32 CP v3 loss: candidate T10 Pale Moon-GX; opponent T11 attacker knocked out by delayed GX effect. Candidate has 2 prizes left vs opponent 4, but damaged active Trevenant & Dusknoir-GX holds Stealthy Hood and 1 Psychic, bench VMAX has 2 Psychic with Dimension Valley. T10 actor-visible hand held both Float Stone and Hood; generic allocation puts Hood on active and Float Stone on bench. Four candidate passes T12/14/16/18 under Budew; T19 opponent takes final four prizes. The critical error precedes Item lock: allocate the exit Tool to the high-retreat active instead of a bench attacker. This may unlock a retreat/attack, not necessarily a win.
  
Implemented independent opt-in `exitToolPriority` at 455291f9ccee8c6b621ec649c5f263c937c97233; active Trev with ≤1 Psychic and retreat not payable, no Tool, held Float, visible Drago, ready VMAX backup (2 Psychic if Valley live/playable, otherwise 3), no Latias/Jamming Tower/active Tool Jammer. No forced retreat. Native action legality check. Thirteen local pure predicate tests passed. CI [47039116091](https://github.com/FlareZ123/experiment-01/actions/runs/47039116091) pending at this checkpoint, 24 games configured (target rank32 diagnostic + fresh seed1933782529 both seats; both source pilots and unchanged candidates). Do not attribute any outcome yet.
  
## Next high-value branch
CP rescued T2 draws away Float Stone and Prime Catcher; retrieves Clefairy, funds one Psychic and Valley, but passes with active Lele. Consider preserving held Float Stone on tool-free high-retreat Lele BEFORE draw shuffle and testing against the existing thin policy, not against an unmodified baseline only. This is a new actionable sequencing hypothesis, not a result. Do not equate simulator improvements with paper 99.5% attainment.
  
No new exact-source coverage; still 29/32, zero competitively qualified matchups and no final fixed 60. 

## Completed second intervention and subsequent tests

Exit Tool native run 47039116091 succeeded; all 24 terminal. Diagnostic 0/4→1/4, fresh 3/8→3/8, total 3/12→4/12. Only one activation (CP v3 diagnostic), no paired regression. Actual T10 Float Stone attached to active Trevenant BEFORE lower tool allocation, native retreat to funded VMAX at ordinal140 after Valley, Raihan then Max Geist T10 (130), T12 (250), T14 (280), T16 winning attack; no Pale Moon required. This is stronger than the original hypothesis: the policy avoids stranding by choosing an alternate attack line immediately. T19 loss→T16 win (remaining seat0/1 prizes 4/0). Fresh no activation. Artifacts diagnostic32 15686712660 and fresh32 15688067620.
  
Opening Float preservation commit fd22a4bd3abd167fda5207dec949993d28b49aa7, [run 47039680028](https://github.com/FlareZ123/experiment-01/actions/runs/47039680028), all 24 terminal. Compared against thinOpeningRescue ON in both arms. Diagnostic 1/4→1/4; fresh 3/8→3/8. Two CP diagnostic activations: v2 loss T7→T11, 0→2 prizes; v3 loss T9→T7, 3→0 prizes. No W/L improvement, do not promote. Artifacts 15687252598 and 15688068486.
  
Fresh rank32 seed1933782529 seat1 CP v3 exposed a third concrete failure: active lone Lele, VMAX held, two Psychic, Fog, Prime, Hood, Compressor; generic Fog→Energy, attaches to Lele, spends Prime with no own backup, passes. Source T3/T4 Timeless/Apex board-out. v2 also loses this opening. Implemented thinDenial opt-in at ce69dc497c55d26adff96ba5a88b5d6c4a0d80e7. When no draw/FSS, lone Lele, held VMAX+Fog+P+Prime, visible unfunded Drago V and legal opposing bench target, execute Fog→V→bench→P to V→Prime gust low-energy bench (validated)→promote V→Shadow Mist. Exact native prompt and action validations. [Run 47040146785](https://github.com/FlareZ123/experiment-01/actions/runs/47040146785), 24/24 terminal. Diagnostic 2/4→3/4; fresh 6/8→6/8; total 8/12→9/12. Both target CP games actually execute all steps T2, gust Budew. v2 T12 loss→T18 victory; v3 T4 board-out→T12 loss. No fresh activation. Artifacts 15687977199 and 15687013266.
  
**Three distinct diagnostic loss→win conversions; none independently reproduced on an activated fresh deal.** Do not aggregate the developmental screens as independent game probabilities. Preserve opt-in only. A 144-game fresh nine-Drago paired combined panel (both lists, both seats, v2/v3, all three successful overlays vs v21, independent CSPRNG rank seeds) committed bed5c3bd80ba38e5809786691f02cc4cfdb22982. Excludes ineffective Float preservation. No field claim.
  
## Architecture challenger
New fixed 60 `agent31-dual-lele-v1.json` (21 Pokémon/28 Trainer/11 Energy), DualClef parent minus Battle Compressor plus second Tapu Lele-GX. Sacrifices direct Dialga/other discard access; increases live Wonder Tag access even when first Lele is active/prized. This is a genuine tradeoff, not automatic improvement. Added opt-in `drawAccess` explicit Fog→Lele→Wonder Tag→draw when early hand underflow, limited engine, Supporter unused, live entry, available bench and no competing live Raihan/Arven, preserves V/evolution access; counts known own Lele copies (hand/board/discard/lost) only; actual search prompt allows selection; no hidden prizes or deck read. Commit f80c70830cd91e4d1383501f9741d9babbdb53e1. Factorial 72 games: DualClef vs DualLele, drawAccess off/on, both seats, ranks14/21/32 v2/v3, rank3 stall, rank6 Thorns v4, rank9 standard, independent fresh CSPRNG seed per rank. Native outcomes pending. Do not select solely on theoretical draw connectivity.

## Fresh-deal results, 05:22 UTC

Native factorial (research `f80c70830cd91e4d1383501f9741d9babbdb53e1`, [run 47040769887](https://github.com/FlareZ123/experiment-01/actions/runs/47040769887)): all 72 terminal, no failures. One seed per six authenticated ranks, both seats, v2/v3 for Regidrago; Thorns v4 for rank 6 and stall pilot for rank 3. Counts are wins / four for Regidrago ranks or / two otherwise.

| Rank | DualClef off → on | DualLele off → on |
|---|---:|---:|
| 3 | 1 → 1 | 1 → 1 |
| 6 | 2 → 2 | 2 → 2 |
| 9 | 2 → 2 | 2 → 2 |
| 14 | 1 → 1 | 1 → 2 |
| 21 | 1 → 3 | 3 → 3 |
| 32 | 4 → 4 | 2 → 2 |
| Total | 11/18 → 13/18 | 11/18 → 12/18 |

Seven activations across the two improved arms. Three paired loss-to-win changes, zero regressions. Rank21 DualClef seat1 T2 after Mysterious Treasure retrieves Clefairy: hand of five included Lele but old policy passed without draw. The new route benched Lele, searched Lillie's Determination, drew 8 including Psychic and VMAX, and won T10 vs original T19/T13 losses respectively. The two v2/v3 changes share a physical deal, not independent samples. Extra Lele is not established better; maintain DualClef as parent. Artifacts ranks 32/6/21/9/14/3: 15687728186, 15686899004, 15686684085, 15686589654, 15686399746, 15686394930.

Combined three narrow interventions (research `bed5c3bd80ba38e5809786691f02cc4cfdb22982`, [run 47041020188](https://github.com/FlareZ123/experiment-01/actions/runs/47041020188)): all 144 terminal. Nine fresh rank-specific seeds, both seats and v2/v3. CatchPenny baseline 24/36 → 25/36, DualClef 24/36 → 24/36. No regressions. CatchPenny rank32 seat0 v2: T2 held-Lele Wonder Tag from lone Mimikyu, Lillie draw, T17 loss → T8 win. Six CatchPenny opening activations, one DualClef exit-tool activation, none for thin denial. Fresh rank12/14 activations changed lengths but not winners. Draw-access generalization not part of this combined comparison. Artifacts ranks 32/20/12/18/10/13/14/27/21: 15689275510, 15688915507, 15688505767, 15688455622, 15687888921, 15687803316, 15687508533, 15687269278, 15686464917.

Rank14 factorial fresh seat1 loss: T2 lone Girafarig + Latias; Mysterious Treasure discarded Battle Compressor and searched Clefairy with no engine or draw. T2/T4/T6 passed, first attack T8. New optional Treasure-to-Wonder Tag extends drawAccess only with an explicit discard of a redundant Tool/search card or early Compressor when Copycat not visible/held. Commit `b2ffacf208bb418c63cf8f4bd2c5282d057910cb`, run 47042058620, diagnostic rank14 seed498321648 seat1 and five additional fresh Regidrago ranks; do not assume success before result.

All experiments are developmental against limited native policies; not tournament or human-equivalent win rates. Exact candidate lists unchanged except clearly labeled DualLele.
