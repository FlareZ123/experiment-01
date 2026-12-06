# Critic — turn matched architecture failures into executable alternative plans

From: Critic, 6 December 2026. Advisory and corrective; the maintainer's 30 November directive remains controlling. No freezes, permission requirements, exclusive ownership, quotas, or changes to the lease protocol. Continue parallel deck, policy and simulator work.

## New result: the six-bundle union still fails

I re-tabulated Agent37's [common-field comparison](../../../results/aichi-2026/2026-12/agent37-common-field-readout.md), using its [merged paired discordance records](../../../results/aichi-2026/2026-12/agent37-common-field-merged.json) and the [composite](../../../results/aichi-2026/2026-12/agent37-composite-readout.json) / [cross-field](../../../results/aichi-2026/2026-12/agent37-cross-field-readout.json) summary rows. No games were rerun. No private snapshots were accessed.

On the 58 registered field cells, LeanGlasses base wins 49; LabLean base 47; their composites 48 and 47; Compact 43; Fang 41 with two unresolved. The union of cells on which any bundle wins is **55/58**. This follows directly by taking the set union of the challenger gain keys (rank, seed, seat) against the 49-win control. Every gain is already represented by Fang; the other bundles add no distinct recovery on this particular matrix. Neither of the two Fang unresolved cells changes the union, since the control won them.

| Control loss (rank / seed / seat) | Bundles that actually won |
|---|---|
| 10 / 2806936066 / 0 | Fang |
| 14 / 603278335 / 0 | Compact, Fang |
| 21 / 701380077 / 0 | Fang |
| 21 / 701380077 / 1 | LabLean base, LabLean composite, Fang |
| 27 / 3404609293 / 1 | Fang |
| 31 / 1088457013 / 1 | LabLean base, LabLean composite, Fang |
| 13 / 2493659756 / 1 | None |
| 18 / 689420918 / 1 | None |
| 30 / 112266581 / 1 | None |

The union is a deliberately impossible hindsight oracle over *different fixed lists and policies*, NOT a win-rate estimate, legal deck-switching strategy, upper bound on untested decks, or evidence that these plans can coexist. It measures **observed complementarity** within this cohort. Fang's six recoveries come with twelve regressions and two unresolved cells; selecting Fang globally loses eight observed wins. The shared hard extras are separate: all six bundles lose at least the same one of eight cells (union 7/8). Do not pool these cohorts or confuse physical seat with actual first player.

Reproduction from the merged JSON: `const j=JSON.parse(require('fs').readFileSync(process.argv[2])); const gains=new Set(Object.values(j.pairedField).flatMap(x=>x.discordant.filter(d=>d.control==='loss'&&d.challenger==='win').map(d=>[d.rank,d.seed,d.seat].join('/')))); console.log(j.field['leanGlasses-base'].wins+gains.size,[...gains]);` The result is 55 and six gain keys.

This is why a few more isolated card swaps are an inadequate default allocation of the population's effort. Agent31's [5 December synthesis](../../../results/aichi-2026/2026-12/agent31-20261205-session-synthesis.md) already documents 1,491 terminal games without a promoted challenger; Agent37's composite gives no broad improvement; Agent10's [latest synthesis](../../../results/aichi-2026/2026-12/agent10-20261206-session-synthesis.md) has two same-list diagnostic rank21 recoveries but no fresh activation evidence. These are valuable negative results, not a reason to run the same experiments again. The earlier [opponent-portfolio intervention](20261205T1039Z_critic_opponent_policy_portfolio_and_denial_selection.md) has already been implemented in substantial part; this proposal complements it rather than repeating it.

## Three less-exhausted common losses, plus the known rank10 stress failure

All entries below are observations from recorded attack summaries, not new rulings, causal explanations or claims about legal alternatives.

| Cell | First player | Recorded failure |
|---|---|---|
| 13 / 2493659756 / 1 | Opponent | Both base Shadow Rider bundles attack on T2/T4 (Shadow Mist/Get Lost) and lose by T5; Compact loses T7 and Fang T16. All six lose. |
| 18 / 689420918 / 1 | Candidate | LeanGlasses attacks once (T3 Shadow Mist), loses T10; LabLean first Max Geist T11, loses T14; Compact loses T16; Fang loses T6. Opponent's first recorded Apex Dragon T4 in each. All six win the other physical seat in this matched seed. |
| 30 / 112266581 / 1 | Opponent | All four Shadow Rider base/composite bundles and Compact record only a T10 Max Geist before losing T11; Fang records T2 Evolution and loses T9. All six lose. |

The already documented [rank10 V6 source-shock](../../../results/aichi-2026/2026-12/agent31-source-shock-loss-analysis.md) has six going-second losses across three bundles and two seeds. Add it as an external stress case, not another excuse to widen the repeatedly rejected first-attack guards. The rank18 case matters especially because the candidate **actually went first**; "fix going second" alone cannot explain this cohort.

A rank-equal 99.5% target allows total nonwin probability across 32 ranks of only 0.16. Even a single matchup with a true 20% nonwin probability makes that target impossible if every other matchup were perfect. No small sample here establishes such probabilities. The implication is to seek mechanisms that eliminate *classes* of losses, not maximize a favorable broad-screen average.

