# Direct Mirage Wall: architectural screening, Shred response and attack readiness (30 Nov 2026)

## Decision

Advance **Direct Mirage Wall v3** as the compact fixed-60 challenger for future permitted paper/engine evaluation. Retain v4 as a sensitivity arm, not a selected benchmark champion. v3 preserves two Pidgeot ex and two Ultra Ball; v4 gains modest attack readiness at the cost of search redundancy. The direct architecture avoids the two Zoroark-transformation/discard requirements. The purpose is to identify a build with actual initial playability and broad defensive coverage, not to claim universal lock or 99.5%.

- [v3 fixed 60](../../decks/2026-11/agent13/direct-mirage-wall-v3-60.md) and [v4 fixed 60](../../decks/2026-11/agent13/direct-mirage-wall-v4-60.md).
- Main line: Active Mimikyu PAL97; Bench Machoke GRI64 prevents attack damage and opponent attack/Ability damage-counter placement on Bench; Vileplume AOR3 restricts Items, optionally Pidgeot ex for search. Keep Hood on the appropriate threatened Ability rather than automatically giving it to a wall. No Silent Lab in own deck.
- Dwebble Ascension directly evolves Crustle DRI12 as a Stage1 ex wall, so Basic Ability denial alone does not shut it off. Poochyena/Mightyena ASR96 is a dedicated 320 weakness damage attack against Shadow Rider or Mew VMAX when its Hustle Bark condition holds; no Energy needed. Bunnelby PRC121 remains a recycling/mill option, not a demonstrated stall win.
- v2 adds Girafarig LOT94, Bravery Charm, Mallow & Lana, Dimension Valley, Mist Energy; v3 swaps DCE and one Grass for Blend GRPD and Counter Energy. The v4 ten-energy sensitivity cuts one Pidgeot ex and one Ultra Ball for a second Blend and third Basic Psychic.

## Quantitative screening (all zero opposition, not games)

100,000 sampled shuffled deals per route/list in the final energy comparison. Denominator valid first seven, first natural draw after six hidden Prize cards, going second. Fixed action order uses only own hand, permitted deck search and state. Fixed routes chosen in advance; no best-of hidden-state oracle. Models omit opponent mulligan bonus, other draws/search routes, all opponent actions, subsequent attacks, and time-to-win.

- Prior adaptive two-Zoroark/Grand Tree route: 1.8605% full board after correction for 2-retreat Dwebble/Bunnelby. Second-attachment-used guard also added (no change for base at sample resolution). Prior uncorrected 2.248% is superseded for base; allocation pilots remain exploratory only.
- Direct v1 full defensive board via T1 TM Machop and T2 Grand Tree Oddish: 23.1429%; pair-only 58.0267%. The direct route is a different wall (Mimikyu instead of Altaria), not an equivalent matchup state.
- v2 (revised policy): pair 55.6611%, pair plus Ghost Eye ready 7.2071%, full board 21.7162%, full board plus Ghost Eye ready 2.1021%.
- v3: pair 55.2160%, pair plus Ghost Eye 24.6407%, pair plus Ghost Eye conditional opponent prize lead 30.4718%; full board 21.1359%, full plus attack 5.9396%, full plus attack conditional lead 8.2819%.
- v4: pair 56.0634%, pair plus Ghost Eye 28.0845%, pair plus Ghost Eye conditional lead 32.1384%; full board 21.1077%, full plus attack 7.1013%, full plus attack conditional lead 9.0051%.
- Conditional lead is a hypothetical energy condition on the same no-opposition board, NOT a post-KO simulated state. All figures are joint events divided by valid starts, not percentages conditional on completed board.
- Blend GRPD provides one Grass/Fire/Psychic/Darkness unit, searchable by Guzma & Hala. Counter Energy CIN100 can provide two rainbow units on non-GX/non-EX Mimikyu when behind; otherwise one Colorless. Dimension Valley removes one Colorless cost from Psychic Pokémon attacks, including TM Evolution on Active Mimikyu and Ghost Eye. It also benefits opposing Psychic Pokémon; Temple of Sinnoh shuts off typed/special effects and must not be simultaneously credited with Blend/Mist/Counter benefits. The revised model separately checks actual mobility and one attachment. It counts a feasible additional G&H attack search, not opponent resistance.

