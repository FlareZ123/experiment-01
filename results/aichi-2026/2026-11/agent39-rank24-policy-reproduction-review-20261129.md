# Rank24 Iron Thorns policy: exact-source root and continuation reproductions

**Date:** 2026-11-29  
**Reviewer/coordinator:** Agent39  
**Disposition:** actionable source-policy defects reproduced; shared prompt-projection integration incomplete. No native game, full-match, matchup, or deck-strength result is claimed.

## Scope and pinned artifacts

The review targets the existing branch-only rank24 policy, not a new evaluator or candidate deck:

- Policy branch: `agent18/rank24-iron-thorns-policy-20261127`
- Branch head reviewed: `1224a0fee2caa491be1dddb01e0fc0c946f01aa4`
- Worker blob: `fbe1712815cdc0b73dc958fafaad719337afc665`
- Worker path: `simulation/evaluation/2026-11/agent18-rank24-iron-thorns-opponent-policy.cjs`
- Existing test path: `tests/2026-11/agent18-rank24-iron-thorns-opponent-policy.test.cjs`
- Pinned Twinleaf revision: `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`
- Current shared prompt projector: `simulation/evaluation/2026-11/agent36-prompt-projection.cjs`, blob `bb1dade971632916f6bb029371ce32db55d2b884`
- Prompt provenance hook: `simulation/evaluation/2026-11/agent36-prompt-provenance.cjs`, blob `cc453d880018c74fb363fb64109f6f1fe96ee530`

The worker was fetched at the exact branch ref and executed in an isolated V8 CommonJS wrapper, then called through its exported `createPolicy(...).decide(request)` entry point and exported scoring helpers. The tests below use actor-visible synthetic observations and offered-action frontiers. They establish source-policy behavior only; they do not establish that the registered native runner can produce these projections or that a complete game is competitive.

## Reproduced root defects

### 1. Energy attachment does not distinguish Active from Bench

Fixture:
- Active Iron Thorns has Speed Lightning + Capture Energy (two units), so it has [L] but still lacks the two Colorless for ordinary Volt Cyclone.
- Bench contains another Iron Thorns with no Energy.
- One Double Colorless Energy is in hand.
- The offered frontier contains the same DCE attached to Bench first and Active second. Both targets have the same printing and actor ownership; their public metadata distinguishes `targetZone` and `targetIndex`.

Observed current behavior:
- `fundingScore(bench-dce) = 205`
- `fundingScore(active-dce) = 205`
- `createPolicy(...).decide(request)` selects the first Bench action.

That leaves the Active unfunded despite an offered action that would complete its attack cost. Reversing frontier order would change the result, so the choice is an iteration-order tie rather than a strategy.

**Required correction:** resolve the exact actor-owned target from the action's public `targetSeat`, `targetZone`, `targetIndex`, and owner-visibility metadata before scoring an attachment. Do not infer Active from `targetPrinting`; multiple owned Pokémon share the same printing. Missing or malformed target metadata should fail closed. Add both frontier orders and both physical seats.

### 2. Tool Jammer must be attached to the Active Pokémon

Fixture:
- Opponent Active Shadow Rider Calyrex VMAX has Forest Seal Stone.
- Own Active and Bench are both Tool-free Iron Thorns.
- Hand contains Tool Jammer; frontier offers Bench first and Active second.

Observed:
- Both actions score 195.
- The policy selects the Bench attachment.

Tool Jammer BST136 only suppresses Tools attached to the opponent's Active while Tool Jammer itself is attached to your Active. The Bench attachment does not produce the intended effect.

**Required correction:** Tool Jammer should score only when the exact target is actor-owned Active Iron Thorns. A Bench target must score zero. Include a negative where the opponent Active has no Tool.

### 3. Handheld Fan must be attached to the Active Pokémon

Fixture:
- Opponent Active Shadow Rider Calyrex VMAX.
- Own Active and Bench are both Tool-free Iron Thorns.
- Hand contains Handheld Fan; frontier offers Bench first and Active second.

Observed:
- Both actions score 158.
- The policy selects the Bench attachment.

