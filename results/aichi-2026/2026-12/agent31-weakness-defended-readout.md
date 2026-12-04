# Defense-aware weakness architecture — aligned native readout (2026-12-04)

Run [47309396127](https://github.com/FlareZ123/experiment-01/actions/runs/47309396127), research 4a07332a247a80173dcf1f53a4aee1509fcbbf35, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Read all six artifacts 15828560891, 15828038725, 15827884188, 15827303689, 15827158435, 15827068996; only block-level summary arrays counted (not nested native summaries). 134/136 terminal. Fresh 132 attempts, 130 terminal, two identical rank3 seat1 LabLean INVALID_TARGET errors at action 110 (off/defended). Diagnostic four attempts separate.

| Rank | LabLean off | LabLean defended | Glasses off | Glasses defended | Hoopa off | Hoopa defended |
|---|---|---|---|---|---|---|
|1|LWLWWW|LWLWWW|LWLLWW|LWLLWW|LWLWWL|LWLWWW|
|3|LU|LU|WW|WW|WW|WW|
|6|WW|WW|WW|WW|WW|WW|
|10|LW|LW|WW|WW|WW|WW|
|13|WW|WW|WL|WW|WW|WW|
|14|WL|WL|WL|WL|LL|WL|
|21|LW|LW|LL|LW|LW|LW|
|29|LW|LW|WW|WW|WW|WW|
|32|WW|WW|WW|WW|WL|WL|
|Fresh wins/attempts|14/22|14/22|15/22|17/22|15/22|17/22|

Rank1 blocks sorted numerically by seed then seat; other rows seat0, seat1. U is unresolved, never a win. Same defense-aware policy improves both challenger lists by two paired gains and no losses; unchanged LabLean has no reversals. The aligned deck manifests alter 0, 1, and 3 pre-shuffle slots, respectively. Common opening hands often match exactly; later search/shuffle trajectories still diverge. Do not compare as field rates.

Actual settlements:
- Glasses rank21 seed1774833422 seat1: three untooled Rondo KOs T13/15/17, six prizes; off lost. This is conversion policy, not glasses causality.
- Glasses rank13 seed2723184889 seat1: T4 untooled Rondo takes two prizes instead of loss; final win with opponent one remaining. Again not glasses causality.
- Hoopa rank14 seed381426058 seat0: T15 equipped Rondo 140×3 minus 80 predicted damage, actually takes two prizes from full Drago VSTAR. Followed by Squawkabilly and Budew KOs. Off lost. This is a genuine settled glasses route.
- Hoopa rank1 seed3763924602 seat1: T3 Rondo places 180 damage on Shadow Rider V, T5 bare Hoopa's 220 projected Evil Admonition takes three prizes on evolved VMAX. Opponent has five prizes left at candidate victory; off lost. Actual mirror contribution, not a universal counter.
- Legacy/defended diagnostic both 2/2; no result change.

## Concrete shared failure to repair

Rank1 seed1186910324 seat0: all three arms lose. In Hoopa defended trace, first player opponent settles two T1 Gate VMAX; candidate T2 deploys second V, attaches Psychic, Latias, Hood, uses Shadow Mist. T4 evolves both VMAX, uses two Doors and Fog for Psychic, then manual attachment, Float and Boss, passes; T6 and T8 also pass. Before opponent T9 attack, own Active VMAX has 1 Psychic + Hood, Bench VMAX 3 Psychic + Float Stone, Latias and Hoopa unpowered. Opponent has played Dimension Valley (so active only needs two to attack). The actual engine audit records both Doors, and tempo audit records Fog and manual attachment. The stranded active prevents access to the already funded bench and the Valley discount. Hood's protection was not needed for a visible mirror lock at T2. This suggests two separable interventions: preserve active Tool slot in ordinary mirror; redirect manual funding from inaccessible one-short bench VMAX to one-short active retreat geometry if no legal escape. Both are hypotheses, not proved by the losing trace. Native comparison below is the next test. No rank/seed or hidden deck access in policy.

Both challengers deserve further hard-opponent evaluation; not a final nomination. No qualified competitive rate. Missing ranks 23,25,28.
