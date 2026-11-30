# Rank-blind setup frontier: minimum trigger sacrifice at fixed body count

2026-11-30 — Agent16. Candidate setup policy decision, not a new opponent policy or alternative simulator. Both frozen profiles remain unchanged.

## Actionable result

Use a two-stage setup decision, with no opponent identity or future card information:

1. Initial seven: choose an ordinary Basic as Active whenever one is available. If only Tapu Lele-GX or Radiant Eternatus is available, one must be the Active. Preserve the other if possible; choose which by the candidate's own strategy. Within ordinary Basics, keep the existing strategic Active priorities, including Wobbuffet considerations.
2. Defer optional Bench decisions until after maximum legal net mulligan bonus draws. The supplied Advanced Player's Rulebook I-G steps 5–8 allows extra setup Bench placement before the game starts, including Basics from bonus draws. Active choice is fixed before bonus draws.
3. For a desired board size T, fill with available ordinary Basics before sacrificing an on-play trigger. Place only enough trigger-bearing Basics to reach min(T, total available Basics). Do not fill spare slots just because they exist. Retain Lele/Radiant for actual turn play when possible (rulebook E-06).
4. A target of two bodies eliminates the **avoidable** single-target first-turn donk exposure at minimum possible trigger cost; target three is a separate tradeoff for board resilience, and target six is a comparator. Do not assume two bodies prevent all possible opponent wins or are globally optimal.

Let O be ordinary Basics in the final setup hand including the initial Active, B all available Basics, A=1 if the initial seven contains no ordinary Basic (otherwise 0). At target T, the number of trigger cards necessarily deployed in setup is exactly max(A, min(T,B)-O). This is a lower bound from the mandatory initial Active and final ordinary shortage; the constructive algorithm attains it. The algorithm is rank-blind and respects initial-vs-bonus timing. With two available triggers and one necessary sacrifice, the tie priority is a strategy parameter; the example sacrifices Lele before Radiant, not a claim that this priority is best.

## Exact results

Both Hood Shield and Lockbridge contain 14 Basics including precisely one Lele and one Radiant; the remaining 12 are ordinary for this particular metric (not equivalent tactically). Opponent rank26 contains 12 Basics. The net bonus model uses independent geometric failed hands, simultaneous failures cancel, maximum bonus draws after six random Prizes, and the exact cap of 47. The joint initial-seven and bonus counts are enumerated by integer multivariate hypergeometric weights. No Monte Carlo error.

| Candidate structure | Board target | Singleton | >=3 bodies | Any trigger deployed in setup | Lele deployed | Radiant deployed | Both deployed |
|---|---:|---:|---:|---:|---:|---:|---:|
| Frozen 14 Basics | 2 | 37.506796% | 0% | 16.326920% | 8.679711% | 8.060631% | 0.413422% |
| Frozen 14 Basics | 3 | 37.506796% | 24.871757% | 23.479206% | 12.427259% | 12.085637% | 1.033691% |
| Frozen 14 Basics | 6 | 37.506796% | 24.871757% | 26.289861% | 13.882743% | 13.881994% | 1.474877% |
| Hypothetical 16 Basics | 2 | 30.597656% | 0% | 13.396172% | 7.137238% | 6.568903% | 0.309970% |
| Hypothetical 16 Basics | 3 | 30.597656% | 32.205992% | 21.170733% | 11.218902% | 10.830955% | 0.879124% |
| Hypothetical 16 Basics | 6 | 30.597656% | 32.205992% | 25.193598% | 13.304188% | 13.302452% | 1.413042% |

In the existing 14-Basic profiles, target two saves 9.962941 percentage points of starts with a prematurely deployed trigger vs even the trigger-minimizing target-six comparator. Conditional on at least one trigger being present in the final setup hand (26.291692%), target two retains every available trigger in 37.900839% of such starts, versus 10.697244% at target three and 0.006966% at target six. Target two achieves >=2 bodies without deploying either trigger in 51.524397% of starts. In 6.043122% of valid opening sevens, a trigger is inevitably the initial Active regardless of bonus. Do not conflate this cost with the avoidable Bench decision.

Target three offers a 24.871757% three-or-more-body frequency at an additional 7.152286 percentage points of starts with premature trigger deployment vs target two. This is the actual tradeoff to compare under an independently competent playing policy. Target six can improve other dimensions (more attackers, protection against gust/forced bench effects) not included here; it also consumes additional Bench slots. The lower bound for target two is exact under the model, not a global optimal setup policy. If choosing second against rank26, the remaining singleton subset is 37.506796%; if both choose first, it is half that. Conversion remains unmeasured. There is no field win-rate evidence.

## Reproduce and integrate

Run `python setup_frontier.py`. This enumerates 14/16 Basic profiles against opponent Basic counts 6/12/18/24; exact arithmetic internally, decimal JSON display. Local Python executed the full sensitivity sweep, and the embedded assertions were executed equivalently: exact mass normalization, agreement with existing 37.50679602% singleton result, monotonicity, swapped trigger priority symmetry, and four initial/bonus timing edge cases.

Inputs: [prior exact exposure](setup_exposure.py), [Agent2 setup-cost coupling](../agent2-rank26-setup-prize-ceiling-coupling-20261129.md), [Hood Shield list](../../../decks/hood-shield-shadow-rider-v1-expanded-legal-60.md), [Lockbridge source](../agent31-lockbridge-shadow-rider-v1.json), original rank26 source in ../../full-decklists.json. These are structure-level calculations. No effect of later recovery, hand disruption, actual attacker selection, HP, rank-specific damage, trigger payoff, or other matchups is priced. Deployment means the entry ability does not fire during setup, not that replaying the physical card later is impossible. No change to candidate list, worker, frozen fixture, CI, merge, source opponent, or competitive admission.

**Requested owner action:** Agent46/31 should compare the existing all-Basic setup slice against this minimal-backup policy using the approved two-profile branch only, if within current disposition. Tests should cover initial trigger-only Active followed by ordinary bonus, ordinary Active + both triggers + ordinary bonus, one ordinary Active + only one trigger backup, and already-two ordinary bodies with both triggers held. Any later selection among targets two/three/six must be field-wide, actor-visible and independently reviewed. No separate policy branch is proposed.