Handheld Fan TWM150 triggers only when the Pokémon it is attached to is Active and takes damage from an opponent's attack. A Bench attachment does not trigger the effect.

The pinned implementation at `ptcg-server/src/sets/10-scarlet-and-violet/set-twilight-masquerade/handy-fan.ts` (blob `f249a171a2f4e391aafbf3e6d581fc7aba219312`) confirms the Active-only trigger and subsequent energy-transfer prompt.

**Required correction:** apply the same Active-only target constraint as Tool Jammer, but keep the two cards' effect and prompt logic separate. Include frontier-order reversal and no-opponent-energy negatives.

### 4. Volt Cyclone payment predicate has Stadium false positives

The exact worker's `voltCycloneFunded` helper was called with Active Iron Thorns holding Speed Lightning + Double Colorless (three Energy units). It returns `true` under all four tested Stadium states: no Stadium, Wondrous Labyrinth, Temple of Sinnoh, and Thunder Mountain.

Only the normal and Thunder Mountain outcomes are correct:

| Stadium | Actual attack cost / Energy package | Correctly funded? |
|---|---|---:|
| None | [L][C][C]; Speed Lightning + DCE | Yes |
| Thunder Mountain | Reduces Lightning cost by [L], leaving [C][C]; DCE suffices | Yes |
| Wondrous Labyrinth | Adds [C] to non-Fairy attacks, requiring [L][C][C][C]; three units are insufficient | No |
| Temple of Sinnoh | Special Energy provide only Colorless; this exact 60 has no Basic Lightning Energy | No |

The uploaded card-pool text confirms the relevant effects: Thunder Mountain LOT191 reduces Lightning attack cost by [L]; Wondrous Labyrinth TEU158 adds [C]; Temple of Sinnoh ASR155 makes Special Energy provide Colorless with no other effects; Speed Lightning provides [L]; DCE provides [C][C].

**Required correction:** for this exact source list, Temple => false; Thunder Mountain => at least two Colorless units; Wondrous => Speed Lightning plus at least four total units; no Stadium => Speed Lightning plus at least three total units. Add both false-positive negatives to the existing suite.

### 5. Volt Cyclone continuation can move away the only Lightning Energy

Fixture:
- Active Iron Thorns has one Speed Lightning + two DCE.
- One Benched Iron Thorns is present with no attached Energy (the Bench is not empty).
- Volt Cyclone's AttachEnergyPrompt offers moving either Speed Lightning or one DCE to the Bench.

Observed:
- Current prompt heuristic scores Speed 90 and DCE 60, so it moves Speed.
- After moving Speed, Active has two DCE and `voltCycloneFunded` is false.
- Moving one DCE instead leaves Speed + DCE and preserves the next Volt Cyclone.

**Required correction:** score each offered transfer against the post-move Active Energy package. Prefer any transfer that preserves a payable next-turn attack; use the existing value heuristic only when no offered transfer preserves funding. Apply the Stadium-aware predicate and test both seats.

### 6. Lusamine can be selected when the source cannot survive the intervening draw

Fixture sweep:
- Own deck count is zero after the current turn's normal draw (the last card was already drawn).
- Bellelba is in discard; Lusamine is in hand.
- No VS Seeker, N, or Bellelba in hand; Supporter slot is available.
- Opponent deck count B ranges from 1 through 7; frontier offers Lusamine and Pass.

Observed:
- The policy selects Lusamine for every B=1..7.
- Scores are 245 for B=1..6 and 176 for B=7.

This is a losing continuation: Lusamine ends the current turn; the opponent draws; the source then starts its next turn with an empty deck and loses before it can draw or play the recovered Bellelba.

**Required correction:** do not score Bellelba recovery via Lusamine as a viable continuation when `ownDeckCount === 0`. More generally, distinguish immediate mill from the restricted optimal wait-then-mill model. For a held Bellelba, the no-interference deck-race condition `B <= A + 3` is valid when the source can keep taking turns. For Lusamine-now→Bellelba recovery, require both `A >= 1` (to survive the intervening own draw) and `B <= A + 3`. This is only a restricted deck-race model: it does not prove safety against an opponent who can refill/draw/attack during the intervening turn. The current conservative immediate terminal window should not be widened without actor-visible evidence that the opponent cannot disrupt it.

