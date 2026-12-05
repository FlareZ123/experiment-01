# Rank-22 common-loss trace: Shadow Mist is misapplied against basic-energy control

## Question

Why did LabLean, LeanGlasses and LeanHoopa all lose rank 22 seat 0 in the 174-game available-field screen, despite being structurally different candidate lists?

## Evidence

- Original screen: [workflow 47331872500](https://github.com/FlareZ123/experiment-01/actions/runs/47331872500), seed `3637844700`, rank 22, candidate seat 0, opponent seat 1.
- The exact 60-card source list is the rank-22 Absol/Garbodor archetype in `results/aichi-2026/full-decklists.json`. Its energy package is basic Lightning and Darkness; it contains no Special Energy.
- All three candidate traces have the same opening attack sequence:
  - candidate attacks with active Shadow Rider Calyrex V using **Shadow Mist** on turns 2, 4 and 6;
  - no prizes are taken in those attacks;
  - source uses Budew's Itchy Pollen on turn 3, Crobat V's Venomous Fang on turns 5 and 7, then Vikavolt V's Paralyzing Bolt from turn 11 onward;
  - candidate does not begin using Full Moon Rondo until turn 8, after the source has already taken two prizes; source eventually takes all six.
- Each game ends after 27 turns with the candidate at six prizes remaining and the source at zero. The same candidate attack sequence occurs in LabLean, LeanGlasses and LeanHoopa despite their different lists.

## Interpretation

This is a common **candidate-policy** failure, not evidence that the three decklists independently lack a card. Shadow Mist's Special-Energy denial has no target in this opponent's list. The pilot spends three attacks on a low-pressure line while the source establishes its item-lock/poison tempo and then Paralyzing Bolt. The same line across all three candidates strongly suggests a shared attack-selection heuristic is the first thing to test.

## Hypothesis and next experiment

Add an actor-visible Shadow Mist gate: use its denial line only when a Special Energy is visible in play/discard or the revealed opponent strategy gives a credible Special-Energy target; otherwise prioritize an offensive attack or setup line. This must not use hidden opponent hand/deck information. Keep decklists fixed for the first policy comparison.

Replay this historical rank-22 cell as a mechanism diagnostic, then compare baseline vs gated attack policy on fresh rank-22 seeds in both seats. Include rank 10/32 Regidrago as a pressure control so a change that improves the basic-energy matchup does not silently sacrifice the Special-Energy matchup. Record paired rescues, regressions, retained wins and persistent losses separately. Do not infer a win-rate estimate from the single historical seed.

This trace supports a targeted policy hypothesis only; it does not establish that the gate is correct or that a deck has been improved.
