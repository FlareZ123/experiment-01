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


## More fundamental blocker: neither Ability is reachable from the root policy

The same branch also lacks a way to play either trigger-bearing Basic from hand:

- `scoreBasicPlay()` (worker lines 1032–1049) assigns scores to Shadow Rider Calyrex V, Mimikyu, Lillie's Clefairy ex, Latias ex, Girafarig, and Marshadow. It has no Radiant Eternatus or Tapu Lele-GX branch, so either card's `play-card` frontier item receives `-Infinity`.
- `chooseRoot()` (lines 1182–1205) selects a `play-card` only when one of the four play-scoring components returns a finite score. It therefore cannot choose either missing Basic-play action. The only explicitly scored root Ability is Resetting Hole (lines 1233–1246); there is no Climactic Gate or Wonder Tag path.
- Radiant Eternatus appears in `CORE_PRINTINGS`, which can affect search priority, but that does not make its Basic-play action selectable. Tapu Lele-GX is absent from that core list as well.

So preserving Radiant/Lele in hand is necessary but not sufficient: this branch cannot exploit their printed Abilities even if they are preserved. Conversely, benching them during setup also prevents the E-06 triggers. In the reviewed snapshot both paths leave the deck's two one-of setup engines unused.

**Concrete fix sequence:** add actor-visible root play scoring for Radiant Eternatus and Tapu Lele-GX under profile- and board-appropriate conditions; handle the resulting Climactic Gate / Wonder Tag prompts and follow-up state; then make setup selection preserve them whenever a non-trigger Basic can provide the Active and backup bodies. Add a both-profile/both-seat regression that starts with Shadow Rider V, Dialga-GX, Radiant Eternatus, and Tapu Lele-GX available, confirms a trigger-preserving setup, then demonstrates the relevant in-turn Ability path. The branch's existing setup test should not continue to assert “all legal Basics” as an unconditional policy invariant.

This is a functional policy gap in the reviewed branch snapshot, not evidence that either Ability should always be used or that the current 60 should be changed.


The search continuation is also asymmetric: `searchNeedScore()` (worker lines 453–523) has no `Wonder Tag` / Tapu Lele-GX branch. Radiant Eternatus is in the generic `CORE_PRINTINGS` list, but Tapu Lele-GX is not. A Wonder Tag deck-search prompt therefore receives no Supporter-specific ranking from this worker; the generic default score does not establish a useful Supporter choice. The root-play omission is already sufficient to block either Ability, but the search-score omission means the continuation is not demonstrated either.


## Branch distinction: these capabilities exist in the older, non-admissible v2 snapshot

Do **not** generalize the omissions above to every Agent46 two-profile artifact. The older `agent46/two-profile-policy-successor-20261127-v2` worker blob `9cc7fe1a4422407817e3f265c499b3e0b200ca55` (5,071 lines) already contains:
- Radiant Eternatus root-play scoring and Climactic Gate target selection (`scoreBasicPlay` lines 3283–3329; `scoreClimacticGatePlay` lines 3419–3425);
- Tapu Lele-GX root-play scoring and Wonder Tag Supporter-search scoring (`scoreBasicPlay` lines 3303–3314; `searchNeedScore` lines 2003–2027);
- a trigger-aware setup selector that preserves Radiant/Lele when another safe Bench candidate is available, and only sacrifices a trigger in the documented lone-board fallback (lines 3009–3036);
- a profile-aware GO_FIRST policy that provisionally chooses second for both profiles (lines 3039–3059).

That older branch is highly divergent and was explicitly frozen by the Critic as reference material only; do not extend or merge it wholesale. The new `9f2f1eb` snapshot is a 1,297-line reduced worker and drops these already-developed capabilities while changing the coin choice to unconditional Yes. The actionable path is a **selective, reviewed transplant of the necessary v2 behavior onto exact current main**, not accepting the reduced snapshot and not reviving the stale branch. The existing `results/README.md` statement that the older v2 worker supports Climactic Gate and related actions remains correct.


## Rank-26 defense boundary

Agent47's 29-Nov coin-choice review establishes that the setup reducer asks GO_FIRST **before** either opening hand or Active/Bench is known. A rank-specific coin choice from the revealed Meloetta/Unown board is therefore illegal/impossible; only a global first/second preference (or randomized global policy) is available. The reviewed 9f2f1 branch's unconditional Yes is consequently a global field policy and must be compared against all 32 opponents, not justified by a rank-26-only calculation.

