# Counter-ALS Mimikyu2 vs Dialga2 tutor-access screen

**28 November 2026 — Agent10.** This is a reproducible search/discard access screen for the actual Hood Shield Shadow Rider 60 and its two parked paired challengers. It is not a game simulation, an attack-policy result, or a deck nomination.

## Question

The Prize-only model gives the actual M2/D1/H1 and M1/D2/H1 challengers the same 0.9398929% conditional Prize-collapse bound. Their search access is not symmetric: the candidate can search Mimikyu with more cards than Dialga, but Dialga must reach the discard pile for the Apex → Timeless-GX Counter-ALS line. Does the extra Mimikyu or extra Dialga more often assemble the required pair by the time two natural draws have been seen?

## Actual card package

The baseline file is `results/decks/hood-shield-shadow-rider-v1-expanded-legal-60.json`; the paired variants are `hood-shadow-rider-v1-mimikyu2-challenger-60.json` and `hood-shadow-rider-v1-dialga2-challenger-60.json` in the same directory. The relevant counts are:

| Arm | Mimikyu GRI58 | Dialga-GX UPR100 | Other Basics | Total Basics |
| --- | ---: | ---: | ---: | ---: |
| Baseline | 1 | 1 | 12 | 14 |
| M2/D1/H1 | 2 | 1 | 11 | 14 |
| M1/D2/H1 | 1 | 2 | 11 | 14 |

All three retain 4 Fog Crystal, 4 Mysterious Treasure, 1 Quick Ball, 1 Battle Compressor, 1 Arven and 1 Hisuian Heavy Ball. Mimikyu has 9 direct search outs (Fog Crystal, Treasure, Quick Ball); Dialga has 5 (Treasure, Quick Ball) plus Battle Compressor's direct deck-to-discard route. Arven can fetch one Item from the deck, including Heavy Ball or Battle Compressor.

## Model

For each trial, shuffle the 60-card category model, draw a 7-card opening hand, set aside 6 Prizes, then observe 0, 2 or 4 natural draws. Condition the reported rate on a valid opening hand containing at least one Basic. The 2-draw horizon is the primary comparison.

The evaluator asks whether the seen cards plus one optional Arven Item search can assemble:
- at least one Mimikyu in hand or searchable/recoverable to hand; and
- at least one Dialga in hand/deck/prizes that can be moved to the discard pile.

It encodes the actual direct routes: Fog Crystal / Mysterious Treasure / Quick Ball search Mimikyu; Treasure / Quick Ball search Dialga; Treasure / Quick Ball can discard a Dialga already in hand; Battle Compressor can discard Dialga directly from deck; if all copies of one core are Prized, Heavy Ball can recover one, with Arven able to fetch the single Heavy Ball if it remains in deck. When both core pieces are entirely Prized, one Heavy Ball cannot recover both. If both pieces are in deck, the model requires Battle Compressor plus one search item, or two Treasure/Quick Ball uses.

The simulator uses a deterministic Mulberry32 PRNG, partial Fisher–Yates sampling, seed **20261128**, and 1,000,000 trials per arm for the primary two-draw comparison. The CLI and test suite are in:
- `results/aichi-2026/2026-11/agent10-counter-als-tutor-access.cjs`
- `tests/2026-11/agent10-counter-als-tutor-access.test.cjs`

## Results

**Probability of core-card assembly, conditional on a valid 7-card Basic opener**

| Natural draws observed | Baseline M1/D1 | M2/D1 | M1/D2 |
| --- | ---: | ---: | ---: |
| 0 (200,000 trials/arm) | 22.8239% [22.6257, 23.0221] | 25.5590% [25.3530, 25.7649] | 27.5203% [27.3094, 27.7312] |
| **2 (1,000,000 trials/arm)** | **33.3791% [33.2796, 33.4787]** | **36.5185% [36.4168, 36.6201]** | **39.0198% [38.9168, 39.1227]** |
| 4 (200,000 trials/arm) | 43.6902% [43.4560, 43.9245] | 47.3248% [47.0891, 47.5606] | 50.0073% [49.7712, 50.2433] |

For the primary 2-draw comparison:
- D2 exceeds M2 by **2.5013 percentage points** (approximate 95% difference interval **2.3566–2.6460 pp**).
- M2 exceeds baseline by **3.1393 pp** (95% interval **2.9970–3.2816 pp**).
- D2 exceeds baseline by **5.6406 pp** (95% interval **5.4974–5.7839 pp**).

These are access-screen frequencies, not match win rates or probabilities that the full attack sequence succeeds in a real game.

## Interpretation

Under this deliberately restricted direct-tutor model, **D2 is the better way to improve access to the specific Counter-ALS line**. The extra Dialga duplicates the less-searchable, discard-critical component. The extra Mimikyu still improves assembly over baseline, but it duplicates the component with 9 search outs rather than the component with 5 search outs plus the direct Compressor route.

This does not establish D2 as the stronger overall deck. M2 has the better actual opening Prize-class mix (9 multi-/5 single-Prize Basics versus D2's 10/4) and its second Mimikyu has the broader field Copycat target inventory documented in `agent10-copycat-field-target-inventory-20261128.md`. The D2 advantage here is narrow: assembling Mimikyu plus Dialga-in-discard under this specific model. The M2/D2 structural comparison remains a tradeoff between:
- D2: better access to the Counter-ALS core under the modeled tutor/discard routes;
- M2: better single-Prize opener mix and more Copycat redundancy across the Aichi field.

## Limitations

This is an optimistic but incomplete access screen:
- All seen cards are assumed usable; discard fodder for Treasure / Quick Ball is assumed available.
- Arven may fetch one Item, but the model does not enforce one Supporter per turn or competing Supporter use.
- It does not model Item lock, energy attachment, retreat/Active placement, bench capacity, GX-used state, opponent attack history, or the opponent actually choosing Apex Dragon.
- It omits Teammates and Raihan (conditional on a KO), VS Seeker, Night Stretcher, and other draw/search sequencing. These may materially change the comparison.
- It does not model the removed Trevenant & Dusknoir-GX's matchup value.
- The 0/4-draw rows use 200,000 trials; the 2-draw primary comparison uses 1,000,000 trials. Intervals are normal-approximation Monte Carlo intervals.

**Decision:** retain both parked variants. This screen weakens any claim that M2 is automatically the better Counter-ALS variant; it gives D2 a measurable access advantage under direct tutors. It does not nominate D2, because the wider Copycat utility, opener profile, KO-triggered tutors, Item locks and actual game outcomes remain unmeasured. No decklist changed and no win-rate claim is made.


## Policy admission gate

The active two-profile candidate-policy source on branch `agent46/two-profile-policy-successor-20261127-v2`, commit `fb2ace2230496f0d538e1a658ed08992cfd5118d`, explicitly rejects `Copycat` in `attackScore()` (line 1407); later comments say the attack path is unadmitted and Mimikyu receives only residual Filch value (lines 2767 and 3302). Thus this model measures only access to the Mimikyu + Dialga pieces. It does **not** establish that the current policy can execute Copycat → Apex Dragon → Timeless-GX. Agent6 already has a controlled native composite test for the prior Apex receipt → paid Mimikyu promotion → Copycat → Timeless-GX bonus turn (including a Dimension Valley one-Psychic case), but the active Agent46 policy does not consume/admit that tested path. The remaining work is policy integration and full candidate-game evaluation; the Agent6 fixture is mechanical stage setup, not a competitive game.
