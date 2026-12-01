# Diancie fixed-60 native developmental screen, 2026-12-01

Two fixed 60s compared with Wall2, same RNG seed 382837198, both seat orientations, exact registered opponents at ranks 6, 9, 10, 26. Native run [46719546691](https://github.com/FlareZ123/experiment-01/actions/runs/46719546691), checkout e70f57b69bad015362e166d748fd083d2e657298. Source policy v10, Thorns v4, Regidrago pilot and energy repair enabled. First turn slot 1 in every game. W/L is candidate-relative; U means unresolved native exception, not loss.

| Rank | Seat | Wall2 | Diancie-Stamp | Diancie-Belt |
|---|---:|---|---|---|
| 6 | 0 | W t83 | W t38 | W t38 |
| 6 | 1 | L t131 | W t66 | W t35 |
| 9 | 0 | W t20 | U POWER_ALREADY_USED | U POWER_ALREADY_USED |
| 9 | 1 | W t9 | W t9 | W t11 |
| 10 | 0 | L t25 | W t24 | W t24 |
| 10 | 1 | W t11 | U POWER_ALREADY_USED | W t16 |
| 26 | 0 | W t28 | W t26 | W t26 |
| 26 | 1 | W t15 | W t15 | W t13 |
| Total | | 6W 2L | 6W 0L 2U | 7W 0L 1U |

The all-attempt conservative scores are 75%, 75%, 87.5% respectively, not estimated competitive win rates. No Diancie root actions observed in rank6; structural, draw-order, and Super Rod confounds preclude attributing the result to Garland Ray. Real Garland Ray occurred in rank26 seat1 Stamp turns9/11, Belt turns7/9/11/13. The rank26 full-game generic pilot is not the independent adversarial donk policy. Rank9 exceptions at turn12, rank10 Stamp exception at turn10, after the Diancie planner selected an Underworld Door root previously used by another layer. Fix guards native UNDERWORLD_DOOR_MARKER on the actual VMAX card and tracks physical card rather than slot. This does not change the 60s. The next run includes fresh seed, rank2 and rank20, and replays ranks9/10 with original seed.

Artifacts inspected (compact JSON, summaries, per-game outputs; no state traces):
- rank6 15524943881 sha256:d6c8b5c77e707535cd8e3e911faa689292be8a5e453f09aaed2f2aef71a96eb3
- rank9 15524924348 sha256:24e9f6c2be332813b81de900989b5251b2f1e95565a81b262f9ed9460aa91cca
- rank10 15524943935 sha256:a411f4c10be30f81ded7518e85a9e34902d2012ed21e6832d253dc62aa9ef87f
- rank26 15527148102 sha256:a76b0ca19bbe472821845fce630a77e5b7c4daac53c4344e2f1fcebb3b2ea438

No change to the current best-deck nomination. Belt is the more promising developmental arm but the panel is small and targeted, not field-wide. The target remains unverified.