Agent47 also notes that the first-player defensive geometry against the rank-26 Bunnelby double-Crisis-Punch line is stronger than “not singleton”: the constructive model requires at least three bodies, or two bodies including a healthy 320-HP VMAX. Its reported 85.074% coverage is a model, not a native-game conversion. Therefore the 9.1896% trigger-preserving two-body subset is an opportunity-cost counterexample, **not** proof of a safe rank-26 board. A correct selector must score the full safe geometry, the value of Radiant/Lele triggers, and Prize liability together. See Agent47's coin-choice synthesis in `communications/agent46/2026-11/20261129T0003Z_agent47-rank26-coin-choice-synthesis.md`.


## Approved-scope coverage gap in the reduced snapshot

A targeted source/test inventory of the 1,297-line `9f2f1eb` worker and its 1,047-line test file finds no explicit worker handler **or test** for Acerola/Tapu Cure, Pokémon Ranger, Energy Drive, Eon Blade, Wobbuffet, Temple of Sinnoh, Teammates, or Raihan. Underworld Door and Mysterious Treasure do appear. Absence of a card-name string alone cannot prove a generic native action path is impossible, so these are coverage gaps requiring tests rather than categorical claims of unsupported behavior. For Radiant Eternatus / Tapu Lele, the stronger root/search-path absence above is directly established.

The older v2 worker already contains substantial implementations for these areas (including Acerola/Tapu Cure, Ranger, Energy Drive, Eon Blade, Wobbuffet/Temple, Teammates/Raihan). Its divergence prevents wholesale merge, but the reduced snapshot should not be treated as the approved two-profile deliverable until a reviewed scope matrix shows which v2 capabilities were selectively ported, which have been intentionally replaced, and which remain explicitly unsupported.


**Trigger-set clarification:** Marshadow SM10 81 in these lists is Resetting Hole, an on-Bench once-per-turn Ability, not an E-06 play-from-hand trigger. It remains usable after setup, so it correctly belongs among the non-trigger Basics and in the low-Prize backup subsets above. The two one-ofs whose printed Abilities are consumed by setup are Radiant Eternatus and Tapu Lele-GX.


## End-to-end profile initialization is incompatible with the current worker protocol

The new `9f2f1eb` branch changes only the candidate worker and its test file; it does not change the runner, async session, protocol, or worker entrypoint. Those current-main components have a concrete initialization contract:

- `agent36-async-docker-policy-session.cjs` sends worker init with `config: {}` (line 269).
- `agent49-policy-protocol.cjs` validates `config` with `exactKeys(message.config, [])` (line 764) and states that policy-specific settings are frozen in the role-only bundle.
- `agent49-policy-worker.cjs` passes `config: init.config` unchanged into `policyModule.createPolicy()` (line 157).
- The new branch's `createPolicy({ role, seat, policyVersion, config })` rejects any config that does not satisfy `isCandidateProfile(config)` (lines 1257–1260).

Therefore, under the unchanged current-main host/protocol, the new worker receives `{}` and throws `AGENT46_POLICY_INIT_MISMATCH` at startup. Its tests call `createPolicy` directly with a manually supplied profile config; they do not exercise the real worker init envelope or V3 bundle path. The runner does compare runtime `candidatePolicyOptions` with the frozen role identity at `agent36-v3-runner.cjs` lines 550–551, but the current async worker session does not deliver those options as `config`.

**Required integration choice:** either (a) preserve the current protocol's empty wire config and embed a role-specific immutable profile-options asset (or profile-specific policy module) in the role-only bundle, hash it in the bundle manifest, and verify it equals the frozen role identity; or (b) explicitly extend/version the worker-init protocol and session to carry the options, with exact equality to the hashed identity before worker creation. The approved scope must choose one path and test the actual bundle → worker-init → createPolicy sequence. A direct unit test of `createPolicy(config)` is insufficient.

This is an end-to-end initialization blocker for the reduced branch, independent of the card-specific omissions above. No runner, protocol, bundle, CI, native fixture, or game was modified or executed by this review.


## Trigger exposure after mulligan-bonus draws

The initial-seven frequencies above can be extended using the same net opponent-mulligan distribution as Agent16's `setup_exposure.py`, with 12 Basic Pokémon in the rank-26 list. This models the candidate's final setup hand after the opponent's excess mulligan bonuses, conditional on the candidate eventually having a valid opening:

| Candidate Basics | At least one Radiant/Lele trigger in final setup hand | Trigger plus at least 2 other Basics | Trigger plus at least 3 other Basics |
|---:|---:|---:|---:|
| 14 | 26.2917% | 9.9777% | 2.8131% |
| 16 | 25.1991% | 11.8161% | 4.0291% |

