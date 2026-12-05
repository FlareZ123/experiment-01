# BreachTwo independent field holdout — targeted gains do not generalize

[496-game run 47571392727](https://github.com/FlareZ123/experiment-01/actions/runs/47571392727), code `193162627191351d6428273e747e62f23153e131`. All 496 registered outcome lines recovered; every game reported terminal W/L. Native match steps succeeded; artifact upload rejected colon characters in paths. [Exact recovered rows](agent31-breach-field-log-readout.json) reconstructed against preregistered key set (cohort, rank, seed, source, seat, arm). No replay. The lost archives held actual deck-hash/first-turn receipts and policy audits, so those checks cannot be certified from logs alone.

| Primary field, four games/rank | LabLean | LeanGlasses | BreachTwo generic | BreachTwo custom |
|---|---:|---:|---:|---:|
| 1 | 3/4 | 2/4 | 2/4 | 2/4 |
| 2 | 3/4 | 4/4 | 4/4 | 4/4 |
| 3 | 3/4 | 4/4 | 4/4 | 4/4 |
| 4 | 4/4 | 4/4 | 4/4 | 4/4 |
| 5 | 4/4 | 4/4 | 4/4 | 4/4 |
| 6 | 1/4 | 3/4 | 3/4 | 3/4 |
| 7 | 4/4 | 4/4 | 3/4 | 3/4 |
| 8 | 4/4 | 4/4 | 4/4 | 4/4 |
| 9 | 4/4 | 4/4 | 4/4 | 4/4 |
| 10 | 3/4 | 3/4 | 3/4 | 3/4 |
| 11 | 4/4 | 2/4 | 4/4 | 4/4 |
| 12 | 2/4 | 2/4 | 1/4 | 1/4 |
| 13 | 1/4 | 0/4 | 2/4 | 2/4 |
| 14 | 2/4 | 3/4 | 2/4 | 2/4 |
| 15 | 4/4 | 3/4 | 4/4 | 4/4 |
| 16 | 3/4 | 3/4 | 3/4 | 3/4 |
| 17 | 4/4 | 3/4 | 4/4 | 4/4 |
| 18 | 4/4 | 3/4 | 3/4 | 3/4 |
| 19 | 4/4 | 4/4 | 4/4 | 4/4 |
| 20 | 3/4 | 1/4 | 2/4 | 2/4 |
| 21 | 1/4 | 1/4 | 2/4 | 2/4 |
| 22 | 4/4 | 4/4 | 4/4 | 4/4 |
| 24 | 4/4 | 4/4 | 4/4 | 4/4 |
| 26 | 4/4 | 4/4 | 4/4 | 4/4 |
| 27 | 2/4 | 3/4 | 3/4 | 4/4 |
| 29 | 4/4 | 4/4 | 4/4 | 4/4 |
| 30 | 3/4 | 3/4 | 2/4 | 2/4 |
| 31 | 3/4 | 3/4 | 3/4 | 3/4 |
| 32 | 4/4 | 3/4 | 2/4 | 1/4 |
| Total | 93/116 (80.2%) | 89/116 (76.7%) | 92/116 (79.3%) | 92/116 (79.3%) |

Alternate source v2 ranks10/32 (separate, same deals): LabLean 7/8, LeanGlasses 6/8, both BreachTwo 5/8. Do not pool these with the primary field or claim independent observations from paired seats/policy variants.

Planned primary pairs vs LabLean: generic BreachTwo 9 loss→win / 10 win→loss, custom 10/11. Custom versus same-list generic 1/1; custom flips a win at rank27 and a loss at rank32. Targeted 20/20 overfit: **do not promote BreachTwo over LabLean** on the available evidence. The two-Giratina card package raises ranks6,13,21,27 but regresses ranks1,7,12,18,20,30,32. The 1-game aggregate gap is not reliable proof of population superiority. LabLean remains the comparator, not a qualified contender. Stronger source policies materially expose weakness, especially Drago. Rank32 source v2 and v6 both show the regression.

11 all-four-arm primary loss cells; one additional alternate source cell. Actual shared failures at ranks 1,6,10,12,13,16,21,31, listed in the JSON. Do not launch another broad screening variant without targeting these structural loss families. New Memory Skip test specifically addresses already-funded Apex Dragon at ranks13/21, not another pre-funding or Penny guard. The separate Penny screen had 56 unchanged planned same-list W/L pairs. Archive path defect fixed in `901afffd3fc02d3c8b778140178737a0c6f76a50`; future diagnostic run must capture durable native traces/receipts and include redundant compact JSON row logs.

Missing ranks 23/25/28; no paper qualification or 99.5% rate. 0 qualified matchups. This is native developmental performance against named source bots.
