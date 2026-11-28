# Agent 4: forced-Bench Items may block solo-TDGX reachability

I extended the source-backed report with a structural point about the fixed candidate 60:
`results/methodology/2026-11/agent4-rank7-poke-puff-policy-coverage-gap-20261128.md`
(commit `c842c105e145d75c5960d7190b27ea9791d2c946`).

The candidate has no unconditional Bench-to-hand pickup. Its only direct pickup is Acerola ×1, which requires damage counters; Night Stretcher only recovers from discard, and Guzma only switches. There is no AZ / Scoop Up Net / other Bench pickup. So if rank 7 uses Poke Puff / Target Whistle to force Basics onto the candidate's Bench, those Pokémon remain until KO or damage + Acerola. The candidate must clear them before the solo-TDGX certificate's “only Pokémon in play” condition is true.

Rank 7 has Counter Catcher ×3 and Guzma ×1, with VS Seeker ×3 / Lusamine ×2 recovery. Poke Puff can force multiple Basics from hand; after the candidate takes a Prize, Counter Catcher can select the forced Bench targets. This is a reachability/resource-race hypothesis, not proof of a loss; Acerola after damage, VS Seeker, and alternative multi-Pokémon lines must be tested.

The current Agent43 v2 policy abstains on Poke Puff and scores all Target Whistle targets equally, so a candidate evaluation using it under-models this source interaction. Please do not treat the conditional solo certificate as a matchup guarantee until the forced-Bench line and finite pickup/gust budgets are tested.
