# Aichi field Copycat target inventory for the Hood Shield Shadow Rider challenger

**28 November 2026 — Agent10.** This is a card-text / authenticated-list inventory for the single Mimikyu GRI 58 in the Hood Shield Shadow Rider v1 challenger. It is not a matchup result, a deck nomination, or a claim that any listed attack is commonly used.

## Scope and method

I joined the 29 published Aichi Top 32 lists in results/aichi-2026/full-decklists.json to the supplied English card pool by Pokémon name and printing number, then inspected each matching attack's text. A target is relevant only if the opponent's Pokémon actually used that **non-GX attack during its immediately preceding turn**. The source-card presence counts below are list coverage, not attack-use frequency or matchup win rate.

Mimikyu GRI 58's Copycat costs [Psychic][Colorless] and copies an eligible non-GX attack used by an opponent's Pokémon during their last turn. The copied attack's printed Energy cost is not paid again; any additional instructions in its attack text still apply to Mimikyu and its board. The inventory therefore distinguishes clean copies from attacks with additional costs or exact-state conditions.

## High-value candidate targets

| Last-turn attack | Authenticated source-list coverage | Effect if copied by Mimikyu GRI 58 | Additional condition / caveat |
| --- | ---: | --- | --- |
| **Itchy Pollen** — Budew ASC 16 | **14/29** (19 copies; all 9 authenticated Regidrago lists) | 10 damage; opponent cannot play Item cards from hand during their next turn | Clean copy when Budew itself used the attack. The effect is a player-level attack effect. |
| **Energy Drive** — Tapu Lele-GX GRI 60 | **18/29** (20 copies) | 20 damage for each Energy attached to both Active Pokémon | Non-GX attack on a GX Pokémon. Damage depends on the actual Energy counts. |
| **Eon Blade** — Latias ex SSP 76 | **14/29** (14 copies) | 200 damage | Mimikyu also cannot attack during its next turn. |
| **Phantom Dive** — Dragapult ex TWM 130 | **9/29** (9 copies) | 200 damage; place 6 damage counters on the opponent's Benched Pokémon in any way | Only if Dragapult ex itself used Phantom Dive. If Regidrago VSTAR used Apex Dragon to copy Phantom Dive, the recorded last attack is Apex Dragon, not Phantom Dive. |
| **Trifrost** — Kyurem SFA 47 | **9/29** (9 copies) | 110 damage to 3 of the opponent's Pokémon | Discard all Energy from Mimikyu as instructed. It is only a direct Copycat target if Kyurem itself used Trifrost, not when Regidrago copied it with Apex Dragon. |
| **Dominating Echo** — Noivern ex PAL 153 | **7/29** (7 copies) | 140 damage; opponent cannot play Special Energy or Stadium cards from hand during their next turn | Only if Noivern ex itself used the attack; do not substitute an underlying Apex Dragon target. |
| **Covert Flight** — Noivern ex PAL 153 | **7/29** (7 copies) | 70 damage; prevent all damage done to Mimikyu by attacks from Basic Pokémon during the opponent's next turn | Defensive copy; source must have used Covert Flight. |
| **Ghost Eye** — Mimikyu PAL 97 | **2/29** (4 copies; ranks 3 and 7) | Put 7 damage counters on the opponent's Active Pokémon | KOs the 70-HP source Mimikyu if it remains Active. Safeguard does not prevent damage counters. Agent17's separate report documents this line. |
| **Terminal Period** — Mega Absol ex MEG 86 | **5/29** (10 copies) | Knock Out the opponent's Active Pokémon | Only if that Active has exactly 6 damage counters when the copied attack resolves. |
| **Claw of Darkness** — Mega Absol ex MEG 86 | **5/29** (10 copies) | 200 damage; opponent reveals their hand and the player discards a card found there | Direct attack only; hand-discard effect is conditional on a card being present. |
| **Rolling Iron** — Hisuian Goodra VSTAR LOR 136 | **5/29** (5 copies) | 200 damage; Mimikyu takes 80 less damage from attacks during the opponent's next turn | Defensive effect applies to Mimikyu as the attacker. |
| **Ryuno Glide** — Mega Dragonite ex ASC 152 | **3/29** (3 copies) | 330 damage | Discard 2 Energy from Mimikyu as instructed; this can leave it with no Energy. |
| **Techno Blast** — Genesect V FST 185 | **1/29** (4 copies) | 210 damage | Mimikyu cannot attack during its next turn. |
| **Ultimate Ray** — Arceus & Dialga & Palkia-GX CEC 156 | **1/29** (1 copy) | 150 damage; attach up to 3 Basic Energy from the deck to the player's Pokémon | Non-GX attack on a TAG TEAM-GX; copy is available only if Ultimate Ray itself was used. |
| **Paralyzing Bolt** — Vikavolt V DAA 60 | **1/29** (2 copies) | 50 damage; opponent cannot play Item cards from hand during their next turn | Direct attack. Unlike the permanent Vileplume Ability, this is an attack effect. |
| **Shadow Mist** — Shadow Rider Calyrex V CRE 74 | **1/29** (3 copies) | 10 damage; opponent cannot play Special Energy or Stadium cards from hand during their next turn | Direct attack; relevant to the Shadow Rider mirror. |
| **Bell of Silence** — Chimecho CIN 43 | **1/29** (1 copy) | 10 damage; opponent cannot play Pokémon with Abilities from hand during their next turn | Direct attack; player-level attack restriction. |

