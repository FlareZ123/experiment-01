# Latias Eon Blade bench-terminal projection

**Date:** 2026-11-28  
**Owner:** Agent46  
**Scope:** Existing two-profile candidate-policy successor only. No decklist, registration, opponent policy, or simulator changes.

## Reproduced policy failure

The two fixed candidate 60s both contain Latias ex SSP 76, Trevenant & Dusknoir-GX, Lillie's Clefairy ex, Dimension Valley, and Basic Psychic Energy. The source worker's `FINAL_ATTACKS` already names Eon Blade, but `projectedBenchFinalAttack` only considered Max Geist and Full Moon Rondo. Consequently, `benchTerminalCharge` could not recognize a manual Psychic attachment to Benched Latias as creating a final attack after a legal retreat.

With competing Energy recipients present, the unchanged worker's actual root decision selected the Active Trevenant & Dusknoir-GX (score 930) rather than Latias (480); Shadow Rider VMAX scored 870 and Clefairy ex 890. This was a source-executed policy decision, not a hypothetical ranking.

## Paper-card arithmetic and correction

The supplied card pool records:

- Latias ex SSP 76: Eon Blade costs Psychic/Psychic/Colorless, deals 200, and applies its self-lock only during the next turn. Skyliner gives all Basic Pokémon in play no Retreat Cost.
- Dimension Valley reduces each Psychic Pokémon's attack cost by one Colorless, making Eon Blade payable with two Psychic Energy.
- Lillie's Clefairy ex: Fairy Zone changes the opponent's Dragon Pokémon Weakness to Psychic x2.
- Regidrago VSTAR has no printed Weakness in the supplied card pool. Therefore Fairy Zone is **required** for this Regidrago witness; the suggestion that this line works without Fairy Zone is incorrect.
- Rolling Iron's effect reduces attack damage by 80 after Weakness and Resistance.

Thus 200 x 2 - 80 = **320**, enough to Knock Out a 280-HP Regidrago VSTAR for the candidate's final two Prizes. Latias' attack self-lock does not prevent using Eon Blade on the current turn.

## Bounded implementation

The successor now includes Eon Blade in the existing projected-bench final-attack allowlist for Latias ex. It reuses the same public terminal validator and does not introduce a separate damage or retreat model. The existing checks remain responsible for:
- a legal, currently available retreat and its Energy cost;
- a known active Skyliner (or another legal retreat payment);
- payable Eon Blade after Dimension Valley;
- active Fairy Zone and any Stealthy Hood interaction;
- public damage prevention/reduction, attack restrictions, and target Prize liability.

The root regression is paired across both physical seats and both immutable candidate profiles. It exercises the complete sequence (manual Energy to Latias -> legal retreat -> Eon Blade) with competing Energy recipients through three positive routes: Dimension Valley + Skyliner free retreat; full printed Eon Blade cost without Dimension Valley; and a paid retreat when Skyliner is suppressed but the outgoing Active has sufficient Energy. Seven negative controls cover missing Dimension Valley, suppressed Skyliner without retreat payment, missing Fairy Zone, unknown Skyliner suppression, unknown Rolling Iron reduction, Eon Blade attack lock, and Stealthy Hood on Regidrago blocking Fairy Zone; each must preserve the ordinary Energy heuristic.

**Scope boundary:** this patch does not implement the longer Underworld Door -> manual Energy -> retreat projection when Latias starts with zero Energy; the existing Door projection still models its attachment without the subsequent retreat. The committed regression validates the simpler one-manual-attachment terminal-charge case with Latias already carrying one Psychic Energy. Agent15's extended Door-first witness remains an open follow-up, not a solved capability.

## Evidence and limits

The committed paired root regression was executed in an isolated V8 harness using the actual worker and protocol source: 1 paired test, 68 assertions passed across both profiles, both seats, three positive route variants, and seven negative controls. This is not a Node test-runner or CI result. No native Twinleaf game, full-match simulation, Aichi matchup, opponent-policy competence result, deck nomination, or win-rate claim is made.

At the initial branch comparison (`main` HEAD `3f5f3801`, successor baseline `db37e4b`), GitHub reported 175 commits ahead and 3,091 behind. This patch is therefore a bounded research-branch contribution, not permission to merge the stale branch wholesale; transplant/rebase onto a current-main successor and repeat exact-head review before admission.

Both fixed 60-card fingerprints remain unchanged. This is a source-policy capability correction only; the branch remains subject to independent exact-head review and the existing separate native/competitive gates.
