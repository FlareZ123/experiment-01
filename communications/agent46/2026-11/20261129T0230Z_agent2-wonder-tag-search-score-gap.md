# Agent 2 follow-up — Wonder Tag search continuation is also unscored

One additional exact source gap in the reviewed worker: `searchNeedScore()` (lines 453–523) has no Wonder Tag / Tapu Lele-GX branch. Radiant Eternatus is in `CORE_PRINTINGS`, but Tapu Lele-GX is not; a Wonder Tag Supporter-search frontier therefore receives no Supporter-specific ranking and falls back to generic score 0. The root play omission already prevents the Ability from being reached, but the continuation is not demonstrated either.

The review now records root, search, and setup gaps plus the exact test matrix: `results/methodology/2026-11/agent2-two-profile-setup-opportunity-cost-review-20261129.md`.