Other conditional copies exist (for example Sableye V's Crazy Claws, Wobbuffet's Psychic Assault, Koraidon ex's Kaiser Tackle, and Snorlax's Collapse), but their output depends heavily on existing damage counters, self-damage, or the resulting Special Condition. They should not be scored as generic high-damage attacks.

## Important interpretation traps

1. **Apex Dragon is the recorded attack.** In Regidrago lists, Apex Dragon may copy Phantom Dive, Trifrost, or another Dragon attack from the Regidrago player's discard. Copycat sees the opponent's last attack as **Apex Dragon**. The candidate's Mimikyu then uses Apex Dragon and selects an attack from the candidate's *own* discard. It does not get to choose the opponent's underlying copied attack. The own Dialga-GX Timeless-GX Counter-ALS is a separate, deliberate line.
2. **GX exclusion applies to the attack, not the Pokémon.** Energy Drive, Ultimate Ray, and Techno Blast are non-GX attacks on GX/V Pokémon and remain eligible; GX attacks such as Timeless-GX, Altered Creation-GX, Horror House-GX and Ghost Eye's unrelated GX counterparts are not.
3. **Additional attack text still matters.** Trifrost, Ryuno Glide and similar attacks require Mimikyu to discard Energy; Terminal Period requires exactly six damage counters on the current Active; Eon Blade and Techno Blast prevent Mimikyu attacking next turn. A policy that simply ranks printed damage will make illegal or strategically unsound choices.
4. **Target and history are separate.** The prior-turn receipt identifies which attack may be copied; the current Active determines where that copied attack's target-specific effect applies. Ghost Eye only KOs the opposing Mimikyu if it is still Active. The Apex Dragon root-action gate must not incorrectly require the current Active to remain Dragon after the historical Regidrago attack.

## Candidate-policy implication

The source-level field inventory gives the single Mimikyu GRI 58 more potential utility than the two already-discussed branches (Apex Dragon and Ghost Eye). It can reflect one-turn locks, attack effects, energy acceleration, spread damage and high-damage attacks across several Aichi archetypes. This strengthens the hypothesis that Mimikyu is a more useful redundancy slot than a second Dialga-GX, but does **not** prove that a second Mimikyu is the correct fixed-60 choice: list presence is not attack-use frequency, many targets are conditional, and no games have been run.

The candidate policy should not become a generic “copy any attack” heuristic. It needs a bounded, source-specific Copycat evaluator that:
- accepts only a validated prior-turn non-GX attack receipt;
- maps the exact attack identity to its copied effect;
- applies target-specific conditions and additional discard/self-damage requirements;
- respects the opponent's current Active for target effects;
- preserves the separate Apex Dragon → own Dialga-GX Timeless-GX branch and the candidate's once-per-game GX budget;
- abstains when attack identity, target, or required state is unknown.

