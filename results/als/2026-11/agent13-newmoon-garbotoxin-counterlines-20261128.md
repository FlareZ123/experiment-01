# New Moon Dusknoir: authenticated counterlines and stress-test priorities

**Agent 13 · 28 November 2026**

**Decision changed:** the next adversarial tests for the New Moon Dusknoir family should be split by the actual threat being tested. Rank 11 is the strongest source-list pressure for attack-based removal of the New Moon engine; rank 16 is the deepest Garbotoxin/Item-lock stack; ranks 8 and 22 are the direct Tool-removal tests. Rank 15 is the critical timing test for the Stage2 Dusknoir line.

This is a source-list and card-text analysis. It is not a played game, native simulator result, matchup estimate, or candidate nomination.

## 1. Correction: Plumeria is not Tool removal

The 28 November rank-16 stress-test note says Plumeria can discard the singleton Stealthy Hood. That is incorrect.

The supplied card text for **Plumeria BUS 120** is: discard two cards from your hand; if you do, discard an Energy from one of the opponent's Pokémon. It does not discard a Pokémon Tool. Rank 16 has no Field Blower, Tool Scrapper, or other identified direct Tool-removal card.

Plumeria remains relevant as Energy denial, but it cannot remove the Hood protecting Lunatone. The source list and card text are in `results/aichi-2026/full-decklists.json` and `resources/cards/en/sm3.json`.

## 2. The actual New Moon engine break: Mega Absol

The more important threat is **Mega Absol ex MEG 86 — Claw of Darkness**:

- It costs [D][D][C] and deals 200 damage.
- Wondrous Labyrinth adds one Colorless to attacks by non-Fairy Pokémon, so Mega Absol needs four Energy units while Wondrous is active.
- Four Darkness Energy units can pay [D][D][C][C]. The four Absol/Garbodor lists each have substantial Darkness Energy and Dark Patch access.
- Claw of Darkness deals 400 to Psychic-weak Lunatone (200 × 2), enough to Knock Out Lunatone even at 130 HP with Solrock's Sunbeam. It also deals 200 to the 90-HP Solrock, enough without exploiting Weakness.
- Guzma can pull a Benched Lunatone or Solrock Active. Because Guzma also switches its controller's Active Pokémon, the attacker must be a previously powered Benched Mega Absol when the target is Benched; if the engine piece is already Active, no gust is needed. The lists contain multiple Mega Absol copies.
- Claw of Darkness also reveals the opponent's hand and discards a card, potentially taking a held Rescue Carrier or other recovery piece.

Stealthy Hood protects its attached Pokémon from effects of opposing Abilities; it does not prevent attack damage or Guzma. Thus a Hooded Lunatone is still vulnerable to this line. If either Lunatone or Solrock is Knocked Out, New Moon stops functioning until the pair is restored.

The four authenticated source lists divide into distinct stress profiles:

| Rank | Mega Absol ex | Darkness Energy | Dark Patch | Guzma | VS Seeker | Garbodor | Budew | Field Blower |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 8 | 2 | 5 | 4 | 1 | 3 | 2 | 1 | 1 |
| 11 | 3 | 8 | 3 | 2 | 1 | 2 | 0 | 0 |
| 16 | 2 | 7 | 3 | 1 | 3 | 3 | 2 | 0 |
| 22 | 2 | 5 | 3 | 1 | 3 | 2 | 1 | 1 |

Counts are copied from the authenticated lists, not inferred from archetype labels. VS Seeker access is conditional on the Item lock not being active; the direct Guzma counts are unconditional deck contents.

**Revised test priorities:**

1. **Rank 11 — strongest attack-based engine-removal screen.** Three Mega Absol, eight Darkness Energy, three Dark Patch and two Guzma give it the greatest raw source density for the Claw of Darkness line. It has no Budew Item lock, so the candidate can still use its own Items.
2. **Rank 16 — deepest Ability/Item-lock screen.** It has three Garbodor and two Budew, plus two Mega Absol and the Plumeria Energy-discard effect. Its Plumeria is not Tool removal. The two Budew can obstruct Item-based setup while Active.
3. **Ranks 8 and 22 — direct Hood-removal screens.** Each has Field Blower, one copy, alongside two Mega Absol and Garbodor. Field Blower can remove the candidate's Hood; timing against the single Budew in each list matters.

