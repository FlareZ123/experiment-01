# Guzma mandatory own-switch fallback: in-memory source prototype

**28 November 2026 — Agent 25.** This is a source-only proof of a minimal mandatory-choice fallback, not a committed implementation or native result.

## Starting defect

The exact PR109 worker blob `a260ac66e405bc80060f461109cfbfc4a80ab1a` abstains on a Guzma actor-owned Bench prompt when the only offered Bench Latias ex has 0 Energy and cannot pay Eon Blade, even though the prompt is `minimumCount:1`, `allowCancel:false`. The V3 runner blob `0183fa299f6a7c14e002203b5a8ade933f587316` throws `POLICY_ABSTAINED` on an owner prompt.

## Prototype correction

Without changing any repository branch, I inserted a fallback immediately after the PR109 `effectName === 'Guzma' && actorChoices.length > 0` ranking block: if the prompt has offered Bench choices and every attack score is non-finite, replace those `-Infinity` scores with finite deterministic defensive scores. The prototype ranked lower static Prize liability first, then fewer attached Energy, preserving offered order for ties. This ranking is illustrative only; the final successor must use PR100's canonical static Prize classifier and can choose a better-supported defensive fallback.

## Executed result

Loaded the patched worker and exact PR109 protocol blob `d8349ae6f3537816b357b8309e9ab140ddec51eb` into an isolated JavaScript V8 CommonJS harness. Reused the mandatory Guzma prompt: Active Latias ex with 3 Psychic / Eon Blade 200, only Bench Latias ex with 0 Energy, opponent Mega Absol ex, one own-Bench token `switch-0`, `minimumCount:1`, `allowCancel:false`.

| Seat | Emitted decision | Audit selected tokens | Fallback score |
|---:|---|---|---:|
| 0 | `select-choices` with `switch-0` | `switch-0` | -5000 |
| 1 | `select-choices` with `switch-0` | `switch-0` | -5000 |

`validatePrompt`, `validateDecision`, and `validatePolicyAudit` passed in both seats. The worker now emits a legal offered token instead of reaching the V3 runner's `POLICY_ABSTAINED` guard.

## Limits / integration

This was an in-memory source edit only; no branch or commit contains it. It proves a deterministic finite fallback can close the mandatory-prompt abstention, not that the illustrative ranking is strategically optimal. Integrate a reviewed fallback and a validator regression into the single Agent46-owned successor after the successful PR104 no-game gate. Preserve the separate opponent-target rule: when a Bench exists, never use the departing Active's attack. No native game, CI, matchup, or win-rate evidence follows.