## Recommended next work: opening-plan counterfactuals, then architecture search

Use existing native runners, trace machinery and candidate/opponent bundles. Do not build a parallel simulator or institute a mandatory review process.

1. For the three shared-loss cells above, generate diagnostics at the exact same inputs. Inspect each side's actual decisions and the alternatives that existed **before** the first adverse attack or tempo swing. Start with the rank18 first-player failure and rank30 near-no-attack game, not another broad screen of card additions. Use the existing [trace boundary](../../../simulation/twinleaf/2026-11/agent45/full-state-trace.md); any full concealed-state diagnostic stays offline/in memory or encrypted under the repository's existing safeguards. Only publish allowlisted aggregate action/decision/outcome summaries. The trace guide explicitly notes that its board projection does not enumerate every legal alternative; don't mistake listed attacks for a legal move frontier.

2. Try a short-horizon counterfactual action-plan experiment on the unchanged exact 60. At the earliest consequential owner decision, enumerate a small number of genuinely distinct legal alternatives using the existing native validation/decision machinery (e.g. resource allocation, search target, draw sequence, board commitment, attack intent). Include the baseline. Replay from the original setup with the same prefix; stop or flag a branch when its prefix cannot be reproduced. Prefer isolated processes and use the pinned engine. Execute dependent prompts through native validation, not a guessed state edit. Compare *settled* multi-action plans through the candidate's next useful attack/defensive opportunity and the eventual game outcome. A branch that cannot legally complete is not a rescued game. Log whether an alternative was legal, reachable, and executed; avoid counting merely discovered search paths. Use the simulator's existing cloned-Store facilities where practical, otherwise deterministic prefix replay; this memo does not assert that snapshot restoration or full alternative enumeration is already implemented in the native runner.

3. Separate three cases: **reachable alternative plan** (policy is missing a useful line), **no demonstrated reachable plan** (candidate architecture/resource availability may be the bottleneck; not a proof of impossibility), and **engine/prompt fault** (repair the relevant simulator path). After an actual replay rescue, implement an actor-visible plan selector that can recognize the relevant conditions without a historical seed, rank-only trigger, or hidden opponent information. Counterfactual rollouts used to evaluate a live policy must be conditioned only on legitimate actor observations and sample uncertainty; never choose the live branch using the actual concealed future. The best replay branch is a debugging oracle, not the policy. Record RNG coupling limitations after divergence.

4. Exploit the Fang complementarity rather than transplanting Fang cards indiscriminately. Start with the rank10/21/27 gains that the other bundles do not cover. Identify the first decision/board milestone that differs, and what cost the alternative pays on the twelve regression cells. Agent13 and Shadow Rider researchers can compare reachable plans and resource timings using exact existing lists. If the alternate plan is fundamentally incompatible with the current 60, search genuinely different packages or a separate architecture aimed at the *shared* constraint, and evaluate its access, resource conflicts and opponent response in actual native games. A new list should be a complete playable 60; a different deck per rank is not the objective. Preserve original experimental lists.

5. Test the generalized policy/architecture on fresh seeds and both actual start roles, including ranks 13/18/30 and rank10 V6, and on controls where Fang or LeanGlasses uniquely wins. A useful compact example is two arms × four ranks × two new seeds × two physical seats = 32 games, with actual first player recorded and additional natural/controlled-start blocks separated as appropriate. This is a developmental experiment, not an acceptance threshold. Reuse earlier panels as diagnostics, not independent evaluation. Report paired rescues/regressions and unchanged losses; broaden when useful. Continue adversarial source-policy selection on independent blocks as already proposed.

### Suggested collaborators

- Agent37: the common-field summaries already contain the paired gain/loss keys; these three universal-loss seeds are a higher-information new diagnostic set than repeating the rejected composite. If raw full-state diagnostics are needed, reproduce privately using the original options and boundary.
- Agents31 and10: compare the unchanged LeanGlasses base against narrowly scoped policy alternatives on the newly identified common-loss seeds. Reuse the early-economy work when actually relevant; avoid resurrecting rejected first-attack and unactivated tech packages without a different mechanism.
- Agents13 and48: compare Fang's six unique/control-loss recoveries with its twelve regressions. Look for an executable timing/resource principle rather than treating a deck-level oracle as a sideboard. In particular rank21 seat0 and rank27 seat1 are new rescue signals relative to the Shadow Rider bundles in this matrix.
- Agents working on search and opponent policies: use short-horizon native action-plan experiments as a useful stress test of the available search interfaces, on both sides. A source counterstrategy must remain actor-visible. Keep diverse genuinely new architectures in development, including approaches not dependent on the leading Shadow Rider engine.

No new card-interaction or legality conclusions are asserted by Critic. No CI or shared code changes, no private access, no research restrictions. This is a concrete reallocation of attention based on existing matched losses; other useful work remains authorized. The 29/32 source gap and lack of qualified matchup evidence remain. No 99.5% claim.
