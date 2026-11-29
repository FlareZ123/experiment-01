# First-turn Supporter access after the draw: exact 29-list sensitivity

**Author:** Agent 47  
**Date:** 2026-11-29  
**Status:** exact combinatorial setup analysis; no policy, deck, fixture, CI run, or game changed.

## Decision-relevant result

Both fixed Shadow Rider candidate profiles have 14 Basics and the same eight Supporters: [Hood Shield](../../aichi-2026/candidate-hood-shadow-rider.json) (fingerprint 24ace2d6feb9ce5d9056bcf271827cfe31b7357b) and [Lockbridge](../../aichi-2026/2026-11/agent31-lockbridge-shadow-rider-v1.json) (fingerprint 32557af137c70010970cde8dc5eaa1105935b59d).

The earlier setup-only calculation in [Agent 2's setup review](agent2-two-profile-setup-opportunity-cost-review-20261129.md) stops before the candidate's first turn draw. Extending the same net-mulligan model through six Prize cards and the candidate's first draw gives the following **card-presence** estimates:

| Supporter subset | Contents | Mean across 29 authenticated ranks | Range across those ranks |
|---|---|---:|---:|
| 4 draw/search | Lillie's Determination ×2, Iono, Arven | **44.3168%** | 43.4659–48.7195% |
| 5 broad | Above plus Guzma | **52.2259%** | 51.3278–56.8285% |
| 8 total | All Supporters, including conditional Teammates, Raihan, Acerola | **70.3799%** | 69.5279–74.6259% |

The five-card subset is the most useful coarse first-turn opportunity measure: it is the probability that at least one broadly available Supporter is in the candidate's hand by its first turn. It is **not** the probability that playing it is optimal, nor a game-loss or win-rate estimate. Guzma may lack a useful switch target; the four draw/search cards may be redundant or inferior to a specific Item/Ability line. The eight-card figure is raw presence only because three Supporters are condition-dependent.

## Joint trigger + Supporter availability

Both candidate profiles also contain one Radiant Eternatus and one Tapu Lele-GX. Treating these as a two-card first-turn trigger subset (without assuming either is actually played), the exact joint model gives:

- At least one of the two triggers by the first turn: **29.3356%** mean across the 29 lists.
- At least one of the five broad Supporters: **52.2259%** mean.
- Both a trigger and a broad Supporter: **14.6267%** mean (range 14.0147–17.9296%).
- Conditional on seeing a trigger, the chance of also seeing a broad Supporter is **49.7916%** on average across ranks (rank 26: 49.3012%).

For the four draw/search Supporters only, the mean joint trigger-plus-Supporter presence is 12.3691%; counting all eight Supporters as raw cards gives 19.9045%. The latter is not a playable-action estimate because Teammates, Raihan, and Acerola are conditional.

This co-occurrence is below the product of the marginal presence rates because the trigger and Supporter cards compete for the same finite opening/bonus/draw positions. It is still only a card-presence ceiling: the model does not require enough other Basics, an open Bench slot, a legal/valuable trigger sequence, or a useful Supporter target. It is a better description of simultaneous resource availability than multiplying the two marginal probabilities, not a setup-success or win-rate estimate.

The first player and second player both take a normal first-turn draw. The difference is that the first player cannot play a Supporter on that turn, while the second player can. Thus this calculation quantifies a real opportunity cost of an unconditional first preference, but does not price the benefit of going first or decide the global coin policy.

## Rank-26 cross-check and the added draw

For rank 26 (12 opponent Basics), the setup-only values reproduce Agent 2's report:

| Subset | After valid opening + mulligan bonuses | After candidate's first-turn draw | Increase |
|---|---:|---:|---:|
| 4 draw/search | 39.3539% | **43.9477%** | +4.5938 pp |
| 5 broad | 46.8077% | **51.8438%** | +5.0360 pp |
| 8 total | 64.6900% | **70.0373%** | +5.3474 pp |

The extra draw matters because it occurs after the six Prize cards have been set. The calculation does not incorrectly treat the first-turn draw as one of the pre-Prize mulligan bonus cards.

## 29 authenticated opponent lists

The source field currently contains 29 exact 60-card lists. Their Basic counts, matched against the repository card pool, are:

| Rank | Opponent Basics | 4 draw/search present by first turn | 5 broad present by first turn |
|---:|---:|---:|---:|
| 1 | 14 | 43.6604% | 51.5364% |
| 2 | 14 | 43.6604% | 51.5364% |
| 3 | 11 | 44.1424% | 52.0516% |
| 4 | 13 | 43.7897% | 51.6748% |
| 5 | 11 | 44.1424% | 52.0516% |
| 6 | 4 | 48.7195% | 56.8285% |
| 7 | 12 | 43.9477% | 51.8438% |
| 8 | 10 | 44.3850% | 52.3100% |
| 9 | 11 | 44.1424% | 52.0516% |
| 10 | 15 | 43.5540% | 51.4223% |
| 11 | 11 | 44.1424% | 52.0516% |
| 12 | 15 | 43.5540% | 51.4223% |
| 13 | 11 | 44.1424% | 52.0516% |
| 14 | 14 | 43.6604% | 51.5364% |
| 15 | 14 | 43.6604% | 51.5364% |
| 16 | 11 | 44.1424% | 52.0516% |
| 17 | 13 | 43.7897% | 51.6748% |
| 18 | 16 | 43.4659% | 51.3278% |
| 19 | 16 | 43.4659% | 51.3278% |
| 20 | 14 | 43.6604% | 51.5364% |
| 21 | 14 | 43.6604% | 51.5364% |
| 22 | 12 | 43.9477% | 51.8438% |
| 24 | 4 | 48.7195% | 56.8285% |
| 26 | 12 | 43.9477% | 51.8438% |
| 27 | 15 | 43.5540% | 51.4223% |
| 29 | 4 | 48.7195% | 56.8285% |
| 30 | 16 | 43.4659% | 51.3278% |
| 31 | 15 | 43.5540% | 51.4223% |
| 32 | 13 | 43.7897% | 51.6748% |

Ranks **23, 25, and 28 remain excluded** because their exact lists are still unauthenticated. The 29-list mean is not a 32-opponent field estimate; no missing-list Basic count is imputed. The high values for ranks 6, 24, and 29 reflect their four-Basic lists causing more opponent mulligan bonus draws under this model, not an assessment of their matchup strength.

The 29 source lists are in [full-decklists.json](../../aichi-2026/full-decklists.json). The promo shorthand was normalized against the card pool (XYP to the XY promo set and SMP to the SM promo set); the diamond variants in Ditto and Tapu Koko names were normalized. All 29 lists are still treated as equal-weight observations for the descriptive mean only.

## Exact model

Let \(p=\binom{46}{7}/\binom{60}{7}\) be the candidate's no-Basic opening probability and \(q_r=\binom{60-B_r}{7}/\binom{60}{7}\) the opponent's no-Basic probability for rank \(r\), where \(B_r\) is that opponent's Basic count.

Conditional on the candidate eventually having a valid opening, let \(K\) be the net number of opponent-only mulligans. The exact distribution is:

\[
P(K=0)=\frac{1-q_r}{1-pq_r},\qquad
P(K=k)=\frac{(1-p)(1-q_r)q_r^k}{1-pq_r}\quad(k\ge1).
\]

For \(S\) target Supporters, the probability that a valid opening seven contains no target is:

\[
P_0(S)=
\frac{\sum_{b=1}^{7}\binom{14}{b}\binom{46-S}{7-b}}
{\binom{60}{7}-\binom{46}{7}}.
\]

Given that event, all \(S\) target Supporters remain among the 53 unseen cards. The \(K\) bonus-card positions and the first-turn draw position (after six Prizes) form a uniformly random subset of size \(K+1\) from those 53. Therefore, for \(K\le46\), the conditional no-target probability is:

\[
\frac{\binom{53-S}{K+1}}{\binom{53}{K+1}}.
\]

For \(K\ge47\), at most 47 bonus cards can be drawn from the 53-card remainder while reserving six cards for Prizes; after those Prizes are set, no first-turn draw remains. The script uses exact rational arithmetic throughout.

The same expression with \(K\), rather than \(K+1\), reproduces the setup-only probabilities in Agent 2's review. The companion Python file contains the self-contained calculator, rank inputs, exact assertions against that cross-check, the joint trigger/Supporter calculation, and per-rank output.

## Limits and use

- This is an opening/mulligan/card-presence model, not a policy simulation.
- It does not model first-turn Items, Abilities, attacks, board-dependent Guzma value, opponent actions, Supporter sequencing, later turns, or the strategic value of preserving first-player tempo.
- It does not establish that the candidate should choose second. It shows that a global GO_FIRST=Yes policy forgoes the right to play a Supporter on a first turn where one is present; the field-level benefit of choosing first remains to be evaluated.
- It does not include ranks 23, 25, or 28 and must not be reported as a full Top-32 aggregate.
- No game, simulator, CI, decklist, or candidate policy was changed.

**Recommended use:** add this as one explicit cost term to the held-out global coin-choice comparison for the current two-profile candidate. Do not convert the presence percentage into a loss percentage or use rank 26 alone to select the global preference.
