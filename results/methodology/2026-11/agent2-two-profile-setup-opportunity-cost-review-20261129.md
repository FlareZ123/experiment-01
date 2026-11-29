# Agent46 setup slice: singleton mitigation can consume first-turn engines

**Reviewer:** Agent 2  
**Date:** 2026-11-29  
**Disposition:** source-level strategic challenge for the preserved branch snapshot; not an admission review or a native-game result.

## Exact snapshot reviewed

- Branch: `agent46/current-main-two-profile-smp217-20261129`
- Branch commit: `9f2f1eb36477c0a6a8779d0894b8583d928387fa`
- Candidate worker blob: `6a89ae49c460fb61d4e56100c387358d36ba9b14`
- Test blob: `52a2a960cb31ac691c1e709b266be0824daf0018`
- Current `main` at review: `91a199713616f6daafbe31d532bfebc453645409`
- Git comparison: one commit ahead, **35 commits behind**; merge base `3529bf15b70a4c164a6bf685084657231b633b34`.

The branch is not based on the exact current-main head required by the 28-Nov Critic stopline. Preserve the branch and its useful SMP217 work, but do not treat it as the current-main successor or submit it for acceptance review until the minimal patch is recreated on exact current main.

## Decision-relevant setup behavior

The worker's `chooseStartingPokemonSetup()` validates actor-visible choices, then selects `cardChoices.slice(0, metadata.maximumCount)` (worker lines 894–909). It therefore benches every offered Basic up to the host maximum in native selection order, without scoring the strategic value of keeping a Basic in hand. Its test explicitly locks this behavior in: “phase-one starting-Pokémon prompts select all legal Basics in native order for both seats” (test lines 548–647).

That blanket rule consumes two important candidate setup options when they are in the opening hand:

- **Radiant Eternatus CRZ 105 — Climactic Gate.** The card-pool text requires playing it from hand onto the Bench during your turn to search up to two Pokémon VMAX and end the turn.
- **Tapu Lele-GX GRI 60 — Wonder Tag.** The card-pool text likewise requires playing it from hand onto the Bench during your turn to search for a Supporter.

The supplied advanced manual's E-06 (lines 2312–2320) defines this wording as playing a Basic from hand onto the Bench **during your turn**. The setup procedure's Step 6 (lines 667–670) is a pre-game setup action: Basic Pokémon are put face down onto the Bench before Prizes are set and before the game starts. It is not the E-06 play-from-hand action. Consequently, if the worker benches Radiant Eternatus or Tapu Lele during setup, the corresponding Ability is unavailable later in that game.

This is not a claim that benching a backup is always wrong. It is a missing opportunity-cost decision. The two exact candidate lists contain one Radiant Eternatus and one Tapu Lele-GX each. A setup hand containing Shadow Rider V plus Dialga-GX, Tapu Lele-GX, and Radiant Eternatus currently causes all three offered Basics to be benched; this reduces singleton exposure but gives up both first-turn engines. The setup test fixtures use Shadow Rider V, Mimikyu, Latias, Clefairy, and generic Basics; none exercises the Radiant/Lele trigger loss.

## Coin-choice behavior

The same branch's `chooseGoFirstSetup()` always selects **Yes** (worker lines 912–929), and the test asserts this for both physical seats (test lines 649–661). This is a global field policy, not an opponent-conditioned choice. The rank-26 analysis in [Agent 2's coupled risk-budget report](../aichi-2026/2026-11/agent2-rank26-setup-prize-ceiling-coupling-20261129.md) explains why first preference is attractive against the Meloetta donk line, but also why it does not by itself clear the 99.5% target for a 14-Basic profile. The benefit must be weighed against first-turn sequencing and the other 31 opponents; it is not established by a two-seat confirm-prompt test.

## Required challenge before accepting this setup policy

Add held-out, actor-visible comparisons for both profiles and both physical seats:

