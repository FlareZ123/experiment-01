# Native source Regidrago v2 paired opponent experiment — 2026-12-03
## Why this matters
Current development candidate comparisons must not depend on weak scripted source pilots. v2 uses actor-visible physical board target enumeration, all supported copied attack packets, exact immediate prize/board-out/tie evaluation, and deterministic legal multi-target continuations. Old v1 remains default. No source or candidate deck edits. No hidden observations. Native compilation and 11 regression groups passed.
- Evaluator a4e7994d95eff98023e38ea90460c5b345a385cb; integration 3ed08d6f0b84c99d5b2a54882d43cbc5721cd5dd; Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05.
- Run 47011761516: https://github.com/FlareZ123/experiment-01/actions/runs/47011761516
- Both fixed candidate arms CatchPenny and DualClef, unchanged v21 candidate policy, exact original rank lists, both seats, same per-block seeds; three CSPRNG fresh seeds and one prior diagnostic seed. Each row gives candidate W/L for v1→v2.
|Block|Seed|Seat|CatchPenny|DualClef|
|---|---:|---:|---|---|
|fresh rank13|1910097918|0|W→L|W→W|
|fresh rank13|1910097918|1|W→W|W→L|
|fresh rank14|4284116878|0|W→W|W→W|
|fresh rank14|4284116878|1|W→W|W→W|
|fresh rank32|3161958366|0|W→W|L→L|
|fresh rank32|3161958366|1|L→L|L→L|
|diagnostic rank14|2873362961|0|W→W|W→W|
|diagnostic rank14|2873362961|1|L→L|W→L|
All 32 attempts terminal, no reported exception or timeout. Fresh: CatchPenny 5/6→4/6; DualClef 4/6→3/6. Combined fresh 9/12→7/12; paired source gains two, losses zero. Diagnostic (not fresh): 3/4→2/4, one additional source gain. Tiny panel, no qualification/field extrapolation.
## Mechanisms in downloaded native transition traces
- Fresh rank13 seat1 DualClef: at turn10 the candidate needs 2 prizes, source Regidrago VSTAR has 200 damage, target Clefairy has 30 damage and enough energy. v1 chooses Dominating Echo (140), and Clefairy wins turn11. v2 chooses **Covert Flight** (70 plus live protection from Basic attacks), Clefairy's turn11 Full Moon Rondo does zero damage; turn12 Dragon Laser KOs Clefairy. Source subsequently wins at turn18. This is a material missing counterline, not a simulator exception.
- Fresh rank13 seat0 CatchPenny: v2 opens Covert Flight instead of Dominating Echo, then turns11/13/15 Dragon Impact / Dragon Laser / Dragon Impact. Turn13 Laser takes two prizes via 30 to 160-damaged benched Tapu Lele-GX; turn15 takes final prize(s) from active damaged VMAX. v1 never reaches equivalent spread conversion. Do not isolate causality to one attack since later draws and board diverge.
- Diagnostic rank14 seat1 DualClef: v1 Timeless→Phantom→Phantom; v2 Phantom→Timeless→Phantom wins turn13 instead of candidate turn18 win. Inspect pressure before spending GX.
- Rank32 v2 resolves real Dragon Laser target prompts (audit drago-v2-damage-targets) and wins faster in seat0 DualClef; 3/4 source wins unchanged.
- Limitations: many rank14 games source never executes Apex. No competence certification. Source funding, gust and disruption policy still weak. v2 predicts attack outcomes but doesn't replace actual engine resolution. Covert Flight can be answered by Pokémon Ranger, evolution attack, switching target, or counters; need legal actual-deal tests and broad regression panel, not rank-specific omniscience.
## Artifacts
Run artifact IDs: fresh-13 15674364539, fresh-14 15676040005, fresh-32 15674821874, diagnostic-14 15674406959. Native game JSON and summaries (full trace for 13/14). Rank32 deliberately has no full trace. No fixture-only claim.
