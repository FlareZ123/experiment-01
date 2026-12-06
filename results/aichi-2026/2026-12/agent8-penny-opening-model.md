# Penny replacement: exact opening access trade-off

Reproduce: python simulation/twinleaf/2026-12/agent8-penny-opening-model.py. Conditional on legal initial seven and one first draw, uniform deal, no opponent mulligan bonus, no turn draw/search beyond the stated direct connectors. 4 Rider V, 4 Fog Crystal, 3 Mysterious Treasure count as direct engine access; Nest adds one more. Treasure cost, actual search availability, lock, and support effects omitted; these are not realized setup rates.

| Fixed deck | Mulligan probability | No direct Rider access after first draw (conditional legal opening) |
|---|---:|---:|
| LabLean | 13.8591% | 16.7979% |
| Nest-only | 13.8591% | 14.1864% |
| Azelf | 11.7501% | 17.0383% |

Azelf lowers mulligan probability by 2.109 points but slightly increases the conditional direct-engine absence event (more non-engine Basics can make a weak hand legal). Nest directly lowers the latter by 2.612 points. Neither mechanism alone establishes wins.

For Azelf's V2 pilot, an exact multivariate seven-card + first-draw calculation with distinct Fog payments for Azelf, V and fuel (Psychic or Dimension Valley) yields 27.2895% with those hand resources, or 25.1486% after exact correction for Azelf/all four V copies being Prized when search is required. This is BEFORE mobility, opponent target, item/stadium locks, search sequencing, and the legal first-turn-going-second condition. Only 4.9458% have all three directly without Fog. Equally weighted first/second, the narrow Fog-only resource route is at most 12.5743% before mobility/target constraints; not a hard bound on all possible game lines, because draw Supporters, Treasure and other search routes are omitted. The model helps explain why zero actual abductions is plausible, but cannot attribute the observed six matched gains to the attack. Preserve Girafarig and avoid sacrificing additional slots merely to force Azelf activation. Compare the two mutually exclusive replacements in pending native panel.