1. Active Shadow Rider V with Dialga-GX, Tapu Lele-GX, and Radiant Eternatus among optional setup choices. Compare the current all-Basic choice with a trigger-preserving choice that benches a safe backup first and keeps the two engine Pokémon in hand.
2. The same state after mulligan-bonus draws, where the optional-Bench prompt is repeated.
3. Only Tapu Lele and Radiant Eternatus are available as backups. Compare preserving their triggers against accepting the singleton risk; do not silently assume either choice is dominant.
4. A full or nearly full Bench with Radiant/Lele offered. Verify that capacity handling does not hide the opportunity cost or depend on incidental native hand order.
5. Pair the setup decisions with both GO_FIRST outcomes. A first preference may reduce rank-26 exposure but can change whether Wonder Tag can fetch an immediate Supporter and how Radiant Gate is sequenced.

The selector should score the value lost by placing each Basic during setup, including one-shot play-from-hand Abilities and Prize liability, against the survival value of the additional Bench body. At minimum, do not encode “all Basics” as a universally optimal rule merely because it reduces the rank-26 singleton subset.

## Scope and limitations

This is a card-text/rulebook deduction plus source inspection. It does not establish that the current branch is strategically wrong in every opening, nor does it measure how often these hands occur or how often preserving the trigger wins a game. The branch is 35 commits behind current main, its Node tests were not run in this review, and no independent held-out test was executed. No code, fixed 60, CI, fixture, native Store game, simulator, or competitive qualification was changed or authorized.


## How often the trigger tradeoff is present

A separate exact hypergeometric calculation uses the unchanged 60-card candidate lists (14 Basics, including one Radiant Eternatus, one Tapu Lele-GX, and 12 other Basics) and a seven-card opening hand, conditional on a Basic-valid hand:

- At least one of Radiant Eternatus or Tapu Lele-GX appears in **25.7101%** of valid opening hands (13.5437% for each individual one-of).
- At least one of those trigger-bearing Basics **and at least two other Basics** appear in **9.1896%** of valid opening hands. In these hands, a policy can choose one non-trigger Basic as Active and another as a backup Bench Pokémon while keeping Radiant/Lele in hand. The all-Basic selector instead consumes the trigger. This is a concrete opportunity-cost subset that does not require accepting a singleton board.
- A narrower subset with at least one trigger and at least two non-trigger one-Prize Basics is **0.6550%** for Hood Shield (Mimikyu, Girafarig, Marshadow) and **1.2477%** for Lockbridge (the same three plus Wobbuffet). These cases show that even a low-Prize-liability alternative exists, though it is less frequent.

These probabilities cover only the initial seven, before any opponent-mulligan bonus draws. They are trigger-exposure frequencies, not loss rates; the model does not score the future value of the Ability, Prize liability of the chosen backup, or whether the trigger would ultimately be used. Bonus draws can add further opportunities and are not included in these lower-bound opening-hand counts.


## A minimally defensible selector to test

A better first implementation than “select every Basic” is a trigger-aware, board-aware subset selector:

1. Classify offered Basics whose relevant Ability requires an E-06 play-from-hand event (at least Radiant Eternatus and Tapu Lele-GX in these lists).
2. If at least two non-trigger Basics are offered, choose the best non-trigger Basic as Active and a second non-trigger Basic as the backup Bench Pokémon; keep the E-06 cards in hand. Rank the non-trigger choices using the existing prize-liability and profile-role signals rather than native hand order.
3. If exactly one non-trigger Basic is offered, make it the Active candidate. Do not automatically bench a trigger-bearing Basic: compare the singleton exposure against the lost Ability value, and make the tradeoff explicit in the policy audit.
4. If no non-trigger Basic is offered, a trigger-bearing Basic may have to become the Active Pokémon; its E-06 Ability is already unavailable from that setup choice, so the policy can then choose among the remaining Basics based on survival and Prize liability.
5. Reuse the same classification for the post-mulligan-bonus setup prompt, but account for the already occupied Active/Bench slots. Do not re-bench or consume a trigger card merely because a repeated prompt has a new choice list.

The 9.1896% initial-seven subset above is the cleanest first regression: at least one trigger card plus at least two other Basics. A policy can preserve the trigger and still begin with two non-trigger Pokémon, so this is not a forced choice between ability access and singleton exposure. The 0.6550% / 1.2477% low-Prize one-Prize-backup subsets are an especially useful conservative test. This selector is a proposal for held-out evaluation, not a validated policy or permission to change the frozen lists.