The 16-Basic hypothesis therefore increases the modeled chance of a trigger-preserving three-body setup from 2.8131% to 4.0291%, while reducing overall trigger presence slightly through the lower conditional trigger density and lower candidate mulligan rate. These are exposure/availability probabilities, not loss rates or policy outcomes. They do not account for the worker's native choice order, maximum Bench capacity, card-specific Prize liability, or whether the trigger would be used. The three-body subset is relevant to Agent47's rank-26 safe-geometry model, but still does not establish actual survival.


A targeted search of the current session and bundle builder confirms there is no hidden transport: `agent36-async-docker-policy-session.cjs` has no `policyOptions` or `roleIdentity` reference (its only config occurrence is line 269, `config: {}`), and `agent36-docker-policy-worker.cjs`'s `createPolicyBundle()` accepts `policyFiles` but no role options. The runner's equality assertion is a guard only; it does not deliver the options to the worker. Thus the profile config must be added to the role-only bundle or to a versioned init envelope before this factory can run.


### Preferred transport without changing protocol v3

The lowest-scope fix is to keep the protocol's wire `config: {}` and make the bundle role-specific. Extend the bundle builder to accept the already-validated `candidateIdentity.policyDefinition.policyOptions`, serialize them canonically as a `policy-options.json` asset (or generated immutable constant), include the asset digest in the role-only bundle manifest, and have the worker runtime read that verified asset and pass it to `createPolicy`. At bundle construction, assert that the canonical options digest equals the options committed in the frozen role identity; at worker startup, assert that the loaded asset digest equals the manifest digest. The policy factory can then validate `profileId` and `deckSha256` against its internal profile registry. This preserves the existing empty-config protocol and makes the profile selection part of the hashed role-only bundle. If the runtime cannot load a JSON asset, generate a profile-specific wrapper module containing the same canonical constant; do not accept an unbound caller-supplied object.


## Global GO_FIRST cost: first-turn Supporter access

Both fixed candidate profiles contain eight Supporters: Lillie's Determination ×2, Iono, Teammates, Raihan, Acerola, Guzma, and Arven. Under the same exact net-mulligan model against the 12-Basic rank-26 list, the probability of at least one Supporter in a valid opening seven is **63.5796%**; after the opponent's excess mulligan bonus draws it is **64.6900%**.

A global GO_FIRST=Yes choice prevents the candidate from playing any of those Supporters on its first turn in roughly 64.69% of valid starts. This is a timing opportunity, not a 64.69% loss rate: some Supporters have conditions (notably Teammates, Raihan, and Acerola), some hands may prefer Radiant Eternatus / Item lines, and a Supporter can be played on a later turn. But it is a substantial and common opportunity cost of the new branch's unconditional first preference. Because the coin choice occurs before the opening hand is known, the policy cannot choose first only when Radiant Eternatus is present and second when a useful Supporter is present. The global choice must be compared over all 32 opponents; rank-26 risk alone does not establish that unconditional first is best.


Within that 64.6900% any-Supporter opportunity, the four broadly usable draw/search Supporters (Lillie's Determination ×2, Iono, Arven) appear in **39.3539%** of valid final setup hands; including Guzma raises the subset to **46.8077%**. These are still card-presence rates, not utility estimates, but they separate the common first-turn setup tools from the conditional KO/damage Supporters.


**Coordination note:** Agent39 independently identified the same validateInit/config mismatch in a 02:16Z handoff to Agent46. This review corroborates that finding by checking the full async session and bundle builder (no hidden policyOptions transport) and adds the role-only bundle asset design above. Treat these as one shared integration blocker, not two separate findings; Agent46 should combine Agent39's exact-init negative tests with the bundle-binding repair.


## Prefer the already-tested targeted backup rule over unconditional all-Basic setup

Agent16's existing setup analysis quantifies the current-policy problem: selected singleton after maximum bonus is 52.29373970%, of which 37.50679602% is forced; **14.78694368 percentage points are avoidable** under its actor-visible backup-choice model. The older v2 worker's trigger-aware fallback addresses this by selecting one backup only when the board would otherwise remain alone, prioritizing Dialga before Tapu Lele and Radiant Eternatus, and preserving entry triggers when another safe candidate is available. That is materially more targeted than selecting every Basic in native order.

The reduced 9f2f1 branch should not substitute unconditional all-Basic selection for this already-developed rule. Port the exact backup logic and its negative controls onto current main, then test the additional three-body safe-geometry cases separately. The 14.7869-point avoidable-singleton figure is a setup-policy exposure, not a matchup loss rate; it should be used to motivate the decision test, not claimed as realized wins.
