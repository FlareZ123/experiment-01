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