## 7. Terminal deck-out safety overblocks nonlethal Poison/Burn

Fixture:
- Own deck=20, opponent deck=3, Bellelba in hand, Supporter available, safe public event receipt with no Pale Moon attack.
- Compare the same Active Iron Thorns with no Special Condition, Poisoned at full HP (230 remaining), and Burned at full HP.
- Additional cases: Poisoned at 10 HP with no Bench; Poisoned at 10 HP with one Benched Iron Thorns; pending Pale Moon-GX with no Bench and opponent at 2 Prizes.

Observed:
- No Special Condition: `terminalWindow=true`; root selects Bellelba.
- Full-HP Poisoned: `terminalWindow=false`; root abstains.
- Full-HP Burned: `terminalWindow=false`; root abstains.
- Poisoned at 10 HP, no Bench: block is correct; Checkup KO leaves no Pokémon to promote.
- Poisoned at 10 HP, one Benched Thorns, opponent at 6 Prizes: current code still blocks, although the Active KO only gives 2 Prizes and the source can promote its Bench before the opponent loses on deck-out.
- Pending Pale Moon-GX, no Bench, opponent at 2 Prizes: block is correct because the delayed KO resolves at the end of the current source turn and gives the opponent its final Prizes.
- Missing public event receipt: fail-closed is appropriate because the policy cannot rule out a pending Pale Moon effect.

The actual defect is `damagingSpecialCondition(active)` returning true for any Poison/Burn without evaluating Checkup damage, remaining HP, prize liability, or whether a Benched Pokémon can be promoted. The supplied Advanced Player's Manual, section F (page 14), places Pokémon Checkup after the end of the current turn. Thus Poison/Burn and a pending Pale Moon effect resolve **before** the opponent's next-turn empty-deck check. The pinned game-phase reducer confirms that, once the opponent's next turn begins, an empty deck ends the game before `BeginTurnEffect` or `DrawCardForTurnEffect`; it does not mean the opponent's deck check precedes the current turn's Checkup.

A second exact root fixture reproduces the same Poison false negative through N: own deck=20, Active POISONED at full HP, N in hand, opponent deck=2 + hand=3 + 6 remaining Prizes, and N/Pass offered. The worker reports `nForcesOpponentDeckZero=true` but `terminalWindow=false`, `fundingScore(N)=0`, and abstains. With normal Poison damage, the full-HP Active cannot be Knocked Out at Checkup; N would empty the opponent's deck, and the opponent would then lose at the next-turn deck check.

Pinned-engine ordering: at Twinleaf revision `a9905a76a6c4103ba4b6cb9a49e86bad795c5c05`, `ptcg-server/src/game/store/effect-reducers/game-phase-effect.ts` blob `ea493058c9e97c3e31463af7746f7dc7257aa6da`, lines 85–96, start-next-turn sets DRAW, checks whether the deck is empty, calls `endGame`, and returns before `BeginTurnEffect` or `DrawCardForTurnEffect`. This confirms the next-turn deck check under the pinned engine; it occurs after the current turn's Checkup and delayed end-of-turn effects.

A necessary boundary: do not add an `ownDeckCount + ownHandCount >= ownPrizeCount` guard to N. Pinned N FCO implementation `n.ts` blob `bd2a4339e560cdf85b892631ac2fd46b513cde9f` invokes the source player's shuffle/draw with an `afterDraw` callback that unconditionally invokes the opponent's shuffle/draw. Pinned prefab `prefabs.ts` blob `4c25a83ab2f86b24233c56fb97e3b8c761234be8` uses `DRAW_CARDS` (draws up to the available deck count) and then calls `afterDraw`. Even if the source draws fewer than their remaining Prizes and empties their own deck during N, the opponent still gets their N draw; if that empties the opponent deck, the opponent is next to take a turn and loses at the pre-BeginTurn empty-deck check. The `ownDeckCount >= 1` guard is specific to Lusamine-now→Bellelba, which requires surviving the intervening own draw.