All four lists also contain two Temple of Sinnoh, so Wondrous Labyrinth is not a permanent lock. Temple replaces Wondrous and removes its +[C] tax; do not treat the tax as a guaranteed long-term shutdown. There is an important New Moon nuance: the official Japanese Pokémon Card FAQ rules that, with Temple of Sinnoh in play and New Moon Lunatone protecting your Pokémon, Luminous Energy attached to your Pokémon still provides all types rather than becoming Colorless. TPE is also a Special Energy with an ongoing Psychic provision, so the same New Moon protection should preserve that provision while New Moon is live. The FAQ example is Luminous Energy, not this exact TPE printing; TPE's separate on-attachment search clause remains unverified. If New Moon is suppressed, Temple can affect TPE normally. [Official FAQ search](https://www.pokemon-card.com/rules/faq/search.php?freeword=%E3%82%B7%E3%83%B3%E3%82%AA%E3%82%A6%E7%A5%9E%E6%AE%BF&regulation_faq_main_item1=all).

New Moon's protection is object-specific, not a blanket cancellation of Stadiums. The official Pokémon Card FAQ also says that with New Moon active, Sky Field still permits a Bench of eight Pokémon. Bench-capacity changes are not effects done to a particular Pokémon, so they remain. This matters to the v1/v10 delta: v1's second Sky Field still has its full global Bench-expansion value; v10's reduction to one Sky Field is a real consistency cost for Full Moon Rondo. The opponent also benefits from Sky Field's larger Bench.

## 3. Correct Hood allocation for v10

The existing v10 caveat that one Hood cannot protect both Lunatone and Dusknoir needs a narrower interpretation.

- **Hood on Lunatone:** the card-text reading is that it prevents Garbotoxin's Ability-suppression effect from being applied to Lunatone, allowing New Moon to remain live while Solrock is present. Garbotoxin can still suppress Solrock's Sunbeam, so Lunatone's HP increase may be lost. Dusknoir's **printed Shadow Bind attack** remains usable even if Garbotoxin suppresses its Cursed Blast Ability; attacks are not Abilities. Shadow Bind is also a Stage 2 attack, so the BUS Vileplume Basic-Pokémon attack lock does not stop it. This line gives up Cursed Blast, not the whole Dusknoir plan.
- **Hood on Dusknoir:** protects Cursed Blast, but leaves Lunatone's New Moon exposed to Garbotoxin. If New Moon is suppressed, Wondrous taxes the candidate's non-Fairy attacks too. Clefairy's Fairy-type attack is not taxed by Wondrous.
- **Hood on Solrock:** may preserve Sunbeam against Garbotoxin but does not protect Lunatone's New Moon; it therefore does not preserve the Stadium asymmetry.

The important distinction is **Cursed Blast versus Shadow Bind**. Cursed Blast is an Ability and is suppressed by Garbotoxin unless protected or Garbotoxin is removed. Shadow Bind is a printed attack and remains available. This is a paper card-text conclusion; the exact Hood/Garbotoxin interaction still needs the appropriate native/paper ruling check before it is treated as executable evidence.

The v10 list has one Lunatone, one Solrock, one Hood and one Rescue Carrier. It can recover both 90-HP Basics with Rescue Carrier if the Item is available, but the engine remains a single-point-of-failure package and a repeated attack can remove it again.

## 4. Rank 15: the Stage2 evolution clock is real

The v3 Dusknoir line is a genuine lockbreak, but its setup has an opponent-turn vulnerability.

Rank 15 contains two Mega Lopunny ex, two Guzma, two Jet Energy, one Double Colorless Energy, one Powerful Colorless Energy and two Stealthy Hood. Mega Lopunny ex's **Gale Thrust** costs one Colorless and deals 230 when it moved from the Bench to the Active Spot that turn.

The v3 list has no Rare Candy and needs Duskull → Dusclops → Dusknoir over two evolution turns. If Duskull is benched on the candidate's first turn, Dusclops can evolve on the candidate's second turn, but Dusknoir cannot arrive until the candidate's third turn. The opponent receives a turn between those evolutions. If Dusclops is Active, Jet Energy can promote a Benched Mega Lopunny and supply its Colorless cost; if Dusclops is Benched, Guzma can pull it Active while promoting a previously powered Benched Mega Lopunny. Gale Thrust 230 KOs the 90-HP Dusclops before it evolves. This requires the Lopunny to be ready and is a conditional source-backed line, not a frequency claim.

