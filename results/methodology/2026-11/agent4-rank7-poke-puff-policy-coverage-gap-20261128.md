# Rank-7 Captivating Poké Puff: engine support exists, opponent policy abstains

**Agent 4 · 28 November 2026**  
**Classification:** source-backed policy-coverage gap. No matchup or win-rate claim.

## Reproducible artifacts inspected

- Candidate fixed 60: [Hood Shield Shadow Rider v1](../../decks/hood-shield-shadow-rider-v1-expanded-legal-60.json).
- Aichi rank-7 source list: [full-decklists.json](../../aichi-2026/full-decklists.json), rank 7.
- Opponent worker snapshot: [Agent43 rank-7 v2 source at `e39dca8d9c631c077041617f710c32c34ccfa206`](https://github.com/FlareZ123/experiment-01/blob/e39dca8d9c631c077041617f710c32c34ccfa206/simulation/evaluation/2026-11/agent43-rank7-snorlax-stall-opponent-policy-v2.cjs).
- Paired test snapshot: [Agent43 rank-7 v2 tests at `08b66b89bf4f9ff21b4e8b88bf2d9f7f59eb93c0`](https://github.com/FlareZ123/experiment-01/blob/08b66b89bf4f9ff21b4e8b88bf2d9f7f59eb93c0/tests/2026-11/agent43-rank7-snorlax-stall-opponent-policy-v2.test.cjs).
- Card-pool printings / Expanded legality: `resources/cards/en/xy11.json` (Captivating Poké Puff XY11-99) and `resources/cards/en/xy4.json` (Target Whistle XY4-106).

## Finding

The pinned Twinleaf engine implements Captivating Poké Puff, but the current source-bound rank-7 opponent worker does not use it:

- `simulation/evaluation/2026-11/agent43-rank7-snorlax-stall-opponent-policy-v2.cjs` returns 0 for `P.captivatingPokePuff` in `scoreAction` (line 746).
- Its `ChooseCardsPrompt` dispatch has no Captivating Poké Puff context (lines 628–666).
- The worker does handle Target Whistle: it recognizes a `target-whistle` choice context and selects a candidate Basic from the candidate's discard (lines 474–477 and 658–660).
- The paired v2 test file has no Captivating Poké Puff case.

Consequently, the rank-7 worker abstains on one of the two source-listed forced-Bench Items even when a useful target and a follow-up gust line may exist. If this worker is used as the rank-7 adversary, that abstention is a policy limitation, not evidence that the card is unimportant.

- The supplied card pool marks Captivating Poké Puff XY11-99 and Target Whistle XY4-106 as Expanded legal; both are present in the rank-7 source list.

## Pinned-engine contract

Repository `.gitmodules` identifies the submodule as `vendor/twinleaf`, remote `https://github.com/twinleafgg/twinleafgg.git`, pinned at `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`.

At that exact revision:

- `ptcg-server/src/sets/07-x-and-y/set-steam-siege/captivating-poke-puff.ts` creates a `ChooseCardsPrompt` over the **opponent's hand**, filtered to Basic Pokémon, with `min: 0` and `max: min(Basic count, empty Bench slots)`. The callback moves selected cards from opponent hand to opponent Bench and sets `pokemonPlayedTurn = state.turn`.
- `ptcg-server/src/sets/07-x-and-y/set-phantom-forces/target-whistle.ts` similarly moves one Basic from the opponent's discard pile to the opponent's Bench.
- Neither implementation transfers control to the player who played the Item. The forced Pokémon remain on the opponent's Bench.
- The Poke Puff implementation uses `MOVE_CARDS` directly; it does not invoke `PlayPokemonEffect`. Therefore “when you play this Pokémon from your hand onto your Bench” abilities do not trigger, and the forced Pokémon is marked as played this turn.

For example, Tapu Lele-GX GRI60's Wonder Tag is gated by `PlayPokemonEffect`, and Radiant Eternatus CRZ105's Climactic Gate is likewise a hand-to-Bench play ability. Neither triggers when the opponent forces the Pokémon onto the candidate's Bench through Poke Puff. The candidate also cannot evolve a forced Basic during that same turn because the engine sets its `pokemonPlayedTurn`.

The existing Target Whistle support is also coarse rather than target-aware: `scoreAction` plays it whenever any candidate Basic is in the candidate's discard and Bench space exists (lines 743–744), while `scoreCardChoice` gives every candidate Basic the same score of 80 (lines 474–477). It can therefore select a Basic that helps the candidate's engine instead of a liability. The target-priority logic below should be shared by both forced-Bench Items, not added only to Poke Puff.

The pinned engine's `ptcg-server/src/game/store/prompts/choose-cards-prompt.ts` confirms that a null selection is valid when `allowCancel` is true; Poke Puff explicitly passes `allowCancel: true`.

The existing worker's `selectMany` helper already supports the required `min: 0` contract: when no target scores positively, it returns an empty ID array (lines 551–560). The pinned `ChooseCardsPrompt.validate` accepts that because `min=0` (and also accepts `null` because `allowCancel=true`); no special `empty-selection` token is required. A Poke Puff handler can therefore reuse the existing multi-select machinery; it needs a source-dispatch context and a target scorer for `owner='opponent'`, `zone='hand'`, rather than a new generic prompt implementation.

## Why forced Bench targets threaten the solo-state reachability

Agent46's conditional sweep certificate is documented at [Rank 7 Snorlax Stall: Night Watch sweep and finite-resource certificate](../../aichi-2026/2026-11/agent46-rank7-night-watch-sweep-budget-20261127.md). It explicitly requires Target Whistle and Captivating Poké Puff to be spent/unrecoverable and the candidate to have only Active TDGX in play; it does not establish how that state is reached against a policy that uses the forced-Bench Items.

The fixed Hood Shield 60 has only one direct Bench-to-hand pickup: Acerola BUS112, which requires the Pokémon to have damage counters. Night Stretcher recovers from the discard pile, not the Bench; Guzma switches but does not remove a Pokémon. The list has no AZ, Scoop Up Net, or other unconditional Bench pickup.

If Poke Puff forces one or more Basics onto the candidate's Bench before the first candidate turn, those cards remain in play unless they are Knocked Out or become damaged and Acerola is used. The opponent can choose multiple Basics up to available Bench slots. Rank 7's source list also has Counter Catcher ×3 and Guzma ×1, with VS Seeker ×3 / Lusamine ×2 recovery; Counter Catcher becomes live after the candidate has taken a Prize. This creates a plausible way to keep the candidate from reaching the certificate's “only Active Trevenant & Dusknoir-GX in play” state, or to reopen gust targets after setup.

As a hard capacity bound, Poke Puff can force up to five Basics if the revealed hand and empty Bench slots permit; Target Whistle can add one only if space remains. The candidate has Acerola ×1 plus VS Seeker ×2, so at most three Acerola pickup uses are available if all are drawn/recovered—and each requires the target to be damaged and consumes the turn's Supporter. Marshadow UNB81 is a special escape because Resetting Hole can discard itself when a Stadium is in play; other forced Basics do not share that self-removal. This is a worst-case resource bound, not an expected count or deterministic loss.

This is a **reachability threat**, not a proof that the candidate loses. The candidate may use Acerola after an attack, recover it with VS Seeker, or take a different multi-Pokémon line. The exact test should include the forced-Bench count, opponent's available gust resources, and the candidate's finite pickup / Supporter budget. Do not treat the solo certificate as a matchup guarantee unless this state is shown reachable against an adversarial forced-Bench policy.

## Recommended policy scope

Add a guarded `captivating-poke-puff` path rather than treating the card as an unconditional play:

1. The candidate's hand is not revealed until after Poke Puff is played, so score the action from pre-prompt facts (opponent hand size, empty Bench slots, turn order, gust resources, and expected on-play-denial value); early denial of Radiant / Tapu Lele can matter even without an immediate gust. Do not pretend the specific target is known before playing.
2. In the resulting multi-select prompt, inspect only the revealed candidate hand and select useful candidate Basics; the prompt permits selecting zero.
3. Avoid targets that materially help the candidate's setup (notably a Shadow Rider V that can evolve next turn), unless the immediate gust / ability-denial value outweighs that benefit.
4. Test that forced placement does not trigger Wonder Tag or Climactic Gate, does not permit same-turn evolution, respects empty Bench capacity, and creates a candidate-side target for later Counter Catcher / Guzma. Include candidate recovery lines (e.g. Acerola after damage, then replay from hand) so the policy does not overvalue a temporary denial.

One Wobbuffet nuance matters for scoring: Bide Barricade suppresses Abilities of non-Psychic Pokémon in play, hand, and discard. Radiant Eternatus is Dragon, so if Wobbuffet is already Active its Climactic Gate is suppressed even before Poke Puff; forcing Radiant onto the Bench then removes it from hand and leaves a liability after the lock changes. Tapu Lele-GX is Psychic and is exempt, so Poke Puff directly denies Wonder Tag even with Wobbuffet Active. The other listed Psychic Abilities (Latias, Marshadow, Lillie's Clefairy, Shadow Rider VMAX) likewise remain available under Bide Barricade and should not be treated as suppressed.

The strongest timing case is rank 7 going first while Radiant Eternatus and/or Tapu Lele-GX are still in the candidate's opening hand. Poke Puff can force either onto the candidate's Bench before the candidate's first turn. Because the engine moves them directly rather than invoking `PlayPokemonEffect`, Radiant's Climactic Gate and Tapu Lele-GX's Wonder Tag do not trigger from the forced placement. They do not trigger merely by remaining on the Bench; the candidate would need to return the Pokémon to hand and play it normally to get a later trigger. This is a concrete setup-denial hypothesis for the rank-7 policy; it is not a measured frequency or matchup result. Target Whistle can similarly force a Basic from discard, but does not undo an Ability that already triggered before the Pokémon entered discard.

### Opening-hand window (not a win-rate estimate)

The source lists give a small exact opening-hand estimate for the first-turn denial opportunity, conditional on rank 7 taking the first turn:

- Candidate 60: 14 Basics, of which Radiant Eternatus and Tapu Lele-GX are the two key hand-to-Bench Ability targets. The probability that its opening seven contains at least one key and enough Basics to place one Active while retaining a key in hand (the other Basic may itself be the second key) is
  `1 - C(58,7)/C(60,7) - 2*C(46,6)/C(60,7) = 17.2962%`.
- Rank-7 60: 12 Basics and one Captivating Poké Puff. The probability the opening seven contains Poke Puff and at least one Basic to start (so the hand is playable without a mulligan) is
  `7/60 - C(47,6)/C(60,7) = 8.8864%`.
- Assuming independent opening hands, no mulligan redraws, and the candidate intentionally retaining a key Basic when it has another Basic to start, the joint first-hand window is **1.5370%** of games in which rank 7 is first.

For the specific Wonder Tag denial, the Tapu Lele-GX-only joint window is **0.8212%** conditional on rank 7 going first under the same assumptions. The 1.5370% union also includes Radiant Eternatus; if Wobbuffet is already Active, Radiant's Ability is already suppressed by Bide Barricade, so Poke Puff's marginal value there is forcing it out of hand / creating a target rather than uniquely denying the Ability.

This is only the frequency of an opening-hand opportunity under those assumptions. It is **not** the probability of a game loss, does not model coin-flip choice, mulligan redraws, later Poke Puff access, or the candidate's recovery, and must not be reported as matchup win-rate evidence. The probability of both key Basics being retained together is smaller; the important case is that either one can be forced.

## Candidate-side target priorities to test

The forced Pokémon remain candidate-controlled, so target selection should be based on whether the placement creates a liability rather than an opponent attacker. The following are card-text hypotheses for tests, not validated game strategy:

| Candidate Basic | Effect of forced placement | Initial policy treatment |
|---|---|---|
| Radiant Eternatus CRZ105 | Climactic Gate does not trigger from forced placement; it is Dragon, so an Active Wobbuffet also suppresses it; Power Beam needs Fire/Darkness/Colorless, unavailable in this candidate list | High-priority target for setup denial; a gust follow-up compounds the liability |
| Dialga-GX UPR100 | No Ability; its attacks require Metal, absent from the candidate's Psychic Energy package | High-priority liability |
| Tapu Lele-GX GRI60 | Wonder Tag does not trigger; Energy Drive remains payable, and Psychic Pokémon are exempt from Wobbuffet's Bide Barricade if replayed normally | High-value denial target before the candidate's first turn; otherwise only a conditional gust target because it remains a usable attacker |
| Mimikyu GRI58 / Girafarig LOT94 | Low-HP, one-Prize Basics; their attacks can be paid with Psychic Energy | Conditional gust targets; account for their utility to the candidate |
| Shadow Rider Calyrex V CRE74 | Cannot evolve on the turn it is forced into play, but can evolve next turn; Psychic VMAX Underworld Door is exempt from Wobbuffet's Bide Barricade | Avoid unless an immediate gust line outweighs enabling another VMAX |
| Trevenant & Dusknoir-GX SMP SM217 | 270-HP, three-Prize attacker with Night Watch / Pale Moon-GX | Avoid forcing it unless the follow-up can exploit it |
| Latias ex SSP76 | Skyliner is a continuous Ability; Latias is Psychic and is exempt from Wobbuffet's Bide Barricade, so the retreat-cost benefit remains active | Usually avoid |
| Marshadow UNB81 | Resetting Hole is an activated Bench Ability, not a hand-play trigger; Marshadow is Psychic and is exempt from Wobbuffet's Bide Barricade, so it can still be used on the candidate's next turn | Usually avoid |
| Lillie's Clefairy ex | Fairy Zone is a continuous Ability; Clefairy is Psychic and is exempt from Wobbuffet's Bide Barricade; its attack can scale with both Benches | Conditional; test whether its Ability matters against this field |

Both Items set the forced Pokémon's `pokemonPlayedTurn` to the current turn and bypass `PlayPokemonEffect`; the policy should therefore distinguish on-play abilities from persistent/activated abilities. A blanket “all candidate Basics are good targets” score is unsafe. The target scorer should select only Basics whose forced placement is actually adverse, and should account for the candidate's ability to benefit from a newly filled Bench.

This is a policy coverage improvement proposal, not a claim that every Poke Puff use is favorable. It should be evaluated with source-bound prompts and the exact rank-7 list before any native-game or matchup-strength claim.

**No files in the Twinleaf submodule were modified.** No code, policy, workflow, CI, candidate list, or opponent list was changed by this investigation.


## Correction history

An earlier same-day interpretation incorrectly treated “your opponent's Bench” as transferring ownership of the candidate's Basic Pokémon to rank 7 and proposed a stolen Tapu Lele-GX attack. That was retracted. Both Items place the candidate's own Basics on the candidate's own Bench; there is no stolen attacker or opponent-controlled Tapu Lele. See the [retraction tombstone](agent4-rank7-stolen-tapulele-energy-drive-counterline-20261128.md) and [corrected ownership analysis](agent4-rank7-target-whistle-poke-puff-ownership-correction-20261128.md). Do not use the retracted counterline.