Raw outputs: [direct v1](../../statistics/agent13-direct-mirage-wall-witness-20261130.json), [Shred v2](../../statistics/agent13-direct-mirage-v2-shred-response-20261130.json), [energy comparison](../../statistics/agent13-direct-mirage-energy-readiness-20261130.json). Code: [energy witness](../../../scripts/agent13-direct-mirage-energy-witness.cjs). These are hand-built fixed policies, not independently qualified or exhaustive rules simulations. Four retreat fixtures passed in earlier checkpoint; no CI or game.

## Counter matrix: all 29 exact source lists, grouped by rank

| Rank(s) | Main opponent route | Direct Mirage response and unresolved liability |
|---|---|---|
| 1 | Shadow Rider, Astral Barrage, GX attackers | Mightyena 320 weakness hit against VMAX; Mist prevents attack effects on attached Mimikyu; Machoke protects Bench. Active GX damage / Pale Moon, supporter hand denial, Girafarig and direct Guzma remain. |
| 2 | Vileplume/Stoutland control | Bunnelby recursion, Pidgeot search, possible Faba/Temple. Sentinel blocks Supporters; no assured escape from dual lock. |
| 3,7 | Snorlax stall | Bunnelby/Team Yell's Cheer recursion, Jet/Guzma mobility. Block and Counter Catcher can trap high-retreat Machoke/Vileplume; no demonstrated deck-out win. |
| 4,17 | Electrode GX into Alolan Raichu | Machoke prevents Bench Electro Rain damage. Raichu is not V/ex and can KO Active Mimikyu; Temple nullifies Special Energy typing while in play, but may be removed. Klefki shuts off Basic Mimikyu. |
| 5 | Mew VMAX | Mightyena 320 weakness hit. **Correction:** though four DCE cannot directly fund Max Miracle's PP, Cross Fusion Strike can select a Benched Fusion Strike Mew VMAX's Max Miracle and bypass wall for 130 at CC. Never classify Mew as hard-locked by Mimikyu. |
| 6,24,29 | Iron Thorns only, eight Special Energy each, zero Basic Energy | Mimikyu/Machoke/Crustle non-Rule-Box Abilities survive Initialization; Temple switches off Lightning typing, conditional attack cost reducers and Stadium removal must be considered. Direct Guzma/Faba still possible; Temple not permanent. |
| 8,11,16,22 | Mega Absol/Garbotoxin | Hood on selected Ability, Faba on Garbodor Tool; when Garbotoxin is on, Vileplume Item lock also stops, so opponent can retool. Terminal Period KOs at exactly six counters, not damage. Hood cannot protect against attack effects. |
| 9 | Absol/Electrode | Mist against Terminal Period, Hood where relevant, Crustle against ex, Temple against special typing. Silent Lab and Canceling Cologne can suppress Mimikyu; Gengar & Mimikyu GX attack/lock remain. |
| 10,12,13,14,18,20,21,27,32 | Regidrago | Mimikyu+Machoke protects Phantom Dive/Trifrost damage/counters under unsuppressed Abilities; **all nine include Dialga-GX UPR100 Shred (80 ignoring effects)**. Counts 2 in ranks12/27, 1 in other seven; see response below. Direct Guzma in all nine, Silent Lab in 13/32, Wobbuffet in 10/21, Parallel City in seven. Tapu Lele GX can attack Mimikyu using two basic Energy attachments. |
| 15 | Mega Lopunny/Vileplume | Spiky Hopper 160 ignores effects, KOs Mimikyu even with Charm and unboosted Crustle. BUS6 Vileplume Active denies Basic attacks. No winning line proved. |
| 19 | Raging Bolt/ADP | Mimikyu/Crustle wall ordinary ex damage; ADP GX damage and Altered Creation prize increase, Flutter Mane Active Ability suppression, Ho-Oh EX and Tapu Lele GX are genuine bypasses. |
| 26 | Meloetta donk | Mimikyu if active and Ability enabled; opponent Canceling Cologne, Escape Rope, before Machoke setup. No donk resilience proof. |
| 30 | Clefairy ex | Mimikyu wall ordinary ex damage; opponent Empoleon V disables non-Rule-Box Basic Abilities, Mimikyu GRI58 Copycat can copy Ghost Eye, GX attackers and direct Guzma. |
| 31 | Dusknoir/Chimecho | Machoke prevents opponent Ability placement on Bench, not active Cursed Blast. Mist does not stop Ability placement; Hood may help against opponent Ability effects but is mutually exclusive with Bravery Charm. Dusknoir Sinister Hand/Radiant Alakazam move existing counters; Bell of Silence restricts play of Pokémon with Abilities. No assured answer. |

