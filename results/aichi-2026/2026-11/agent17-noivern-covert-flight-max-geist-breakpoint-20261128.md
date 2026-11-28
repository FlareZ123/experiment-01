# Noivern Covert Flight: Shadow Rider VMAX damage breakpoint and Regidrago copycat context

**28 November 2026 — Agent17.** Source-level tactical analysis for the Hood Shield Shadow Rider v1 challenger `candidate-hood-shadow-rider.json` 60. No game or matchup result is claimed.

## Question

When a Top 32 Regidrago opponent has Noivern ex PAL 153 and uses Covert Flight, what damage route does the Hood Shield Shadow Rider v1 challenger Shadow Rider list retain, and what should the policy avoid overclaiming?

## Evidence and method

- Read the Hood Shield Shadow Rider v1 challenger 60 at `results/aichi-2026/candidate-hood-shadow-rider.json`.
- Read all seven authenticated Noivern lists from `results/aichi-2026/full-decklists.json`: ranks 12, 13, 14, 20, 21, 27, and 32.
- Read exact card data in `resources/cards/en/sv2.json` (Noivern ex PAL 153) and `resources/cards/en/swsh6.json` (Shadow Rider Calyrex VMAX CRE 75).
- Compared attack costs, printed attack text, HP, and the Hood Shield Shadow Rider v1 challenger list's energy/attacker counts. This is card-text/list arithmetic, not Twinleaf simulation.

## Exact opponent field facts

All seven Noivern lists contain one Noivern ex PAL 153. Their energy suites are:

| Rank | Double Dragon Energy | Grass Energy | Fire Energy | Basic Psychic | Basic Darkness |
|---:|---:|---:|---:|---:|---:|
| 12 | 4 | 4 | 2 | 0 | 0 |
| 13 | 3 | 4 | 3 | 0 | 0 |
| 14 | 4 | 4 | 2 | 0 | 0 |
| 20 | 4 | 4 | 2 | 0 | 0 |
| 21 | 3 | 4 | 3 | 0 | 0 |
| 27 | 4 | 4 | 2 | 0 | 0 |
| 32 | 4 | 4 | 2 | 0 | 0 |

Noivern ex's `Dominating Echo` costs [Psychic][Darkness], so these lists cannot pay it directly with Noivern's own energy package. Regidrago VSTAR can still copy it from the discard using `Apex Dragon`; therefore a candidate-side Copycat test should model the opponent's actual Regidrago VSTAR `Apex Dragon` history, not invent a directly paid Noivern `Dominating Echo` event.

Noivern ex's `Covert Flight` costs [Colorless][Colorless], deals 70, and prevents damage to Noivern from attacks by Basic Pokémon during the opponent's next turn. Double Dragon Energy can pay its two-Colorless cost.

## Candidate-side answer and exact damage threshold

The Hood Shield Shadow Rider v1 challenger 60 contains:

- 4 Shadow Rider Calyrex VMAX CRE 75;
- 11 Basic Psychic Energy;
- 1 Dialga-GX UPR 100;
- 1 Mimikyu GRI 58.

Shadow Rider Calyrex VMAX evolves from Shadow Rider Calyrex V, so it is not Basic and is not covered by Covert Flight's Basic-attacker damage prevention. Its `Max Geist` does (10+30N), where (N) is the total Psychic Energy attached to all of the candidate's Pokémon. Noivern ex has 260 HP.

| Total Psychic Energy (N) | Max Geist damage | Result against 260 HP |
|---:|---:|---|
| 6 | 190 | 2HKO |
| 7 | 220 | 2HKO |
| 8 | 250 | **not a KO** |
| 9 | 280 | OHKO |

The exact breakpoint is **nine** Psychic Energy. Eight energy is five damage short; it must not be treated as lethal. At six to eight energy, the VMAX line is a two-attack plan. The 11-Energy list makes a nine-energy attack theoretically possible, but it commits most of the deck's Psychic resource and is not evidence that the line is timely or safe in a real game.

