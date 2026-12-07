# Lunar one-prize energy engine: native v1 screen (2026-12-07)

Research commit 8bd14552097163ee91e79eaaee738320227840ae; run 47810174145; engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Exact fixed lists agent45-lunar-trolley-v1.json and agent45-lunar-prime-v1.json. Distinct architecture, same opponents/seeds/seats, not identical draws across architectures. Dedicated Trolley and generic Trolley have identical deck lists. Selected diagnostic ranks, not field estimate.

|Rank|Seed|LeanGlasses|Generic Trolley|Dedicated Trolley|Dedicated Prime|
|---|---:|---|---|---|---|
|10|3194187501|WW|WL|WW|WW|
|13|871633009|WW|LW|LW|LW|
|14|2257870352|WW|WL|WW|WW|
|18|1137622187|WL|LL|WW|WW|
|21|3256501109|LL|LL|WL|WL|
|29|2386574103|WW|LL|LL|LL|
|30|1498516177|LL|LL|WL|WW|
|32|950873510|LW|LL|LL|UL|
|Wins / planned| |10/16|3/16|9/16|10/16|

W/L/U in seat0,seat1 order. 63/64 terminal; Prime 32/0 CANNOT_USE_POWER at ResolvePromptAction after 98 actions. Treat U as unresolved, not loss or win. Trolley pilot +6 wins over identical-list generic; Prime equal Lean on scheduled win count, 10W/5L/1U. Both dedicated engines won 8/12 scheduled Drago cells, equal Lean; different cells. Prime won both Clefairy rank30 cells but lost both Iron Thorns rank29. Sun Energy root intents 108 Trolley, 100 Prime; Moon Kinesis used in 13/16 Trolley and 14/16 Prime. Root intents are not guaranteed resolved effects. No nomination or qualification. Missing original ranks 23/25/28.

Follow-up commit 7ef3dafe7e495c5e4bd818278765f3c5b23460de: same-list PrimeV2 corrective policy and new Flux fixed list (Patch, mobility, Ranger, wall preservation). 80-cell run 47811971931, 32 replay diagnostics and 48 fresh. Separate cohorts. Promote only on fresh comparative evidence, then 29-known-rank discovery.