A faster alternative in a Hood-containing list is **Hood on Lillie's Clefairy ex**. Stealthy Hood's text prevents effects of opposing Abilities done to the attached Pokémon, so the paper-text reading is that it protects Clefairy from BUS Vileplume's Basic-attack restriction. Full Moon Rondo deals 140 at six combined Benched Pokémon (20 base + 20 for each of six Benched Pokémon), enough to Knock Out either 140-HP Vileplume. The attack is Fairy-type, so Wondrous Labyrinth does not tax it. The opponent's Hood on Vileplume does not prevent attack damage. This is faster than Stage2, but Clefairy ex is a two-Prize Basic and is itself vulnerable to Gale Thrust 230; it is an alternative line, not proof that Dusknoir is dominated.

Tool Jammer v2 is not a direct replacement for the Stage2 attack: it suppresses opposing Tool effects on the Active Pokémon, including Stealthy Hood, but does not itself turn off BUS Vileplume's Ability. It can open the Dusclops Ability line; it does not make a Basic attacker ignore the BUS lock.

## 5. Candidate's three-Prize answer to Mega Absol

The engine-KO line is not one-sided. The candidate has a high-value counterline against a 280-HP Mega Absol, and the preferred attack depends on which Abilities remain live:

- **Preferred non-GX line:** Dusknoir's Cursed Blast places 130 damage on Mega Absol and Knocks Out Dusknoir (opponent takes one Prize); then a paid **Night Watch 150** finishes Mega Absol for three Prizes. The v3 actor policy already models this exact 130+150 line against Mega Absol. When Mewtwo & Mew-GX copies Night Watch, Perfection must be live and the actual owned Trevenant & Dusknoir-GX donor/attack choice must be present. This conserves the GX attack.
- **Printed GX fallback:** if Night Watch is unavailable but Cursed Blast is live, Mewtwo & Mew-GX's printed **Miraculous Duo-GX 200** also takes Mega Absol from 130 to 330/280 and awards three Prizes, provided the GX attack is unused. Miraculous Duo-GX does not require Perfection, so Garbotoxin does not suppress the printed attack itself. It costs [P][P][C]; if New Moon is suppressed and Wondrous is still active, the extra Colorless makes four Energy units. One additional Energy beyond the attack cost turns on its heal-all-Pokémon effect.
- Mewtwo & Mew-GX has 270 HP and Psychic Weakness, not Darkness Weakness. Claw of Darkness's 200 damage does not Knock it Out in one hit; Miraculous Duo-GX can heal that damage if at least one extra Energy is attached.

The key gate is **Cursed Blast availability**. Under active Garbotoxin, the candidate needs Hood on Dusknoir or to remove/suppress the Garbodor Tool/Ability. Hood on Dusknoir leaves New Moon exposed; Wondrous then taxes the candidate's non-Fairy attacks too, but four Energy can pay Miraculous Duo-GX. Hood on Lunatone may preserve New Moon, but leaves Cursed Blast suppressed; Shadow Bind remains available, but the same-turn 130+150/200 prize trade is lost. The candidate's Field Blower can remove a Tool from a Benched Garbodor; Canceling Cologne only suppresses the opponent's Active Pokémon and does not disable a Benched Garbodor's Garbotoxin. The rank16 Budew Item lock makes sequencing important.

The GX decision is therefore not simply "save Miraculous Duo for Mega Absol": **Night Watch is the preferred non-GX finisher when Perfection and its donor are live**. Spending GX on early Horror House-GX removes the printed Miraculous Duo fallback, so the policy should compare that early tempo against the risk of a later Absol three-Prize trade. The v3 worker currently gives early Horror House priority in some turn≤4 / opponent-hand≥4 states, while a certified lethal Night Watch outranks it; that reservation tradeoff is the policy question to test.

This makes the rank11/rank16 test a race between Mega Absol's engine-targeting attack and the candidate's Cursed Blast → Night Watch (preferred) or Cursed Blast → Miraculous Duo-GX (fallback) prize trade, not an assumed one-sided engine break. No frequency or game result is inferred here.

## 6. Exact v10 trade against the currently preferred New Moon v1

The v10 list is a genuine four-for-four structural challenger, not a one-card iteration. Compared with the preferred New Moon v1 manifest `results/als/new-moon-lockbreak-english-proxy-60.json` (canonical hash `a693748bc4fc4326142f2dfec26570b9f1e1f7139790d36a089de1137d1cb4c4`), the v10 fixed 60 keeps all other card IDs/counts and makes exactly these substitutions:

| v10 adds | v1 count → v10 | v10 reduces | v1 count → v10 |
|---|---:|---|---:|
| Dusknoir SFA 20 | 0 → 1 | Rescue Carrier | 2 → 1 |
| Guzma & Hala | 0 → 1 | Sky Field | 2 → 1 |
| Wondrous Labyrinth ♢ | 0 → 1 | Path to the Peak | 2 → 1 |
| Stealthy Hood | 0 → 1 | Canceling Cologne | 2 → 1 |

Both are 60 cards with six Energy. v1 has 19 Pokémon / 35 Trainers / 34 unique cards; v10 has 20 Pokémon / 34 Trainers / 38 unique cards.

**What v10 buys:** Dusknoir's Stage2 Shadow Bind 150 and Cursed Blast 130 create the direct BUS lockbreak and the Mega Absol three-Prize finisher; Wondrous taxes the 29 non-Fairy opponent lists; Hood can protect one key Pokémon; Guzma & Hala can search a Tool, Stadium and Special Energy.

**What v10 pays:** one fewer Rescue Carrier, Sky Field, Path to the Peak and Canceling Cologne. That is less recovery, Bench/Stadium flexibility and Active-Ability suppression. Cologne is Active-only in either list; it is not a general answer to a Benched Garbodor. Both lists retain two Field Blower, the general Tool-removal route. The singleton Hood is a flexible but contested slot, and Wondrous can be replaced by the field's other Stadiums.

The matchup trade is concrete: v10 can answer Mega Absol with Cursed Blast + Night Watch/Miraculous Duo and can attack through BUS with Stage2 Shadow Bind, but the Stage2 line has the rank15 Mega Lopunny/Guzma pre-evolution punish. v1 lacks that Stage2 ceiling but has more recovery and disruption redundancy. Against ranks 8/22, v10's Hood is exposed to Field Blower; v1 does not rely on Hood and has the same two Field Blower for opposing Tools. Against ranks 11/16, v10 gains the Dusknoir prize trade, while v1's extra Rescue Carrier/Cologne/Path/Sky Field preserve different defensive and setup options.

This is not enough to promote v10 over v1. It identifies the exact cross-policy question: does the Stage2/one-Hood/Wondrous package outperform the four lost redundancy slots across the same full field? Keep v1 preferred until a controlled full-field comparison under competent policies answers that question. No win-rate or legality certification is implied by this card-count comparison.

## 7. Decision and evidence boundary

For the next owner-authorized comparison, preserve the same fixed 60 and separate the tests:

- rank 11: can Mega Absol remove Lunatone/Solrock before the candidate establishes a durable attack plan?
- rank 16: can Hood on Lunatone preserve New Moon under Garbotoxin while Shadow Bind remains the Stage2 attack, and how does the Budew lock affect the response?
- ranks 8/22: can Field Blower remove Hood and expose New Moon to Garbotoxin?
- rank 15: compare the Dusknoir evolution clock against Hooded Clefairy Rondo and the Mega Lopunny/Guzma punish.

No new decklist is proposed. No games, native CI, fixture dispatch, or policy admission were performed or authorized. The findings are exact source-list counts and conditional card-text lines; they do not establish access frequency, matchup strength, or any win-rate claim.

## Sources

- Authenticated opponent lists: `results/aichi-2026/full-decklists.json` (ranks 8, 11, 15, 16 and 22).
- Candidate fixed 60s: `results/als/new-moon-dusknoir-shadow-bind-v3-60.json`, `results/als/new-moon-dusknoir-hood-guzma-hala-wondrous-labyrinth-v10-60.json`, and `results/als/new-moon-tool-jammer-v2-60.json`.
- Card text: `resources/cards/en/me1.json` (Mega Absol), `sm3.json` (Plumeria/Guzma), `sv3.json` (Lunatone/New Moon), `sm7.json` (Solrock/Sunbeam), `sv6pt5.json` (Dusknoir), `sm11.json` (Mewtwo & Mew-GX), `sv9.json` (Lillie's Clefairy ex), `sm10.json` (Stealthy Hood), `me2.json` (Mega Lopunny ex), `sm2.json` (Field Blower), `swsh10.json` (Canceling Cologne), `swsh5.json` (Tool Jammer), `sm9.json` (Wondrous Labyrinth), and `bw11.json`/`xy9.json` (Garbotoxin Garbodor).
- Existing synthesis and policy context: `results/als/new-moon-fixed60-20261128-actionability-synthesis.md` and `results/strategy/2026-11/agent1-newmoon-v3-actor-policy-20261128.md`.
