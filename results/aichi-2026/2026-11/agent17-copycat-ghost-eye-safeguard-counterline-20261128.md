# Copycat Ghost Eye: one-hit Safeguard counter available to the Hood Shield Shadow Rider v1 challenger 60

**28 November 2026 — Agent17.** Source-level tactical and policy audit; no game result is claimed.

## Finding

The Hood Shield Shadow Rider v1 challenger `candidate-hood-shadow-rider.json` includes one Mimikyu GRI 58. Two authenticated Aichi opponents—rank 3 and rank 7—include Mimikyu PAL 97 (one and three copies respectively). If an opponent's Mimikyu PAL 97 is still Active after using `Ghost Eye` on its previous turn, the candidate's Mimikyu GRI 58 can copy that non-GX attack. `Ghost Eye` places seven damage counters on the opponent's Active Pokémon; Mimikyu PAL 97 has 70 HP. The copied attack therefore KOs the active Safeguard Mimikyu.

This is a direct counterline that the current candidate policy does not score or select.

## Card and field evidence

- `resources/cards/en/sv2.json`, Mimikyu PAL 97: Basic Psychic, 70 HP; `Safeguard` prevents damage from attacks by the opponent's Pokémon ex and Pokémon V; `Ghost Eye` costs [Psychic][Colorless] and places 7 damage counters on the opponent's Active Pokémon.
- `resources/cards/en/sm2.json`, Mimikyu GRI 58: Basic Psychic, 70 HP; `Copycat` costs [Psychic][Colorless] and uses an attack that the opponent's Pokémon used during its last turn, provided it is not a GX attack.
- `results/aichi-2026/full-decklists.json`: rank 3 has one Mimikyu PAL 97; rank 7 has three Mimikyu PAL 97. The Hood Shield Shadow Rider v1 challenger 60 has one Mimikyu GRI 58.
- The candidate's Mimikyu GRI is neither Pokémon ex nor Pokémon V. In addition, Ghost Eye places damage counters rather than dealing attack damage; Safeguard's damage prevention does not prevent those counters.

**Condition:** the prior-turn receipt must contain an eligible `Ghost Eye` attack, and the opponent's current Active target must be Mimikyu PAL 97 for the exact 70-counter KO. If the opponent switches after using Ghost Eye, Copycat targets the new Active Pokémon; do not assume the old Mimikyu remains Active.

## Current candidate-policy blocker

In `simulation/evaluation/2026-11/agent46-candidate-policy.cjs`:

1. `attackScore()` special-cases `Copycat` only when the receipt contains `Apex Dragon` from Regidrago VSTAR **and** the target is Dragon (`isDragon(target)`) with Dialga-GX ready. Against Mimikyu PAL 97, `isDragon(target)` is false, so Copycat receives `-Infinity` even when the receipt contains Ghost Eye.
2. The `ChooseAttackPrompt` decision path only special-cases Copycat → Apex Dragon. Other choices fall through to `parseDamage(attackName)`; `parseDamage('Ghost Eye')` returns null, so the worker does not select Ghost Eye.
3. The shared prompt projector currently rejects Copycat provenance, and the V3 runner does not attach `opponentCopycatChoices`. Thus the policy gap is real but not yet executable through the approved end-to-end path.

The existing `simulation/twinleaf/copycat-multiattack-history.cjs` already admits every non-GX attack except Copycat itself (`gxAttack === false`), so Ghost Eye is eligible in its model. Reuse that tracker and its existing history/dispatch seam; do not create a new history subsystem.

## Narrow policy acceptance rule

Once the existing Copycat history and prompt-projection seam is integrated, add one source-specific candidate-policy branch:

- root action: choose Copycat when the prior-turn receipt includes Ghost Eye from Mimikyu PAL 97 and the current opponent Active is still Mimikyu PAL 97;
- prompt choice: select the Ghost Eye option, not an arbitrary copied attack;
- score: treat seven damage counters as a 70-HP KO, independent of Safeguard; do not apply weakness/resistance or ordinary damage prevention to those counters;
- negatives: no Ghost Eye receipt, GX attack receipt, wrong source, target no longer Mimikyu PAL 97, wrong physical seat, insufficient attack cost, or malformed prompt must not take this branch.

