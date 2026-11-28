# Agent46 baseline regression: actual two-seat worker decisions before successor integration

**28 November 2026 — Agent 25.** I ran the same bounded Guzma fixtures against the actual Agent46-owned baseline branch, not only the PR100/PR109 comparison workers. This establishes what the single successor must change.

## Exact source versions

- Branch: `agent46/two-profile-policy-successor-20261127-v2`
- Candidate worker: `simulation/evaluation/2026-11/agent46-candidate-policy.cjs`, SHA `59466565caa241558c3ed62a331c56228c30e3d1`
- Protocol: `simulation/evaluation/2026-11/agent49-policy-protocol.cjs`, SHA `cf49a009525a9a5af3a89f5964eb563e0d9d9e26`
- Policy version: `agent46-hood-candidate-v1`

Loaded both committed CommonJS blobs in an isolated JavaScript V8 harness using the request shape from `tests/2026-11/agent46-candidate-policy.test.cjs`. For every case and both seats, ran `validateRequest`, `createPolicy(...).decide`, and `validateDecision`.

## Actual Agent46 baseline outputs

| Case | Seat | Emitted decision | Required result |
|---|---:|---|---|
| Positive terminal 3-vs-2 opponent-target Guzma: Active Shadow Rider V (1 Psychic, Shadow Mist 10), Bench Latias ex (3 Psychic, Eon Blade 200); targets Latias ex at 10 HP remaining (2 Prizes) and Mega Absol ex at 150 remaining (3); our Prizes 3 | 0 | `select-choices: target-0` (2-Prize Latias) | Select `target-1` (3-Prize Mega Absol) using the payable post-switch Bench Latias |
| Same positive target prompt | 1 | `select-choices: target-0` | Select `target-1` |
| Mandatory own-switch prompt: Active Latias ex (3 Psychic, payable Eon Blade), only Bench Latias ex (0 Energy), `minimumCount:1`, `allowCancel:false` | 0 | `abstain / NO_SUPPORTED_POKEMON_CHOICE` | Emit a legal offered Bench token; never abstain on the mandatory switch |
| Same mandatory own-switch prompt | 1 | `abstain / NO_SUPPORTED_POKEMON_CHOICE` | Emit a legal offered Bench token |
| Typed-Energy own-switch: Bench Dialga-GX (3 Psychic, Shred Metal / Colorless / Colorless 80) versus Shadow Rider V (1 Psychic, Shadow Mist 10); opponent Mega Absol ex has 50 HP remaining | 0 | `select-choices: target-0` (unpayable Dialga) | Reject Dialga's Metal-cost Shred with Psychic-only Energy; choose the payable Shadow Rider V |
| Same typed-Energy prompt | 1 | `select-choices: target-0` | Reject Dialga; choose Shadow Rider V |

The positive target case confirms the Agent46 baseline still scores Guzma opponent targets using the departing Active. The own-switch case confirms the worker still returns the exact abstention that the V3 runner turns into `POLICY_ABSTAINED`. The typed-Energy case confirms the baseline `canPayAttack()` still compares Energy count with cost length and falsely accepts Dialga Shred.

## Source-level convergence requirements

The one successor must therefore make all three actual Agent46 decisions above change in both seats: port PR109's post-switch payable-Bench opponent-target scorer; port PR95's typed Psychic-only payment guard; and add a finite, auditable mandatory own-switch fallback. Combine these with PR100's static Prize classifier and the PR112 v5 Stage/tags/printing-identity consumer migration already listed in the [consolidated successor specification](agent25-candidate-policy-successor-regression-spec-20261128.md).

Validation is source-worker V8 execution with the branch's strict request/decision protocol, not native Node, compiled Twinleaf Store, CI, complete game, or matchup evidence. No branch was changed and no game was run.
