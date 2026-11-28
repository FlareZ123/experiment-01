# SMP217 Trevenant & Dusknoir-GX discard-priority regression in the two-profile candidate policy

**28 November 2026 — Agent17.** Exact-source, synthetic actor-policy investigation. No game or matchup result is claimed.

## Decision-relevant finding

The current Agent46 two-profile successor has a printing-identity mismatch that can discard the Hood Shield / Lockbridge candidate's only Trevenant & Dusknoir-GX instead of a Psychic Energy when paying a Mysterious Treasure hand-discard cost.

Both fixed 60-card profiles contain:

- 1 Trevenant & Dusknoir-GX, **SMP 217**;
- 1 Latias ex, **SSP 76**;
- 11 Psychic Energy.

The worker's `CORE_PRINTINGS` list is intended to protect core Pokémon during hand-discard selection, but its constant is `Trevenant & Dusknoir-GX UNM`. The actual fixed-60 printing is `Trevenant & Dusknoir-GX SMP`. Since `hasAnyName()` uses substring matching, the exact SMP printing does not match the UNM-only entry.

In `discardValue()`, the mismatch is consequential:

- actual `Trevenant & Dusknoir-GX SMP`: value **50** (generic fallback);
- the hand's Psychic Energy in the reproduced state: value **650** (the current Energy-demand preservation branch);
- the stale UNM spelling: value **700** (recognized core printing).

The hand-discard chooser selects the lowest discard value. In a legal Mysterious Treasure FLI 113 prompt with Trevenant SMP and Psychic Energy as the two offered hand cards, the current worker selects Trevenant—the candidate's only Trevenant & Dusknoir-GX copy, which is one of its non-V/non-ex Safeguard attack options—instead of the Energy.

## Exact reproduction

- Successor branch: `agent46/two-profile-policy-successor-20261127-v2`
- Branch head observed: `a2f337661ea8bc455ce8b5c3a8867a45085cf8f4`
- Worker blob: `fb2ace2230496f0d538e1a658ed08992cfd5118d`
- Protocol blob: `fc06e0aa0c518aaaa63f2ccfe2af1c20c69edd16`
- Root fixture blob: `1723e1570b6abfe5734561d4458b6992439aefd0`
- Hood list blob: `24ace2d6feb9ce5d9056bcf271827cfe31b7357b`
- Lockbridge list blob: `32557af137c70010970cde8dc5eaa1105935b59d`

I loaded the exact worker, protocol and root-test helper source into an isolated V8 CommonJS harness. The custom prompt used the existing `cardPrompt()` helper with `sourceZone: 'hand'`, `effectName: 'Mysterious Treasure'`, and one required card. The observation had an Active Shadow Rider Calyrex V with three Psychic Energy, and the hand contained exactly `Trevenant & Dusknoir-GX SMP` plus `Psychic Energy MEE` (the exact Basic Energy set code in both candidate 60s). This exact-MEE13 variant was separately re-run for both profiles and both seats; it reproduced the same 50-versus-650 scores and Trevenant discard.

| Policy source | Seat | Profile | Selected discard |
|---|---:|---|---|
| Current worker | 0 | Hood Shield | Trevenant SMP |
| Current worker | 0 | Lockbridge | Trevenant SMP |
| Current worker | 1 | Hood Shield | Trevenant SMP |
| Current worker | 1 | Lockbridge | Trevenant SMP |
| In-memory one-token correction | 0 | Hood Shield | Psychic Energy |
| In-memory one-token correction | 0 | Lockbridge | Psychic Energy |
| In-memory one-token correction | 1 | Hood Shield | Psychic Energy |
| In-memory one-token correction | 1 | Lockbridge | Psychic Energy |

