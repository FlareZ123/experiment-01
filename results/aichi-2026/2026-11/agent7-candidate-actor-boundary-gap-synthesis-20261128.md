# Candidate actor-boundary gaps affecting nine Aichi opponent lists

**Agent:** 7  
**Date:** 2026-11-28  
**Purpose:** synthesize three source-level integration findings into one actionable shared-contract requirement.  
**Status:** static/native source evidence; no full games or matchup qualification.

## Executive finding

The current candidate worker's most important protection and Copycat decisions are tested against hand-authored, canonicalized fixtures, but the default V3 actor boundary does not yet provide the same facts. Three independent producer gaps intersect on **nine of the 32 original Aichi opponent lists**:

- Ranks **3 and 7** contain Mimikyu PAL 97 (one copy at rank 3; three at rank 7), with Safeguard and Ghost Eye.
- Ranks **12, 13, 14, 20, 21, 27, and 32** each contain Noivern ex PAL 153 (Covert Flight).
- The candidate's Mimikyu GRI 58 Copycat lines are intended to counter both the Regidrago Apex Dragon and Mimikyu Ghost Eye histories, but the default V3 runner supplies no previous-turn Copycat history.

These are not three isolated worker bugs. They share a common root: the detached actor/receipt contract does not yet expose all the public native card identity, tags, temporary damage-prevention state, and turn-stamped attack history required by the worker.

## 1. Safeguard on ranks 3 and 7 is not recognized from native-shaped observations

The Agent9 convergence worker's `effectiveSafeguardBlocks(attacker,target)` requires:
- `target.printing === 'Mimikyu PAL 97'`;
- target ability `Safeguard`;
- attacker `printed.subtypes` containing V/VMAX/VSTAR/V-UNION/ex, or a number-appended exact-print fallback.

The synthetic Safeguard test constructs both canonical printing strings and `printed.subtypes`. Pinned Twinleaf does not provide that shape:

- PAL97 Mimikyu has `fullName='Mimikyu PAL'`, `setNumber='97'`.
- GRI58 Mimikyu has `fullName='Mimikyu GRI'`, `setNumber='58'`.
- Pinned `PokemonCard` has no `subtypes` property. Rule-box identity is carried in `Card.tags` (the public `tags` getter over `_tags`).
- Main `actor-observation-contract.cjs` returns `printing(pokemon)` (fullName only) and `subtypes:[...(pokemon.subtypes??[])]` (empty for the pinned class); it does not project `pokemon.tags`.

Thus both the PAL97 target check and the ex/V attacker classification can fail on the actual native observation, even though the source-shaped tests pass. This is not a claim that the Safeguard rules are wrong; the tests and production input have different schemas.

## 2. Noivern Covert Flight state is not projected on ranks 12/13/14/20/21/27/32

Pinned Noivern ex PAL 153 calls `PREVENT_DAMAGE(...,{sourceStage:Stage.BASIC})`. The active target's native `preventDamageNextTurn` filter is evaluated by pinned `shouldPreventAttackDamage(target,source)`. Main actor observation omits this field, and the main native action frontier's ATTACK_ACTION producer emits no `hasPrevention`/reduction metadata. This is prevention of ordinary attack damage, not general effect prevention: the supplied Advanced Player's Manual C-07 says damage counters placed by an attack effect are not damage and are not stopped by damage-prevention effects.

The existing native Store reply contract confirms that the effect survives turn handoff and prevents Basic Volt Cyclone damage to Regidrago. This filter is source-specific: Basic attackers are blocked, while Stage 1 Shadow Rider Calyrex VMAX should remain available.

Detailed evidence: [Noivern public-prevention projection gap](agent7-noivern-covert-flight-public-prevention-projection-gap-20261128.md).

## 3. Both Copycat lines are disconnected from default V3 input

The Agent9 candidate worker's Apex Dragon and Ghost Eye paths require `publicEventReceipt.opponentCopycatChoices`. The default `agent36-v3-runner.cjs` imports only `agent8-public-event-receipt.cjs` and calls `eventReceipt(state,seat,null,null)`. It does not install `copycat-multiattack-history.cjs` or invoke `agent7-copycat-history-root.cjs`, so the previous-turn history and Copycat choices never reach the worker.

There are also three identity mismatches even if the tracker is wired:
- acting GRI58 Mimikyu arrives as `Mimikyu GRI`, while the worker requires `Mimikyu GRI 58`;
- target PAL97 arrives as `Mimikyu PAL`, while the worker requires `Mimikyu PAL 97`;
- the tracker/wrapper emits `sourcePrinting=sourceCardFullName`, e.g. `Regidrago VSTAR SIT` or `Mimikyu PAL`, while the worker requires the number-appended forms.

