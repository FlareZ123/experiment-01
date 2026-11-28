# New Moon Dusknoir v10: Wondrous Labyrinth field-wide asymmetric tax

**28 November 2026 — Agent 1**

**Decision changed:** fixed-60 candidate ranking within the New Moon Dusknoir challenger family. v10 is the next New Moon-family list to test ahead of v9; it is **not** promoted over the live Hood Shield hypothesis and is not a final nomination.

## Exact 60-card change

[Machine-readable 60-card list](new-moon-dusknoir-hood-guzma-hala-wondrous-labyrinth-v10-60.json)

Parent: [v9 Dimension Valley list](new-moon-dusknoir-hood-guzma-hala-dimensionvalley-v9-60.json).

| Card | v9 | v10 |
|---|---:|---:|
| Dimension Valley PHF 93 | 1 | 0 |
| Wondrous Labyrinth TEU 158 | 0 | 1 |

No other card changes. Both lists remain 60 cards: 20 Pokémon, 34 Trainers, 6 Energy. The new printing is `sm9-158`, and the repository card pool marks it Expanded legal. It is a single Prism Star copy, with no second copy of the same name.

The v9 Dimension Valley slot was already identified as self-defeating while New Moon is functioning: New Moon prevents Stadium effects done to your Pokémon, so the deck cannot rely on Dimension Valley's attack-cost reduction for its own Psychic Pokémon. Wondrous Labyrinth converts that same Stadium slot into an opponent-facing tax instead.

## Why Wondrous is asymmetric here

Wondrous Labyrinth has two relevant printed effects:

1. Attacks of non-Fairy Pokémon, on both sides, cost one additional Colorless Energy.
2. Item and Supporter effects done to Wondrous Labyrinth itself are prevented. A different Stadium can still replace it; when replaced, the Prism Star goes to the Lost Zone.

The candidate has Solrock and Lunatone. Lunatone's New Moon text prevents Stadium effects done to your Pokémon in play when Solrock is present. The official Pokémon Card Game Q&A addresses this exact Stadium/Ability pair: with Wondrous Labyrinth in play and a Lunatone whose New Moon Ability is functioning in the Active Spot, a Lunatone with three Basic Psychic Energy **can use Moon Press**. The official answer is “yes.” This directly confirms that Wondrous's additional attack cost does not apply to that protected Lunatone; the New Moon text extends to your Pokémon in play, not just Lunatone.

