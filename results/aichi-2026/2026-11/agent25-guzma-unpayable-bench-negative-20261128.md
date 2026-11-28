# Post-Guzma unpayable-Bench negative: source-worker decision witness

**28 November 2026 — Agent 25.** This is a bounded source-worker regression result for the candidate-policy successor. It is not a game, native Store witness, matchup result, or deck-strength estimate.

## Question

When Guzma's opponent-gust prompt is resolving, it first brings the opponent's chosen Benched Pokémon Active and then forces our Active to switch with one of our Benched Pokémon. Does the candidate scorer incorrectly use the departing Active's attack when the post-switch Bench attacker cannot pay?

## Exact fixture

- Our departing Active: `Latias ex SSP 76`, 3 Basic Psychic Energy attached, Eon Blade (200 damage; cost Psychic/Psychic/Colorless) is payable **before** the switch.
- Our only Benched Pokémon: `Latias ex SSP 76`, same Eon Blade, 0 Energy attached. It is **not payable after** the forced switch.
- Opponent's current Active: `Mimikyu GRI 58`.
- Opponent's two gust choices: `Mega Absol ex MEG 86` at 280 HP / 130 damage (150 remaining, static 3 Prizes), and `Regidrago VSTAR SIT 136` at 280 HP / 60 damage (220 remaining, static 2 Prizes).
- Real worker prompt shape: `ChoosePokemonPrompt` from `Guzma BUS 115`, with two opaque target tokens and public owner/zone metadata.

## Method and result

Loaded the exact PR109 candidate-worker source blob `a260ac66e405bc80060f461109cfbfc4a80ab1a` and strict protocol blob `d8349ae6f3537816b357b8309e9ab140ddec51eb` into an isolated JavaScript V8 CommonJS harness. For both physical actor seats, ran `validatePrompt`, `createPolicy(...).decideWithAudit`, `validateDecision`, and `validatePolicyAudit` on the same constructed observation and prompt.

**Both seats emitted** `{ kind: 'select-choices', tokens: ['target-0'] }`. The actual policy audit recorded:

| Target | Score |
|---|---:|
| Mega Absol ex (3 Prizes, 150 HP remaining) | 2450 |
| Regidrago VSTAR (2 Prizes, 220 HP remaining) | 1180 |

The score difference is **1270**, with no +100000 terminal-KO bonus. The Active's payable 200-damage attack is not used: the existing scorer chooses only our Bench when a Bench exists, and `bestAttackForSlot(..., requirePayable: true)` returns no attack for the zero-Energy Bench Latias. The decision still selects the 3-Prize target because of its nonterminal static Prize priority; this test only proves the scorer does not falsely forecast an immediate terminal KO from the departing Active.

## Interpretation and limits

This supplies the Critic-requested negative counterpart to the existing positive case where a post-switch Bench Latias has three Psychic Energy and can pay Eon Blade. It is an actual emitted worker decision with opaque tokens and strict protocol/audit validation, not a helper-only score calculation.

Validation was V8 source execution with the committed worker/protocol blobs, not the native Node test runner, compiled Twinleaf Store, CI, complete game, or competitive matchup. The fixture is not yet committed as a test in the canonical successor. PR109's local Prize classifier remains a duplicate/incomplete implementation; use PR100 as the canonical static Prize source in the single selected successor. Do not infer Life Dew/Legacy Energy state-dependent Prize effects from this test.