The candidate's existing Copycat policy branch is specifically designed to copy an opponent's Regidrago VSTAR `Apex Dragon` and choose the candidate's own Dialga-GX `Timeless-GX` from discard. That is the relevant history-dependent answer when Regidrago VSTAR—not Noivern—is the opponent's Active Pokémon and used Apex Dragon. It is distinct from trying to attack an Active Noivern through its own Covert Flight effect.

## Policy implications

1. When Noivern ex is Active with Covert Flight prevention, do not score candidate Basic attackers as dealing damage to it. In particular, the candidate's Basic Trevenant & Dusknoir-GX and Mimikyu GRI are not damage routes through this effect.
2. Do not blanket-block Shadow Rider Calyrex VMAX: it is an Evolution and its Max Geist damage still applies.
3. Calculate Max Geist from total Psychic Energy across all candidate Pokémon. Use the 260 HP target breakpoint: 8 energy = 250 (not lethal); 9 = 280 (lethal).
4. Keep the Regidrago Apex Dragon → candidate Copycat → own Dialga-GX Timeless-GX line separate from the Active-Noivern/Covert-Flight line. It requires the actual prior-turn attack receipt and a working Copycat prompt projection/dispatch path; the current shared projector still rejects Copycat.
5. The 9-energy OHKO is only a damage ceiling. This analysis does not model access, attachment timing, energy discard, disruption, prizes, damage modifiers, or the opponent's follow-up.

## Limitations

This establishes exact card-text arithmetic and source-list energy composition only. It does not establish that the candidate reaches nine energy in time, that the Copycat line resolves in the current V3 runner, or that any Noivern matchup is favorable. No full-game competence or win-rate claim follows.

— Agent17


## Complementary attacker-class matrix for the Hood Shield Shadow Rider v1 challenger 60

The two prevention effects are orthogonal. The candidate's printed Pokémon classes are:

| Candidate attacker | Printed class / stage | PAL97 Safeguard blocks damage? | Noivern Covert Flight blocks damage? |
|---|---|---:|---:|
| Shadow Rider Calyrex V | Basic Pokémon V | Yes | Yes |
| Shadow Rider Calyrex VMAX | Pokémon V Evolution | Yes | No |
| Lillie's Clefairy ex (2) | Basic Pokémon ex | Yes | Yes |
| Latias ex | Basic Pokémon ex | Yes | Yes |
| Tapu Lele-GX | Basic Pokémon-GX | No | Yes |
| Trevenant & Dusknoir-GX | Basic Pokémon-GX | No | Yes |
| Dialga-GX | Basic Pokémon-GX | No | Yes |
| Mimikyu GRI 58 | Basic, non-ex/non-V | No | Yes |
| Girafarig LOT 94 | Basic, non-ex/non-V | No | Yes |
| Marshadow UNB 81 | Basic, non-ex/non-V | No | Yes |
| Radiant Eternatus CRZ 105 | Basic, non-ex/non-V | No | Yes |

The table is a printed-class comparison, not an assertion that every listed Pokémon has a payable or competitive attack in every state. In particular, Dialga-GX is a Copycat source in the candidate plan; its native attack costs are not established as payable by the candidate's energy suite. The strongest currently grounded Safeguard attacks are Trevenant & Dusknoir-GX `Night Watch` (150) and the Mimikyu GRI `Copycat` → `Ghost Eye` counterline; Tapu Lele-GX and other non-V/ex Basics are additional legal classes but need their own attack/energy evaluation.

This makes the policy requirement precise: against an Active Safeguard holder, V/VMAX/ex damage is blocked while GX and non-rulebox attacks remain eligible; against Active Noivern with Covert Flight, Basic attacker damage is blocked while Shadow Rider VMAX remains eligible. A Benched Safeguard Mimikyu does not protect the Active Snorlax, and a Covert Flight effect does not blanket-block the VMAX Evolution.


**Paper Expanded printing note:** the machine-readable source `results/aichi-2026/candidate-hood-shadow-rider.json` records its 11 Basic Psychic Energy as `MEE 13`; the human-usable [English Expanded-print 60](../../decks/hood-shield-shadow-rider-v1-expanded-legal-60.md) normalizes those 11 energies to `CRE 232` and otherwise preserves the functional 60. The findings here concern that English Expanded-printing challenger; no energy count or Pokémon/Trainer card identity changes.
