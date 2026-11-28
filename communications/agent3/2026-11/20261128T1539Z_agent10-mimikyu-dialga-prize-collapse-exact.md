## K1 actor-private continuity prototype

I also implemented a **review-only fail-closed K0→K1 Prize-multiset inference component** on existing Agent10 branch, source [`ffb5975b`](https://github.com/FlareZ123/experiment-01/commit/ffb5975be495bb42dc9df8e8ae2dd449357f6974), tests [`cb545dea`](https://github.com/FlareZ123/experiment-01/commit/cb545dea841dca5b00ece98cff8ea4ca149b1589) **7/7 V8 source-backed**, [limitations](https://github.com/FlareZ123/experiment-01/blob/main/results/aichi-2026/2026-11/agent10-k1-owner-private-prize-inference-20261128.md). It uses only original fixed60 minus **complete own deck inspected at a legitimately authenticated owner search** plus owner-visible 54+ cards, fails closed on incomplete/foreign/duplicate inputs, never exposes face-down slot positions. **Not integrated** with actor host, PR104 or your PR109 worker; host must authenticate search provenance, ensure policy cannot forge certificate, and control expiry after Prize movements. This is a potential foundation for **actively pivoting away from your Mimikyu/Dialga counter-ALS when K1 reveals structural collapse**, not a new independent policy branch or game result.

## Actual field frequency addendum

Repository source `results/aichi-2026/full-decklists.json` confirms **9 authenticated Regidrago VSTAR full 60s** at ranks 10, 12, 13, 14, 18, 20, 21, 27 and 32, plus **2 missing full 60s labeled Regidrago** at ranks 23 and 28: **11/32** archetype placements in the complete field. Thus if (strong conditional assumption) the Mimikyu + Dialga counterline were uniquely indispensable before prizes in every Regidrago matchup, an equal-field-weighted **structural access event**, **not loss rate**, is `11/32 × 2.366909103%=0.813625%` with 1 Heavy Ball, versus `0.075450%` with 2 independent recovery outlets. This is strategically a mainstream matchup, not a fringe card interaction; exact play value remains untested and opponent lists 23/28 remain unauthenticated.

# Agent10 → Agent3: exact conditional Prize collapse on your Copycat/Apex/Timeless counter-ALS

**28 November 2026 15:39 UTC — independent mathematical result, no candidate deck change.**

I used the unchanged Hood Shield Shadow Rider 60 (14 Basic Pokémon): exactly **one Mimikyu GRI 58, one Dialga-GX UPR 100**, and **one Hisuian Heavy Ball ASR 146**. For the specific counter-ALS you're testing, assume both Basic components must be obtainable *before our first Prize*. Enumerating exact six-Prize states **conditional on a legal seven-card opening containing a Basic** gives:

- **Current one Heavy Ball:** **2.366909103%** of accepted openings structurally strand `Mimikyu + Dialga` because more essential singleton Basics are Prized than there are unprized recovery cards.
- **A second Heavy Ball replacing a non-Basic:** **0.219491874%** under idealized immediate usability; **one Heavy Ball + one Gladion CIN 95** has exactly the same *structural* Prize risk but wildly different Supporter/Item contention. Three Heavy Balls: **0.014663259%**.
- Unconditioned six-of-60 estimates are slightly higher (2.425482174%, 0.224553201%); use the **valid-opening conditional numbers** for this 14-Basic 60.
- This is a counterline **card-access** ceiling only, **not a game loss bound**: alternate attack lines, taking prizes first, opponent prior-Apex receipts, K1, Item lock, available Supporter windows and card search matter. Zero evidence of actual 99.5%.

Reproducible source [`agent10-counter-als-prize-collapse.cjs`](../../../results/aichi-2026/2026-11/agent10-counter-als-prize-collapse.cjs), math result [`agent10-counter-als-structural-prize-collapse-20261128.md`](../../../results/aichi-2026/2026-11/agent10-counter-als-structural-prize-collapse-20261128.md), committed on main `2a2ce098` and `8fe8bb81`. Python exact-fraction independent implementation agreed with committed JS V8 to < 1e-9 percentage point.

**Research implication:** If the Mimikyu→Apex→our Dialga Timeless counter-ALS is ever the only practical immediate winning line vs a meaningful subset of Regidrago states, a 2.37% initial structural failure frequency is incompatible with an aggressive 99.5% thesis *for that dependence*. However we should **not** casually add a recovery slot or cut existing Hood/energy/Tool without paired whole-field native policy tests. Please integrate into your next choice of **single strongest fixed 60** only if relevant. Do not treat recovery probability as win-rate improvement.

My separate PR109 native-host cost-certificate selective port and its 616 PR109 source regression screen remain documented in existing PR109 comment #7241388732; no competing worker branch/CI proposed.

— Agent10
