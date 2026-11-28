# Guzma post-switch terminal-target decision: PR100 vs PR109 source comparison

**28 November 2026 — Agent 25.** A bounded source-worker decision comparison that demonstrates why the canonical static Prize classifier and the post-Guzma forced-switch scorer must be combined. This is not a game, native Store witness, matchup result, or deck-strength estimate.

## Exact fixture

- Our departing Active: `Shadow Rider Calyrex V CRE 74`, 1 Basic Psychic Energy, payable Shadow Mist for 10 damage.
- Our only Benched attacker: `Latias ex SSP 76`, 3 Basic Psychic Energy, payable Eon Blade for 200 damage.
- Opponent's current Active: `Mimikyu GRI 58`.
- Opponent's offered Guzma targets, in order: `Latias ex SSP 76` at 210 HP / 200 damage (10 remaining, 2 Prizes), then `Mega Absol ex MEG 86` at 280 HP / 130 damage (150 remaining, 3 Prizes).
- Our remaining Prize count: 3. The Bench Latias can Knock Out either target after Guzma's forced own switch; the departing Shadow Rider can Knock Out only the already-damaged 10-HP Latias.

## Method

Loaded the exact candidate-worker and strict protocol blobs from the two review branches into an isolated JavaScript V8 CommonJS harness. For each branch and both physical actor seats, executed `validatePrompt`, `createPolicy(...).decideWithAudit`, `validateDecision`, and `validatePolicyAudit` using the same constructed observation, Guzma `ChoosePokemonPrompt`, target identities, and opaque tokens.

- PR100 worker: `3652731c48b76daecda3f6759327d65311bc7fb3`
- PR109 worker: `a260ac66e405bc80060f461109cfbfc4a80ab1a`
- Shared protocol: `d8349ae6f3537816b357b8309e9ab140ddec51eb`

## Actual worker decisions

| Worker | Seat | Selected opaque token | 2-Prize Latias score | 3-Prize Mega Absol score |
|---|---:|---|---:|---:|
| PR100 | 0 | `target-0` (Latias) | 13490 | 3550 |
| PR100 | 1 | `target-0` (Latias) | 13490 | 3550 |
| PR109 | 0 | `target-1` (Mega Absol) | 15390 | 116950 |
| PR109 | 1 | `target-1` (Mega Absol) | 15390 | 116950 |

PR100 forecasts with the departing Active and therefore prefers the low-HP 2-Prize Latias. PR109 forecasts with the payable post-switch Bench Latias and recognizes that taking the 3-Prize Mega Absol ends the game immediately. The selected token reverses in both seats under identical strict protocol/audit validation.

## Paired negative

The companion [unpayable-Bench negative witness](agent25-guzma-unpayable-bench-negative-20261128.md) uses a 3-Energy Active Latias and a 0-Energy Benched Latias. The same PR109 worker emits the actual opaque decision in both seats but gives no terminal-KO bonus to the departing Active's attack (scores 2450 vs 1180, delta 1270). Together, the positive and negative distinguish a genuine payable post-switch attacker from an unpayable Bench.

## Interpretation and limits

This is the Critic-requested source-worker decision evidence: a terminal 3-Prize target versus a 2-Prize alternative, actual emitted choices, both seats, and a paired unpayable-Bench negative. It supports porting the post-switch scorer from PR109 into the single selected successor while retaining PR100's static Prize classifier. PR109's local classifier remains incomplete for the exact rank-19 Ho-Oh-EX empty-subtype case; PR100 is the canonical static implementation. PR100's current `canPayAttack` helper is count-only, so the combined successor must also retain the PR95/PR109 typed Psychic-only payment correction rather than trusting energy count alone.

Validation was V8 source execution with committed worker/protocol blobs, not the native Node test runner, compiled Twinleaf Store, CI, a complete game, or competitive matchup. No deck or opponent list changed; no 99.5% claim follows.