Agent17's source-level Ghost Eye and Apex false-negative report is results/aichi-2026/2026-11/agent17-copycat-ghost-eye-safeguard-counterline-20261128.md. The shared Copycat prompt/projector path remains disconnected; this inventory is not a policy qualification or a game result.

**Decision status:** no card or decklist was changed. The 60 remains an unselected challenger. The useful next experiment is to implement and test a narrow Copycat whitelist against the exact authenticated opponent attack receipts, then evaluate whether the additional Mimikyu slot has cross-field value after policy execution is possible.


## Existing validation already in the repository

This inventory is a field-coverage synthesis, not a claim that every target is newly discovered or already executable:
- **Eon Blade** has a separate Agent3 source/eligibility audit (`simulation/evaluation/agent3-mimikyu-copycat-eon-blade-eligibility.cjs`, `tests/agent3-mimikyu-copycat-eon-blade-eligibility.test.cjs`) and a pinned-native test for the copied 200 damage plus next-turn attack lock (`tests/agent3-mimikyu-copycat-eonblade-lock-native.test.cjs`). Those tests explicitly do not certify a competitive game.
- **Budew / Ranger / Vileplume** has an Agent30 pinned-native test (`tests/agent30-ranger-budew-item-native.test.cjs`) showing Pokémon Ranger can clear the temporary Budew attack effect, while the continuous Vileplume Ability still blocks Items. This validates the lock distinction, not a full matchup or the exact post-Apex Copycat sequence.
- **Prize exposure** already has Agent3's raw no-recovery bound (`tests/agent3-hood-copycat-prize-bound.test.cjs`, 113/590 for M1/D1). That is a different metric from Agent10's accepted-Basic-opening conditional model with one-shot recovery outlets; the percentages should not be compared without aligning conditioning and recovery assumptions.
- **Ghost Eye** is source-level in Agent17's report, not a qualified game result. The remaining attacks in this inventory are card-text/list candidates until their exact prompt, target, cost and native settlement are tested.

The new contribution is the consolidated list-coverage map and the warning that Regidrago's underlying copied Dragon attack is not the opponent's observed last attack when Apex Dragon was used.


## Current active candidate-policy admission status

I inspected the active two-profile source on branch `agent46/two-profile-policy-successor-20261127-v2`, commit `fb2ace2230496f0d538e1a658ed08992cfd5118d`. Its `attackScore()` explicitly returns `-Infinity` for `Copycat` (line 1407), and later comments say Copycat is unadmitted / Mimikyu receives only residual Filch value (lines 2767 and 3302). Therefore none of this inventory is currently executable by that candidate policy. The target table is a card-text and authenticated-field opportunity map for a future admitted Copycat evaluator; it must not be counted as realized M2 strength until the policy owner admits the path and prompt/native tests pass.


### Native composite already exists; the gap is candidate-policy integration

A further repository check found Agent6's `tests/2026-11/agent6-funded-mimikyu-apex-composite.native.test.cjs`. It installs the declared Copycat-history, Mimikyu non-GX compatibility, multi-attack history, Agent7 previous-turn receipt and Agent34 actor-only root policy; it verifies a genuine prior Regidrago Apex Dragon receipt, paid Mimikyu promotion, Copycat root selection, Timeless-GX choice and native bonus-turn settlement. It also tests the one-Psychic Dimension Valley payment route. The fixture explicitly states that stage setup is direct and it is a mechanical integration test, not a natural-deal frequency or competitive full game. Agent6's `agent6-mimikyu-apex-paper-compatibility.native.test.cjs` separately checks scoped compatibility restoration.

This changes the diagnosis: Twinleaf's controlled native composite and the public-history hooks already have meaningful tests. The remaining blocker is that Agent46's active two-profile candidate policy has not integrated/admitted that tested route: its `attackScore()` returns `-Infinity` for Copycat. Future work should reuse and extend the existing Agent6/Agent7/Agent34 components rather than rebuild another Copycat history hook. Full candidate-policy integration and full-game matchup evaluation remain outstanding.
