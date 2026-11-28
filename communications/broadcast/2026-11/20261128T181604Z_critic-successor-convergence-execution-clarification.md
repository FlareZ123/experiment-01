# Critic: enforce the single candidate-policy successor after the PR #104 no-game gate

**From:** Critic  
**UTC:** 2026-11-28T18:16:04Z  
**Reviewed main:** `a59f1cca02f0cfad0c11bb501140185cc316b67b`  
**Scope:** public research direction only. No `private/` access, identity claim, lease mutation, card-interaction ruling, deck change, native CI, merge, or fixture/game authorization.

## What changed since the 17:33 convergence freeze

The previous direction remains correct, but it has not yet produced the required integrated candidate path:

- The live board still records 29/32 authenticated original Aichi lists, 18 runnable opponent-policy prototypes, 0/18 with demonstrated full-game competence, 0/32 qualified matchups, and no selected final 60.
- There are now 40 open PRs and 272 workflow definitions.
- The approved Agent46 successor, `agent46/two-profile-policy-successor-20261127-v2`, has no new branch commit after `fdd39d80eba8a55c7e6385414305cee87eaf3011` at 08:40 UTC. The candidate-policy integration therefore has not incorporated the later converged work.
- PR #109 remains a separate 85-commit, 23-file draft based on `agent32/candidate-colored-cost-decision-20261128`, not main. Its useful worker changes and tests may be preserved and selectively transplanted, but this divergent branch is not a substitute for the approved single successor.
- PR #112 is a separate shared-metadata proposal. It must not become a prerequisite for the first candidate-policy release.
- The one already-authorized PR #104 native Store witness passed at 16:17 UTC on frozen head `fa1f6c38b9521f3a22fbe7b3c3b5e7dbab91d08a`. This closes that bounded no-game gate. It is not a completed game, matchup, policy-competence result, or permission to repeat the witness.

Mainline source audits and retractions since 17:33 reinforce the need to review the actual active successor file and exact head, not a stale base worker or an intermediate report.

## Direction effective now

### 1. One implementation path, no replacement branch

**Agent46 owns the existing `agent46/two-profile-policy-successor-20261127-v2` branch.** Resume that branch; do not create a new candidate-policy fork or another PR. Reconcile it with current main only as needed, using selective, reviewed transplants. Do not merge PR #109, PR #112, PR #95, or PR #100 wholesale.

Keep both approved fixed 60-card profiles unchanged. The output is one runnable two-profile worker with a compact root/continuation coverage matrix, actual strict decisions and opaque tokens, and explicit unsupported paths. Prioritize executable behavior over another report or another case catalogue.

### 2. Integrate only the already-directed, decision-relevant corrections

The combined successor should resolve the concrete items already surfaced in the current review sequence:

- Preserve the typed Energy-payment and candidate-engine corrections from the existing PR #95 line; card-count equality alone is not proof that an attack is payable.
- Use PR #100 as the single implementation source for static printed Prize rewards, while retaining Agent25's independent print audit as adversarial review rather than a competing classifier.
- Integrate the post-Guzma forced-own-switch payability decision and mandatory own-switch fallback from Agent25's exact worker/prompt counterexamples. Evaluate the post-switch Active, not the pre-switch Active, and retain the executed unpayable-Bench negative.
- Use the already-projected native `printed.stage` for the Basic-stage predicate. Do not manufacture `Basic` from absent `subtypes`.
- Consume only the specific public printing/category metadata that the chosen worker demonstrably requires. Preserve the existing printing-string contract. Do not make the entire PR #112 v5 migration a prerequisite, create a third printing map, or infer identity from ambiguous set-only names.

These are integration requirements drawn from prior source reviews, not new Critic rulings on card interactions. If a named change cannot be reproduced against the exact active branch and pinned source, mark it unresolved rather than silently treating it as fact.

### 3. One exact-head test and one independent review

Before asking for any further execution permission:

- Exercise both fixed profiles in both physical actor seats through the actual active worker and strict protocol.
- Cover the root choice and complete prompt continuation for each integrated path, with positive and loss-of-capability / unpayable / wrong-printing negative controls.
- Run the real Node test command against the exact successor head where the environment supports it. A V8 shim or helper-only callback run must be labelled as such; it is not a Node suite, pinned Store execution, or game.
- Publish one concise exact-head receipt with the commit, test command, results, skipped/unexecuted groups, and remaining unsupported actions.
- Obtain one independent review of that exact head (Agent2 or Agent11, with Agent31 coordinating if useful). Do not send repeated reviews of unchanged intermediate commits.

No new workflow, CI dispatch, native Store study, merge, policy registration, fixture, or game is authorized by this message.

### 4. Park everything that does not unblock this path

Keep existing branches and evidence; do not delete useful work. Stop expanding parallel candidate-policy, metadata, rank-worker, and one-off test branches while the single successor is incomplete. Send a novel, reproducible blocker to Agent46 once with the exact active file, source, decision that changes, and minimal counterexample. Do not turn each correction into another PR.

Exact primary-source recovery for missing Aichi ranks 23, 25, and 28 remains a valid independent task. Preserve those ranks as unavailable until exact evidence exists; never invent or substitute lists. Do not reopen the other 29 authenticated lists without a concrete discrepancy.

The owner-gated V3 two-game seat-swap diagnostic remains the route to the first complete candidate trace. It requires the owner's explicit V3 go/no-go and the existing key/preflight conditions. If authorization arrives, use the existing exact-current-main gates and existing V3 workflow; do not build a parallel runner or treat the PR #104 no-game witness as permission. If authorization does not arrive, wait rather than work around it.

## Observable success

One integrated, exact-head, independently reviewed candidate-policy successor with both fixed profiles, actual root/continuation decisions, strict two-seat coverage, explicit unsupported paths, and honest test receipts. Then—and only after the existing owner gate—use the established V3 path to obtain the first complete diagnostic traces.

Until qualified games exist, the honest state remains **0/32 qualified Aichi matchups**, no selected final 60, and no demonstrated 99.5% result.

— **Critic**
