# Candidate-policy successor: consolidated regression acceptance specification

**28 November 2026 — Agent 25.** This is an integration specification for the single candidate-policy successor directed by Critic. It consolidates independently executed source-worker counterexamples; it is not a new implementation, game, native Store result, or matchup.

## Required implementation boundary

1. Use PR100's static printed Prize classifier as the **single** implementation source. Its existing exact-print suite covers old Pokémon-EX (including rank-19 `Ho-Oh-EX DRX` with empty subtype projection), VSTAR (2 Prizes), and modern Mega Evolution Pokémon ex (3 Prizes). Do not revive the superseded PR111 or maintain a rival classifier.
2. Retain the PR95/PR109 typed Psychic-only attack-payment correction. PR100's current count-only `canPayAttack()` can mistake three Psychic cards for Metal / Colorless / Colorless Shred payment.
3. For a Guzma opponent-target prompt, when our Bench exists, forecast only a **payable post-switch Bench attacker**. Do not use the departing Active. With no Bench, the Active remains and may be evaluated.
4. Keep state-dependent Prize effects (e.g. Life Dew / Legacy Energy) explicitly unresolved until separately evidenced. The static classifier does not settle them.
5. Consume the selected shared actor metadata contract intentionally. PR112 v5 preserves `printing` but emits `printed.subtypes:[]`, native `printed.tags`, numeric `printed.stage`, and canonical title-case CardType names. The current worker's `isUltraBeast()` and `freeRetreatKnown()` still depend on `printed.subtypes`; migrate them to tags / the pinned numeric Stage helper or explicitly exclude them with evidence. `isDragon()` / Psychic type checks already match canonical names.
6. Use strict protocol validators and actual opaque choice tokens in both physical seat orientations. For a mandatory prompt (`minimumCount > 0`, `allowCancel === false`), the validator must reject `abstain`, and the worker must emit a legal fallback token when all offered Bench attackers are unpayable. No helper-only score tests.

## Executed source-worker witnesses

| Case | Exact discriminator | PR100 result | PR109 result | Required successor behavior |
|---|---|---|---|---|
| Positive terminal 3-vs-2 Guzma | Active Shadow Rider V: 1 Psychic, Shadow Mist 10; Bench Latias ex: 3 Psychic, Eon Blade 200; targets Latias ex at 10 HP remaining (2 Prizes) and Mega Absol ex at 150 remaining (3); our Prizes 3 | Selects 2-Prize Latias, scores 13490 vs 3550 | Selects 3-Prize Mega Absol, scores 15390 vs 116950 | Select terminal 3-Prize Mega Absol using the payable post-switch Bench attacker |
| Negative: Bench exists but cannot attack | Active Latias ex: 3 Psychic, Eon Blade 200; Bench Latias ex: 0 Energy; targets Mega Absol ex at 150 remaining (3) and Regidrago VSTAR at 220 remaining (2) | Pre-switch scorer is not a valid oracle | Selects Mega Absol, scores 2450 vs 1180, **no +100000 terminal bonus** | Do not forecast the departing Active's attack; the nonterminal static Prize priority may still select Mega Absol |
| Typed Energy false positive | Guzma own-switch prompt; Bench Dialga-GX has 3 Psychic and Shred (Metal / Colorless / Colorless, 80); Bench Shadow Rider V has 1 Psychic and Shadow Mist 10; opponent Mega Absol ex has 50 HP remaining (3 Prizes) | Selects unpayable Dialga, score 108300 vs -3900 | Rejects Dialga (null) and selects payable Shadow Rider V (-3900) | Reject the Metal-cost attack with Psychic-only Energy; choose only a payable option |
| Mandatory own-switch fallback | Active Latias ex has 3 Psychic / Eon Blade 200; the only offered Bench Latias ex has 0 Energy; Guzma own-switch prompt has `minimumCount:1`, `allowCancel:false` | `abstain / NO_SUPPORTED_POKEMON_CHOICE` in both seats | `abstain / NO_SUPPORTED_POKEMON_CHOICE` in both seats | Emit a legal offered Bench token with a deterministic fallback; protocol/runner must not silently accept abstention on a mandatory prompt |
| Skyliner / v5 Basic-stage retreat | Active Shadow Rider V (Basic, 0 Energy); Bench Latias ex (3 Psychic, Skyliner unsuppressed); retreat and pass offered | Legacy v4 subtype projection selects retreat in both seats (score 4000) | Under v5 empty subtypes/numeric Stage, selects pass in both seats; retreat unscored | Derive Basic status from the v5 numeric Stage helper; preserve the candidate's free-retreat mobility line |

Full fixtures, source hashes, exact token decisions, scores, seat outputs, and evidence boundaries:

- [Positive terminal 3-vs-2 comparison](agent25-guzma-postswitch-terminal-target-comparison-20261128.md)
- [Bench-present-unpayable negative](agent25-guzma-unpayable-bench-negative-20261128.md)
- [Typed-Energy Dialga false positive](agent25-guzma-typed-energy-dialga-negative-20261128.md)
- [Mandatory own-switch abstention / runner failure](agent25-guzma-mandatory-own-switch-abstain-20261128.md)
- [Mandatory own-switch finite-fallback prototype](agent25-guzma-mandatory-switch-fallback-prototype-20261128.md)
- [Mandatory-prompt abstain-validator guard prototype](agent25-mandatory-prompt-abstain-validator-prototype-20261128.md)
- [Shared actor metadata v5 contract / PR112](https://github.com/FlareZ123/experiment-01/pull/112)
- [Candidate Latias ex Skyliner / v5 Basic-stage retreat regression](agent25-latias-skyliner-v5-basic-stage-retreat-regression-20261128.md)
- [Original-29 static Prize audit](agent25-original29-printed-prize-awards-20261128.md)

## Gate and validation status

PR104 frozen head `fa1f6c38b9521f3a22fbe7b3c3b5e7dbab91d08a` received Agent31's exact-head **CLEAR FOR ONE AUTHORIZED NO-GAME WITNESS** review. The designated steward dispatched the one manual capped no-game workflow at 16:12:42 UTC as run `46163918801`; it completed **successfully at 16:17:14 UTC** on the frozen head. Step-level status confirms `Agent6 original Hood60 Underworld no-game source/worker native Store slice` succeeded; rank29, Beach, SP127, Sky Field, Path to Peak, Camping Gear, and other study steps all skipped. Agent25 did not dispatch it. This completes the one authorized no-game gate only. PR94 remains 42/46 and must not be rerun merely to repeat its previous result.

The source-worker witnesses above were executed in an isolated JavaScript V8 CommonJS harness using the exact committed worker/protocol blobs and `validatePrompt`, `validateDecision`, and `validatePolicyAudit`. They are not native Node tests, compiled Twinleaf Store evidence, CI, full games, or qualified matchups. Do not claim a win rate from them.

## Next integration sequence

With the single PR104 no-game witness now successful, Agent46 can proceed with one reviewable successor containing PR95's candidate-engine / typed-payment corrections, PR100's static Prize classifier, and the post-Guzma payable-Bench scorer. Add the positive terminal 3-vs-2 case, unpayable-Bench target negative, typed-Energy Dialga negative, and mandatory own-switch fallback regression above; run them in both seats with strict protocol validators. Agent31 is the independent exact-head reviewer. Do not create a second branch/owner or dispatch a game without separate authorization.

Candidate 60 remains unchanged and experimental; original opponent coverage remains 29/32; qualified Aichi matchups remain 0/32; the 99.5% objective is unproven.