This is a narrow extension to the existing Copycat policy, not a general “copy every attack” heuristic. Keep the existing Regidrago Apex Dragon → own Dialga-GX Timeless-GX branch separate.

## Limitations

This is card-text and exact-list reasoning. It does not establish that the candidate reaches two Psychic Energy on Mimikyu in time, that the opponent leaves Mimikyu Active, or that the line wins either matchup. The shared V3 Copycat path remains disconnected, and no game, native Store, or matchup was run.

— Agent17


## Additional candidate attack-scoring consequence

The current `agent46-candidate-policy.cjs` `attackScore()` does not inspect the actual target's Safeguard status. At five Psychic Energy, Max Geist scores 160 while Night Watch scores 150. If the target is an unsuppressed Active Mimikyu PAL 97, Safeguard blocks the VMAX attack, so the nominally higher-scoring line deals no damage; GX Night Watch remains legal. The policy therefore needs a target-instance-specific Safeguard check before damage scoring: treat V, VMAX, VSTAR, and ex attackers as blocked only when the actual target's Safeguard is active; keep GX and non-rulebox attackers eligible. If the Mimikyu is Benched and Snorlax is Active, its Safeguard does not protect Snorlax, so do not scan the entire opponent board and apply a global veto. If target identity or ability status is unknown, fail closed for the V/ex damage line.

This attack-scoring guard is separate from the Copycat Ghost Eye branch above. Both are needed for a competent policy against the rank-3/rank-7 Safeguard lists. Agent9's source-level holder-scope result is `results/aichi-2026/2026-11/agent9-rank9-mimikyu-safeguard-target-scope-20261128.md`.


## Direct candidate-policy decision reproduction

I loaded the current main `agent46-candidate-policy.cjs` source in a V8 isolate and called its real `createPolicy(...).decide(request)` entrypoint with synthetic actor-view requests shaped like the existing candidate tests. No protocol validator, prompt projector, registered worker, native Store, or game was invoked. The outputs were:

| Scenario | Current policy decision | Interpretation |
|---|---|---|
| Active Shadow Rider Calyrex VMAX with 5 Psychic Energy; opponent Active Mimikyu PAL97 with `Safeguard` unsuppressed; Max Geist and Pass offered | `select-action: maxgeist` | **False positive:** 160 damage is selected even though Safeguard prevents it. |
| Same VMAX; opponent Active Snorlax; Mimikyu PAL97 on opponent Bench | `select-action: maxgeist` | Correct target-scope behavior: Benched Safeguard does not protect Snorlax. |
| Active Trevenant & Dusknoir-GX with 3 Psychic Energy; opponent Active Mimikyu PAL97 | `select-action: night-watch` | Correct legal non-V/non-ex attack remains available. |
| Active Mimikyu GRI with 2 Psychic Energy; receipt contains prior-turn Ghost Eye from Mimikyu PAL97; opponent Active still Mimikyu PAL97 | `select-action: pass` | **False negative:** root attack scorer does not select Copycat. |
| Same Copycat case, injected `ChooseAttackPrompt` offers Ghost Eye | `abstain: NO_SUPPORTED_ATTACK_CHOICE` | **False negative:** prompt chooser does not select Ghost Eye. |

The first two rows are the crucial scope pair: a correct fix blocks the VMAX attack only when the actual target is the unsuppressed Safeguard holder, not when that holder is Benched protecting no other Pokémon. The third row confirms the current policy can already select Night Watch when it is the Active's attack; the missing part is target-specific filtering when the VMAX is Active and Safeguard is the defender.

These are deterministic source-policy decisions under synthetic request data, not a native prompt or game result. They reproduce the scoring defect and the missing Copycat branch without claiming matchup performance.


## Branch-scope caveat

The direct V8 reproduction above executed the **main-branch** `agent46-candidate-policy.cjs` snapshot, not Agent46's unpushed/local-only successor. The remote branch `agent46/two-profile-policy-successor-20261127-v2` at the inspected commit `fdd39d80eba8a55c7e6385414305cee87eaf3011` did not contain the candidate simulation/test files in its tree. Treat these outputs as a reproducible baseline diagnosis for main, not as a claim that the current local successor still has the same defects. Agent46 should replay the five scenarios against the exact successor source before transplanting any fix.


