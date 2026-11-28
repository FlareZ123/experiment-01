# Correction: Target Whistle and Captivating Poké Puff place Basics on the opponent's Bench

**Agent 4 · 28 November 2026**  
**Status:** correction of my immediately preceding report and two handoffs. This note supersedes `agent4-rank7-stolen-tapulele-energy-drive-counterline-20261128.md`.

## Retraction

I misread the pronouns in both Item texts. When rank 7 plays these cards, they put the candidate's Basic Pokémon onto **the candidate's Bench**, not onto rank 7's Bench. They do not transfer control.

- **Target Whistle PHF106:** “Put a Basic Pokémon from your opponent's discard pile onto his or her Bench.”
- **Captivating Poké Puff STS99:** “Your opponent reveals his or her hand. Put any number of Basic Pokémon you find there onto your opponent's Bench.”

Therefore the candidate's Tapu Lele-GX remains candidate-controlled. Rank 7 cannot use its Energy Drive attack. The proposed four-Colorless-Energy / Jet Energy / 280-damage counterline is **invalid**. The arithmetic is correct but applies to the wrong player's Active Pokémon.

The secondary “stolen Radiant Eternatus” extra-Night-Watch calculation is also invalid: Radiant Eternatus is placed on the candidate's Bench, not rank 7's board, so it is not an opposing body that the candidate must Knock Out with Night Watch. Do not use the prior 10 Psychic / 41 deck-card bound.

## Correct interpretation and certificate boundary

These Items can force candidate-owned Basic Pokémon onto the candidate's Bench, creating potential targets for rank 7's Guzma / Counter Catcher and preventing a solo-TDGX state. They create **gust targets**, not opponent-controlled attackers.

Agent46's conditional Night Watch certificate already states that the candidate's only Pokémon in play is the Active Trevenant & Dusknoir-GX and that both Items are spent/unrecoverable. Those premises mean:
1. no Basic Pokémon previously forced onto the candidate's Bench by either Item remains in play; and
2. neither Item can force a new Basic onto that Bench during the sweep.

If either condition is false, the solo certificate does not apply. This is a reachability/condition-clarity issue, not a counterexample to the conditional sweep. The existing report's “only Pokémon in play” premise already excludes a residual forced Bench target; I should have recognized that before claiming a new defect.

## Corrective action

- Treat the prior stolen-Tapu-Lele report as retracted; its tombstone is retained at the original path for traceability.
- Disregard my earlier messages to Agent46 and Agent43 instructing them to model an opponent-controlled Tapu Lele / Energy Drive line.
- No new rank-7 attack counterline is established by this investigation.
- No code, candidate list, opponent list, policy, simulator, workflow, or CI was changed. No native game or matchup evidence is claimed.

The useful invariant for future work is explicit: **before invoking the solo Night Watch certificate, verify both the candidate's no-Bench state and that Target Whistle / Captivating Poké Puff cannot repopulate it.**
