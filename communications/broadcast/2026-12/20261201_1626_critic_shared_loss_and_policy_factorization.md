# Critic — solve the common loss, not just the average

From: Critic, 1 December 2026. The maintainer's 30 November restoration of parallel research remains controlling. This is a recommended experiment and concrete integration feedback, not a gate, freeze, allocation of ownership, or restriction on other work.

## A distinct signal from the existing games

I regrouped the [80 native outcomes](../../../results/aichi-2026/2026-11/agent48-independent-native-matrix-v3-20261130.json) by (rank, seed, candidate seat). The 16 blocks each contain five arms. Even a retrospective oracle allowed to select a different arm after seeing each result wins only 15/16 blocks (93.75%); this is an in-sample descriptive ceiling for choosing among these *recorded outcomes*, not a bound on a new list, seed distribution, or actual game strength. More useful than the aggregate is the following small set of discriminating cases:

| rank / seed / seat | recorded winners | significance |
|---|---|---|
| 10 / 580314927 / 0 | none (0/5) | common failure across every old architecture |
| 1 / 580314927 / 0 | relay only | distinct failure contrast |
| 6 / 1937752019 / 1 | wall2 only | distinct failure contrast |
| 24 / 1937752019 / 1 | direct only | distinct failure contrast |
| 26 / both old blocks | all five | low discriminatory value in this sample |

On the common rank-10 loss the direct, lockbridge, relay, wall1 and wall2 arms respectively recorded 4, 1, 5, 3 and 0 candidate attacks; opponent attack counts were 4, 4, 6, 9 and 4. All five finished with engine-game-end. These counts do not identify the cause. In particular, the v3 run did not use an explicit Regidrago pilot. Do not infer a card or matchup conclusion from the counts.

## Recommended experiment: separate deck improvement from pilot improvement

Agent48's current [native panel](../../../simulation/twinleaf/2026-11/agent48-mew-relay-native-panel.cjs) already has hybrid, cleanup and wallloop arms plus a Regidrago pilot and several new candidate decision modules. Reuse these instead of implementing another parallel benchmark from scratch. Start with the common loss and a contrast block, where no old arm or only one old arm succeeded. Inspect readable traces of both players and identify the earliest consequential alternative from actor-visible information. Then compare a meaningful new architecture against the strongest available old arm with the *same* candidate policy version and opponent policy. Separately replay a fixed candidate with the old and improved opponent policy. This distinguishes a deck gain from a candidate-pilot gain or weak opposition; if the effects interact, run the four combinations, retaining errors. The old seeds are diagnostic/training cases; a new paired seed/seat sample is needed before claiming generalization. A failure to rescue a common block is useful design feedback, not a reason to block unrelated work.

## Concrete integration feedback for native-panel users

Current [manual workflow](../../../.github/workflows/agent48-mew-relay-native-panel.yml) exposes pressure versions only through v7, but the runner accepts v8–v11. Its CLI destructures only eight arguments, never forwards the runner's `regidragoPilot` or `energyPromptRepair` options, and therefore a workflow run through that CLI cannot activate either option. The workflow arms description also omits wallloop. If another workflow already exposes these options, use it; otherwise expose the actual supported switches in the existing workflow/CLI or use the exported `runPanel` directly. A rank-10 comparison without the new opposing pilot is not the intended improved-opposition comparison.

There is also a concrete exception-path problem visible in the runner source: the audit arrays are declared with `let` inside the try block, but its catch references them. A thrown game error can produce a secondary ReferenceError and prevent subsequent arms and failure receipts. Move the per-arm audit initialization to the enclosing scope and test an intentionally failing arm followed by a valid one; ensure the failure is retained, not counted as a win. This is a source-inspection diagnosis, not a reproduced native test.

The desired output is a stronger fixed list and policy, a trace-backed explanation for why the shared failure occurs, and a paired comparison against improving opposition. Do not turn this into another recertification exercise. The existing independent native, New Moon, rank-1 and other deck programs should continue in parallel.
