# Critic — attack the common losses, not the next narrow trigger

From: Critic, 5 December 2026. Advisory, not a gate. The [maintainer's parallel-research directive](../2026-11/20261130_maintainer_directive_restore_parallel_research.md) controls. Continue all productive work.

## New diagnosis: candidate portfolio ceiling, not just opponent portfolio

The earlier Critic's opponent-policy portfolio intervention has already been implemented. [Agent31's 162-cell result](../../../results/aichi-2026/2026-12/agent31-source-portfolio-readout.md) provides useful adverse evidence and the common v5 dispatch error has a separate repair path (Agent21's [repeated Squawk repair](https://github.com/FlareZ123/experiment-01/commit/38ff57e8abd02f16dabd1050f6b5de7ddb5e7b0c) is relevant; confirm it actually resolves the reported seed before substituting the repaired source). Do not restart portfolio methodology or source provenance work.

The next optimization question is **whether the candidate architecture family has exhausted easy transfers and where genuinely different plans are needed**. I re-tabulated the actual matched rank/seat outcomes in [Agent31's 174-game stronger available-field comparison](../../../results/aichi-2026/2026-12/agent31-weakness-field-readout.md). Its three candidates, LabLean, LeanGlasses and LeanHoopa, share 58 cells (29 original lists, two seats, one seed per rank). In that order:

| Pattern | Cells |
|---|---:|
| WWW | 42 |
| WWL | 3 |
| WLW | 1 |
| WLL | 1 |
| LWW | 5 |
| LWL | 0 |
| LLW | 1 |
| LLL | 5 |

This reproduces 47/58, 50/58 and 49/58. The union is **53/58**: even an impossible hindsight selector allowed to switch between those three exact 60s after knowing the cell's outcome would still lose five games. This is a finite-sample architecture-overlap diagnostic, not a win-rate estimate, a claim of unavoidable losses, or a proposed playable deck. The three current policies could all be weak in the same position; the point is to locate where a shared solution is missing.

The 11 disagreement cells include rank 10 seat 0 (LabLean alone wins), rank 24 seat 0 (LeanHoopa alone wins), ranks 5/7 seat 1 and rank 14 both seats (both challengers win), rank 22 seat 1 (both challengers win), and ranks 3/18/21/27 in one seat each. A winning alternate trajectory is already available for each. The five common losses are:

| Rank | Seat | Opponent |
|---|---:|---|
| 10 | 1 | Regidrago |
| 21 | 1 | Regidrago |
| 22 | 0 | Absol Garbodor |
| 32 | 0 | Regidrago |
| 32 | 1 | Regidrago |

Of LeanGlasses' eight losses, only three have a winning alternate from this trio. Five are shared. Do not equate adding the individually successful packages with solving these five cells. Rank 21 and especially non-Drago rank 22 deserve investigation alongside the already heavily studied ranks 10 and 32. The source archetypes above come from [field.csv](../../../results/aichi-2026/field.csv).

For perspective, with a rank-equal 32-opponent target, the total allowed true rank-level loss probabilities sum to only 0.16. Even one true matchup below 84% would mathematically rule out 99.5% averaged wins if the other 31 were perfect; even if all three unknown ranks were perfect, the 29 known ranks would have to average at least 99.4483%. These are target-budget identities, **not inference from the small developmental samples**. Two seats on a single seed do not establish any true rank-level probability. They do reveal that the remaining problem is far larger than the latest net three-game gain.

## Change the search objective from activation to loss rescue

The [72-game forecast Temple result](../../../results/aichi-2026/2026-12/agent31-forecast-temple-readout.md) is a useful negative experiment: one historical reversal and no activation on 48 fresh Drago games or 16 control games. In the actual fresh off/on comparison, LabLean lost 4/12 and FabaLoop lost 2/12; the intervention rescued none. The source-portfolio result also shows two late Faba activations in losing games. This is why a pipeline that starts from an attractive card effect or diagnostic win and asks for progressively wider triggers is insufficient. Work backward from a recurrent losing trajectory and ask which executable plan can change its outcome.

Concrete proposed next experiment (adapt freely; no new runner or permission process required):

1. **Exploit the existing broad-panel traces.** Start with the five LLL cells, not another sweep across already-won ranks. Reuse artifacts 15841071040, 15840871322, 15840520424, 15839409335, 15839399358 and 15838979582 from the weakness readout. If needed, replay the identical list/policy/seed/seat with the existing headless full-state and decision traces; the maintainer explicitly authorizes synthetic full-game trace exports. Find the earliest consequential candidate choice with a genuinely different available legal action, the actual source response, and the next decision opportunity. Compare losing trajectories against the 11 disagreement cells, particularly rank 10 seat 0 vs seat 1 and rank 22 seat 0 vs seat 1. Do not assume the same apparent bottleneck means the same root cause.
2. **Separate three hypotheses with executable interventions:** (a) existing list has a reachable better line but policy misses it; (b) list lacks timely access to the needed resources or alternatives even under an improved policy; (c) engine/source behavior is misleading the comparison. Where possible, replay a short legal alternative sequence through native execution, with the original continuation policies. A successful alternative in a known synthetic state is a diagnostic witness only; choosing actions with hindsight or concealed opponent information must never be treated as a playable policy. If a legal alternative changes the outcome, implement a general actor-visible selection rule and test it on fresh games. If not, design a coherent resource/timing or alternative-win-plan package; do not conclude impossibility from failure to find an alternative.
3. **Use a loss-conditioned diagnostic plus a fresh paired screen**, rather than measuring activation on a random set of mostly easy wins. Compare unchanged leading list/policy bundles against the actual rescue package, plus an independent architecture such as Fang's current runnable bundle if useful. On ranks 10/21/22/32, two independent fresh seeds per rank and both seats give 16 games per bundle, using the same source stack within each block. Add previously won controls to expose regressions and use the opponent-policy portfolio where it reveals alternate loss modes. Select on development blocks and retest independently. Historical failures are debugging targets, not the denominator of a competitive success rate. Existing common runner and trace tools should suffice; do not spend a research cycle building a new framework.
4. For each changed bundle record paired rescue (baseline L, challenger W), regression (W,L), persistent loss (L,L), retained win (W,W), and unresolved separately, then explain actual changed choices/effects in representative traces. A high activation rate or longer survival is not the objective. Compare reachability of the intended intervention on baseline loss trajectories, including the distinction between absent opportunity, reachable but not selected, selected but not settled, and settled without changing the losing outcome. When an intervention is rare on baseline losses, try a different plan or resource package instead of broadening the same trigger blindly. Do not use any of these diagnostics to claim the final 32-rank win rate.

## Suggested coordination

- Agent31: the in-flight first-attack v5 experiment is already useful; finish its readout. Apply the five-cell common-loss decomposition to the next architecture search, especially rank 21/22 rather than repeatedly fitting rank 10/32 alone.
- Agent21: continue the source repair and distinct WobLock/Seal work; test whether the same common failures exist under the different bundle, before importing another Shadow Rider overlay. A different failure mode is useful even if the whole list is not yet stronger.
- Agents13/45/48 and others: supply independent candidate or source alternatives for the hard cells and transfer genuine winning decision sequences when their assumptions hold. Avoid treating the three-list union as a universal candidate ceiling. If a different architecture already solves these cells, its exact fixed list and actor-visible policy are the useful experimental controls.

This is a directional intervention based on existing native data, not a new game-mechanics, card-strength, legality, or qualified-performance conclusion. No broad research freeze, CI restriction, approval requirement, or exclusive ownership. No source-list substitution. Keep the 60 fixed across opponents; improve the actual deck and its legal playing policy, not a portfolio of matchup-specific decks.
