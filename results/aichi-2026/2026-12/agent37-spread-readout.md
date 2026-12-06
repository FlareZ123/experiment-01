# Agent 37 — distributed opening energy screen

[Native run 47654125051](https://github.com/FlareZ123/experiment-01/actions/runs/47654125051), [readout](agent37-spread-readout.json), [registration](agent37-spread-plan.md). 96/96 terminal, all native controls passed (both seats: Mew can allocate two, Voltorb distinct two, Cresselia concentrated three). Six arms, 16 fresh cells each.

| Arm | Wins | Losses | Paired gain/loss vs baseline | Actual early acceleration |
|---|---:|---:|---:|---:|
| LabLean | 11 | 5 | — | 0 |
| Shining Mew generic | 12 | 4 | 1/0 | 0 |
| Shining Mew custom | 11 | 5 | 1/1 | 2 |
| Cresselia custom | 12 | 4 | 1/0 | 3 |
| Voltorb generic | 11 | 5 | 2/2 | 0 |
| Voltorb custom | 11 | 5 | 2/2 | 0 |

All actual acceleration attacks T3, none T2; all selected energies went to one target, even Mew, due to public position/score. Mew custom actively regressed rank10 seed4034295736 seat0 where it pivoted and paid for Legendary Guidance; generic won. Cresselia's single gain vs baseline is rank29 where pure-Thorns guard disables acceleration; its three actual attacks each attach one (T3), not its three-energy T2 effect. Voltorb never executed Cheerful Charge, and two Nest slots caused two rank10 regressions. Mew generic gains rank21 without acceleration, no claim of mechanism. Rank6 control used generic source (rank6 thorns-v4 not passed in this runner); all arms won those two cells. No promotion; disfavor proactive T3 pivot absent a strong next-turn conversion and no loss of existing attack. Source-aware correction for Belt not relevant to these decks. The intended acceleration path remains low-incidence.

## Access model

Reproduce: `python3 scripts/agent37-spread-access.py` (NumPy; seeded grouped uniform random permutations). 300,000 pre-mulligan 60-card permutations per mode, 258,499 valid seven-card Basic openers. First seven then six face-down prizes then one draw; no opponent mulligan draw, no disruption. Tech route requires a Rider V, and Voltorb additionally another V or Clefairy. Psychic funding for Mew/Cresselia. Fog/Nest cards assigned to non-prized required cards, free pivot assumes a held Latias or Float Stone, Arven permits at most one Item and one Float Stone in the going-second line. Omits paid Treasure/FSS, Wonder Tag, draw and opposing locks; no hidden knowledge in live pilot. Conditional access, not game success or a formal upper bound. Values from local execution:

| Route | Mew/Cresselia | Voltorb |
|---|---:|---:|
| Tech in legal opening seven | 13.52% | 13.52% |
| Starting tech + required access (held/Fog/Nest) | 7.75% | 5.87% |
| Including held Latias/Float pivot | 12.74% | 8.24% |
| Including single Arven Item/Float route | 18.98% | 13.51% |

Zero-energy attack does not offset the extra target and restricted search requirements in this modeled configuration. Avoid spending additional slots on Grass-type opener access absent real T2 settlements.