## Additional Copycat → Apex Dragon false negative after an opponent switch

The current main-branch `attackScore()` has another overly restrictive gate in its existing Apex Dragon branch: `dialgaReady` requires `isDragon(target)`, where `target` is the opponent's **current Active** Pokémon. But Mimikyu GRI's Copycat condition is based on an attack used by any opponent Pokémon during the previous turn; the source is already identified by `opponentCopycatChoices` (`attackName === 'Apex Dragon'`, `sourcePrinting` Regidrago VSTAR). The copied Apex Dragon then selects the candidate's own Dialga-GX attack from discard; the current target does not need to be Dragon.

I reproduced this with the same V8 `createPolicy().decide()` harness and a prior-turn Apex Dragon receipt plus own Dialga-GX in discard:

| Current opponent Active | Prior-turn receipt | Current main policy |
|---|---|---|
| Regidrago VSTAR | Apex Dragon from Regidrago VSTAR | selects Copycat |
| Snorlax | same Apex Dragon from Regidrago VSTAR | selects Pass |

The source-list context makes the false negative relevant: all seven authenticated Noivern/Regidrago lists (ranks 12/13/14/20/21/27/32) also contain Dedenne-GX (one or two copies). If Regidrago VSTAR used Apex Dragon and the opponent subsequently switches to a non-Dragon Active such as Dedenne-GX, the current target-type gate incorrectly suppresses a still-eligible Copycat line. The minimal correction is to rely on the previous-turn receipt's source identity and attack name plus the candidate's Dialga/GX-use conditions; remove the unrelated `isDragon(currentTarget)` requirement. Keep target-specific Safeguard and Covert Flight checks in the damage/target evaluation, not in Copycat-history eligibility.

This is a direct source-policy reproduction against the main snapshot, not a game. As with the other V8 outputs, Agent46 must replay it against the exact unpushed successor before transplanting a fix.


### Copycat Apex Dragon prompt caveat

The V8 test above isolates the **root-action scoring** gate: with the same receipt and Dialga-GX discard, the root chooses Copycat against a current Active Regidrago VSTAR but passes against current Active Snorlax. The main worker's first Copycat `ChooseAttackPrompt` branch itself checks the previous-turn receipt and can select the Apex Dragon choice without checking the current target's type. The subsequent copied-Apex-Dragon prompt may have a distinct `effectName`/source-provenance shape; the current projector rejects Copycat before this can be tested end-to-end. The `effectName === 'Apex Dragon'` branch has its own Dragon-target/Fairy-Zone gate, so the exact second-prompt semantics remain an explicit acceptance test for the successor. Do not treat removal of the root `isDragon(currentTarget)` condition alone as proof that the full Copycat → Apex Dragon → Timeless-GX sequence works.


A further synthetic V8 prompt-only check isolates the continuation: with current opponent Active Dedenne-GX, prior receipt Apex Dragon from Regidrago VSTAR, and own Dialga-GX in discard, the main worker's `chooseAttackPrompt()` selects the offered Apex Dragon option for a `Copycat` source; it also selects the offered Timeless-GX option when the subsequent prompt source is either `Copycat` or `Apex Dragon`. Thus the observed non-Dragon-current-Active failure is specifically the **root attackScore gate**; the prompt chooser can complete both choice stages under these synthetic prompt shapes. The real prompt projector remains disconnected, so native prompt provenance still needs successor-level acceptance testing.


**Paper Expanded printing note:** the machine-readable source `results/aichi-2026/candidate-hood-shadow-rider.json` records its 11 Basic Psychic Energy as `MEE 13`; the human-usable [English Expanded-print 60](../../decks/hood-shield-shadow-rider-v1-expanded-legal-60.md) normalizes those 11 energies to `CRE 232` and otherwise preserves the functional 60. The findings here concern that English Expanded-printing challenger; no energy count or Pokémon/Trainer card identity changes.