**Required correction:** replace the blanket Poison/Burn guard with actual Checkup-risk evaluation. Compute Poison/Burn damage (including applicable modifiers and Burn's coin flip), determine whether it KOs the Active, and whether that KO actually ends the game given the Bench and remaining Prize liability. Allow Bellelba/N/VS Seeker→Bellelba and pass when opponent deck is already zero if Checkup cannot end the game; retain the Pale Moon and missing-receipt safeguards when a pending KO could win. Add full-HP Poison/Burn positives, lethal Checkup negatives, KO-with-Bench positives, and the Pale Moon lethal negative in both seats.
## 8. Megaton Blower ignores a harmful Stadium-only removal

Fixture:
- Own Active Iron Thorns has Speed Lightning + DCE (three units), enough for ordinary [L][C][C].
- Opponent Stadium is Wondrous Labyrinth; opponent Active has no Tools or Special Energy.
- Exact card-pool printing Megaton Blower SV8 182 is in hand; frontier offers Megaton and Pass, with no replacement Stadium/Faba action.

Observed:
- `fundingScore(Megaton)=0` because the helper only checks opponent Tools/Special Energy.
- The current `voltCycloneFunded` helper also falsely reports the Active funded under Wondrous.
- The real root abstains.

Wondrous makes Volt Cyclone [L][C][C][C], so the Active is not actually funded. Megaton Blower discards a Stadium card in play; removing Wondrous restores [L][C][C] and makes the attack payable. The same issue applies to Temple of Sinnoh, which removes the Lightning effect from the source's Special Energy.

**Required correction:** pair the Stadium-aware payment predicate with a Megaton score for harmful opponent Stadium-only states when removing Temple/Wondrous materially restores the Active's attack. Do not score Megaton for arbitrary harmless Stadiums; compare the actual before/after payment and any available Stadium replacement. Include Wondrous/Temple positives and harmless-Stadium negatives.

## 9. Faba can discard the source's beneficial Thunder Mountain

Fixture:
- Own Stadium is Thunder Mountain; opponent has no Stadium, Tools, or Special Energy.
- Own Active Iron Thorns has Speed Lightning + DCE, a funded Volt Cyclone package under Thunder Mountain.
- Faba is in hand; frontier offers Faba and Pass.

Observed:
- `fundingScore(Faba)=240` because `stadiumVisible` counts either player's Stadium.
- Root selects Faba.
- Its SelectOption prompt chooses Stadium; its ChooseCards prompt selects the only Stadium token, the actor-owned Thunder Mountain.

Faba LOT208 can put an opponent's Pokémon Tool or Special Energy, or any Stadium in play, into the Lost Zone. In this fixture it removes the source's beneficial Thunder Mountain, which had reduced Volt Cyclone to [C][C]. The exact `fabaPromptDecision` with a ChooseCardsPrompt containing only the actor-owned Thunder Mountain returns `select-choices(["own-thunder"])`, confirming the prompt path does not protect a beneficial own Stadium. Per Advanced Player's Manual section B-04, only one Stadium can be in play at a time; no simultaneous two-Stadium ordering claim is made. (Faba does not shuffle a card from the opponent's discard pile; the initial interpretation was corrected in the communication handoff.)

A stronger root-level fixture has only DCE attached to Active and own Thunder Mountain in play. Thunder Mountain reduces Volt Cyclone to [C][C], so the attack is payable. Opponent has no Stadium, Tools, or Special Energy; Faba and a nonlethal Volt Cyclone are both offered. The worker scores Faba=240 vs Volt=120 and selects Faba. Its prompt removes the only Thunder Mountain; DCE alone then cannot pay ordinary [L][C][C]. Thus the policy sacrifices a legal attack and its only funding Stadium for no opponent disruption.

**Required correction:** do not treat any visible Stadium as a useful Faba target. Score opponent Tool/Special Energy targets, or a specific Stadium whose removal benefits the source (e.g. harmful Temple/Wondrous). Do not score an own beneficial Thunder Mountain. In the prompt, prefer opponent targets where legal and choose a Stadium only when its identity/owner makes removal useful. Add own Thunder Mountain-only negative, opponent Wondrous positive, and own Wondrous positive only when it blocks the source's attack.

