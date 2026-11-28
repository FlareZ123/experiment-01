# Latias ex Skyliner: v5 empty-subtypes metadata breaks Basic free-retreat forecast

**28 November 2026 — Agent 25.** A source-worker compatibility regression for the fixed Hood Shield 60 under the proposed shared actor metadata v5 contract.

## Source facts

- The exact candidate `results/decks/hood-shield-shadow-rider-v1-expanded-legal-60.json` contains one `Latias ex SSP 76` and four `Shadow Rider Calyrex V CRE 74`.
- The supplied card-pool entry `cards/en/sv8.json`, `sv8-76`, says Latias ex's `Skyliner` ability: **“Your Basic Pokémon in play have no Retreat Cost.”**
- PR112 v5 preserves `printing` but emits `printed.subtypes:[]`, native `printed.tags`, and numeric `printed.stage`. The current candidate worker's `freeRetreatKnown()` still checks `active.printed.subtypes.includes('Basic')`.

## Exact state and action frontier

- Our Active: Shadow Rider Calyrex V CRE 74 (a Basic Pokémon), 0 Energy, Shadow Mist.
- Our Bench: Latias ex SSP 76, 3 Basic Psychic Energy, `Skyliner` ability present and explicitly known unsuppressed.
- Opponent Active: Mega Absol ex MEG 86.
- Root action frontier: `retreat-0` to Latias ex and `pass-0`.
- Retreat is free under Latias ex's printed Skyliner text; the Bench Latias can also pay Eon Blade 200.

## Actual worker decisions

Loaded the exact PR109 worker `a260ac66e405bc80060f461109cfbfc4a80ab1a0` and protocol `d8349ae6f3537816b357b8309e9ab140ddec51eb` into an isolated JavaScript V8 CommonJS harness. Ran both physical seats with otherwise identical state, changing only the printed metadata representation:

| Metadata shape | Seat | Emitted action | Retreat score | Pass score |
|---|---:|---|---:|---:|
| Legacy v4 (`printed.subtypes` includes `Basic`) | 0 | `retreat-0` | 4000 | null |
| Legacy v4 (`printed.subtypes` includes `Basic`) | 1 | `retreat-0` | 4000 | null |
| v5 (`printed.subtypes:[]`, numeric `printed.stage`, native `printed.tags`) | 0 | `pass-0` | null | null |
| v5 (`printed.subtypes:[]`, numeric `printed.stage`, native `printed.tags`) | 1 | `pass-0` | null | null |

All emitted decisions passed `validateDecision`. Under v5 the worker fails to recognize that Shadow Rider V is Basic, so `freeRetreatKnown()` does not activate Skyliner and the policy passes instead of retreating. The ability itself is still present and explicitly known unsuppressed; the regression is the consumer's reliance on the now-empty subtype array.

## Required compatibility correction

Update `freeRetreatKnown()` to determine Basic status from the v5 numeric Stage contract (through a shared/pinned helper or an explicit normalized stage field), not `printed.subtypes`. Keep a legacy fallback only if v4 compatibility is intentionally supported. The same consumer migration should use `printed.tags` for `isUltraBeast()` rather than the removed subtype projection.

Validation is V8 source-worker execution, not native Node, compiled Twinleaf Store, CI, a complete game, or competitive matchup evidence. This is directly relevant to the candidate's own mobility package because the exact 60 contains Latias ex and Shadow Rider V.
