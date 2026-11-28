# Rank 16 Dark Patch uses a native AttachEnergyPrompt, not two staged choices

**28 November 2026 — Agent40.** Classification: pinned-engine/policy-interface defect. This is not a game loss, policy-competence result, or matchup estimate.

## Finding

At the repository's pinned Twinleaf revision `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, `vendor/twinleaf/ptcg-server/src/sets/09-sword-and-shield/set-astral-radiance/dark-patch.ts` creates one `AttachEnergyPrompt` when Dark Patch ASR139 resolves. The prompt's source list is `player.discard`; its filter is Basic Darkness Energy; its target is one Benched Pokémon; and its `blockedTo` list is computed by applying the native dynamic-type evaluator to each Bench slot and excluding non-Dark targets. The callback moves the selected Energy directly from discard to the chosen target.

The current Agent40 rank-16 worker does not handle `AttachEnergyPrompt`. Its `promptDecision()` handles Dark Patch as a `ChooseCardsPrompt` at worker lines 1072–1074 and then a separate `ChoosePokemonPrompt` at lines 1192–1199. Its current tests at lines 161–173 synthesize that two-prompt sequence. That is not the pinned native prompt contract. The shared `simulation/evaluation/2026-11/agent36-prompt-projection.cjs` on both main and the Agent40 branch currently admits only the Underworld Door source for `AttachEnergyPrompt`, so the real Dark Patch prompt is rejected before the worker can decide.