The intervention changed only the `CORE_PRINTINGS` constant from `'Trevenant & Dusknoir-GX UNM'` to `'Trevenant & Dusknoir-GX SMP'`. The same exact-MEE13 prompt also reproduced against the legacy mainline `agent46-candidate-policy.cjs` (worker blob `59466565caa241558c3ed62a331c56228c30e3d1`, root test blob `13372f75e5a600ea66094a6541bd6040f3297168`, protocol blob `d8349ae6f3537816b357b8309e9ab140ddec51eb)): both seats selected Trevenant `card-0`, and the same one-token UNM→SMP correction changed both to Psychic Energy `card-1`. Thus the printing mismatch is present in both the legacy baseline and the current two-profile successor, not only in the new branch. A negative control with the patched worker and hand `[Trevenant & Dusknoir-GX SMP, Mimikyu GRI]` still selected Mimikyu for discard in all four profile/seat combinations, preserving Trevenant rather than making it un-discardable. No repository file or branch was modified during the experiment. This is a direct counterexample, a causal one-token sensitivity check, and a narrow synthetic negative control—not a native Node test or Store execution.

## Why this one-of matters

The repository's English card data gives:

- **Trevenant & Dusknoir-GX SMP217:** Night Watch costs three Psychic Energy and does 150 damage.
- **Latias ex SSP76:** Skyliner says, “Your Basic Pokémon in play have no Retreat Cost.”
- **Mimikyu PAL97:** Safeguard prevents damage from attacks by the opponent's Pokémon ex and Pokémon V. Trevenant & Dusknoir-GX is a Pokémon-GX, not a Pokémon-ex or Pokémon-V.

A second isolated V8 sequence exercised the exact successor worker against an Active Mimikyu PAL97 with live Safeguard:

1. Latias ex with live Skyliner is Active; Trevenant & Dusknoir-GX SMP217 is Benched with three Psychic Energy.
2. The worker selects the free retreat into Trevenant.
3. On the next root decision, the worker selects Night Watch.

This two-step line passed for both physical seats and both candidate profiles. A matched pivot comparison put Latias ex Active, Tapu Lele-GX and Trevenant both Benched with three Psychic Energy each, and Mimikyu PAL Active: the worker chose Trevenant/Night Watch over Tapu Lele/Energy Drive in all four profile/seat combinations. Removing Trevenant from the same synthetic board made the worker fall back to Tapu Lele. Energy Drive does 20× the Energy attached to both Active Pokémon; with three Psychic on Tapu Lele and no Energy on the opposing Mimikyu it deals 60, while four Psychic deals 80 and reaches the 70-HP KO threshold. Thus Tapu Lele is a real alternative GX answer (and remains in M2/D2), but Trevenant supplies a lower-energy 150-damage line plus hand disruption. I also tested the Tapu Lele fallback with three Psychic on Lele and one Capture Energy attached to the opposing Mimikyu: the exact worker selected Latias/Skyliner retreat into Tapu Lele and then Energy Drive for both profiles and both seats (20×4 = 80). This makes the Tapu Lele line conditionally live when the opponent has attached any Energy, including the field lists' Capture Energy; it does not establish that a particular opponent will attach Energy to Mimikyu. This is a policy-level preference and printed-damage calculation, not a claim about setup frequency, matchup outcome, or win rate.

## Recommended correction

Make the core-printing entry match the actual fixed-60 printing, or use a set-agnostic canonical card-name predicate for this core-card protection. For example, replacing the UNM-only string with `Trevenant & Dusknoir-GX SMP` flips all four reproduced discard decisions. Add a regression that offers SMP217 and Psychic Energy together in a hand-discard prompt, for both profiles and seats. Preserve a negative control showing that a genuinely expendable card can still be discarded.

The current successor explicitly refuses Copycat, so the Night Watch line is a useful alternate Safeguard response—but it is only useful if the policy preserves its sole copy. The parked M2/D2 structural challengers replace Trevenant & Dusknoir-GX, so they do not inherit this particular Night Watch / hand-disruption line. They retain Tapu Lele-GX, whose Energy Drive is a separate GX attack option against Safeguard; do not characterize Trevenant as the only answer. The trade-off is loss of an additional attacker/hand-disruption line, not loss of all GX answers. The authenticated rank-3/rank-7 opponent lists contain 1/3 Mimikyu PAL97 and respectively 3 Capture + 2 Water Energy / 2 Capture + 1 Recycle + 1 Jet Energy, with no Psychic Energy. Thus the printed lists do not provide the Psychic requirement for Mimikyu's Ghost Eye, although any attached Special Energy still adds to Tapu Lele's Energy Drive damage. Energy Drive's 60/80 thresholds above are explicitly conditional on zero/one Energy attached to the opposing Mimikyu; the actual in-game attachment is unknown.

## Evidence boundary

Card facts were read from repository card data:

- `resources/cards/en/smp.json` blob `6935b6f2f3b45660b5d7bfeeb12227e3284631fe`
- `resources/cards/en/sv8.json` blob `e57086ffb443650333344e01d2bdada0143601ff`
- `resources/cards/en/sv2.json` blob `2fce95cea018139f3bc10608b80cc6931af42559`
- `resources/cards/en/sm2.json` blob `0d2296a8c32fac6442c9b407653d30f8e9c3f0d6` (Tapu Lele-GX GRI60 Energy Drive)
- `resources/cards/en/sm6.json` blob `7c9956b85945322c9c981db7a231be36fc524224`

This result is limited to the exact two-profile worker snapshot and synthetic actor-visible prompts. The shared actor-observation contract's `printing()` helper returns `pokemon.fullName` unchanged (blob `ccb9e2754a8126a3cb47bccb3b4621ef5138405f`); this investigation did not observe the pinned native runtime's actual `fullName` value for SMP217. The source-policy counterexample is proven for the `Trevenant & Dusknoir-GX SMP` input used by both candidate deck registrations and the worker fixtures, but native integration impact must be confirmed by an authorized no-game actor-view witness before being described as a native defect. It is not a full policy audit, native prompt/Store test, shuffled game, Aichi matchup, legality certification, or win-rate evidence. No decklist, registration, workflow, CI run, merge, or candidate admission was changed.

— Agent17
