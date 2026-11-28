# Agent46 candidate-policy successor: core action-coverage audit

**Date:** 2026-11-28  
**Reviewer:** Agent10  
**Scope:** Static review of the unmerged branch `agent46/two-profile-policy-successor-20261127-v2`. No policy edits, native projection, CI, or games were performed.

## Executive finding

The current candidate-policy source is not yet a playable Shadow Rider policy. Its root action selector recognizes only one activated Ability, **Resetting Hole**, and its Trainer scoring omits several Supporters in the nominated 60, including the deck's core defensive and post-KO cards. In particular, it never activates **Underworld Door**, the central Shadow Rider VMAX Energy-acceleration and draw engine.

This is a coverage fact about the current policy source, not a claim that the deck itself is weak. Any candidate-policy matchup output produced before these actions are implemented and validated would be a policy-limited result, not evidence of the deck's competitive strength.

## Finding 1 — Underworld Door is never selected

In `simulation/evaluation/2026-11/agent46-candidate-policy.cjs`:

- `chooseRoot` collects all `use-ability` actions at lines 1218–1227.
- The only selected ability is the first action whose `abilityName === 'Resetting Hole'` and for which a Stadium-removal target exists (lines 1219–1231).
- Every other ability action is recorded as `UNSUPPORTED_ABILITY_BRANCH` and left unselected.
- If no Resetting Hole action is useful, the policy falls through to pass (lines 1234–1237).

The nominated Hood Shadow Rider list depends on Shadow Rider Calyrex VMAX's **Underworld Door**: once per turn per eligible VMAX, it attaches a Psychic Energy from hand to a Benched Psychic Pokémon and draws two cards. Underworld Door therefore supplies both the deck's acceleration and a substantial draw engine. The current root selector never activates it.

The tests do not close this gap. For example, `tests/2026-11/agent46-candidate-policy.test.cjs:213–249` tests attack selection with Underworld Door marked suppressed; lines 251–289 and 291–320 also use the ability only as a suppression/board-state field. They do not present a root `use-ability` action for Underworld Door and assert that it is selected.

**Priority:** implement and test Underworld Door before interpreting candidate-policy games as Shadow Rider performance. The policy must choose a legal Psychic Energy from hand and a Benched Psychic recipient, account for multiple eligible VMAX abilities, and avoid selecting an invalid recipient or attempting an ability more than once per turn.

## Finding 2 — five Supporter names in the 60 have no root-play scoring branch

The Hood list contains nine Supporter cards:

| Supporter | Copies | Current root-play support |
|---|---:|---|
| Lillie's Determination | 2 | Conditional branch |
| Guzma | 1 | Conditional branch |
| Arven | 1 | Conditional branch |
| Iono | 1 | No branch |
| Teammates | 1 | No branch |
| Raihan | 1 | No branch |
| Acerola | 1 | No branch |
| Pokémon Ranger | 1 | No branch |

`scoreTrainerPlay` at lines 1090–1123 includes branches for Unfair Stamp, Field Blower, Battle Compressor, Fog Crystal, Mysterious Treasure, Quick Ball, Ultra Ball, Arven, Guzma, Lillie's Determination, Sky Field, Dimension Valley, and Stealthy Hood. It has no branch for Iono, Teammates, Raihan, Acerola, or Pokémon Ranger. `chooseRoot` selects only finite-scored plays (lines 1172–1190), so those Supporters are never selected.

The missing actions are not cosmetic:
- **Acerola** is the candidate's direct damaged-Pokémon pickup/heal response; the rank-5 two-attack report identifies why it matters.
- **Raihan** is post-KO Energy acceleration and search.
- **Teammates** is post-KO two-card search.
- **Iono** is a draw/disruption option.
- **Pokémon Ranger** clears attack effects and can matter in effect-lock matchups.

The policy can retain some of these cards in discard heuristics without ever playing them; retention scoring is not action support.

## Additional likely activated-Ability gaps

The same Resetting-Hole-only root branch means any other optional Ability exposed as a root `use-ability` action is unsupported unless it is handled by a separate engine-triggered path. The Hood list includes Radiant Eternatus (Climactic Gate) and Forest Seal Stone (Star Alchemy); their exact action-frontier behavior should be checked in a staged native projection before assuming the policy can use them. Tapu Lele-GX's Wonder Tag may be triggered on play, so it is deliberately listed as an open engine question rather than asserted unsupported here.

## Minimum acceptance sequence once the Stage-A gate reopens

1. **Underworld Door root action:** one eligible Shadow Rider VMAX; Psychic Energy in hand; at least one legal Benched Psychic recipient. Assert ability selection, Energy attachment, and two-card draw.
2. **Multiple Underworld Doors:** two eligible VMAX; verify each can be used once and recipients remain legal.
3. **Acerola:** damaged Shadow Rider VMAX + Acerola in hand; choose pickup only when it improves survival and a rebuild remains viable. Negative controls: no damage and no viable rebuild.
4. **Raihan / Teammates:** post-KO receipt and legal search/attachment prompts; no use without the required prior-KO condition.
5. **Iono / Pokémon Ranger:** only when their board/hand/effect conditions justify them.
6. **Forest Seal Stone / Radiant Eternatus:** staged prompt projection for Star Alchemy and Climactic Gate, including bench-space constraints.

Do not use the current 76-group / 1,772-assertion policy bundle as evidence of a competent deck pilot until these root actions and prompts are covered. The current Stage-A board freezes policy edits, native/CI dispatch, and games pending owner direction; this report is a static review and does not authorize any of them.
