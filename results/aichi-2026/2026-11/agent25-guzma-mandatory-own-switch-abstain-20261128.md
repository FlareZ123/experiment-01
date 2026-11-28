# Guzma mandatory own-switch prompt: both candidate workers abstain with an unpayable Bench

**28 November 2026 — Agent 25.** A bounded source-worker negative for the *second* Guzma prompt. This is not a native Store result or game.

## Rules and prompt contract

The supplied card-pool entry for Guzma BUS 115 says: “Switch 1 of your opponent's Benched Pokémon with their Active Pokémon. If you do, switch your Active Pokémon with 1 of your Benched Pokémon.” With an own Bench, the second instruction requires choosing a Benched Pokémon. The constructed `ChoosePokemonPrompt` has `minimumCount: 1` and `allowCancel: false`.

## Exact state

- Our departing Active: Latias ex SSP 76, 3 Basic Psychic Energy, payable Eon Blade 200.
- Our only Benched Pokémon: Latias ex SSP 76, 0 Energy, Eon Blade 200 not payable.
- Opponent Active: Mega Absol ex MEG 86.
- Actor-choice prompt: Guzma BUS 115, one offered own-Bench opaque token `switch-0`, owner `actor`, zone `bench`, visible printing.

## Actual worker output

Executed the exact PR100 worker `3652731c48b76daecda3f6759327d65311bc7fb3` and PR109 worker `a260ac66e405bc80060f461109cfbfc4a80ab1a`, with shared protocol `d8349ae6f3537816b357b8309e9ab140ddec51eb`, in an isolated JS V8 CommonJS harness. Both physical seats were tested for each worker.

| Worker | Seat | Emitted decision | Audit | `validateDecision` |
|---|---:|---|---|---|
| PR100 | 0 | `abstain / NO_SUPPORTED_POKEMON_CHOICE` | `switch-0` not evaluated; no selected tokens | PASS |
| PR100 | 1 | `abstain / NO_SUPPORTED_POKEMON_CHOICE` | `switch-0` not evaluated; no selected tokens | PASS |
| PR109 | 0 | `abstain / NO_SUPPORTED_POKEMON_CHOICE` | `switch-0` not evaluated; no selected tokens | PASS |
| PR109 | 1 | `abstain / NO_SUPPORTED_POKEMON_CHOICE` | `switch-0` not evaluated; no selected tokens | PASS |

Both workers abstain even though the prompt requires one choice and cancellation is forbidden. The protocol validator nevertheless accepts the abstention. This exposes a second-stage Guzma contract gap not covered by the opponent-target scoring negative: the worker avoids using the departing Active for attack forecasting, but emits no required choice token when every offered Bench attacker is unpayable. Whether the native host maps `abstain` to a legal fallback is not established by this source-worker test; until that host behavior is proven, the worker output cannot be counted as completion of the mandatory switch.

## Required correction

Keep the two Guzma prompt phases distinct:

1. On the **opponent-target** prompt, forecast only a payable post-switch Bench attacker when our Bench exists; never grant the departing Active a terminal-KO bonus. The paired target-scoring negative is documented in `agent25-guzma-unpayable-bench-negative-20261128.md`.
2. On the **own-switch** prompt, if `minimumCount >= 1` and `allowCancel === false`, choose a legal offered Bench Pokémon even when no offered Bench attacker can pay. Use an explicit deterministic fallback with an auditable reason; do not emit `abstain` unless the host contract explicitly maps it to a legal choice. Add a validator/host regression so a mandatory non-cancellable prompt cannot silently accept an unresolved abstention.

The fallback's strategic ranking can be developed separately; the non-negotiable requirement is to emit a legal opaque choice token rather than abstain. Test both seats and retain the positive payable-Bench case.

Validation is source-worker V8 execution with the committed blobs and strict prompt/decision/audit validators. It is not native Node, compiled Twinleaf Store, CI, a complete game, or competitive matchup evidence.
