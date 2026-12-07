# Compact crossover: outcomes and next allocation

2026-12-07; completed native CI [47808165352](https://github.com/FlareZ123/experiment-01/actions/runs/47808165352), research commit 40a521d02db4d5022bcab29897c9480a85012006. All 24 requested off-diagonal outcomes resolved, four successful jobs. Six auxiliary games were executed to maintain historical grouping. Read target outcomes from allowlisted CI log JSON; detailed attack/hash records retained in the four workflow artifacts, not re-audited here.

Each cell is LeanGlasses then Compact (W/L); historical diagonals from agent45-compact-available-field-results.json, agent37-composite-readout.json (Lean base), agent37-cross-field-readout.json (Compact). A and B label whole historical stacks, not a single source-policy intervention.

|Rank/seat|Seed A|Seed B|A stack A seed|B stack A seed|A stack B seed|B stack B seed|
|---|---:|---:|---|---|---|---|
|1/1|3569411220|3278545097|LW|WW|WW|WL|
|3/0|2421289014|1514402798|LW|WW|WW|WL|
|13/0|1109831896|2493659756|LW|LW|WL|WL|
|14/0|3992926859|603278335|LW|LW|LW|LW|
|32/0|1394173659|982966181|LW|LW|WW|WW|
|32/1|1394173659|982966181|WW|WW|LL|WL|

**Decision:** rank 14/0 is the only universally Compact-favored cell, four Compact wins against four Lean losses. Rank 13 is seed-dependent across both stacks (A seed favors Compact, B seed favors Lean); ranks 1 and 3 need both historical stack and seed to yield the original reversals. Rank 32/0 is also seed-dependent (A seed favors Compact, B seed ties). Rank 32/1 has both variants win A seed; B seed both lose on A stack and only Lean wins on B stack. Do not select either candidate by pooled totals on these deliberately discordant, reused cases. The experiment narrows where to mine opening/attack traces. The old B Lean runner may have shard-shared process state, unlike isolated crossover runs. No qualification, no causal attribution to Espathra itself. New work: extract rank14 tempo mechanism and develop a genuinely independent basic-Pokémon acceleration route (not another tech swap).
