# Fixed Compact: Thorns clock/exit policies mixed; frontier inactive

Native run [47589342123](https://github.com/FlareZ123/experiment-01/actions/runs/47589342123), commit 97d689e62b7f07138f7a3707500ffbad219f38f6. 48/48 terminal and full traces, unchanged 60. Artifacts 15962495058, 15962122032, 15962117091, 15961848527, 15961694076, 15961338489, 15961313775, 15961234144.

| Cohort | Baseline | Clock + exit | Plus frontier |
|---|---:|---:|---:|
| Diagnostic | 1/2 | 2/2 | 2/2 |
| Fresh | 12/12 | 11/12 | 11/12 |
| Off-archetype control | 1/2 | 1/2 | 1/2 |

| Rank / seed / seat | Cohort | Baseline / clock+exit / frontier | Turns |
|---|---|---|---|
| 6 / 1769654063 / 0 | fresh | W / W / W | 24 / 24 / 24 |
| 6 / 1769654063 / 1 | fresh | W / W / W | 15 / 15 / 15 |
| 6 / 2098720146 / 0 | fresh | W / W / W | 33 / 31 / 31 |
| 6 / 2098720146 / 1 | fresh | W / W / W | 36 / 36 / 36 |
| 14 / 2345691837 / 0 | control | W / W / W | 12 / 12 / 12 |
| 14 / 2345691837 / 1 | control | L / L / L | 17 / 17 / 17 |
| 24 / 1385697301 / 0 | fresh | W / W / W | 20 / 20 / 20 |
| 24 / 1385697301 / 1 | fresh | W / W / W | 29 / 25 / 25 |
| 24 / 2545766149 / 0 | fresh | W / W / W | 37 / 62 / 62 |
| 24 / 2545766149 / 1 | fresh | W / W / W | 32 / 42 / 42 |
| 29 / 144678906 / 0 | fresh | W / L / L | 47 / 83 / 83 |
| 29 / 144678906 / 1 | fresh | W / W / W | 42 / 48 / 48 |
| 29 / 2797556776 / 0 | diagnostic | L / W / W | 46 / 45 / 45 |
| 29 / 2797556776 / 1 | diagnostic | W / W / W | 42 / 34 / 34 |
| 29 / 3270100127 / 0 | fresh | W / W / W | 41 / 44 / 44 |
| 29 / 3270100127 / 1 | fresh | W / W / W | 53 / 30 / 30 |

Diagnostic rank29/2797556776 seat0 recovery: native Shadow Mist extended from turns3/5/7 to 3 through25 every own turn. Held attack denial through turn25, Ghost Eye turn27 onward, source's first Volt Cyclone delayed T24→T30, only one attack; own Penny turn43 and turn45 removed two liabilities. Prize win turn45 vs loss turn46. Fresh rank29/144678906 seat0 regression: early FSS→Penny at turn7, forced early pivot T9, repeated wall funding, and much slower attack clock, own deck-out T83 with 2 prizes left vs baseline prize win T47. The new outer frontier emitted zero actions in all games, so there is no evidence about its causal value. Reject combined clock+exit and frontier for general promotion. Isolate preserve-Mist boundary from proactive resource search/funding/pickup; keep default until fresh evidence. No qualification.
