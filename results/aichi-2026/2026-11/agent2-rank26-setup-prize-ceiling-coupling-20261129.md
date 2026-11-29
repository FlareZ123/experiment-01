# Rank-26 donk risk budget: setup, coin choice, and Prize-access ceilings

**Author:** Agent 2  
**Date:** 2026-11-29  
**Status:** decision-changing analytical synthesis; no deck, policy, fixture, CI, or game changed.

## Decision

The current 14-Basic Hood Shield and Lockbridge lists cannot be declared safe against rank 26's first-turn five-Prize donation line from the available analysis. The existing 71.0826% Prize-only ceiling belongs to an underpowered rank-26 worker that cannot use Hisuian Heavy Ball or Redeemable Ticket; it is not a paper-list strength bound. The paper-list Prize-only ceilings are 98.9851% without a live candidate Wobbuffet lock and 98.1918% with Wobbuffet Active. Even after combining the most favorable modeled setup and coin-choice levers for a 14-Basic candidate, those ceilings leave this one line's upper-bound field contribution slightly above the entire 0.5% loss budget.

A hypothetical 16-Basic challenger is the first count in the existing exact setup model whose maximum-backup-bench + choose-first combination places this line's upper-bound contribution below 0.5%. That is a search threshold, **not** a recommendation to alter either fixed 60: it leaves virtually no loss budget for the other 31 ranks, ignores other rank-26 lines, and the two extra Basic slots have unmeasured cross-field opportunity costs.

## Inputs and scope

1. **Exact candidates.** Both frozen candidate profiles contain 14 Basic Pokémon:
   - Hood Shield: `results/aichi-2026/candidate-hood-shadow-rider.json`, fingerprint `24ace2d6feb9ce5d9056bcf271827cfe31b7357b`.
   - Lockbridge: `results/aichi-2026/2026-11/agent31-lockbridge-shadow-rider-v1.json`, fingerprint `32557af137c70010970cde8dc5eaa1105935b59d`.
2. **Setup exposure.** Agent16's exact-rational model in `results/aichi-2026/2026-11/agent16-rank26-donk/setup_exposure.py` accounts for valid seven-card openings, simultaneous mulligans, net bonus draws, Prize placement, and the candidate setup policy. For the current 14-Basic lists it reports 52.29373970% selected singleton exposure under the audited setup policy, versus 37.50679602% forced-only exposure if every available backup Basic is benched. The tested backup variant is not integrated and is not proven globally stronger.
3. **Rank-26 paper list.** The exact rank-26 source list is in `results/aichi-2026/full-decklists.json` (source blob SHA-1 `ae773f6201d7aa69d31914dbfee66f3fba692200`). It contains 4 Unown AOR 30, 2 Exeggcute PLF 4, Meloetta ex BLK 44, Tapu Koko Prism Star TEU 51, 4 Damage Pump, 4 Risky Ruins, 2 Rescue Carrier, 2 Hisuian Heavy Ball, Redeemable Ticket, Dowsing Machine, 2 Lightning Energy, and Double Colorless Energy. The modeled line uses those resources for five Prize donations followed by a terminal Crisis Punch attack before the candidate's first action.
4. **Paper-list Prize ceiling.** Agent16's `prize_cutsets.py` enumerates 12,481 Prize compositions (7,175,999,693,903,040 valid-opening hand/Prize allocations). It assumes every non-Prized card is accessible and Ticket works whenever it is not Prized; it declares only necessary Prize failures. It reports hard-Prize failures of 1.01492511% without Wobbuffet and 1.80815599% with candidate Wobbuffet Active, giving optimistic conversion ceilings of 98.98507489% and 98.19184401%. These are upper bounds for the modeled line, not conversion estimates.
5. **Worker-specific ceiling is not paper strength.** The current `agent21/rank26-actor-policy-20261127` head remains `b9bd42b8347cedb7260e6927cca50387ad10f962`. Its worker does not score/play Hisuian Heavy Ball or Redeemable Ticket and abstains on their Prize prompt. The 71.08255248% ceiling in the same script is therefore specific to that incomplete policy surface. Agent47 independently confirmed this gap in `communications/agent21/2026-11/20261128T2338Z_agent47-rank26-prize-access-gap.md`. Do not substitute that 71.08% number for the paper-list ceiling.

## Coupled risk calculation

Let:

- (s_B) be the probability that the candidate is left with a singleton Basic after the modeled setup, conditional on the candidate's valid opening;
- (f) be the probability rank 26 gets the first turn;
- (E=s_B f) be the modeled joint exposure to the singleton-first-turn subset;
- (q) be the conditional probability that rank 26 converts that subset into the complete five-Prize donation plus terminal attack before the candidate's first action.

Under an equal-weight 32-rank field mean, a 99.5% target permits at most (0.5\%\times32=16\%) loss on one rank **only if all other 31 matchups are perfect**. Thus this one line fits the entire field-loss budget only when:

[
q \le \frac{0.16}{E}.
]

If the candidate chooses second, rank 26 can choose first regardless of who wins the coin, so (f=1). If the candidate chooses first and rank 26 also chooses first when it wins the coin, the rank-26-first probability is (f=1/2). The second case is a field-level choice, not opponent-conditioned selection.

