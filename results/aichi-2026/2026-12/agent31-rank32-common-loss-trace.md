# Rank-32 common-loss traces: two distinct tempo/energy failures

## Question

Why do all three candidate lists lose both seats against rank 32 in the 174-game available-field screen?

## Evidence

- Original screen: [workflow 47331872500](https://github.com/FlareZ123/experiment-01/actions/runs/47331872500), seed `1642549835`, rank 32, both seats.
- **Candidate seat 0:** the opening has two Shadow Rider Calyrex V and three Psychic Energy. It establishes Clefairy but does not evolve a VMAX. It attacks with Full Moon Rondo on turn 3 without taking a prize, then uses Shadow Mist on turns 5 and 7. The source's Budew attacks Itchy Pollen on turn 2 and its Regidrago VSTAR begins Apex Dragon on turn 4, continuing through turn 8. The candidate never converts its early board into meaningful prize pressure before the source's three Apex attacks.
- **Candidate seat 1:** the source opens Silent Lab. The candidate removes it with Sky Field on turn 2, plays Iono and evolves Shadow Rider VMAX, but has only one Psychic Energy and passes without attacking. It adds another VMAX/other bench pieces on turn 4 and passes again. The source attacks with Apex Dragon on turns 5, 6, 8 and 10; by the candidate's first Full Moon Rondo on turn 7, the source has already taken a three-prize swing. The candidate's first Full Moon Rondo is not until turn 7.
- Both seats lose all six prizes. These are not identical failures: seat 0 is an early prize/energy race into Budew plus Apex; seat 1 is an ability-lock recovery and energy-conversion failure after Silent Lab.

## Interpretation and next tests

Do not collapse these into one generic "need more energy" diagnosis. For seat 0, inspect whether the turn-3 Rondo line can be converted into a meaningful KO or whether the deck needs a different early pressure plan; test against the source's already-funded Drago rather than assuming Shadow Mist will stop attached DDE. For seat 1, inspect whether the T2 Sky Field/Iono sequence can produce a second Psychic Energy and an actual attack before passing; compare a legal alternative sequence and then a general actor-visible policy.

Replay both historical seats as mechanism diagnostics, then use fresh rank-32 seeds in both seats. Include rank10/21 Drago and rank22 basic-energy controls so any new acceleration or denial rule is tested for transfer and regression. This is one seed per seat, not a matchup-rate estimate.