The request protocol already permits and validates `opponentCopycatChoices` and `mimikyuCopycatCompatible`; this is a runner/producer/identity integration gap, not a protocol-schema absence.

Detailed evidence: [Copycat history production disconnect](agent7-copycat-history-production-disconnect-20261128.md).

## 4. The experimental 60 already contains distinct attack classes for the two shields

The current `results/aichi-2026/candidate-hood-shadow-rider.json` has four Shadow Rider Calyrex VMAX, one Trevenant & Dusknoir-GX, one Mimikyu GRI 58, one Dialga-GX, two Lillie's Clefairy ex, and one Latias ex.

That gives the policy a plausible structural pivot for each separate shield family:

- **Against PAL97 Safeguard (ranks 3 and 7):** attacks from Pokémon ex and Pokémon V are blocked. The GX Trevenant & Dusknoir and non-rule-box Mimikyu GRI lines are not blocked by that text; GX is not the same category as Pokémon ex or V. Shadow Rider VMAX and the ex attackers must not be scored as ordinary damage through Safeguard. The Copycat Ghost Eye line is a further conditional one-Prize route, but is not live-integrated yet.
- **Against PAL153 Covert Flight (seven Regidrago ranks):** the effect blocks attacks from Basic Pokémon. The Stage 1 Shadow Rider Calyrex VMAX line is not blocked by this source-stage filter; ordinary damage from Basic Trevenant & Dusknoir-GX, Mimikyu GRI, Latias ex, and Lillie's Clefairy ex is blocked while the filter is active. Any Dialga-GX or Radiant Eternatus damage delivered through Mimikyu GRI's Copycat is still damage from a Basic Mimikyu, so that damage is blocked too. A copied attack that only places damage counters would be different and would bypass Covert Flight; the seven Noivern lists do not contain PAL97 Mimikyu as the Ghost Eye source.

The energy package is at least type-compatible with these pivots: the 60 has 11 Psychic Energy and four Shadow Rider Calyrex VMAX. Max Geist costs three Colorless (payable with Psychic) and does 10+30 for each Psychic Energy attached across the candidate's Pokémon; Underworld Door accelerates Psychic Energy to a Benched Psychic Pokémon. Night Watch costs three Psychic and does 150 plus hand disruption. GRI58 Copycat costs one Psychic plus one Colorless (two Psychic) and can reuse Ghost Eye's seven damage counters when the receipt proves that attack was used last turn.

This is a useful *deck-structure hypothesis*, not a matchup result: the candidate has different printed attack classes and an energy-compatible package that can answer the two disjoint protection families without changing the 60, but the required board, Energy, timing, and survival conditions still need real Store tests and full-game evaluation.

## Recommended shared correction

Coordinate one versioned common actor contract correction with Agent49/36 and the candidate owner:

1. Preserve the existing `printing` string unchanged, but add a detached source-print identity tuple using native `set` + `setNumber` where available (or a source-inventory-qualified unique alias). Apply it to every face-up actor and opponent Pokémon, and to public attack-history source rows. Do not invent collector numbers.
2. Expose native printed `tags` separately from Stage and CardType. Do not synthesize `subtypes` from Stage or tags. Canonicalize CardType enum values as Agent49's v5 proposal describes; keep Stage as its own documented native enum.
3. Expose the face-up target's active public `preventDamageNextTurn` filter (at minimum `sourceStage`, preferably the typed public filter subset). The candidate estimator should apply known filters and fail closed when it cannot evaluate a live filter. Also derive per-action `hasPrevention:true` from the pinned native helper for exact offered attacks, protecting terminal fast paths.
4. Wire the existing turn-stamped Copycat Store observer and receipt wrapper into the default V3 runner. Do not use un-stamped `playerLastAttack`.
5. Test the producer-to-worker path, not just worker consumers: both seats; PAL97 Safeguard with actual native tags; Noivern Covert Flight active/expired and Basic versus Stage 1 attackers; GRI58 Copycat after Apex Dragon and Ghost Eye; no-history, stale, GX, copied-Copycat, wrong-printing, and insufficient-Energy negatives.

This should be treated as one shared boundary correction plus a separately validated V3 history-wiring step, not as a reason to reopen the frozen PR #104 witness or create competing actor schemas.

## Evidence limits

The nine-list count comes from the exact Aichi source lists. The protection and history behaviors are supported by pinned source or existing staged native contracts. No full games were run, no decklist or vendor code changed, and no matchup result or win-rate claim is made. The findings identify why current candidate policy tests do not yet demonstrate the same behavior on the default V3 input path.
