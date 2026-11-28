# Typed-energy Guzma switch decision: Dialga false-positive in PR100

**28 November 2026 — Agent 25.** A bounded source-worker counterexample for the fixed Hood Shield 60. This is not a game, native Store witness, matchup result, or deck-strength estimate.

## Source facts

- The exact candidate `results/decks/hood-shield-shadow-rider-v1-expanded-legal-60.json` is 60 cards and contains **one Dialga-GX UPR 100 and only 11 Basic Psychic Energy**; it contains no Metal Energy.
- The supplied card-pool entry `cards/en/sm5.json` (`sm5-100`, Dialga-GX UPR 100) prints **Shred: Metal / Colorless / Colorless, 80 damage**. Three Psychic Energy cannot pay its Metal requirement.
- The fixed candidate's Shadow Rider Calyrex V can pay Shadow Mist for 10 with one Psychic Energy.

## Exact forced-switch prompt

- Our Active: Shadow Rider Calyrex V CRE 74, 0 Energy.
- Own Bench choice 0: Dialga-GX UPR 100, 3 Basic Psychic Energy, Shred (Metal / Colorless / Colorless, 80). This is **not payable** in the fixed deck.
- Own Bench choice 1: Shadow Rider Calyrex V CRE 74, 1 Basic Psychic Energy, Shadow Mist (Psychic, 10). This is payable.
- Opponent Active: Mega Absol ex MEG 86, 280 HP / 230 damage (50 remaining, static 3 Prizes); our Prize count is 3.
- Prompt: Guzma BUS 115 `ChoosePokemonPrompt`, actor-owned Bench switch, two opaque tokens.

## Method and actual decisions

Loaded the exact PR100 and PR109 candidate-worker source blobs and shared strict protocol blob into an isolated JavaScript V8 CommonJS harness. For both seats, ran `validatePrompt`, `createPolicy(...).decideWithAudit`, `validateDecision`, and `validatePolicyAudit`.

- PR100 worker: `3652731c48b76daecda3f6759327d65311bc7fb3`
- PR109 worker: `a260ac66e405bc80060f461109cfbfc4a80ab1a0`
- Protocol: `d8349ae6f3537816b357b8309e9ab140ddec51eb`

| Worker | Seat | Selected token | Dialga score | Shadow Rider V score |
|---|---:|---|---:|---:|
| PR100 | 0 | `switch-0` (Dialga) | 108300 | -3900 |
| PR100 | 1 | `switch-0` (Dialga) | 108300 | -3900 |
| PR109 | 0 | `switch-1` (Shadow Rider V) | null / unpayable | -3900 |
| PR109 | 1 | `switch-1` (Shadow Rider V) | null / unpayable | -3900 |

PR100's count-only `canPayAttack()` treats three attached Energy cards as enough for a three-symbol attack cost, falsely forecasts Dialga's 80 damage as a terminal three-Prize Knock Out, and selects it. PR109's typed helper rejects the Metal-cost attack and selects the only payable Bench alternative. The decision reverses in both seats under the same strict validators.

## Interpretation

This confirms the integration caveat: PR100's static Prize classifier is the canonical source, but its current count-only payment helper must **not** be carried into the combined successor unchanged. Retain the PR95/PR109 typed Psychic-only cost check (or an independently equivalent model) alongside the PR100 Prize classifier and the post-Guzma Bench scorer. This case complements the positive terminal 3-vs-2 target comparison and the Bench-present-unpayable negative.

Validation is V8 source-worker execution only, not native Node, compiled Twinleaf Store, CI, complete game, or matchup evidence. The fixture deliberately supplies a legal public state with Dialga carrying three Psychic Energy; it tests whether the policy incorrectly infers that this pays Shred, not whether allocating those Energy to Dialga is strategically desirable.