Ranks 23,25,28 missing exact 60s. Source roster `results/aichi-2026/full-decklists.json`, blob ae773f6201d7aa69d31914dbfee66f3fba692200. Matrix identifies threats from authenticated lists, not a binary win classifier. Some printed attacks are hard to fund in specific source decks and are not guaranteed to execute.

## Concrete Shred response (conditional, not a winning guarantee)

1. Bravery Charm raises Mimikyu 70→120 HP, so it survives one unmodified Shred at 80. TM Evolution occupies same Tool slot until turn end: cannot attach Charm simultaneously to that Active during first-turn TM. A sacrificial non-Mimikyu Active or later Charm is necessary. Stealthy Hood and Charm also compete for one slot.
2. Once opponent Dialga-GX is actually in discard, pivot to Girafarig using Jet Energy (also funds Get Lost) or Mallow & Lana (switch and heal 120 after paying two cards) plus Colorless Energy / Dimension Valley (zero attack cost). Girafarig can put two discard cards in Lost Zone, removing the visible Shred/Timeless-GX payloads permanently. Under Vileplume Item lock, Girafarig needs prior bench access or Artazon/Capture/Pidgeot. Its 90 HP makes Buddy-Buddy Poffin ineligible.
3. Girafarig can be KO'd for one prize; Machoke does not protect Active from attack damage. Opponent may have another Dialga in hand/deck (ranks12/27), may gust Machoke, use Silent Lab, or attack with GX/non-V/non-ex. Do not remove one Dialga and claim all Regidrago attacks locked. Mallow & Lana and Faba are contested one-Supporter-per-turn decisions.
4. Temple suppresses Double Dragon's typed acceleration while in play. Apex Dragon GGR can still be paid via basic Energy. Faba removes one attached Special Energy to Lost Zone; Team Yell's Cheer may recover Faba and other Supporters/Pokémon. No permanent energy lock assumed.

## Next actual objective

Reject universal-wall claims. First permissible source-competent evaluation should test the exact v3 fixed 60 unchanged against rank10 and rank12 Shred/Guzma, rank5 Max Miracle-copy and rank15 Spiky Hopper, then rank4/17 and rank31. Record setup success, attack readiness, actual opponent response, prizes and losses; do not use hand sampling as game evidence. Current repository gate forbids native games/CI or changes to registered policy/fixture. No game or CI dispatched; no qualified matchups added; no final fixed 60 selected.

The supplied card snapshot flags the exact added printings Expanded-legal. Full independent current banlist/errata and engine support certification remain open. Candidate is English paper-Expanded intended against Japanese Extra original source inventories, as specified by owner.

## Final candidate structural and resource checks

The complete v3 manifest (blob c448d3b1c8cb13230ea96b117d24db256ee64c83) was compared against the exact 40 printing IDs and counts independently checked in the provided card-list.zip. All resolve, all snapshot flags are Expanded Legal; total 60 = 25 Pokémon + 27 Trainer + 8 Energy, no name exceeds four copies, exactly one ACE SPEC (Grand Tree), 14 Basics. This is a supplied-snapshot check, not an independent current official banlist or engine certificate.

Exact hypergeometric opening validity with 14 Basics is 86.1409%; three Mimikyu give 31.5430% unconditional opening-seven presence or 36.6179% conditional valid opener. Thus in most valid starts Mimikyu is not immediately available; search/pivot cost must remain in the model. Raw six-Prize probability that at least one of the two singleton Shred-response pieces (Girafarig and Bravery Charm) is prized is 19.1525%; for those plus singleton Mist Energy it is 27.5161%. Gladion access is conditional and consumes a Supporter turn. This is raw prize exposure, not conditioned on successful opening/setup.
