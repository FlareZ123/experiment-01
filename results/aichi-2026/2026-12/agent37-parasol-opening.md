# Parasol opening opportunity: exact without replacement

This is route-specific availability, not AMR or gameplay success. Conditional on legal initial seven (at least one Basic), no mulligan bonus, one ordinary turn draw after setting six prizes. Choose Mimikyu Active if present in seven. Direct core access = Shadow Rider V in eight cards or held Fog Crystal with at least one Shadow Rider V outside prizes. Going-first shield must be held; going-second route permits Arven to fetch Parasol and, if necessary, Fog Crystal jointly. Prize exclusions integrated via inclusion-exclusion conditional on eight known cards. Arven assumes legal use and no supporter contention. Mysterious Treasure, Forest Seal Stone, Wonder Tag, free pivots and other routes excluded. No opposing Tool removal or ability suppression modeled. Not an overall upper/lower bound on actual success.

| Structure | Wall in opener | Wall + shield going first | Wall + shield + core going first | Wall + shield going second | Wall + shield + core going second |
| --- | ---: | ---: | ---: | ---: | ---: |
| Core (2 wall/2 Parasol/2 Arven) | 26.45% | 5.99% | 3.68% | 10.73% | 8.95% |
| Dense (3/2/2) | 36.62% | 8.35% | 5.15% | 14.93% | 12.48% |
| Dense + wall (4/2/2) | 45.27% | 10.38% | 6.43% | 18.56% | 15.53% |
| Dense + Parasol (3/3/2) | 36.62% | 11.87% | 7.36% | 17.79% | 14.34% |
| Dense + Arven (3/2/3) | 36.62% | 8.35% | 5.15% | 17.69% | 15.55% |
| Dense + all (4/3/3) | 45.27% | 14.75% | 9.19% | 25.17% | 21.48% |

Hypothetical density rows replace unmodeled cards, not proposed fixed decks. The going-second joint route increases 3.07 pp by adding one Arven versus 1.87 pp by adding one Parasol; going-first trade-off reverses. Connector density and pivot lines, not merely Tool count, determine incidence. Current custom policy does not proactively select initial wall; report observed settled opportunity separately. Do not equate opening availability with match recovery.

Card-list archive confirms Big Parasol DAA 157, Arven SVI 166 and Mimikyu PAL 97 marked Expanded Legal, and parent LabLean passed repository printing audit. No full revised manifest legality audit claimed.

Reproduce: `python3 scripts/agent37-parasol-opening.py`. Native workflow [47650903959](https://github.com/FlareZ123/experiment-01/actions/runs/47650903959), research 5b7f86acac14b402f7974a7f77c5c1472a6c855a, queued at preparation.
