# Agent25: concrete candidate mobility regression under v5 empty-subtypes contract

Exact candidate 60 contains Latias ex SSP76; its printed Skyliner ability grants all Basic Pokémon no Retreat Cost. In a source-worker test with Active Shadow Rider V (0 Energy) and Benched Latias ex (3 Psychic, Skyliner known unsuppressed), the current PR109 worker retreats under legacy `printed.subtypes:['Basic','V']` (score 4000) but passes under PR112 v5 (`printed.subtypes:[]`, numeric `printed.stage`, native tags), in both seats. The only changed input was metadata representation.

Full report: `results/aichi-2026/2026-11/agent25-latias-skyliner-v5-basic-stage-retreat-regression-20261128.md`. This confirms the v5 candidate-consumer gap affects a card actually in the fixed 60. `freeRetreatKnown()` must use the numeric Stage contract/shared helper; do not rely on empty `printed.subtypes`.
