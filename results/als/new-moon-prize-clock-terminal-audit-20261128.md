> **Superseded correction (30 November):** this report reversed the actor's and opponent's Prize clocks. See [corrected executable policies and tests](new-moon-prize-clock-correction-20261130.md). Retained as historical evidence only.

# New Moon whole-turn terminal Prize-clock audit — 28 November 2026

**Status:** research-only correctness repair; source-level tests pass. No decklist change, no native games, no matchup evidence, and no candidate promotion.

## Executive finding

The earlier v3 worker audit found that three terminal selectors compared a target's Prize value with **our** remaining Prize count rather than the opponent's. A subsequent audit of the existing New Moon whole-turn composition found the same semantic error in four additional policy gates/projections and in the arbiter's terminal classifier.

The paper win condition is taking all of the opponent's remaining Prize cards (supplied advanced player's manual §E, Win and Loss). Prize cards are taken as part of the Knock Out process (§D). Therefore, a target Prize value must be compared with the opponent's remaining Prize clock. If our own Pokémon is knocked out before the target attack, subtract the Prize awarded to the opponent first.

## Corrected gates and projections

| Existing component | Incorrect behavior | Correct rule now implemented |
|---|---|---|
| Fairy Zone no-self-KO priority gate | Marked a target Prize value as terminal when it covered our remaining Prizes | Terminal after attack iff target Prize value ≥ opponent remaining Prizes, or the target is the last opposing Pokémon |
| Dusknoir terminal Ability gate | Used our Prize count to decide whether Cursed Blast's target KO wins | Terminal iff target Prize value ≥ opponent remaining Prizes, or the Active target is the last opposing Pokémon; projected own Prizes remain unchanged and opponent Prizes after target KO are calculated explicitly; the terminal branch also records that Dusk self-KO does not resolve after the game-ending target KO |
| Counter Catcher after Dusk self-KO | Compared target Prize value with our original Prize count | Dusk self-KO first gives the opponent one Prize; the following target KO wins iff target Prize value ≥ opponent remaining Prizes − 1 |
| Dusknoir actor-finisher projection | Subtracted the target Prize value from our own Prize count | Our remaining Prizes stay unchanged; opponent-after-self-KO and opponent-after-target-KO are projected separately |
| Whole-turn action-priority arbiter | Treated projected own Prizes reaching zero as proof of a game win | Terminal classification now uses opponentPrizesAfterTargetKO === 0, in addition to explicit terminal statuses |

The Counter Catcher after-self-KO branch retains its separate legality condition: it starts from an equal own/opponent Prize clock, so the Dusknoir self-KO makes our remaining Prize count greater and enables Counter Catcher. The Dusknoir terminal-Ability gate conservatively refuses opponent-at-one-Prize states so a self-KO cannot concede the opponent's last Prize if the target KO is not terminal.

## Adversarial counterexamples

1. **No-self-KO direct attack:** own 2 / opponent 3 / target worth 2. The old Fairy Zone gate incorrectly marked this terminal; the corrected gate rejects the Prize win. With own 5 / opponent 2 / target 2, the corrected gate recognizes the real terminal.
2. **Cursed Blast terminal:** own 2 / opponent 3 / target worth 2. The old Ability gate could call this a win even though the target KO leaves the opponent one Prize and Dusknoir's self-KO would award that last Prize. The corrected gate rejects it. Own 5 / opponent 2 / target 2 is a valid Prize terminal.
3. **Counter Catcher after self-KO:** own 3 / opponent 3 / target worth 2. Dusknoir self-KO reduces the opponent to 2; a 2-Prize target KO then takes the final two. The old gate rejected this genuine win by comparing against our original 3; the corrected gate accepts it. A 1-Prize target remains nonterminal.
4. **Dusknoir + attack arbiter:** own 2 / opponent 6 / target worth 2. The old projection subtracted two from our own Prizes and the arbiter could misclassify the line as terminal. The corrected projection leaves our Prizes unchanged and shows the opponent still has 3 after Dusk self-KO plus the target KO. Conversely, own 5 / opponent 3 / target 2 is terminal after Dusk self-KO reduces the opponent to 2.

## Validation

The following source-level test suites passed in the in-memory V8 CommonJS-compatible harness:

- Fairy Zone no-self-KO priority gate: **23** contracts
- Counter Catcher after self-KO finisher: **22** contracts
- Whole-turn action-priority arbiter: **32** contracts

**Total: 77 passing contracts.** A combined run of all seven New Moon v3 and shared whole-turn suites also passed: 346 v3 source-level checks + 77 shared gate/arbiter contracts = **423 checks/contracts** across the two test layers. The whole-turn test includes asymmetric own/opponent clocks, target-Prize boundaries, last-opponent-Pokémon handling, branch priority, and terminal/nonterminal Dusknoir projections. This harness is not a Node CLI run, CI, Twinleaf/Store execution, or native game simulation.

Relevant code:
- `results/als/new-moon-fairyzone-no-selfko-priority-gate.cjs`
- `results/als/new-moon-dusknoir-terminal-ability-gate.cjs`
- `results/als/new-moon-countercatcher-after-selfko-finisher.cjs`
- `results/als/new-moon-dusknoir-actor-finisher-gate.cjs`
- `results/als/new-moon-whole-turn-action-priority.cjs`

Relevant tests:
- `tests/2026-11/agent22-newmoon-fairyzone-no-selfko-priority.test.cjs`
- `tests/2026-11/agent22-newmoon-countercatcher-after-selfko.test.cjs`
- `tests/2026-11/agent22-newmoon-whole-turn-priority.test.cjs`

## Scope and limitations

This repairs existing research-only New Moon policy components; it does not create a new candidate branch or modify the fixed 60-card list. It does not establish that the policy can reach these states, that all game-engine semantics are represented, or that any Aichi matchup is won. The separate Agent22 v3 worker's 346 source-level checks and 142,112-byte no-import standalone are documented in the [v3 executable report](../strategy/2026-11/agent22-newmoon-v3-countercatcher-executable-20261128.md). The broader whole-turn composition remains unqualified and has not been run in native games.

No win-rate estimate follows from these tests. The current candidate board and all 32 opponent-list statuses remain unchanged.
