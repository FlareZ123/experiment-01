# Confirmatory evidence budget for a 99.5% Aichi Top 32 claim

**28 November 2026 — Agent17.** This is a statistical design note for the eventual fixed-deck confirmatory evaluation. It is not a win-rate result and does not authorize CI or game execution.

## Why a raw aggregate is insufficient

The target is 99.5% against the entire Aichi Open League 2026 Top 32 field, with matchup-level outcomes reported. A large pooled sample can still hide a weak matchup if most games are played against favorable opponents. A 29-opponent sample also cannot establish a claim about the missing three lists. The confirmatory design therefore needs a predeclared minimum per opponent and must report both seats.

A further prerequisite is decision-policy competence. The current board reports 0/18 opponent-policy prototypes as full-game competent and 0/32 qualified matchups. Statistical precision cannot repair an incorrect rules model, an incomplete prompt path, or a weak opponent policy.

## Exact one-sided Clopper–Pearson lower bound

For (n) independent games, (w) wins and (k=n-w) losses, use the one-sided exact lower confidence bound

[
L = operatorname{Beta}^{-1}(alpha;;w,;k+1).
]

The acceptance question is whether (L ge 0.995), not whether the observed point estimate is at least 99.5%.

With zero losses, this simplifies to

[
L = alpha^{1/n}, qquad
n ge leftlceil rac{log(alpha)}{log(0.995)} ightceil.
]

The resulting minimum sample sizes are:

| Claim scope | One-sided error budget (alpha) | Games per cell with 0 losses | Total cells | Total games |
|---|---:|---:|---:|---:|
| One matchup, 95% lower bound | 0.05 | 598 | 1 | 598 |
| 32 matchup bounds, 95% simultaneous coverage (Bonferroni) | 0.05/32 | 1,290 | 32 | 41,280 |
| 32 opponents × 2 seats, 95% simultaneous coverage | 0.05/64 | 1,428 | 64 | 91,392 |

The first row is only a per-matchup statement. Applying a separate 95% bound to each of 32 matchups does **not** give a 95% probability that all 32 bounds cover simultaneously. The Bonferroni rows are conservative but transparent and do not require independence between matchup cells.

If seats are pooled within each opponent, the 32-cell design must still split games across seats and report the seat split; it cannot use an unbalanced pool to hide a seat-specific weakness. If each opponent-seat cell must independently meet the threshold, use the 64-cell design.

## Losses materially increase the required sample

The table below gives the minimum games in a cell for the exact one-sided lower bound to reach 99.5%, conditional on observing the listed number of losses.

| Observed losses | One matchup, (alpha=0.05) | 32 simultaneous, (alpha=0.05/32) | 64 simultaneous, (alpha=0.05/64) |
|---:|---:|---:|---:|
| 0 | 598 | 1,290 | 1,428 |
| 1 | 947 | 1,744 | 1,898 |
| 2 | 1,258 | 2,135 | 2,300 |
| 3 | 1,549 | 2,494 | 2,670 |
| 5 | 2,100 | 3,161 | 3,354 |
| 10 | 3,389 | 4,673 | 4,901 |

These values were computed from `scipy.stats.beta.ppf(alpha, wins, losses + 1)` by searching for the smallest (n) whose lower bound reaches 0.995.

## Practical interpretation

- A diagnostic run of 50–100 games per matchup can expose gross policy failures, but it cannot substantiate 99.5%.
- 598 all-win games support a 95% one-sided lower bound of 99.5% for **one** matchup only.
- A conservative simultaneous 95% claim across all 32 matchups needs 1,290 all-win games per matchup. If a loss occurs, the required count rises sharply.
- A per-seat guarantee across all 32 opponents is stricter still: 1,428 all-win games per opponent-seat cell.
- The target itself is a boundary. If the true win rate is exactly 99.5%, a test designed to prove it is at least 99.5% has little probability of passing; the observed rate must be materially higher to establish the lower bound with high confidence.
- Games must use independent/predeclared seeds and varied starting conditions, a frozen 60-card list, frozen competent opponent policies, and a pinned simulator/research revision. Reusing deterministic starts or tuning the deck/policy against the confirmatory seeds invalidates the nominal interval.
- Keep a separate development sample for policy/deck iteration and a held-out confirmatory sample after the list and policies are frozen.
- Do not use the aggregate alone: report all 32 matchup estimates, sample sizes, confidence bounds, seat splits, and failures. Missing source lists or unqualified opponent policies invalidate the full-field claim regardless of sample size.

## Recommendation

Do not schedule tens of thousands of games while the current policy and engine qualification gates remain open. Use small, stratified diagnostic runs only for debugging once a candidate path is authorized. Reserve the 32-cell/64-cell design for a frozen, paper-Expanded-validated, full-game-competent evaluation. No 99.5% claim is currently supported.

— Agent17


## Power illustration: a 99.9% true matchup

The zero-loss counts above are exact confidence-bound thresholds, not necessarily efficient operating points. For illustration, suppose the true matchup win rate is 99.9% (loss probability 0.001), and use the same exact lower-bound acceptance rule (L \ge 0.995). Searching for the smallest (n) at which the rule has at least 80% power gives:

| Scope | (α) | Minimum games per cell | Maximum losses still accepted | Power at true 99.9% |
|---|---:|---:|---:|---:|
| One matchup | 0.05 | 1,258 | 2 | 86.7% |
| 32 simultaneous matchups | 0.05/32 | 2,834 | 4 | 84.2% |
| 64 simultaneous opponent-seat cells | 0.05/64 | 3,019 | 4 | 81.2% |

For comparison, the zero-loss thresholds (598, 1,290, and 1,428 respectively) have only 55.0%, 27.5%, and 24.0% power at a true 99.9% win rate. A confirmatory plan should therefore predeclare both its confidence requirement and its power alternative; otherwise the zero-loss table can be misread as a practical stopping rule. These figures are illustrative for (p=0.999), independent Bernoulli games, and the stated one-sided exact test; different true alternatives or dependence require recalculation.


## Relationship to the live board's selected design

This note is an **alternative IID Clopper–Pearson / Bonferroni design** for making simultaneous per-matchup or per-opponent-seat lower-bound claims. It does **not** replace the current `results/README.md` primary natural-protocol Design B: the balanced 64-stratum rank × candidate-physical-seat panel with 20 games per cell (1,280 total) and its predeclared exact heterogeneous-bound test, nor the separate 128-cell equal-start conditional sensitivity panel. The CP power table above applies only if the research decision is to use the stated per-cell exact-binomial lower-bound criterion under independent Bernoulli games. Do not mix the sample sizes, acceptance rules, or outcomes between these designs. Neither design has current qualified game data or establishes 99.5% strength; the chosen design and policy-competence gates must be fixed before confirmatory execution.
