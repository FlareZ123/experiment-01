# Aurora v1 completed native screen: 5 December readout

Prior native run [47415405136](https://github.com/FlareZ123/experiment-01/actions/runs/47415405136), exact research commit `475455c3db94fa09f0a26fd7b7218fdc9e1a27ef`, Twinleaf `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. [Plan](agent10-aurora-plan.md), [fixed 60](agent10-aurora-v1.json). Independently parsed all 60 game JSONs and seat summaries; every game finished.

| Cohort | LeanElixir | Aurora | L→W | W→L |
|---|---:|---:|---:|---:|
| fresh rank10 | 2/6 | 4/6 | 2 | 0 |
| fresh rank32 | 5/6 | 4/6 | 0 | 1 |
| historical rank10 | 2/4 | 4/4 | 2 | 0 |
| historical rank32 | 2/4 | 4/4 | 2 | 0 |
| historical Thorns 6/24/29 | 6/6 | 6/6 | 0 | 0 |
| diagnostic | 2/4 | 3/4 | 1 | 0 |

Fresh hard-rank result 8/12 vs 7/12; do not aggregate diagnostic/replay blocks into independent fresh evidence. **Zero Aurora audit events, zero logged Cruel Charge and zero Psylaser in all 30 Aurora games.** This does not establish the entry-charge tactic. Extra Energy, Valley, Glasses, slot substitution and different mulligans may explain differences; list and policy bundle effects are not separated. No promotion; all 30 candidate seats evaluated by matching native winner field, not by whether six Prizes were taken.

Artifacts: fresh10 15885056920, fresh32 15883533026, historical10 15884051251, historical32 15885141234, controls 15883502895, diagnostic 15884705742. Keep these separate.

## A concrete avoidable tempo loss

Rank32 seed1146239573 physical seat0, fresh: Aurora opened solo Articuno with Boss, Arven, VS Seeker, Prime Catcher, Float Stone, VMAX (no Energy). At turn2 it drew Clefairy, benched it, played Float, Prime, then Boss, and passed without attacking or establishing any engine V. Opponent used Itchy Pollen T3/T5. T4 Arven arrived too late: obtained Float and Field Blower under lock, Fog remained in hand. First Shadow Rider V played T8. No candidate attack; loss. Control won that block. This is a plausible policy loss, not proof of an Articuno-specific causal flaw.

New `engineFirst` mode extends the existing Agent31 Goal Arven route rather than creating a parallel search stack. Before speculative generic play, a native-validated Arven is preferred only T2–4 when no Rider engine exists, VMAX is held, no V/Fog/direct draw is held, an open bench and unlocked Item/Supporter exist, active cannot attack, no paid gust plan exists and the active is not Safeguard Mimikyu. Existing owned prompts route Item+Tool→Fog→V→bench, with native legality and failure fallback. No hidden-deck inspection at root. This is **general host rescue**, transferable to other lists. Source tests cover positive and all guard conditions; native experiment tests exact settlement.

Three modes (baseline, existing engine, new engineFirst), two unchanged lists (Aurora and LabLean), matched ranks/seeds/seats, common source pilots, 96 attempted games across eight blocks. Historical loss diagnostics separated from four fresh Drago blocks and one Thorns control. No result or causal claim for the new mode until actual native results.
