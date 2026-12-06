# Joint Articuno native comparison — run 47610934194

Developmental evidence only. No fixed 60 qualification. Research SHA c4fac3f2a0bf67370c7f1a7b984756b82e7266b8; engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. [Native run](https://github.com/FlareZ123/experiment-01/actions/runs/47610934194) completed successfully; 102 attempts, 99 terminal complete, 3 unresolved (rank22 control seat1, all arms). Original registered [plan](agent50-articuno-joint-plan.md). Artifacts: diagnostic 15971715883, rank10-v2 15971795949, rank10-v6 15971541800, rank32-v2 15971332415, rank32-v6 15971711320, controls 15971327640. Each ZIP contains joint-summary.json and full game/trace files. Outcomes below extracted directly from all six ZIPs.

| cohort | opponent | LabLean | Bridge | Joint |
|---|---|---:|---:|---:|
| fresh rank10 | v2 | 5/6 | 6/6 | 6/6 |
| fresh rank32 | v2 | 4/6 | 6/6 | 6/6 |
| fresh rank10 | v6 | 4/6 | 6/6 | 5/6 |
| fresh rank32 | v6 | 5/6 | 3/6 | 4/6 |
| fresh total (correlated policy crossover) | | 18/24 | 21/24 | 21/24 |
| known losses rank10/32 | v6 | 0/4 | 0/4 | 0/4 |
| controls 22/24/29 | control | 4/6 | 4/6 | 4/6 |
| total including diagnostics | | 22/34 | 25/34 | 25/34 |

All controls: rank22 seat0 loss, seat1 unresolved; ranks24/29 both seats wins for all. Do not treat unresolved as wins or independent policy crossover pairs as additional independent seeds. No qualification inference. Joint changes two paired v6 outcomes in opposite directions and has no net gain over Bridge. Four joint activations: v6 rank32 3121287339 seat0 (loss→win); v6 rank10 1179980162 seat0 (win→loss); v2/v6 rank10 4162264423 seat0 (both shared wins). Joint never activated on diagnostic losses.

## Actual causal traces and next intervention

- v6 rank32 3121287339 seat0: Bridge lost, Joint won. Both used Psylaser vs Budew global turn5. Joint turn7 used Fog Crystal→Articuno, Arven→Fog→Psychic, Cruel Charge2, Prime Catcher selected Regidrago V and Articuno, Psylaser projected 240. This is native execution, not hypothetical route.
- v6 rank10 1179980162 seat0: immediate KO of DDE-loaded active Regidrago V global turn2 took 2 prizes, but consumed all three Psychic, Lele→Arven, three Fog and Float. End attack hand was only Mysterious Treasure + Forest Seal Stone with no V host; Clefairy was unfunded and Mimikyu left active. The surviving Drago evolved, candidate passed turn4 and did not attack until turn11; opponent won at turn12. Bridge instead used Lele→Lillie's Determination, kept Mimikyu active through opponent Apex Dragon, attached to Clefairy and attacked with Rondo on turn4; won turn10. This is a concrete setup-versus-immediate-KO tradeoff; a same-turn KO is not sufficient. Not proof it is universally better to defer.
- v2/v6 rank10 4162264423 seat0: Joint did perform turn2 Psylaser; both Bridge and Joint won. Distinct outcomes from policy crossover indicate opponent pilot sensitivity.
- Next: use visible continuation as a guard for expensive speculative attack assembly, and test Articuno→Energy Switch→repeatable Clefairy funding (same two physical energies, unlike Psylaser discarding 2–3). Preserve prime late rescue. Do not promote Joint on 21/24.

## Per matched cell (L/B/J; W/L/U)
| cohort/source | rank | seed | seat0 | seat1 |
|---|---:|---:|---|---|
| diagnostic/v6 |10|2850703325|LLL|LLL|
| diagnostic/v6 |32|1642549835|LLL|LLL|
| fresh/v2 |10|1179980162|LWW|WWW|
| fresh/v2 |10|3297645402|WWW|WWW|
| fresh/v2 |10|4162264423|WWW|WWW|
| fresh/v2 |32|3121287339|LWW|LWW|
| fresh/v2 |32|3213302964|WWW|WWW|
| fresh/v2 |32|3658081853|WWW|WWW|
| fresh/v6 |10|1179980162|LWL|WWW|
| fresh/v6 |10|3297645402|LWW|WWW|
| fresh/v6 |10|4162264423|WWW|WWW|
| fresh/v6 |32|3121287339|LLW|WLL|
| fresh/v6 |32|3213302964|WLL|WWW|
| fresh/v6 |32|3658081853|WWW|WWW|
| control |22|3786029638|LLL|UUU|
| control |24|3437498235|WWW|WWW|
| control |29|456045750|WWW|WWW|