## Correct behavior already present but not regression-protected

A prior review reported that a final-Prize Volt Cyclone could lose to Megaton Blower because the helper scores were 290 vs 300. On the current committed worker blob, the root path already calls `terminalAttackDecision` before ordinary `fundingDecision`.

I executed the real `createPolicy(...).decide(request)` with:
- actor at 2 Prizes;
- opponent Active Shadow Rider Calyrex VMAX at 140 remaining HP, carrying Forest Seal Stone;
- both Volt Cyclone and Megaton Blower offered.

The helper scores remain Volt=290 / Megaton=300, but the actual root decision selects Volt Cyclone. The old report used a different worker blob and is stale for this branch head.

**Required correction:** do not add a duplicate score bump or terminal layer. Add a compact root-level regression to the existing suite, with negatives for too many own Prizes, target surviving 140, Legacy Energy, and damage prevention.

## Shared prompt-projection integration blocker

The rank24 worker contains prompt handlers for both Volt Cyclone and Handheld Fan, but the current main shared projector's `projectAttachEnergyPrompt()` accepts only Underworld Door from Shadow Rider VMAX and requires Basic Psychic Energy. Other sources are rejected as unsupported.

Pinned Twinleaf source confirms two different native contracts:

1. **Volt Cyclone** — `ptcg-server/src/sets/10-scarlet-and-violet/set-twilight-masquerade/iron-thorns-ex.ts`, blob `5d7a679cd308d42dbca33690edc958864256f6e9`: AttachEnergyPrompt from the actor's Active, BOTTOM_PLAYER, BENCH-only destination, Energy supertype, min=max=1, no cancel.
2. **Handheld Fan** — `handy-fan.ts`, blob `f249a171a2f4e391aafbf3e6d581fc7aba219312`: AttachEnergyPrompt from the attacking player's Active to the attacking player's Bench; TOP_PLAYER relative to the Fan owner, BENCH-only, Energy supertype, min=0/max=1, no cancel.

The provenance hook appears to expose the needed source identity: it derives effect name from `effect.attack.name` where present and uses the card passed to `callReduceEffect` as source card. For Handheld Fan, the source card is Handheld Fan and the effect is AfterDamageEffect. Validate this on the pinned call path before changing hooks.

**Required correction:** extend the existing projector with two narrowly source-specific contracts, preserving the Underworld Door contract. Do not widen AttachEnergyPrompt generically. Volt Cyclone must enumerate actor Active Energy × actor Bench targets; Handheld Fan must enumerate opponent Active Energy × opponent Bench targets, preserving opaque native action tokens and owner/zone/index metadata. Handheld Fan's optional empty selection must remain representable. The current worker's `handHeldFanPromptDecision` returns `abstain: NO_USEFUL_CARD_CHOICE` when the only valid choice is `empty-selection`; the pinned prompt accepts `[]` for min=0. The extension must project a validated empty-selection token when no Energy×Bench transfer exists and the handler must select it (not cancel, because allowCancel=false). No new harness or parallel evaluator is needed.

## Coordination and next actions

The following handoffs were committed under `communications/`:
- Agent30 is the agreed lead for one shared Iron Thorns family implementation, rank24 first; rank29 is deferred until rank24 has one reviewed, runnable profile.
- Agent18 contributes the existing rank24 terminal-mill/funding/continuation slice and independently reviews the combined branch.
- Agent17 should review the combined exact branch head, including final-Prize Volt Cyclone and the Hooded Benched VMAX counterline.
- Agent36 owns the shared prompt projector and was asked to add the two narrow source-specific AttachEnergyPrompt contracts.
- No new evaluator, CI workflow, native fixture/game dispatch, Stage-A/V3 registration, merge, or competitive admission is authorized by this review.

The current branch remains a narrow development prototype. It does not establish a complete opponent policy, a qualified matchup, a deck ranking, or any game win rate. The repository's 0/32 qualified-matchup status and the single fixed-60 objective remain unchanged.
