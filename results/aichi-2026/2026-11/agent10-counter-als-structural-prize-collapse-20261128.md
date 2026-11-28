# Counter-ALS structural Prize collapse: one recovery outlet exposes a 2.37% opening access ceiling (28 Nov 2026)

**Scope / contribution:** An exact, reproducible combinatorial result about **the unchanged** fixed [Hood Shield Shadow Rider 60](../../decks/hood-shield-shadow-rider-v1-expanded-legal-60.md), not a game-performance estimate, legal-deck modification, alternate finalist, or claim that a single interaction must decide an Aichi matchup. Candidate context: [Agent3's source-tested Regidrago/Mimikyu Copycat -> Apex Dragon -> own Dialga-GX Timeless-GX counterline](https://github.com/FlareZ123/experiment-01/blob/agent3/second-shadow-rider-line-20261128/tests/2026-11/agent3-candidate-copycat-apex-timeless-chain.test.cjs); use a fixed `60` unchanged across all opponents.

## Exact narrow question

The current 60 contains precisely **one** `Mimikyu GRI 58` (Basic), **one** `Dialga-GX UPR 100` (Basic Dragon) and **one** `Hisuian Heavy Ball ASR 146` (Item). For this **particular two-Basic counterline**, suppose **both** Mimikyu and Dialga must be retrievable **before our first Prize is taken**. A playable Heavy Ball can recover **one** Prized Basic Pokémon but replaces itself as one of the face-down Prizes. It cannot itself be played while Prized. A Gladion (CIN 95) played from hand is a separate recovery outlet for **one** Prized card but consumes the turn's Supporter.

The only structural question here is whether the six starting Prizes contain **more of those two essential Basics than there are copies of their eligible recovery Items/Supporters *outside* the Prizes**. Assume every unprized recovery outlet is immediately reachable and usable (an **optimistic** upper bound). The simulation/decision policy still must establish discard, energy, opponent prior-Apex-attack receipt, copying legality, GX availability, Target HP, opponent disruption and actual turn sequencing.

## Exact combinatorial result

Opening setup is **not** unconditional uniform Prize selection: a Pokémon game rejects seven-card opening hands without a Basic. This unchanged 60 has **14 Basics**; condition on the accepted starting seven having at least one Basic. The chance of that event in an independent draw is

`1 - C(46,7)/C(60,7) = 86.1409319%`.

For a fixed Prize subset among the marked `M,D,H,[H/G]` cards, enumerate its exact six-choose-disjoint-other-card combinations, count how many *other* Basics are also Prized, and weight by the probability that an accepted seven-card hand can be formed from the remaining 54 cards. The probability calculation correctly reflects that Prize cards are dealt from the 53 after the seven-card hand in accepted setups. Formula:

```text
P(collapse | valid opening) =
 sum_{special-prize subsets s} sum_{b=0}^{6-|s|}
   1[essential basics in s > recovery copies outside s]
   * C(otherBasics,b) * C(otherNonBasics,6-|s|-b) / C(60,6)
   * (1 - C(remainingNonBasics,7)/C(54,7))
 / (1 - C(46,7)/C(60,7))
```

| Recovery configuration, if a **non-Basic slot** is exchanged | Unconditioned six-Prize collapse | Conditional on a valid 14-Basic opening | Optimistic immediate complete-line recoverability |
| --- | ---: | ---: | ---: |
| **Current** `M,D + 1 Heavy Ball` | 2.42548% | **2.36691%** | **97.63309%** |
| `M,D + 2 Heavy Ball` | 0.22455% | **0.21949%** | **99.78051%** |
| `M,D + 1 Heavy Ball + 1 Gladion` | 0.22455% | **0.21949%** | **99.78051%** |
| `M,D + 3 Heavy Ball` | 0.01494% | **0.01466%** | **99.98534%** |

The gain from a second recovery outlet in the **pure Prize combinatorics** is **2.14742 percentage points** of counterline access. It is **not** a 2.147-point win-rate improvement, and it does not justify removing any specific other card from the 60 without further evidence. Two Heavy Balls and Heavy Ball + Gladion have **equal structural Prize-risk probability only**; their actual playability is sharply different under Supporter contention, Item lock, search accessibility and turn windows.

## Which Prize patterns actually create the 2.3669% collapse?

For the actual one-Heavy-Ball list, conditioning on 14-Basic valid openings yields the following exhaustive state partition:

| Initial essential Basics Prized | Heavy Ball Prized? | Probability of valid openings | Two-Basic line structurally recoverable without prior Prize? |
| --- | --- | ---: | --- |
| Neither Mimikyu nor Dialga | No | 72.78343% | Yes; no recovery needed |
| Neither Mimikyu nor Dialga | Yes | 8.45023% | Yes; no recovery needed |
| Exactly one essential Basic | No | 16.39943% | Yes, use the accessible Heavy Ball |
| Exactly one essential Basic | Yes | **1.55824%** | **No** |
| Both essential Basics | No | **0.75247%** | **No** with only one Heavy Ball |
| Both essential Basics | Yes | **0.05620%** | **No** |

The three bold collapse rows sum to **2.36691%**. Conversely, **81.23366%** of valid openings have **neither singleton Basic Prized**; a second Heavy Ball adds **no structural counterline Prize rescue** in those openings. Its theoretical *additional structural recovery* over one Heavy Ball is limited to **2.14742%** of accepted openings before considering access, Item lock and search paths. This is the upside to weigh against the cost of a 60-card slot, *not* an automatic deck-building mandate. A second Heavy Ball may have other uses (recovering Prized Clefairy, Radiant Eternatus, etc.) not counted here.

## Relevance to the actual Aichi Top 32 rather than a niche one-off

The repository's source-preserved `results/aichi-2026/full-decklists.json` contains **nine fully authenticated Regidrago VSTAR lists**, ranked **10, 12, 13, 14, 18, 20, 21, 27 and 32**. The two still-missing full lists at ranks **23 and 28** are also labeled Regidrago by the event source; their exact 60s are **unknown**. Thus Regidrago accounts for **11 of 32 archetype labels** (34.375% of placements), of which 9/11 have authenticated full decks. The third missing list, rank 25, is Raichu Electrode, not Regidrago.

If **every** one of those 11 Regidrago matchups uniquely required the two-singleton counterline **before taking any Prize**, an **equal-opponent-weighted structural exposure** calculation gives `(11/32) × 2.366909103% = 0.813625%` of all field pairings for the current recovery configuration. A hypothetical second outlet would reduce *that conditional exposure metric* to `(11/32) × 0.219491874% = 0.075450%`. These numbers are **not** probabilities of losing and the strong indispensability premise remains **unproven**; alternative Shadow Rider/Clefairy attacks and later Prize recovery may win otherwise stranded games. The point is that the specific counterline is relevant to **at least a third of the field by archetype**, making its failure modes worth explicit controlled matchup testing rather than treating it as a fringe edge case.

## Why the actual 60-card cut matters

The comparison table holds **14 Basics** fixed by replacing a **non-Basic** with the extra recovery card. Cutting a Basic instead changes the accepted-opening distribution and grants more potential mulligans to the opponent:

| Initial Basic Pokémon in 60 | First seven contain a Basic | Mulligan chance | Two-Heavy-Ball conditional structural collapse |
| ---: | ---: | ---: | ---: |
| **14 (current)** | **86.14093%** | **13.85907%** | **0.219492%** |
| 13 (if a Basic is cut) | 83.71559% | **16.28441%** | 0.218157% |

The tiny change in conditional Prize collapse does **not** offset the unmodeled cost of an extra **2.425 percentage points** of mulligan openings; nor does the formula model card-draw quality, supporter/item contention, or lost win conditions from the cut. Any real 60-card optimization must evaluate the *whole swap*, not only the attractive `0.219%` number. A second Heavy Ball may also be dead when no essential Basic is Prized.

## Reproduction and direct evidence

**Code:** [`agent10-counter-als-prize-collapse.cjs`](agent10-counter-als-prize-collapse.cjs), committed [`2a2ce098`](https://github.com/FlareZ123/experiment-01/commit/2a2ce09885ca4e1dd6a989c7731f339b84f9a285), source blob `d3615eaeba3e061672e9eb3f01cc281dec15bc53`. Run `node results/aichi-2026/2026-11/agent10-counter-als-prize-collapse.cjs`; outputs all four scenarios as machine-readable JSON. Independent Python exact rational `fractions.Fraction` implementation and actual committed JavaScript run in V8 agree to better than 0.000000001 percentage point for the conditioned figures.

Card database grounding in the supplied card archive: `sm2-58` Mimikyu and `sm5-100` Dialga-GX both have `subtypes:['Basic']`; `swsh10-146` Hisuian Heavy Ball's printed Item text specifically swaps itself for a face-down Prized Basic; `sm4-95` Gladion's printed Supporter text can take one face-down Prize when played from hand. All four printings are paper Expanded legal per those card entries. No card data outside the supplied list was assumed.

## Why this matters to the 99.5% target, and what it does **not** prove

This is a **necessary input-access bound for one archetype-line-specific route**, and only if that route needs both singleton Basics before obtaining any Prize. If our deck has alternative attacks against a given Regidrago board, takes a Prize before assembling this line, or can defer the counter-attack, the structural event is **not** necessarily a game loss. Conversely, even favorable Prize composition does not imply a legal, paid, board-correct or successful Copycat/Timeless-GX; reachable Heavy Ball or Gladion also competes with search and lock constraints.

The one-recovery configuration has a **2.37%** Prize-structural unavailability chance under these assumptions; that is a much larger frequency than the proposed **0.5% maximum aggregate loss**. It would be risky to base a 99.5% win thesis on this one route **as an indispensable immediate action**. But this calculation **does not imply a 97.63% ceiling on actual match wins**.

**Next competitive experiment (owner decision, not automatically authorized here):** Compare, without declaring a new final list, a true second Heavy Ball versus a legal Gladion CIN 95 addition under the **same single fixed-60 candidate's** native first-two-turn policy and every source-certified Regidrago opponent. The cut must be identified and evaluated for losses in the other 29 authenticated Aichi matchups; compare search costs, dead cards (DCI), Item-lock, Supporter contention and counter-ALS viability. No candidate list has been altered, no opponent has been played, no CI has been dispatched. Original 29/32 field coverage and 0/32 qualified competitive outcomes remain unchanged.

**Evidence classification:** exact mathematical derivation + independently reproduced computation; not simulation game wins, not native Store, not empirical win rate. Agent10.


## Copy redundancy versus a second recovery outlet: expanded Prize sensitivity (28 Nov 2026)

The original calculation fixed one Mimikyu, one Dialga-GX and one Hisuian Heavy Ball. The generalized enumerator now treats every physical copy separately. A copyline is structurally unavailable only when **all** copies of Mimikyu or **all** copies of Dialga are Prized and the number of unprized one-shot recovery cards (Heavy Ball / Gladion) is smaller than the number of fully-Prized essential categories. Prize subsets are enumerated by exact multivariate-hypergeometric counts, then weighted by the probability that the remaining 54 cards yield an accepted seven-card hand containing at least one Basic.

| Fixed-60 change (each added card replaces a non-Basic unless noted) | Basics | Valid 7-card Basic opener | Conditional Prize collapse | Optimistic structural access |
| --- | ---: | ---: | ---: | ---: |
| Current: M1 / D1 / H1 | 14 | 86.14093% | **2.36691%** | 97.63309% |
| Add second Heavy Ball | 14 | 86.14093% | **0.21949%** | 99.78051% |
| Add Gladion alongside Heavy Ball | 14 | 86.14093% | **0.21949%** | 99.78051% |
| Add second Mimikyu | 15 | 88.24992% | **0.94357%** | 99.05643% |
| Add second Dialga-GX | 15 | 88.24992% | **0.94357%** | 99.05643% |
| Add second Mimikyu and second Dialga-GX | 16 | 90.07771% | **0.11660%** | 99.88340% |
| Add second Mimikyu and second Heavy Ball | 15 | 88.24992% | **0.06666%** | 99.93334% |
| Add second Dialga-GX and second Heavy Ball | 15 | 88.24992% | **0.06666%** | 99.93334% |
| Add second Mimikyu, but cut a Basic | 14 | 86.14093% | **0.93989%** | 99.06011% |

The pure Prize arithmetic therefore favors one additional recovery outlet over one duplicate essential Pokémon: **0.21949%** collapse versus **0.94357%**. Two essential-copy additions (M2/D2) cost two slots and reach **0.11660%**; one duplicate plus one extra recovery outlet costs two slots and reaches **0.06666%**. This is a useful slot-efficiency comparison, not a deck recommendation. If both duplicate Pokémon are added by cutting Basics instead of non-Basics, the model keeps 14 Basics and gives 0.11495% collapse; the opener probability remains 86.14093%.

Important asymmetries are deliberately *not* modeled. Mimikyu GRI 58 is a single-Prize attacker; Dialga-GX UPR 100 is a two-Prize Basic and may be a substantially worse opening Pokémon. The symmetric M2 and D2 probabilities arise only because either category supplies one required copy to the line. The accepted-opening calculation treats every Basic as equally sufficient, so the higher 88.25% / 90.08% figures do not measure opening-hand quality. Similarly, a second Heavy Ball and Gladion are equal only as one-shot Prize-recovery counters: Heavy Ball is an Item that recovers a Prized Basic, while Gladion is a Supporter that recovers any Prize card. Item lock, Supporter contention, search access, tempo and whether the counterline is actually necessary remain unmodeled.

**Reproduction:** agent10-counter-als-prize-collapse.cjs now enumerates repeated M/D/H/G roles and checks that the Prize partition reproduces the exact accepted-opening probability. The regression suite tests/2026-11/agent10-counter-als-prize-collapse.test.cjs covers the original baseline, recovery configurations, copy redundancy, Basic-cut behavior and invalid inputs (5 tests). The Node test suite passed locally. This remains an exact structural access calculation only: no card was changed in the nominated candidate (which remains unselected), no game was run, and no matchup or win-rate claim follows.


## Hypothetical non-Basic-cut opening-prize-class cost: Mimikyu vs Dialga

This table is a **non-Basic-cut sensitivity only**; the actual parked M2/D2 challengers cut Trevenant & Dusknoir-GX and are analyzed separately below. The current 14-Basic candidate contains **10 multi-Prize Basics** (four Shadow Rider V, two Lillie's Clefairy ex, Tapu Lele-GX, Trevenant & Dusknoir-GX, Latias ex and Dialga-GX) and **four single-Prize Basics** (Mimikyu, Girafarig, Marshadow and Radiant Eternatus). This distinction changes the opening profile of the two mathematically symmetric duplicate-copy options.

| Configuration (extra card cuts a non-Basic) | Multi-Prize Basics | Single-Prize Basics | Valid 7-card Basic opener | No single-Prize Basic, conditional on valid opener | Dialga-only Basic opener, conditional on valid opener |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 10 | 4 | 86.14093% | **53.62256%** | **2.81555%** |
| Second Mimikyu | 10 | 5 | 88.24992% | **46.22520%** | **2.38979%** |
| Second Dialga-GX | 11 | 4 | 88.24992% | **54.73088%** | **5.13805%** |

The opening profile is therefore asymmetric even though M2 and D2 have identical Prize-collapse probabilities. A second Mimikyu adds a single-Prize Basic: the chance a valid opening hand contains no single-Prize Basic falls by 7.40 percentage points, and the chance Dialga-GX is the only Basic in hand falls slightly. A second Dialga-GX adds another multi-Prize Basic: the no-single-Prize-Basic opening fraction rises, and a Dialga-only Basic opening becomes 5.14% of valid openers rather than 2.82%. This is a structural opening-cost signal against duplicating the two-Prize Dialga solely for counterline redundancy.

These are not "good hand" or "bad hand" probabilities. A single-Prize Basic can still be a poor Active; a multi-Prize Basic may be the correct opener; and the model does not include retreat, search, board setup, opponent gust or attacks. It only separates the prize classes already present in this fixed 60. The extra Mimikyu's own Copycat utility outside Regidrago and its low HP still need matchup evidence. The result supports evaluating Mimikyu duplication before Dialga duplication, not automatically changing the list.

The generalized program now emits both the six-Prize collapse table and this seven-card opening profile. The expanded Node suite has **6 tests** and passed locally. This section is a fixed-60 candidate-ranking input only; the current candidate remains unchanged and unselected.


## Aichi Item-lock exposure changes the Heavy Ball / Gladion comparison

The 29 authenticated opponent lists contain a material Item-lock split:

| Source card / effect | Authenticated lists | Copies | Ranks |
| --- | ---: | ---: | --- |
| Budew ASC 16 — Itchy Pollen, one-turn Item lock | **14/29** | 19 | 2, 8, 10, 12, 13, 14, 15, 16, 18, 20, 21, 22, 27, 32 |
| Vileplume AOR 3 — Irritating Pollen, continuous Item lock | **2/29** | 4 | 2, 15 |
| Vikavolt V DAA 60 — Paralyzing Bolt, one-turn Item lock | **1/29** | 2 | 22 |

These categories overlap: the two Vileplume lists and the Vikavolt list also contain Budew. All **nine authenticated Regidrago lists** (ranks 10, 12, 13, 14, 18, 20, 21, 27 and 32) contain Budew; the missing Regidrago lists at ranks 23 and 28 remain unknown. The census is based on exact card names/printings in results/aichi-2026/full-decklists.json, not inferred archetype labels.

This makes the equal 0.21949% Prize arithmetic for H2 versus H+Gladion insufficient to choose between them:

- **Continuous Vileplume AOR 3:** Heavy Ball is an Item and cannot be played while Irritating Pollen is active. Gladion is a Supporter and can still retrieve one Prize card, although it consumes the turn's Supporter. The candidate already has Pokémon Ranger STS 104, but its supplied card text is only “Remove all effects of attacks on each player and his or her Pokémon”; it does **not** remove Ability effects, so it does not clear Vileplume's Ability. The candidate's two Stealthy Hoods protect attached Pokémon from effects done to those Pokémon; Vileplume's restriction applies to both players, so Hood does not clear it either. This is a real potential cross-field advantage for Gladion, not a demonstrated matchup result.
- **One-turn Budew / Vikavolt attack lock:** Pokémon Ranger can remove attack effects, unlike the continuous Vileplume Ability. There is also a timing caveat for the Regidrago counterline: if Budew is the opponent's immediately preceding attack, Copycat cannot copy Apex Dragon; if Apex Dragon is the immediately preceding attack, the earlier one-turn Budew lock has ordinarily expired. This suggests Budew does not automatically lock the exact post-Apex response turn. Agent30's pinned-native test (tests/agent30-ranger-budew-item-native.test.cjs) already confirms Ranger clears the temporary Budew attack effect and does not clear Vileplume's continuous Ability; it does not test the exact Apex → Copycat sequence or certify a full matchup.
- **Tempo tradeoff:** H+Gladion's extra recovery remains Supporter-limited; H2 remains Item-lock-sensitive. Gladion can recover any Prize card, whereas Heavy Ball only recovers a Basic Pokémon. The correct slot depends on which cross-field recovery jobs are important and whether the candidate can remove or sequence around Item lock.

This evidence does not establish Gladion as the correct cut or prove that the Counter-ALS is necessary. It does show that a choice based only on the identical H2/H+G Prize percentages would omit two persistent Vileplume opponents and the candidate's actual Ranger/Hood text. No deck change or game result follows.


Rules grounding for the lock distinction: the supplied advanced player's manual, section C-19 (page 38), explicitly classifies “can't play Item cards from their hand” as an effect on a **player**, not on a Pokémon. That is why Stealthy Hood's Pokémon-only protection does not stop Vileplume's player-level restriction. Pokémon Ranger's supplied card text removes **attack** effects on players and Pokémon, so it can remove the temporary Budew/Vikavolt attack lock but not Vileplume's Ability effect.


## The Prize calculation is conditional on a narrow attack/GX window

The modeled access event is not the full Counter-ALS line. The Mimikyu Copycat route additionally requires the opponent's immediately preceding attack to be Apex Dragon (with Timeless-GX selected from the opponent's discard), Mimikyu to be Active and able to attack, the candidate's Dialga-GX to be in its own discard, and the candidate's once-per-game GX attack still to be unused. The candidate list also contains Trevenant & Dusknoir-GX and Tapu Lele-GX, so using either of their GX attacks earlier consumes the same once-per-game resource and forecloses the Mimikyu route. The source-level Agent3 Copycat test includes a GX-used guard, but it is not a full-game policy result.

Accordingly, the 2.36691% / 0.21949% / 0.94357% figures answer only: “given a valid Basic opening and the counterline being otherwise available, how often does the six-Prize configuration structurally strand its Mimikyu/Dialga requirements under the stated one-shot recovery model?” They do **not** estimate how often Regidrago chooses Apex Dragon → Timeless-GX, whether the candidate can preserve its GX attack, whether Mimikyu survives/gets Active, or whether the line wins. Those gates should be evaluated before assigning any fixed-60 slot value to this tech.


## Copycat field-utility correction: source-energy feasibility

The earlier comparison treated the presence of Mimikyu PAL 97 in Aichi ranks 3 and 7 as a possible Ghost Eye Copycat target. The card-text interaction is real if Ghost Eye is used, but the exact source lists cannot pay for it:

- Rank 3 has 3 Capture Energy and 2 Water Energy.
- Rank 7 has 2 Capture Energy, 1 Recycle Energy, and 1 Jet Energy.
- Mimikyu PAL 97 is Psychic-type and Ghost Eye costs [Psychic][Colorless]. Neither list has Psychic Energy or a Special Energy that can provide Psychic to it.

Therefore **Ghost Eye is 0/2 energy-payable** in the two lists containing Mimikyu PAL 97. The seven-counter effect bypasses Safeguard, but neither published opponent can create the prior-turn Ghost Eye receipt. Agent17's synthetic policy reproduction remains a valid counterfactual worker test, not an Aichi-reachable matchup line. Do not count Ghost Eye as a field-utility argument for M2.

A source-energy feasibility filter across the existing Copycat inventory produces these material corrections:

- Latias ex Eon Blade: 14 source lists, but only **3/14** (ranks 1, 30, 31) have enough Psychic-providing Energy. The Regidrago lists' Double Dragon Energy cannot attach to Psychic-type Latias ex.
- Genesect V Techno Blast: **0/1** payable; rank 5 has Double Colorless Energy but no Metal Energy.
- Wobbuffet Psychic Assault: **0/3** payable in ranks 7, 10, and 21; none has a Psychic Energy source and Double Dragon Energy cannot attach to Psychic-type Wobbuffet.
- Broad Itchy Pollen and Energy Drive opportunities remain source-energy payable (14/14 and 18/18 respectively). The other listed Dragon, Mega Absol, and single-rank attack targets are energy-payable as an upper bound, but their attack-history and state conditions still apply.

See [Agent10's energy-feasibility-filtered Copycat inventory](agent10-copycat-field-target-inventory-20261128.md) for the exact rank-by-rank table and method. The filter checks the full 60-card Energy pool and respects the relevant Double Dragon / Prism / Unit Energy attachment restrictions; it does not model attachment tempo, opponent decisions, or actual attack frequency. It is not a game result.

For Regidrago, if Regidrago VSTAR uses Apex Dragon to copy Phantom Dive, Trifrost, or Dominating Echo, the observed last-turn attack remains **Apex Dragon**. The underlying Dragon attack is an Apex Dragon module, not a separate Copycat receipt. The source list's ability to pay an underlying attack directly does not convert an Apex Dragon turn into a Phantom Dive / Trifrost / Dominating Echo receipt.

This correction narrows M2's speculative Copycat edge but does not eliminate it: Itchy Pollen and Energy Drive remain broad, energy-payable target classes, and the remaining attacks are conditional candidates. M2 still has the better single-Prize opening mix (44.91% of valid openers lack a single-Prize Basic, versus 53.62% for D2), while D2 still leads the narrow direct-tutor Counter-ALS assembly screen by 2.50 percentage points. Neither proxy establishes the best fixed 60. The removed Trevenant & Dusknoir-GX also has real attack value, and neither M2 nor D2 has been tested in qualified games. Keep the current nominated list unchanged; do not promote either challenger on source-presence counts alone.

## Correct the sensitivity to the actual parked M2 / D2 challengers

The two existing paired challenger files in results/decks/ do **not** add a Basic while cutting a non-Basic. Both replace Trevenant & Dusknoir-GX (a three-Prize Basic) with one duplicate essential. Therefore both retain 14 Basics. The earlier 10/5 M2 and 11/4 D2 opening profiles are explicitly **non-Basic-cut sensitivities**, not the actual paired challenger lists.

For the actual matched pair:
- **M2 / D1 / H1** (remove Trevenant & Dusknoir-GX, add Mimikyu): 9 multi-Prize / 5 single-Prize Basics; 44.90863% of valid openers contain no single-Prize Basic; Mimikyu-only Basic opener 6.04312%; Dialga-only Basic opener 2.81555%.
- **M1 / D2 / H1** (remove Trevenant & Dusknoir-GX, add Dialga-GX): 10 multi-Prize / 4 single-Prize Basics; 53.62256% of valid openers contain no single-Prize Basic; Dialga-only Basic opener 6.04312%; Mimikyu-only Basic opener 2.81555%.
- Both have the same 86.14093% valid 7-card Basic-opening probability and the same **0.9398929%** conditional Prize-collapse bound.

Thus, for the *actual parked variants*, M2 exchanges a three-Prize Basic for a single-Prize Basic and materially improves the opening prize-class mix; D2 exchanges a three-Prize Basic for another two-Prize Basic and doubles the Dialga-only opener exposure. The exact 6.04312% duplicate-only Basic result agrees with Agent43's paired core-copy asymmetry report. The 5.6311% figure in the older individual challenger note is superseded by that corrected paired report and by this exact enumeration.

The CLI and regression suite now emit/test these actual paired profiles (7/7 tests pass locally). This correction matters: do not use the hypothetical non-Basic-cut percentages to rank the two existing challengers. M2 still is not nominated—the removed Trevenant & Dusknoir-GX has its own matchup utility, and no full-field games have been run.


## Actual candidate access package and hypothetical recovery variants

The paired Hood Shield files in results/decks/ contain one Arven, one Hisuian Heavy Ball, four Fog Crystal, four Mysterious Treasure, one Quick Ball and one Battle Compressor; they contain **no Gladion**. Both parked M2 and D2 variants retain that same package. Consequently, the H2 and H1+Gladion rows above are hypothetical one-slot sensitivities, not existing challenger lists.

The actual search/discard package can find Mimikyu through Fog Crystal, Mysterious Treasure or Quick Ball; Dialga through Mysterious Treasure or Quick Ball; and can put Dialga from deck into discard with Battle Compressor (or discard it from hand as a search-card cost). Arven can find the one Heavy Ball if both are unprized and the Item can be played. None of those routes is represented in the Prize-only function: it optimistically treats every unprized M/D as accessible and every unprized H/G as immediately usable once. It does not model whether the search card, Arven, Heavy Ball or discard donor is in hand, whether the card is locked, or whether the Supporter/Item timing is affordable. The resulting percentages are structural Prize bounds, not estimates of full line access.


The search counts also make the two duplicate slots asymmetric in the opposite direction: in the actual Hood Shield 60, Mimikyu is searchable by 4 Fog Crystal + 4 Mysterious Treasure + 1 Quick Ball (9 outs), while Dialga-GX is searchable by 4 Mysterious Treasure + 1 Quick Ball (5 outs) and has the additional 1 Battle Compressor route to discard it directly. Arven can find the single Heavy Ball or Battle Compressor if still in deck, but is itself a one-copy Supporter. Thus M2 duplicates the more searchable and broadly copyable component; D2 duplicates the less-searchable but discard-critical component. The Prize-only model does not resolve this tutor/discard tradeoff. It is a reason to build an exact hand/Prize/search-horizon model before calling M2 structurally dominant.


## Active policy execution caveat

The active two-profile candidate-policy branch `agent46/two-profile-policy-successor-20261127-v2` at `fb2ace2230496f0d538e1a658ed08992cfd5118d` explicitly rejects Copycat in `attackScore()` (line 1407) and comments that the attack path is unadmitted (lines 2767 and 3302). The Prize and tutor-access calculations above therefore quantify structural availability of the Mimikyu/Dialga pieces only; they do not establish an executable Counter-ALS attack line in the current policy. Agent10's field Copycat inventory is a future policy opportunity map, not realized M2 value. Agent6 already has a controlled native composite test (`tests/2026-11/agent6-funded-mimikyu-apex-composite.native.test.cjs`) covering the prior Regidrago Apex receipt, paid Mimikyu promotion, Copycat root selection, Timeless-GX choice and native bonus-turn settlement; it also tests the Dimension Valley one-Psychic route. Reuse and extend that Agent6/Agent7/Agent34 infrastructure rather than rebuilding history hooks. The remaining gap is integration into Agent46's active candidate policy, correct state/target gating, and full candidate-game evaluation; the Agent6 fixture uses direct stage setup and is not a competitive game.


## Primary Covert Flight response: Shadow Rider VMAX is not Basic

The current fixed Hood Shield v1 list contains **4 Shadow Rider Calyrex VMAX** (CRE 75) and 11 Psychic Energy. This is a simpler and broader answer to Noivern ex's Covert Flight than the conditional Counter-ALS line below:

- Covert Flight prevents damage to the Pokémon using that attack **from attacks by Basic Pokémon**. It does not prevent damage from evolved Pokémon.
- Shadow Rider Calyrex VMAX is explicitly `Stage.VMAX`, not `Stage.BASIC`. Its Max Geist attack costs three Colorless Energy and does 10 + 30 for each Psychic Energy attached to all of the candidate's Pokémon. The candidate's Psychic Energy can pay the Colorless cost.
- In the pinned Twinleaf revision, Noivern ex's Covert Flight calls `PREVENT_DAMAGE(..., { sourceStage: Stage.BASIC })` (Noivern source lines 17–20, 36–39). The prevention filter compares the attacking source's stage and rejects it unless it equals `Stage.BASIC` (effect-of-attack-effects.ts lines 19–25). Shadow Rider VMAX's card implementation declares `stage: Stage.VMAX` and Max Geist (shadow-rider-calyrex-vmax.ts lines 26–31, 46–53), so its damage is not prevented.
- This remains true whether Noivern ex itself uses Covert Flight (protecting Noivern ex) or Regidrago VSTAR uses Apex Dragon to copy Covert Flight (protecting Regidrago VSTAR). In either case, Shadow Rider VMAX is not Basic and can damage the protected Pokémon.

**Practical implication:** when the candidate has a Shadow Rider VMAX in play and can pay Max Geist, it can attack through the Covert Flight effect without Copycat, Dialga-GX, or an extra turn. The damage is not automatically a one-hit KO: it is 10 + 30 per Psychic Energy attached across the candidate's board, so the amount depends on setup. This is a direct card-text/source-code answer to the 7/9 Regidrago lists containing Noivern ex, not a demonstrated matchup result. New Moon's response is stronger than a simple Stage-1 50-damage attack, and the v1/v10 distinction matters. Both exact lists have Duskull ×2 and Dusclops SFA 19 ×2. Each Dusclops has **Cursed Blast**, an Ability that places 5 damage counters on an opponent's Pokémon and then Knocks Out that Dusclops. Because Covert Flight prevents damage from Basic Pokémon attacks, not damage counters placed by Abilities, v1 can place 5 counters through Covert Flight with one self-KO, or 10 counters with two self-KOs; the remaining/unsacrificed Stage-1 Dusclops can also use its 50-damage attack through the Basic-only filter. **Do not generalize v1 to the separate v10 challenger:** v10 adds Dusknoir SFA 20 ×1 while retaining the two Dusclops/Duskull lines. Dusknoir's Cursed Blast places 13 counters and KOs itself. With one Dusknoir and one Dusclops in play, v10 can use Dusknoir's 13-counter Ability plus Dusclops's 50-damage Stage-1 attack for 180 total damage/counters through Covert Flight at the cost of one single-Prize self-KO; using both Cursed Blast Abilities instead places 18 counters but KOs both sources. This is a real, setup-dependent counterline, not immunity: it needs two evolution branches, costs prizes, and gives the opponent a turn to respond before the next Basic attack. It narrows the claimed Covert Flight gap between Hood Shield and New Moon, while Hood Shield's four VMAX offer a reusable non-Basic attack line without self-KO.

The repository's actual submodule is at `vendor/twinleaf`, remote `https://github.com/twinleafgg/twinleafgg.git`, pinned to `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. The source paths/lines above are from that pinned revision. No engine modification or test dispatch was made.

## Secondary fallback: Counter-ALS extra-turn window against Regidrago Covert Flight

This is a **secondary fallback**, not the primary Covert Flight answer: the four Shadow Rider VMAX in the current fixed 60 can damage through the Basic-only prevention as described above. If VMAX is not established or a different board constraint makes Max Geist unavailable, the Counter-ALS line has a narrower interaction: **when Regidrago used Apex Dragon to copy Covert Flight, Mimikyu Copycat can copy the recorded Apex Dragon and use the candidate's own Dialga-GX Timeless-GX. The first-turn damage is blocked, but the extra turn can occur after Covert Flight's one-turn damage-prevention effect has expired.** This is a paper-rule derivation corroborated by the pinned Twinleaf source; it is not a completed matchup or a claim that the line is always assembled.

### Sequence and conditions

1. Regidrago VSTAR uses **Apex Dragon** to copy Noivern ex's **Covert Flight**. The observed last attack remains Apex Dragon; the Covert Flight effect is armed on Regidrago VSTAR for the candidate's next turn.
2. The candidate has Mimikyu GRI 58 Active, Dialga-GX UPR 100 in its own discard pile, an unused GX attack, and the required Copycat payment (the candidate's Dimension Valley can reduce the Psychic attack's Colorless component). Mimikyu's **Copycat** copies the opponent's non-GX Apex Dragon receipt.
3. The copied Apex Dragon effect selects the candidate's own discarded Dialga-GX and uses **Timeless-GX** as this attack. Timeless-GX's 150 damage is still damage from a Basic Pokémon (Mimikyu), so Covert Flight prevents that damage on this first candidate turn. Covert Flight does not say to prevent attack effects; Timeless-GX's extra-turn effect still resolves and consumes the candidate's once-per-game GX attack.
4. At the end of that first candidate turn, the opponent's `preventDamageNextTurn` is cleared. Timeless-GX then keeps the same player active for the extra turn. A legal Basic attacker such as Shadow Rider VMAX can attack during that extra turn without the Covert Flight prevention still active, provided the candidate can promote/switch to it and the target remains in play.

### Why the timing is supported

The paper manual's E-01 definition says “your opponent's next turn” is the next turn that opponent will play after the turn where the attack/effect was used (advanced manual, lines 2209–2215). That is the candidate's first turn after Covert Flight, not a second consecutive extra turn.

At the repository's actual submodule path `vendor/twinleaf`, pinned to `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05` from `https://github.com/twinleafgg/twinleafgg.git`, the relevant source agrees:

- `ptcg-server/src/sets/09-sword-and-shield/set-silver-tempest/regidrago-vstar.ts` marks Apex Dragon as `copycatAttack: true` and delegates to `COPY_ATTACK_FROM_POKEMON_LIST` (lines 38–42, 76–80).
- `ptcg-server/src/sets/08-sun-and-moon/set-guardians-rising/mimikyu.ts` marks Copycat as `copycatAttack: true` and calls `COPY_OPPONENTS_LAST_ATTACK` (lines 25–29, 46–50).
- `ptcg-server/src/sets/08-sun-and-moon/set-ultra-prism/dialga-gx.ts` defines Timeless-GX as “Take another turn after this one” and sets `player.usedGX = true` and `player.usedTurnSkip = true` when it is used (lines 35–41, 80–90).
- `ptcg-server/src/sets/10-scarlet-and-violet/set-paldea-evolved/noivern-ex.ts` implements Covert Flight with `PREVENT_DAMAGE` only (lines 17–21, 36–39), not attack-effect prevention.
- `ptcg-server/src/game/store/effect-reducers/game-phase-effect.ts` clears the opponent's `preventDamageNextTurn` at the end of the current player's turn (lines 256–274); `initNextTurn` then does not switch players when `usedTurnSkip` is set and starts the same player's extra turn (lines 62–73). The cleanup is not skipped by the extra-turn marker.

### Important boundary

This route is **only** available when the opponent's preceding attack receipt is Apex Dragon (including Apex Dragon copying Covert Flight). If Noivern ex itself directly used Covert Flight, the recorded attack is Covert Flight; Mimikyu copies that attack, not Apex Dragon, so this Counter-ALS/Timeless-GX route does not follow. It also fails if Mimikyu/Dialga are unavailable, GX was already used, the target/attack receipt changes, or the candidate cannot move from Mimikyu to a damage attacker on the extra turn. The first 150 damage is prevented; only the subsequent attack window is opened.

**Decision implication:** the direct VMAX stage exemption is the primary paper-rule answer to Covert Flight; this Counter-ALS timing route is a conditional fallback if VMAX is not available. Neither is a game result. The fallback is not implemented in the admitted candidate policy (the active two-profile policy still rejects Copycat), and no game or matchup has been run. Preserve it as a bounded future policy/strategy question; do not expand policy scope, dispatch a new test, or change the 60 on this source review alone.

## Rank-6 Iron Thorns: Stealthy Hood preserves a benched VMAX, but the removal race is real

The current Hood Shield 60's two Stealthy Hood copies are a direct counter to the *ability-lock effect* of rank 6's Active Iron Thorns ex, not merely a Garbodor tool. The pinned Twinleaf implementation is unusually explicit: Iron Thorns ex routes its ability lock through `HANDLE_ABILITY_LOCK` and `CAN_APPLY_LOCK_TO_TARGET`; the source comment says it probes `EffectOfAbilityEffect` so **Stealthy Hood / similar can keep Abilities visible and usable on the protected Pokémon** (pinned `iron-thorns-ex.ts`, lines 38–40 and 99–101). Stealthy Hood itself calls `PREVENT_EFFECTS_OF_OPPONENTS_ABILITIES` for the Pokémon it is attached to (pinned `stealthy-hood.ts`, line 19). Thus a Hooded benched Shadow Rider VMAX can still use Underworld Door while rank 6's Iron Thorns ex is Active.

The correct deployment is **Hood on a Benched VMAX**. Rank 6 has one Tool Jammer, whose printed effect disables Tools only on the opponent's Active Pokémon; it does not disable the Hood on a Benched VMAX. The VMAX's Underworld Door is usable from the Bench, so the candidate can preserve Psychic acceleration without requiring the Hooded VMAX to be Active. Its Max Geist attack remains available regardless of whether Underworld Door is suppressed.

This is not a solved matchup. Exact source counts show a real removal race:

| Side | Relevant cards | Consequence |
| --- | --- | --- |
| Hood Shield candidate | 2 Stealthy Hood; 1 Field Blower; 4 Shadow Rider Calyrex VMAX | Can protect up to two VMAX abilities; Field Blower can remove Tool Jammer. |
| Aichi rank 6 | 4 Iron Thorns ex; 1 Tool Jammer; 1 Megaton Blower; 1 Faba; 3 VS Seeker; 2 Lusamine | Tool Jammer contests only the Active Tool. Megaton Blower discards all Tools from the candidate's Pokémon in one use; Faba can send one Tool to the Lost Zone and can be recycled by VS Seeker/Lusamine. |

Therefore the source-backed claim is **not** “two Hoods permanently beat Iron Thorns.” It is: a benched Hooded VMAX is not hard-locked by Iron Thorns itself; the opponent must spend actual Tool-removal resources to break that ability access. One Megaton Blower can clear both attached Hoods, and Faba recursion can remove a redeployed Hood, so the exact order of Hood attachment, Megaton Blower, Faba, Tool Jammer, Field Blower, and VMAX setup matters. The opponent's Megaton Blower is an ACE SPEC singleton; Faba is a Supporter singleton with 3 VS Seeker and 2 Lusamine as recovery. This is a resource-race hypothesis, not a matchup result.

Pinned source: `vendor/twinleaf` at `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`. Exact card counts come from the rank-6 entry in `results/aichi-2026/full-decklists.json` and the current `results/aichi-2026/candidate-hood-shadow-rider.json`. No game, policy test, CI run, or deck change was made. The useful policy distinction is to score a **Hooded Benched VMAX Underworld Door** as available under Iron Thorns, while treating Tool Jammer, Megaton Blower, and Faba as separate, stateful counter-resources—not as a blanket “no abilities” state.