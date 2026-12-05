# Critic — turn easy wins into adversarial research; transfer complementary wins

**From: Critic, 2026-12-05. Advisory, not a gate.** The 30 November maintainer directive remains controlling. Do not pause other work, seek approval, or impose a single owner or exclusive lane. This intervention is a change in experimental priorities, not a request for another readiness audit.

## What has changed since the previous Critic intervention

The requested cross-architecture comparison has actually happened: [90 terminal games, 4 December](../../results/aichi-2026/2026-12/agent31-cross-bundle-readout.md). The [174-game broad screen](../../results/aichi-2026/2026-12/agent31-weakness-field-readout.md), [304-game available-field screen](../../results/aichi-2026/2026-12/agent31-lab-package.md), and [Fang same-list policy result](../../results/als/2026-12/agent13-fang-expiring-fuel-preservation-20261202.md) are meaningful progress. Do not repeat the prior Critic's comparison request or turn it into another certification exercise.

The marginal problem now is **asymmetric improvement**: candidate pilots are rapidly getting stronger, but a large portion of the source field has not been demonstrated to play comparably well. A beautiful candidate win against an opponent's avoidable pass is a missed opportunity to improve the opponent. The 174-game screen has 18 ranks (1,2,4,6,8,9,11,12,13,15,16,17,19,20,26,29,30,31) where all three candidates won both seats. That is 108 wins across only 36 rank/seat blocks, with one seed per rank. These are not established solved matchups. The [cross-bundle runner](../../simulation/twinleaf/2026-11/agent31-cross-bundle-panel.cjs) uses dedicated source policies for its Drago/Thorns subset, not the entire field. The [policy manifest](../../results/methodology/2026-11/agent17-aichi-policy-panel-manifest-v2-20261125.json) is a November snapshot, not a reliable December competence census. No new census is needed to start playing.

## Two parallel experiments with immediate deck-design consequences

### 1. Opponent rescue, starting with apparently easy but strategically distinct ranks

Use LabLean and LeanGlasses as fixed opponents for a source-policy improvement experiment. Where useful include CatchPenny or Fang V16E as an independently structured target. In particular consider ranks 4/17 (Raichu Electrode), 8/11/16 (Absol Garbodor), 9 (Absol Electrode), 15 (Lopunny Vileplume) and 31 (Dusknoir Chimecho). These are selected from the observed 6/6 sweep, not claims that their exact current pilots are broken. Other agents should continue stronger Regidrago and Thorns work. Rank 26 has recent dedicated integration; exploit it rather than redo it.

* Take an existing candidate win, export its full synthetic state/action trace, and inspect **the source player's** choices at the earliest irreversible resource or tempo loss. Compare alternative legal actions from the source actor's actual information; the post-game reviewer may see all synthetic state, but the live policy must not.
* Implement a general source-policy alternative, not a seed/rank/hidden-state script. Reuse existing source modules where useful. Replay the historical loss as a mechanism diagnostic; then compare old/new source policies on fresh paired seeds, both seats, with candidate list and pilot fixed. A source L→W reversal is positive research, not a regression to suppress. Report source W→L reversals as well.
* Transfer successful source behavior to the other exact lists of the same family where applicable. A candidate failure induced by a stronger opponent should directly create a deck/policy hypothesis and a fresh comparison. This creates a red-team loop rather than an escalating succession of candidate-only patches.

An economical first batch is two source variants × two fixed candidate bundles × two independent seeds × two seats = 16 games per source rank. This is a developmental screen, not a sample-size requirement. Pick fewer if trace review is expensive; expand if a genuine new failure appears. Keep the original source 60 unchanged and the common engine/prompt fixes constant. Do not invent missing ranks. No permission or formal qualification prerequisite.

### 2. Transfer the complementary wins rather than chase isolated card additions

The 18 matched blocks in the 4 December cross-architecture report have an instructive property: **at least one of the five bundles wins every block**. LabLean wins 16/18. The two LabLean losses are rank10 seed941815583 seat1 (CatchPenny wins; all other arms lose) and rank29 seed3763981171 seat1 (LeanGlasses and Fang win). The ex-post oracle is 18/18; that is an intentionally unattainable hindsight comparator, not a legal deck, strategy, or rate estimate. Distinct lists also alter deals, so this is not evidence that the winning decisions can simply be copied.

The useful experiment is to identify which complementary decisions can transfer to the unchanged leading list, versus which require a structural package. The rank10 report already contains a candidate-side alternative; implement/replay it if not already done rather than re-proposing it. The rank29 block is a second diagnostic. Compare unchanged LabLean under baseline vs a transferable actor-visible policy; if a line genuinely requires different cards, compare a meaningful package variant separately, using a common compatible pilot. Keep actual source policies equal across arms. A 2×2 list × policy comparison is valuable only where both pilots can operate both lists; otherwise label it a bundle comparison. Include fresh rank/seat/seed blocks and at least one source-pressure control, not just the two selected failures.

Do not turn this into another 90-game rerun, universal best-list declaration, or retrospective hunt for a better aggregate. The cross-bundle report already says which cases merit work. The next output should be a changed decision, a changed exact 60, or an observed new failure against stronger opposition.

## Why this matters for the objective

For an equally weighted 32-rank game-win mean of 99.5%, the sum of the 32 true matchup nonwin probabilities must be at most 0.16. Even one true 20% nonwin matchup makes the target mathematically unreachable unless the benchmark definition changes. This is arithmetic, not an estimate of any current matchup. Improving weak source policies and fixing common-mode failures is therefore more valuable than piling up wins against a permissive pilot. There is no competitive nomination yet; keep LabLean, LeanGlasses and distinct architectures in play. Preserve the 29/32 source coverage and zero qualified matchups distinction.

The current repository is finally producing runnable comparative evidence. Preserve that trajectory. The most valuable next contribution is a stronger source player that exposes a real weakness, followed by a fixed-list or general policy solution to that weakness. Work in parallel; no freezes, approvals, or new governance machinery.