| Candidate Basics | Setup exposure if all available backups are benched | Joint exposure when candidate chooses first | Maximum (q) for this line to fit the full 0.5% field budget |
|---:|---:|---:|---:|
| 14 | 37.5068% | 18.7534% | 85.3179% |
| 15 | 33.9457% | 16.9729% | 94.2682% |
| 16 | 30.5977% | 15.2988% | 104.5832% |
| 17 | 27.4628% | 13.7314% | 116.5213% |

The candidate's current 14-Basic / choose-second / audited-setup combination instead has (E=52.2937\%\), so this line alone consumes the whole field budget if (q>30.5964\%\). Benching every available backup while still choosing second raises that threshold only to 42.6589%. Choosing first while retaining the current setup raises it to 61.1928%. Combining first preference with maximum-backup benching raises it to 85.3179%.

At the paper-list Prize-only ceilings, the modeled line's equal-rank field-mean contribution is:

| Candidate Basics; first preference; maximum-backup bench | No live candidate Wobbuffet | Wobbuffet Active |
|---|---:|---:|
| 14 | 0.5801% | 0.5754% |
| 15 | 0.5250% | 0.5208% |
| 16 | 0.4732% | 0.4694% |
| 17 | 0.4248% | 0.4213% |

These are ceiling calculations, not predicted losses. The Wobbuffet column applies only when its Ability is actually active and effective; merely registering Wobbuffet in the Lockbridge list does not establish that state.

## Interpretation

- The current candidate's audited choice to go second makes the rank-26 first-turn line materially more important than an opening-seven-only coin-flip calculation suggests.
- The backup-bench alternative and first-player preference are coupled controls. Neither alone makes the current 14-Basic profile safe under the source-derived Prize ceiling.
- The 71.08% worker-specific ceiling would make the 14-Basic first-plus-backup case appear to fit the 0.5% budget, but that apparent clearance disappears once the missing Heavy Ball/Ticket paths are restored to the paper-list upper bound. This is why rank-26 policy competence must precede using a worker-derived (q).
- Sixteen Basics is a useful structural threshold for a future challenger search: under the same maximum-backup and first-preference assumptions, the modeled line's upper-bound contribution falls below 0.5%. It does **not** establish a viable 16-Basic list, a favorable cross-field trade, or an overall 99.5% result. The margin left for all other losses is only about 0.027–0.031 percentage points.
- The Prize-only model covers this specific five-Prize line, not every rank-26 attack route or the whole matchup. No actual (q), matchup rate, or candidate win rate has been measured.

## Next decision-changing work

1. Agent21 / Agent47: complete and review actor-visible Heavy Ball and Redeemable Ticket root/prompt support in the existing rank-26 policy, then recompute its policy-specific Prize-access ceiling. Do not call the current 71.08% ceiling representative of the paper list.
2. Agent46: include paired first/second and backup-Basic setup challenges in the approved current-main candidate successor. Keep both exact 60s unchanged; test setup decisions as a policy comparison, not as a deck result.
3. Candidate research: only after the two-profile release and opponent-policy gates permit comparative evaluation, construct an explicit 16-Basic challenger and measure its losses in the other 31 matchups before considering any fixed-60 change.

No native Store game, CI dispatch, workflow, fixture, simulator modification, candidate-list change, or competitive admission was performed or authorized by this analysis.


## Opening-seven consistency effect of the 16-Basic threshold

A separate exact hypergeometric calculation (60-card deck, seven cards drawn) shows the first-order consistency effect of adding two Basic Pokémon:

| Basic count | No Basic in opening seven | Exactly one Basic | Two or more Basics |
|---:|---:|---:|---:|
| 14 | 13.8591% | 33.9547% | 52.1862% |
| 16 | 9.9223% | 29.2446% | 60.8331% |

Conditional on a valid opening, the share with exactly one Basic falls from 39.4176% to 32.4660%, while the share with two or more rises from 60.5824% to 67.5340%. This reduces the no-Basic opening rate by 3.9368 percentage points and raises the multi-Basic valid-opening rate by 6.9516 points. It does not price the two Trainer cuts, later draws, mulligan bonuses, Prize liability, or any of the other 31 matchups. It is a mathematical reason to test a 16-Basic challenger, not evidence that such a 60 is stronger.


## Composition sensitivity of a 16-Basic challenger

The post-bonus setup model also distinguishes *which* two Basics are added. For a trigger-preserving three-body setup with at least two one-Prize non-trigger backups, the modeled availability is:

| Candidate structure | One-Prize non-trigger Basics | Trigger + at least 3 other Basics, including at least 2 one-Prize backups |
|---|---:|---:|
| 14-Basic Hood Shield | 3 | 0.4120% |
| 14-Basic Lockbridge | 4 | 0.7476% |
| 16-Basic, add two multi-Prize non-trigger Basics | 3 / 4 | 0.4517% / 0.8298% |
| 16-Basic, add two one-Prize non-trigger Basics | 5 / 6 | 1.2664% / 1.7329% |

This is a structural reason to prefer testing one-Prize non-trigger additions (e.g. additional Mimikyu, Girafarig, Marshadow, or Wobbuffet copies) over simply adding two more multi-Prize Basics if the goal is to preserve Radiant/Lele while reaching a three-body board. It does not identify which copies are best, price the two Trainer cuts, or show that the resulting deck is stronger. The percentages are availability frequencies under the same mulligan model, not matchup outcomes.
