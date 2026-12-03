# LabLean v1 — fixed English 60, developmental play sheet

Exact authoritative machine-readable manifest: [agent31-lab-lean-v1.json](agent31-lab-lean-v1.json). Resolved deck hash `90835047c4670d0713772ebd57b1bccc9d8139dd1af261520d58149ddbd6970c`. No list substitutions. Structural checks and native resolution passed; independent complete current paper-legality certification remains open.

## Pokémon (18)

```text
4 Shadow Rider Calyrex V CRE 74
4 Shadow Rider Calyrex VMAX CRE 75
2 Lillie's Clefairy ex JTG 56
1 Tapu Lele-GX GRI 60
1 Trevenant & Dusknoir-GX SMP 217
1 Latias ex SSP 76
1 Girafarig LOT 94
1 Marshadow UNB 81
1 Wobbuffet PHF 36
2 Mimikyu PAL 97
```

## Trainer (30)

```text
3 Lillie's Determination MEG 119
1 Iono PAL 185
1 Raihan EVS 152
1 Penny SVI 183
1 Guzma BUS 115
3 Mysterious Treasure FLI 113
4 Fog Crystal CRE 140
1 VS Seeker PHF 109
1 Hisuian Heavy Ball ASR 146
1 Field Blower GRI 125
1 Night Stretcher ASC 196
1 Prime Catcher TEF 157
2 Float Stone BKT 137
1 Forest Seal Stone SIT 156
1 Sky Field ROS 89
1 Dimension Valley PHF 93
2 Stealthy Hood UNB 186
1 Arven SVI 166
1 Temple of Sinnoh ASR 155
1 Boss's Orders RCL 154
1 Silent Lab PRC 140
```

## Energy (12)

```text
12 Psychic Energy CRE 232
```

## Evidence and recommended next play

[Two fresh screens](agent31-lab-package.md): 36/42 and 65/76, +9 wins vs parent in each. 29/32 opponents authenticated, no qualified competent opposing policies. Not a 99.5% result. Exact reproducible 304-game baseline: v15, connectorV16, regidragoTempoV17/V19, wallRecursionV18, wallEscapeV20, thinOpeningRescue, exitToolPriority, thinDenial, drawAccess, energyPromptRepair, labPilot, wallResponse v1, rondoPassRescue. Opponent Drago v2/v3, Thorns v4, stall v1, generic elsewhere. Do not silently add the new policy modules to that result.

Prospective stack: add existing wallFirstV23, terminalGust (opt-in), not thornsWallClock on LabLean. [Thorns](agent31-thorns-wall-clock.md) and [terminal gust](agent31-terminal-gust.md) are separate paired evidence. Prioritize cross-program Fang and better opposition, no exclusive research lane. Reproduce seed-matched and fresh cohorts separately. Do not silently replace deck slots.

## Play hypotheses, not a fully solved policy

- Drago: develop backup Shadow Rider before committing exposed three-prize VMAX, keep Temple when it meaningfully denies Double Dragon Energy; use Clefairy for weakness when Fairy Zone live, or Max Geist for ordinary support targets. Silent Lab suppresses Basic abilities, including own Clefairy Fairy Zone and Wonder Tag; do not casually replace Temple. Rank32 early failures begin with no Shadow Rider V, so seek a genuine setup route while preserving engine/evolution access.
- Thorns: prioritize two Safeguard Mimikyu and sustained Ghost Eye clock, prevent gratuitous exposed VMAX prizes. Keep a legal Shadow Mist denial window or pivot before opponent is funded. Wall-first v23 had better paired results. Do not play Silent Lab while relying on Safeguard unless a concrete better line exists.
- Stall: use Ghost Eye damage counters against opposing Safeguard, preserve viable access and energy, account for deck-out clock. Penny removal of liabilities may help but the full-Bench/Penny-denial extensions did not improve paired W/L.
- Finish: before using the turn's Supporter, count remaining prizes and legal knockout targets; a held Boss plus funded Max Geist can win immediately, as rank32 diagnostic replay proved. Don't needlessly attack a one-prize active when a reachable two-prize target finishes the game.

Remaining 11 full-field losses: rank8 (1), 10 (2), 13 (1), 14 (1), 15 (1), 24 (1), 29 (1), 32 (3). Rank32 1/4 worst. These are sample outcomes, not population matchup ratings. A 95% one-sided binomial lower bound above 99.5% with zero losses would require at least 598 independent representative games, before addressing rank heterogeneity and opponent competence. Here the actual outcomes include losses and correlated designs; the bound is illustrative, not an evaluation protocol.

## Specific remaining rank32 opening failure

Rank32 seed3859634374 seat0 v2/v3 share identical initial deal: Mimikyu PAL, Trevenant & Dusknoir-GX, Float Stone, Stealthy Hood, Raihan, Arven, Shadow Rider VMAX; first draw Psychic. Going first: no legal Supporter, no V/Fog/Treasure access. Bench Trevenant, attach Energy/tools, pass. Opposing N disrupts hand. T3 first own decision hand Psychic, Latias, Forest Seal Stone, Field Blower, Raihan, VMAX, Wobbuffet; no V host for Alchemy, no legal draw engine. The following actions bench Latias/Wobbuffet, attach Energy/Seal Stone, retreat and pass. Both policies lost without developing the VMAX engine. This is one shared opening deal, not two independent failures. Avoid claiming a direct deterministic T1 rescue when none was available. A structural setup-access issue survives terminal gust repair.

Simple combinatorial ceiling (not a simulated success probability): there are 14 Basic Pokémon and 11 direct V-access cards (4 V, 4 Fog Crystal, 3 Mysterious Treasure). Conditional on a legal seven-card opening hand (at least one Basic), probability none of these 11 appears among the seven is (C(49,7)-C(39,7))/(C(60,7)-C(46,7)) = 21.20%. With first draw, multiply by 42/53: 16.80%. Adding a 12th non-Basic direct-access card while removing an unrelated non-Basic changes that narrow no-access event to (C(48,7)-C(38,7))*41/53/(C(60,7)-C(46,7)) = 14.19%. These are idealized marginal hand probabilities before opponent disruption, not opening failure rates (Treasure has discard cost, other routes can exist, mulligan extras omitted). LeanNoLab already tests fourth Treasure and underperformed overall; do not conclude the fourth is preferable from this proxy. Test different structural access packages only with fresh full games and preserved control tools.