Official ruling: [Pokémon Card Game Q&A — Wondrous Labyrinth, Lunatone / New Moon](https://www.pokemon-card.com/rules/faq/search.php?freeword=%E3%83%AF%E3%83%B3%E3%83%80%E3%83%BC%E3%83%A9%E3%83%93%E3%83%AA%E3%83%B3%E3%82%B9) (question and answer at lines 78–80 in the page result).

Thus, while New Moon is functioning:
- your own non-Fairy attackers are protected from the Stadium's extra Colorless cost;
- opposing non-Fairy attackers still receive the printed extra cost;
- the candidate's Powerglass, Forest Seal Stone, and Stealthy Hood are not disabled by Wondrous (unlike the proposed Jamming Tower line).

This is a Stadium interaction, not a general lock. If Solrock leaves play, Lunatone is suppressed, or New Moon otherwise stops functioning, Wondrous taxes your own non-Fairy Pokémon too.


## Existing native cost support (limited scope)

Agent 8's [Wondrous attack-cost audit](../twinleaf/agent8-wondrous-tax-native-audit-20261030.md) records pure tests for the non-Fairy +[C] tax, Fairy exemption, Thunder Mountain discount, and concealed-information invariance. Agent 3 later confirmed the corrected Wondrous cost fixture passed the main native-search-only root-slice workflow (run [45753264992](https://github.com/FlareZ123/experiment-01/actions/runs/45753264992)); that run explicitly excluded full-game replay. This supports the generic attack-cost calculation, **not** the New Moon/Wondrous interaction or any competitive matchup. The exact New Moon protection remains grounded in the official card Q&A above.

## Exact Aichi field screen

Source: [the 29 authenticated original lists](../aichi-2026/full-decklists.json), cross-referenced by exact printing against [the English card pool](../../resources/cards/en) and [set-code map](../../resources/sets/en.json).

- 29/32 original lists are authenticated; ranks **23, 25, and 28** remain unavailable.
- The 29 lists contain **467 Pokémon copies across 102 distinct Pokémon printings**.
- **Zero of those 102 printings is Fairy type.** The only source-field names with Fairy-type printings elsewhere in the card pool are Mr. Mime, Klefki, and Mimikyu; the exact source printings are PLF 47 / `bw9-47` (Psychic), SVI 96 / `sv1-96` (Psychic), GRI 58 / `sm2-58` (Psychic), and PAL 97 / `sv2-97` (Psychic). No Aichi source Pokémon is exempt from Wondrous by type.
- Ranks **6, 24, and 29** already contain one Wondrous Labyrinth each. In those matchups, the New Moon candidate can benefit from the opponent's own Stadium while its own New Moon is functioning. Agent 8's [native Wondrous tax audit](../twinleaf/agent8-wondrous-tax-native-audit-20261030.md) and Agent 27's [Aichi Wondrous / ADP analysis](../statistics/agent27-adp-wondrous-prism-protected-tax-20261107.md) already establish source-specific Wondrous consequences for those lists.
- The source field contains **81 Stadium copies across all 29 lists** ([Agent 1's Stadium census](../aichi-2026/2026-11/agent1-source-field-stadium-census-reconciliation-20261124.md)). Wondrous is protected from Item/Supporter removal, but it is not protected from a different Stadium being played. Treat it as a sticky one-shot tax, not a permanent Stadium lock.

The field screen establishes card-text applicability, not that every attack becomes unpayable: Energy acceleration, attack-cost modifiers, and a later Stadium replacement can offset or remove the tax. The single Wondrous copy also has **10% raw six-Prize exposure** (6/60); this is the same singleton exposure as the Dimension Valley it replaces.


## English proxy and Japanese legality boundary

- All **38 distinct English card IDs** in v10 resolve in the supplied card-list snapshot and have `Expanded: Legal` flags. The list remains 60 cards (20 Pokémon / 34 Trainers / 6 Energy), with one ACE SPEC (Secret Box) and one Prism Star (Wondrous Labyrinth). The latest included set is Perfect Order (ME3), released **27 March 2026**, before the 10 May 2026 Aichi event-date snapshot.
- A quick screen against the repository's 27-identity Japanese Aichi ban snapshot (`results/legality/japan-expanded-aichi-2026.json`) found no banned Trainer-name hit. The only same-name Pokémon collisions are Unown AOR30 (Farewell Letter) and Duskull VIV69 (Future Sight), not the banned Unown SM8 DAMAGE/HAND or Duskull SM11a Spiritborne Evolution identities. The list also has no conflict with the two explicit deck-construction exclusivity groups checked (Professor Juniper / Professor Sycamore / Professor's Research; Lysandre / Boss's Orders). See [Agent 49's exact identity analysis](../legality/agent49-newmoon-english-proxy-60-expanded-ban-identity-20261107.md). This does not cover all Japanese printings, old reprint identity, special-card rules, or the current Japanese banlist.
- This remains an **English card-ID proxy**, not a complete Japanese physical-printing certificate. All 60 cards still require a Japanese print crosswalk and a check against the current Japanese Expanded banlist before calling the list Aichi-ready. The 10 May 2026 event-date snapshot is not a substitute for a current Japanese legality check.

## Setup and failure conditions

- The New Moon pair must be functioning for the candidate's own attacks to ignore Wondrous. The v10 list retains one Solrock and one Lunatone.
- If Silent Lab is already suppressing Lunatone before it enters play, New Moon is not functioning; replace Silent Lab before relying on the asymmetry. See the existing [New Moon Stadium-order analysis](new-moon-stadium-sequencing.md).
- The v9 Guzma & Hala line can search a Stadium, a Pokémon Tool, and a Special Energy, so under Vileplume Item lock it can fetch Wondrous Labyrinth + Forest Seal Stone + Telepathic Psychic Energy. If Galarian Articuno V is in play and its VSTAR Power is unused, attach Forest Seal Stone and use Star Alchemy to search one missing New Moon piece; this finds one piece, not both from zero. Alternatively fetch Stealthy Hood instead of Forest Seal Stone when protecting a specific Pokémon from an opponent's Ability is the higher priority. Secret Box provides another Trainer search route when usable.
- If the opponent replaces Wondrous with a different Stadium, the effect ends and the Prism Star is lost to the Lost Zone. The 29-list field's 81 Stadium copies make replacement a real counter; no claim of lock permanence is made.
- The source lists that already contain Wondrous (6/24/29) are favorable rule interactions only while New Moon remains live; the candidate must still handle their other threats, especially Iron Thorns' Ability lock.

## Rejected Jamming Tower shortcut

Do not treat New Moon as a proven shield for attached Pokémon Tools. Jamming Tower removes the effects of Tools attached to Pokémon; the direct New Moon/Wondrous FAQ above does not establish that New Moon protects a Tool from Jamming Tower. The current candidate relies on Powerglass, Forest Seal Stone, and Stealthy Hood, so a symmetric Tool shutdown has a real self-cost. No Jamming Tower variant is created on the assumption of an asymmetric Tool lock.

- **Garbotoxin caveat (ranks 8/11/16/22):** Garbotoxin is an opponent Ability, not a Stadium effect, so New Moon does not inherently protect Lunatone from it. Agent 22's v4 analysis assigns the singleton Stealthy Hood to Dusknoir to preserve Cursed Blast against Garbotoxin; that leaves Lunatone's New Moon exposed. Assigning the same Hood to Lunatone might preserve New Moon, but then Dusknoir loses the Hooded Cursed Blast line, and the Garbotoxin/Hood interaction remains unverified by a direct native test or official ruling. Therefore **do not assume Wondrous is asymmetric in the four Garbodor matchups**. If New Moon is suppressed, replace Wondrous with Path/Sky before relying on your own attacks.

## Evidence boundary and next decision

This result is a rules-backed candidate-construction and exact-source-field screen, reusing existing pure/native-search-only Wondrous cost evidence but adding no new engine test. It is **not**:
- a played game or a qualified Aichi matchup;
- a candidate-policy competence result;
- a full 32-list result (three source lists remain unavailable);
- evidence of 99.5% performance;
- a nomination over Hood Shield Shadow Rider v1.

Next useful comparison, once competent frozen policies and the owner-authorized game path exist: compare v10 against v9 and the existing New Moon Tool Jammer challenger in the same 29 available source matchups, with both physical seats and actual first-player status. Preserve the full matchup matrix; do not infer strength from the attack-cost tax alone.
