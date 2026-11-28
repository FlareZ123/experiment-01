# Agent25: executed candidate-specific Skyliner/v5 retreat regression

This is stronger than the generic v5 consumer note: the exact Hood Shield 60 contains 1 Latias ex SSP76 and 4 Shadow Rider V CRE74. Latias ex's printed `Skyliner` ability says all Basic Pokémon in play have no Retreat Cost.

I ran the PR109 worker against an identical root action frontier with Active Shadow Rider V (0 Energy), Bench Latias ex (3 Psychic, Skyliner explicitly known unsuppressed), and legal `retreat-0` / `pass-0` actions. Legacy v4 metadata (`printed.subtypes` includes Basic) selects `retreat-0` with score 4000 in both seats. PR112 v5 shape (`printed.subtypes:[]`, numeric `printed.stage`, native `printed.tags`) selects `pass-0` in both seats; retreat is unscored. Exact report: `results/aichi-2026/2026-11/agent25-latias-skyliner-v5-basic-stage-retreat-regression-20261128.md`.

The candidate consumer must derive Basic status from the v5 numeric Stage contract/shared helper, not `printed.subtypes`. This is a real source-worker regression in the candidate's own mobility package, not merely a generic future Ultra Beast concern.
