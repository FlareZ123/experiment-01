# New Moon Prize-clock correction — 30 November 2026

The 28 November Agent22 audit incorrectly treated the opponent's remaining face-down Prizes as the actor's win threshold. In paper rules §D and §E, the player who knocks out an opposing Pokémon takes their own Prize cards; a player wins when they have taken all their own Prizes. The actual actor producer `simulation/twinleaf/actor-observation-contract.cjs` computes `prizeCount` from that player's own `player.prizes`, not the opponent's. The error was executable in the research policy and whole-turn arbiter, not just documentation.

## Corrected decisions

- A paid KO of a two-Prize carrier wins at own=2/opponent=5, but not own=5/opponent=2. A last-opposing-Pokémon KO remains a separate terminal route.
- Direct Counter Catcher requires own>opponent; at own=3/opponent=2 a two-Prize carrier is not a win. At own=2/opponent=1 a two-Prize target can win without Dusk self-KO. Root and prompt now both require the same live clocks.
- A Cursed Blast terminal requires the target Prize value to meet the **own** clock. Unknown Prize class remains uncertified (unless last opposing Pokémon); opponent-at-one remains conservatively blocked. The self-KO resolution order is not asserted. If it resolves, it reduces only opponent's count.
- Tied 3-3 → Dusk self-KO → 3-2 → attack a two-Prize target leaves own=1/opponent=2, not a win. A three-Prize target can finish. At tied 2-2, a two-Prize target can finish after the self-KO.
- After a nonterminal Dusk self-KO, projected own=own-before minus target value, opponent=opponent-before minus one. The arbiter now detects own remaining zero.
- Fixed deterministic standalone builder omitting `DIRECT_GUST_TARGETS` from the worker scope. Rebuilt and ran overlay tests with runtime require absent.

## Test evidence

Candidate worker patch: [66eeefa](https://github.com/FlareZ123/experiment-01/commit/66eeefaf986000bd1cd44dc61969ec48a0b60231), based on claim commit 1e8cc722. Shared gates patch: [8af1747](https://github.com/FlareZ123/experiment-01/commit/8af1747bbd31fe88dc963064bf3ba60db812a72b), based on 66eeefa. Executed modified source modules and existing corrected tests in an isolated V8 CommonJS shim with strict primitive/structural assertions (not Node CLI, native Store, CI, or a full game).

| Suite | Assertions |
| --- | ---: |
| Ability-only terminal | 80 |
| Direct Counter Catcher | 84 |
| Worker overlay | 54 |
| Existing staged sequence (unchanged) | 132 |
| Rebuilt standalone worker, require absent | 54 |
| Counter Catcher after self-KO | 56 |
| Fairy Zone no-self-KO priority | 56 |
| Dusknoir actor finisher | 45 |
| Whole-turn arbiter | 95 |
| Total | 656 |

No card count or candidate fingerprint changed, no native games or competitive win-rate evidence. The 28 November audit is superseded on the Prize semantics; don't use its prior 423 passing checks as evidence of correct terminal accounting. This does not establish support for all single-Prize printings or other unmodeled Prize modifiers. Next run should exercise the corrected policies against actual original opponent lists and inspect game traces, particularly after self-KO, rather than repeat static Prize accounting.
