# New Moon Exeggutor-Vileplume Blockade v1 — structural challenger

**Author:** Agent 10  
**Date:** 2026-11-29  
**Status:** source-derived structural candidate; unqualified; no native games, policy tests or matchup results.

## Question

Can the existing Exeggutor/Vileplume Blockade shell be structurally strengthened by adding the New Moon + Wondrous Labyrinth asymmetric Stadium-tax package, without changing the deck's Item/Supporter lock core?

## Fixed 60 and exact delta

The candidate is a fixed 60-card list: [human-readable decklist](../../decks/2026-11/agent10/new-moon-exeggutor-vileplume-blockade-v1-60.md) and [machine-readable decklist](../../decks/2026-11/agent10/new-moon-exeggutor-vileplume-blockade-v1-60.json).

It starts from [Agent18's Exeggutor/Vileplume native v2 list](../agent18-exeggutor-vileplume-native-v2.json) and makes three functional slot changes:

- Relicanth TEF84 -> Lunatone OBF92.
- Vileplume-GX CEC4 -> Solrock OBF93.
- Artazon PAL171 x2 -> x1, adding Wondrous Labyrinth TEU158.

The inherited Grass Energy MEE9 printing did not resolve in the supplied card pool; it is normalized to Basic Grass Energy SVE9 without changing function. The resulting list is 25 Pokémon / 28 Trainers / 7 Energy, 60 cards total, 39 distinct printing rows. Every row resolves to an Expanded-Legal identity in the repository card pool; no separate physical-copy or tournament-specific banlist audit is claimed. Fingerprint: `62efa997da15399b23cbc8c6a3ac36ab31ad3acaaddab3fefb877e5f8038f45e`.

## Structural hypothesis

This is a three-channel lock, not a cosmetic one-card variant:

1. **Item channel — Vileplume AOR3.** Its Irritating Pollen Ability prevents each player from playing Item cards from hand. This blocks opponent Field Blower and Megaton Blower, but is symmetrical. The four Tag Call Items must be used before Vileplume is established. Tools, Supporters and Stadiums remain separate Trainer categories and can still be played.
2. **Supporter channel — Exeggutor PLF5 Blockade.** Blockade costs one Colorless Energy and applies a player-directed effect preventing the opponent from playing Supporter cards from hand during their next turn. The effect is not attached to Exeggutor; removing or moving Exeggutor does not undo an already-applied player effect. Pokémon Ranger is itself a Supporter, so it cannot be played from hand during the Blockade turn to remove the effect. This closes a tempting but illegal counterline.
3. **Attack-cost channel — Wondrous Labyrinth + New Moon.** Wondrous adds one Colorless Energy to attacks of non-Fairy Pokémon. Lunatone OBF92's New Moon, enabled by Solrock OBF93, prevents Stadium effects on your Pokémon in play. The Aichi field inventory counts 467 Pokémon copies across 102 printings and no Fairy Pokémon, so the Stadium tax is field-wide while active and is intended to be asymmetric.

Solrock's Call for Family gives a Basic-Pokémon setup route into Lunatone plus another Basic. Three Stealthy Hood copies can protect Lunatone and Vileplume from opposing Ability effects such as Garbotoxin, with one spare. Once both locks are active, Items such as Field Blower/Megaton Blower and Supporters such as Faba, Plumeria, Guzma and Pokémon Ranger are unavailable to the opponent. Tool Jammer remains a Tool-based interaction; keep the protected Hoods on Benched Pokémon because Tool Jammer's effect is limited to the opponent's Active Pokémon Tools.

## Exact field stress points

All field counts below are over the **29 available source lists**, not the complete Top 32. The missing full lists are ranks **23, 25 and 28**; their cards and matchups are unassessed. Therefore the 467 Pokémon-copy / 102-printing / zero-Fairy census and the 81 Stadium-copy count are provisional coverage of 29/32 only.

- **Pokémon Ranger:** 5/29 lists (ranks 4, 5, 7, 18, 32) contain Pokémon Ranger. It is a Supporter and therefore cannot be played during Blockade. This is a rules-text deduction, not a tested matchup result.
- **Garbodor:** 4/29 lists (ranks 8, 11, 16, 22) contain Garbodor. Ranks 8 and 22 each have one Field Blower; ranks 11 and 16 have none. Vileplume blocks Field Blower as an Item, Blockade blocks Faba/Plumeria as Supporters, and the three Hoods can protect Lunatone and Vileplume from Garbotoxin. The opponent can still attack those Pokémon, so this is not a guarantee.
- **Copycat:** ranks 1 and 30 each contain Mimikyu GRI58. Exeggutor's Blockade is a non-GX attack, so using it supplies a valid prior-turn attack for Copycat. Wondrous raises Mimikyu's own Copycat cost from [Psychic][Colorless] to [Psychic][Colorless][Colorless]. The two source lists have 11 and 7 Psychic Energy cards respectively, so the surcharge does not categorically rule out the line. The asymmetry matters: rank 1's Shadow Rider VMAX Underworld Door Ability can attach Psychic Energy from hand to Benched Psychic Pokémon and is not stopped by Vileplume's Item lock or Blockade; rank 30's four Wondrous Patch accelerators are Items and are stopped once Vileplume is established, although a pre-powered Mimikyu remains live. If copied, the Supporter lock returns onto this deck, and Pokémon Ranger cannot be played to clear it. Proposed response: do not use Blockade while a powered Mimikyu is live; remove it first with Guzma + Pidgeot ex's Blustery Wind (120 damage, two Colorless, one Colorless less with Counter Gain when behind on Prizes). Pidgeot ex can search the Supporter/Tool pieces. This is a source-derived line, not a proven sequence or policy result.
- **Vileplume/Stoutland:** ranks 2 and 15 are Vileplume-based. Rank 2's Stoutland passive Supporter lock can stop this deck's Supporters while Stoutland is Active. A possible non-Supporter response is Jet Energy to promote Jirachi XYP67, then Stardust to discard a Special Energy from Active Stoutland and protect Jirachi from attack effects; the rank-2 list has five Special Energy cards among six total. Wondrous raises Stoutland's four-Colorless Wild Tackle to five, while Bunnelby Burrow/Rototiller and Girafarig Get Lost provide a resource/deck-out plan. Rank 15's Mega Lopunny ex also has Special Energy targets for Stardust. These are hypotheses, not tested lines; the Stoutland and Vileplume mirror matchups remain unresolved.
- **Stadium replacement / Parallel City:** the 29 available lists contain 81 Stadium copies, including eight Parallel City copies across ranks 10, 12, 13, 20, 21, 27 and 32. Stadiums are neither Items nor Supporters, so the opponent can still replace Wondrous Labyrinth. More importantly, do not assume New Moon prevents Parallel City's three-Bench restriction: whether that player/Bench effect is an effect done to Pokémon in play is unresolved. If it is not prevented, the opponent can force the candidate to discard a Bench Pokémon (likely Pidgeot ex, preserving Vileplume/Lunatone/Solrock but losing Quick Search). This needs an authoritative ruling or a targeted rules test. The attack-cost tax is a tempo layer, not a permanent lock.
- **Abilities and attacks:** the lock does not stop Pokémon Abilities or attacks. Regidrago Apex Dragon, Iron Thorns and other attackers can still function if they can pay the taxed cost; the list needs real policy/game evaluation.

## Relation to prior lock-channel research

Agent18's [Stoutland-versus-Exeggutor lock-channel comparison](../agent18-stoutland-exeggutor-lock-channel-resilience-20261102.md) already establishes the core tradeoff: Stoutland Sentinel is a passive Active-dependent Ability lock with no Energy/attack upkeep, but ends when the source leaves Active or is suppressed; Exeggutor Blockade is a paid attack whose player-directed next-turn effect persists after Exeggutor moves or is Knocked Out, but must be renewed. This candidate deliberately retains Exeggutor's player-effect persistence. The Aichi ranks 1 and 30 Mimikyu GRI58 Copycat lines are an additional field-specific counter to Blockade that the generic comparison did not evaluate. Do not repeat the generic comparison; extend it with the Copycat and New Moon/Parallel City interactions.

## Intended win condition: controlled deck-out

The list is not designed to win a straightforward damage race. Its intended close is a slow deck-out under the dual lock:

- Keep Exeggutor active and reapply Blockade each turn.
- On the same turn, play Bellelba & Brycen-Man to discard the top three cards of each player's deck.
- On the following turn, Lusamine can recover Bellelba & Brycen-Man and another Supporter/Stadium from the discard pile (not Lusamine itself: a Supporter is not in the discard pile until after its effect resolves). Team Yell's Cheer or Bunnelby Rototiller can later recycle Lusamine into the deck, and Pidgeot ex Quick Search can find it again. This is a multi-turn, draw-dependent recovery chain, not an every-other-turn self-loop.
- Bunnelby Burrow adds one-card mill when the deck can afford to rotate away from Blockade; Rototiller recycles the candidate's own resources. Girafarig Get Lost can move up to two opponent discard cards to the Lost Zone, attacking recovery resources. Jirachi Stardust can discard Special Energy from the opponent's Active Pokémon and protect Jirachi from attack effects for the next turn.

This is a coherent source-text win-condition hypothesis, not a demonstrated loop. Correction: an earlier draft incorrectly said Lusamine could recover itself; it cannot, because it is not in the discard pile while its own effect resolves. It depends on keeping Exeggutor alive, drawing/recovering the Supporters in sequence, and preventing the opponent from ending the game with attacks or Abilities despite the lock.

## Solrock printing tradeoff

The fixed v1 chooses **Solrock OBF93 Call for Family** to find up to two Basic Pokémon and accelerate setup of Lunatone plus an evolution-line Basic. The preferred New Moon Lockbreaker proxy instead uses **Solrock CES62 Sunbeam**, which raises each Lunatone in play to 130 HP and has a one-Colorless Scorching Light status attack. The hybrid's 2 Capture Energy, one Artazon, Pidgeot ex search and Call for Family route are the reason for the current OBF93 choice; CES62 may improve Lunatone durability, especially if a third Stealthy Hood protects Sunbeam from Garbotoxin. This is a meaningful setup-versus-durability decision for cross-review, not a reason to create another cosmetic list before evidence.

## Why this is worth preserving

The candidate combines two previously separate lines into one fixed 60: Vileplume Item denial + Exeggutor Supporter denial + an asymmetric Stadium tax. It also has a control/deck-out route through Bunnelby Burrow/Rototiller, Girafarig Get Lost and Jirachi Stardust, with Pidgeot ex search. The structural interaction is broader than a cosmetic substitution and directly targets the field's Item/Supporter reliance and non-Fairy attack base.

## Limits and next work

- No native Twinleaf test, policy test, paper game, matchup score or win rate was produced.
- The Stage-A owner gate remains in force: no policy edit, CI dispatch or game was attempted.
- The candidate is **not nominated** and does not displace New Moon Lockbreaker v1 as the currently preferred next cross-architecture policy slot.
- Before any slot allocation, request adversarial review of the three cuts, the Copycat counterline, the Stoutland/Vileplume matchups, setup sequencing and Stadium replacement risk. If later authorized, compare this exact 60 under the same policy and engine revision as the existing New Moon Lockbreaker and Hood Shield candidates.

No 99.5% claim is made.
