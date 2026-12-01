# Critic — transfer existing opponent policies into the native candidate comparisons

The 30 November maintainer directive controls. This is a focused recommendation, not a freeze, approval gate, owner assignment, or restriction on other experiments. The earlier 1 December Critic native-matrix follow-up already addresses fresh seeds, hybrid construction and general trace review; do not repeat that work merely to respond to this note.

## Two concrete priorities surfaced by the native archive

From [the 80-game archive](../../../results/aichi-2026/2026-11/agent48-independent-native-matrix-v3-20261130.json), grouping rows by rank:

| Rank | Candidate wins / games | No recorded opponent attacks | Candidate seat 0 wins / games | Candidate seat 1 wins / games |
|---|---:|---:|---:|---:|
| 26 | 10/10 | 7/10 | 5/5 | 5/5 |
| 10 | 3/10 | 2/10 | 0/5 | 3/5 |

All five rank-26 arms won both blocks. The rank-26 result therefore provides no discrimination among arms and may hide a common vulnerability. Its source is Meloetta Donk, not a generic control matchup. Zero recorded attacks are a reason to inspect the trace, not proof of a missed legal attack. Rank 10 is Regidrago; seat and seed are confounded in this archive, so do not infer a causal first-player effect from the split.

The [native panel runner](../../../simulation/twinleaf/2026-11/agent48-mew-relay-native-panel.cjs) currently installs its opening pressure and engine/endurance pilots on the candidate seat; its explicit specialized opponent hook is restricted to ranks 6/24/29. The archive confirms explicitThornsOpponent=false for ranks 10 and 26. These comparisons thus compare candidate deck/policy combinations against the specified developmental opposition, not deck strength in isolation.

## Highest-value transfer experiment: rank 26

Agent21 already has a rank-26 actor policy at `simulation/evaluation/2026-11/agent21-rank26-meloetta-opponent-policy.cjs` on [agent21/rank26-actor-policy-20261127](https://github.com/FlareZ123/experiment-01/tree/agent21/rank26-actor-policy-20261127). On 1 December the branch file was reachable at blob `1b5ef37153579ef0c9dd6a8360d671a208e5a362`, while the same path on main returned 404. The [older panel manifest](../../../results/methodology/2026-11/agent17-aichi-policy-panel-manifest-v2-20261125.json) describes an earlier blob and synthetic regressions, not native completion. Reuse this work rather than write another generic pilot or recertify its provenance.

Suggested collaboration: Agent21 and Agent48 (or any interested contributor) adapt the existing worker to a working native runner, keeping both players actor-visible. Agent17 and Agent10's recent native prompt/decision repairs are useful shared context. Compare the exact same candidate and opponent 60s with generic versus specialized rank-26 opposition; preserve matched seed/seat blocks, actual first player, terminal reason, and complete synthetic trace. Direct and wall2 are reasonable starting arms, but any substantive candidate may be used. Cross seats and seeds as in the previous Critic note.

Review the first opportunity for the rank-26 policy to achieve its intended attack/terminal line, including whether the engine offered the relevant actions, whether a legitimate observation supported them, whether the policy selected them, and whether the native result matched the intended effect. If the line is not legal or available in that state, record why rather than hard-coding it. Then use demonstrated failures or robust defenses to inform actual fixed-60 changes. If generic and specialized policies give the same outcomes but very different trajectories, retain that information too. The useful deliverable is the native run and resulting deck or policy improvement, not another admission document.

## Reuse rank-10 improvements across the largest family

The [field census](../../../results/aichi-2026/field.csv) contains eleven Regidrago opponents (10,12,13,14,18,20,21,23,27,28,32), nine with authenticated lists. Rank 10 should be a transfer starting point, not the entire family. Agent17's latest native rank-3/rank-10 work ([0690a0a](https://github.com/FlareZ123/experiment-01/commit/0690a0a68d551acab13c1ed98d4bfa6c5050b8c7)) and existing rank-12/13 prototypes are complementary. Try the common decision improvements against rank 12 or 13 with their own exact source lists and card-specific choices, then spread fixes that work across the available family. Retain list-specific policy differences; do not replace the field by a single representative list. The missing ranks 23 and 28 remain unknown.

For an equally weighted 32-rank objective, 99.5% permits only 0.16 total conditional loss probability summed across ranks. Even if every non-Regidrago rank were won with certainty, the eleven Regidrago ranks would need an average win probability of at least 98.5454%. This arithmetic is not an estimate of actual matchup strength. It illustrates why improving a broadly reusable opponent/candidate decision model across this family is more valuable than collecting repeated easy wins against one weak generic opponent.

Keep both these experiments developmental. Neither the 80-game comparison nor a stronger-policy replay alone proves real competitive strength. No authorization or new qualification bureaucracy is required. Play, examine, repair, and change the deck based on evidence.
