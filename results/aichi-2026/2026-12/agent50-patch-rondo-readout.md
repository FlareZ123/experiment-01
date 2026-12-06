# Patch Rondo V1 native crossover — 2026-12-06

Fixed 60s and distinct policies: [LeanGlasses](agent31-lean-glasses-v1.json), [Patch Rondo](agent50-patch-rondo-v1.json), same Patch Rondo plus [physical-resource pilot](../../../simulation/twinleaf/2026-11/agent50-patch-rondo.cjs). [Preregistration](agent50-patch-rondo-plan.md), experiment commit f77848fba40a020861cac37e01473baf18349b7f, [Actions 47708384810](https://github.com/FlareZ123/experiment-01/actions/runs/47708384810). All 72 games terminal, zero exceptions. Source V6 for Drago, engine2 for rank30, Thorns V4. Separate diagnostics from fresh and controls; this is developmental, not qualification or full-field evidence.

| Cohort | Rank | LeanGlasses | Patch generic | Patch native |
|---|---:|---:|---:|---:|
| diagnostic | 10 | 0/2 | 0/2 | 1/2 |
| diagnostic | 32 | 0/2 | 0/2 | 0/2 |
| fresh | 10 | 2/4 | 4/4 | 3/4 |
| fresh | 13 | 1/2 | 1/2 | 1/2 |
| fresh | 18 | 2/2 | 2/2 | 2/2 |
| fresh | 30 | 2/4 | 2/4 | 3/4 |
| fresh | 32 | 2/4 | 3/4 | 3/4 |
| control | 24 | 2/2 | 2/2 | 2/2 |
| control | 29 | 2/2 | 2/2 | 2/2 |

Fresh 9/16 vs 12/16 vs 12/16. Generic vs baseline paired improvements: 5 rescued, 2 regressed (rank13 seed189672604 seat0; rank30 seed231699666 seat0). Native vs generic fresh: one rescue, one regression. Historical 0/4 vs 0/4 vs 1/4, controls 4/4 each.

## Material mechanism and limits

Six games with actual Patch pilot attachments across all 24 native-arm games, four fresh and two diagnostic. Four Compressor activations, no selected Energy Switch moves. The ability to accelerate into a *repeatable* attacker is confirmed by native legal prompt resolution and subsequent attack sequences, not simply by a card combo. Generic baseline may use some added Items independently, so this is not attribution of every deck-change win to Patch.

- Rank10 diagnostic seed2850703325 seat0: baseline and generic lose, native wins. Patch attachment T6 after one T3 Rondo and opponent Apex T4/T5; native goes on to Rondo T6/T8/T10. 
- Rank30 fresh seed231699666 seat0: generic loses T26 (Shadow Mist T3/T5/T7, no Max Geist until T23); native compresses one Energy and attaches by Patch T5, Rondo T9/T11 and Max Geist T13/T15, wins T15. Baseline also wins. 
- Rank10 fresh seed3116547775 seat0: generic wins T13; native compresses, Patches, pivots, forces Rondo on T2, Rondo T4 then Eon Blade T8, loses T9. Opponent used Dragon Laser T3/T5/T7 then Apex T9. Public trace alone does not establish exact KO targets, hand resource depletion or causation; direct forced attack is a specific diverging action deserving a controlled deferral test. Do not equate projected damage or earlier attack with future win.
- Rank18 seed1177753386 seat1: Patch native first Rondo T4, generic T6, both win.
- No activation of direct Energy Switch planner. Control wins only 4/4 each, weak evidence of safety.

Artifacts (only allowlisted summaries, no hidden snapshots): 16012492301, 16012062017, 16011882403, 16011867522, 16012133325.

## Opening route probe (separate theoretical evidence)

[Probe](agent50-patch-rondo-opening-probe.cjs), [800-trial-per-list result](agent50-patch-rondo-opening-probe-results.json). Bounded deterministic route existence conditioned on non-mulligan 7 and first draw, chosen starting Basic must be in opening seven, physical prizes, own legal search options, no opposing lock, 220 HP Dragon, fixed opposing bench sizes. Search-cap exhaustion and omission of draw supporters mean these are found routes, not exact maxima or live policy rates. Direct route includes Battle Compressor if held. The same seed stream is used, not aligned physical slot samples. No opponent mulligans modeled. 
- LeanGlasses found an attack route in 265/800, with KO route at 3 opposing Bench Pokémon in 258/800. Patch 3P/2BC/1S: 378/800 and 362/800.
- Four Patch/two BC/no Switch: 397/800 and 382/800; no native move was observed in V1 pilot. This is a plausible alternative architecture allocation, not statistically or tactically decisive by itself. Retain the existing list as a comparator.
- Arven, Lele, Forest Seal, Fog, Treasure, Heavy Ball and BC+VS Seeker→Arven are modeled as separate physical constraints. The V1 native pilot does not yet convert that whole route set.

Next: remove premature forced-attack priority, preserve board preparation and follow-up fuel; add BC+VS draw/Arven conversion when it competes favorably with available support; test fixed list vs four-Patch/no-Switch allocation on new hard seeds, with diagnostic replay as falsification only. This candidate is not a nominated qualified champion.