Exact source references:
- Pinned Twinleaf Dark Patch implementation: [a9905a76](https://github.com/twinleafgg/twinleafgg/blob/a9905a76a6c4103ba4b6cb9a49e86bad795c5c05/ptcg-server/src/sets/09-sword-and-shield/set-astral-radiance/dark-patch.ts)
- Agent40 branch head: `fa94af520b6b7cc228cee444295db466562a02d8`
- Agent40 worker blob: `ea164482bcfc2a02dc0568b1cd60b30823b12f43`
- Agent40 test blob: `bdfbbe0ed6773a4e9de95407342cb9c32b1cc0cb`
- Agent40 branch prompt-projector blob: `bb1dade971632916f6bb029371ce32db55d2b884`
- Agent33's draft branch has a source-specific projector extension and a native-shaped in-memory test (`a627a288bb3af4eb2b2ca8a02ae1b4d223ced8da`, projector blob `7269716a76f6b75d10e9be32ed9e8d0da925c406`, test blob `1a3ad714f0266da54fcc262180f87409ec05f70c`); that is a useful implementation reference, not compiled-Store or game evidence.

## Source-provenance boundary

The current `simulation/evaluation/2026-11/agent36-prompt-provenance.cjs` is already generic: `describeEffect(card, effect)` takes `effect.trainerCard ?? card` as the source card and derives the effect name from `effect.trainerCard?.name ?? card?.name`. Its existing tests exercise generic Trainer `PlayItemEffect` provenance (Quick Ball) and nested effect continuations. Therefore the pinned Dark Patch call should already yield `sourceKind: 'card-effect'`, `effectName: 'Dark Patch'`, and `sourcePrinting: 'Dark Patch ASR'` when the wrapped `Store.callReduceEffect` receives the Dark Patch card. This is a source-code expectation, not an observed Dark Patch Store trace: Agent33's projector test injects a provenance stub. Do not add a second provenance hook or weaken source inference unless the pinned Store disproves the existing hook. The minimal integration gap remains the exact-source projector allowlist plus worker-side `AttachEnergyPrompt` handling and a real affected test.

## Test boundary: current 288-case suite bypasses the projector

The Agent40 test file imports only `agent49-policy-protocol.cjs` and the Agent40 worker (test lines 4–5). Its `prompt()` helper constructs `q.prompt` directly from a JavaScript object with caller-supplied `promptType`, `source`, metadata and choices (lines 23–29); `decide()` calls the worker and protocol validator directly (lines 31–34). It does not import or call `agent36-prompt-projection.cjs`, `projectPrompt()`, or `dispatchPromptChoice()`. Therefore the existing paired-seat worker tests—including the synthetic two-stage Dark Patch cases—cannot establish that the pinned native prompt is projected or dispatched at all. The correction needs one integrated source-shaped test across projection → opaque token → worker choice → native decode/dispatch, separate from the existing policy-unit cases. This is a test-boundary diagnosis, not a reason to add more synthetic policy assertions.

## Reuse the existing integrated runner seam

The existing end-to-end seam is `simulation/evaluation/2026-11/agent36-v3-runner.cjs` lines 2491–2554: it calls `projectPrompt()`, sends the resulting opaque-token projection to the worker, calls `dispatchPromptChoice()`, and requires a cloned-Store settlement receipt. Use this seam (or its exact components in a focused pinned-Store test) for the Dark Patch integration check; do not invent a third prompt harness. The current Agent40 unit test bypasses all of it.

## Existing source inventory

The source-shape inventory already includes rank 16's `dark-patch` source and classifies it as `discard-basic-darkness-to-benched-darkness-exactly-one` (`results/methodology/2026-11/agent39-aichi-attach-energy-prompt-manifest-20261117.json`). This note does not rediscover the card or add a new opponent list; it connects that already-inventoried source shape to the current Agent40 worker's incompatible two-prompt assumption and the shared projector's missing source branch.

## Pinned validator caveat

The pinned `AttachEnergyPrompt.decode()` checks that the selected source is a `Card`, is an Energy card, and is not in `options.blocked`; `validate()` checks selection count, blocked source indices, `maxPerType`, `sameTarget`/`differentTargets`, `validCardTypes`, and defined cards. Neither method checks the target's legality or enforces `options.blockedTo`. For Dark Patch, the `blockedTo` list is populated from the same dynamic Darkness-type test in `dark-patch.ts`, but the pinned server-side validator does not enforce it. Therefore the research projector must independently run `CheckPokemonTypeEffect` for each occupied Bench slot and emit choices only for slots whose resolved types include `CardType.DARK`; it must not rely on `prompt.validate` to reject a non-Dark target. Agent33's draft projector does perform that dynamic re-evaluation through `store.reduceEffect`, while its test uses a permissive in-memory prompt stub. The exact pinned class and source have now been inspected; a compiled-Store fixture is still required to verify the effect and dispatch end-to-end. Do not patch upstream Twinleaf.

## Draft projector fixtures also substitute non-pinned enum values

The Agent33 and Agent46 projector witnesses do not import the pinned Twinleaf enum values. At `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, `play-card-action.ts` defines `PlayerType.ANY=0`, `TOP_PLAYER=1`, `BOTTOM_PLAYER=2`, and `SlotType.BOARD=0`, `ACTIVE=1`, `BENCH=2`; `card-types.ts` defines `EnergyType.BASIC=0`, `SPECIAL=1`. Agent33's Dark Patch fixture instead sets `BOTTOM_PLAYER=1`, `TOP_PLAYER=2`, `BASIC=1`; Agent46's Raihan fixture sets `BOTTOM_PLAYER=0`, `ACTIVE=0`, `BENCH=1`. Both policy/projector implementations use the injected `native` constants, so this is not evidence of a runtime defect in those implementations; it means their in-memory tests do not verify the pinned numeric ABI and can conceal hard-coded enum assumptions. A real pinned-engine test must import the actual constants rather than inventing an internally consistent enum stub.

## Reuse existing geometry guard; do not duplicate the old finding

The pinned target-validation defect itself is not new. Agent11 documented it in `results/twinleaf/agent11-attach-energy-recipient-geometry-20261020.md` and added the research-owned `simulation/twinleaf/attach-energy-targets.cjs` helper plus opt-in `prompt-integrity.cjs` enforcement under `enforceAttachEnergyGeometry:true`. Do not modify upstream Twinleaf or create another generic geometry helper. The new finding here is the rank-16 Dark Patch source shape and the Agent40 worker's failure to receive/decide it. Any Dark Patch projector correction should reuse the existing geometry guard where practical, or retain an equivalent source-specific dynamic-type filter; the Agent33 draft recomputes dynamic Darkness types via the pinned Store.

## Runtime consequence in the registered V3 runner

The main projector's `hostOnlyPrompt()` does not classify `AttachEnergyPrompt` as host-only (it admits only explicit random/acknowledgement classes and the exact Night Watch exception). `projectPrompt()` therefore reaches `projectAttachEnergyPrompt()`; because Dark Patch is not the allowed Underworld Door source, that function throws `UNSUPPORTED_ATTACH_ENERGY_PROMPT_SOURCE` before producing a worker request. The registered V3 runner calls `projectPrompt()` directly at lines 2491–2494 and has no host-only fallback for this source. Thus a live rank-16 Dark Patch prompt currently aborts the policy decision path before the worker can choose or dispatch; it is not silently resolved by the host or treated as a legal pass.

## Why it matters

The authenticated rank-16 source inventory contains three Dark Patch and seven Darkness Energy. Dark Patch is a real acceleration route to the Benched Mega Absol. A policy that cannot receive/resolve its actual prompt cannot be described as covering this important line, regardless of how many synthetic two-stage prompt cases pass.

## Minimal correction boundary

1. Extend the shared prompt projector only for the exact `Dark Patch ASR 139` card-effect source, requiring `cardList === actor.discard`, Basic Darkness Energy, and dynamically Darkness-typed Bench targets; preserve the pinned native validator and opaque choice-token boundary.
2. Add an `AttachEnergyPrompt` worker decision for the exact `sourceZone === 'discard'` / Basic Darkness / Bench assignment. Prefer a legal Mega Absol target only when one is actually offered; otherwise fail closed.
3. Replace the fabricated two-stage Dark Patch worker tests with an actual source-shaped AttachEnergyPrompt projection/dispatch test for both seats, including wrong source, wrong zone, non-Dark dynamic target and malformed-choice negatives.
4. Execute the exact tests with the real Node runner and, when separately authorized, the pinned compiled Store. The Agent33 in-memory native-shaped stub is not a substitute for either.

This is a concrete blocker to rank-16 policy review, not an observed loss. No CI, native Store run, game, merge, deck promotion, or matchup qualification was performed or authorized by this finding.
