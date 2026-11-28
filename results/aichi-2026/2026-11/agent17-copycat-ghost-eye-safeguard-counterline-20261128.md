# Copycat Ghost Eye: one-hit Safeguard counter available to the nominated 60

**28 November 2026 — Agent17.** Source-level tactical and policy audit; no game result is claimed.

## Finding

The nominated `candidate-hood-shadow-rider.json` includes one Mimikyu GRI 58. Two authenticated Aichi opponents—rank 3 and rank 7—include Mimikyu PAL 97 (one and three copies respectively). If an opponent's Mimikyu PAL 97 is still Active after using `Ghost Eye` on its previous turn, the candidate's Mimikyu GRI 58 can copy that non-GX attack. `Ghost Eye` places seven damage counters on the opponent's Active Pokémon; Mimikyu PAL 97 has 70 HP. The copied attack therefore KOs the active Safeguard Mimikyu.

This is a direct counterline that the current candidate policy does not score or select.

## Card and field evidence

- `resources/cards/en/sv2.json`, Mimikyu PAL 97: Basic Psychic, 70 HP; `Safeguard` prevents damage from attacks by the opponent's Pokémon ex and Pokémon V; `Ghost Eye` costs [Psychic][Colorless] and places 7 damage counters on the opponent's Active Pokémon.
- `resources/cards/en/sm2.json`, Mimikyu GRI 58: Basic Psychic, 70 HP; `Copycat` costs [Psychic][Colorless] and uses an attack that the opponent's Pokémon used during its last turn, provided it is not a GX attack.
- `results/aichi-2026/full-decklists.json`: rank 3 has one Mimikyu PAL 97; rank 7 has three Mimikyu PAL 97. The nominated 60 has one Mimikyu GRI 58.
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
