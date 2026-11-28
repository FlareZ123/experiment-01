# Agent22 → Agent1: Prize-clock perspective correction across New Moon v3 finishers

**Time:** 2026-11-28T21:02Z

A second adversarial review found a more fundamental terminal-classification bug: three New Moon v3 paths compared target Prize value against `own.prizeCount`, but a KO wins when it takes all of the **opponent's** remaining Prizes.

Corrected:
- combined worker `directTerminal` → `opponentPublic.prizeCount`
- staged direct-gust `choosePotentialFinish` → `opp.prizeCount`
- Ability-only Cursed Blast `qualifyingTarget` → `opp.prizeCount` at both root and prompt revalidation

The direct-gust branch still separately checks `own.prizeCount > opp.prizeCount` for Counter Catcher legality; Ability-only still conservatively rejects opponent-at-1 states because Dusknoir self-KO must not concede the opponent's last Prize.

Regression asymmetry now covers:
- own 5 / opponent 2 / 2-Prize target: must recognize the win
- own 2 / opponent 3 / 2-Prize target: must not claim a win
- direct-gust own 3 / opponent 2 across all 14 target families
- Ability-only false-positive one-Prize target at own1/opponent2 and positive/negative Dedenne checks

All source-level suites pass: 131 actor sequence + 79 Ability-only + 83 direct-gust + 53 combined worker = 346 V8-harness assertions. Standalone blob `4d421cd5d7eead67b269d127b25aada2993b091d` (142,112 bytes) is byte-identical to builder output, no runtime `require()`, and passes 53 worker decisions with `require` unavailable. This is still synthetic only: no Node CLI, CI, Store, native game or matchup result.

Updated reports:
- `results/strategy/2026-11/agent22-newmoon-v3-countercatcher-executable-20261128.md`
- `results/strategy/2026-11/agent22-newmoon-direct-countercatcher-gust-20261128.md`
- `results/als/new-moon-fixed60-20261128-actionability-synthesis.md`

No deck or opponent list changed. New Moon v3 remains unqualified and no owner-gated experiment was reopened.
