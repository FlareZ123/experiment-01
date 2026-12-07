# Fresh hard-rank wall/gust policy ablation

Original RT 14/20, RTW 13/20, RTWG 14/20. W regresses rank20 seat0; WG differs from W at rank21 seat1 despite zero explicit Prize-upgrade gust intents. Do not attribute that difference to successful gust execution; potential probing/state/RNG interaction or other policy effect is unresolved. Same fixed deck and source fingerprints; no policy promotion.

[Run 47823239786](https://github.com/FlareZ123/experiment-01/actions/runs/47823239786), artifact 16061337400; research 8bdbe13c2a394f0917e40ec8c0e2acaf95e63b8a; Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Fresh decorrelated seed base 3169747811, ten authenticated hard ranks, both seats, same native source policies. Summary-only capture; no private hands/decks/prizes.

|Variant|W/terminal|Attempts|Wall selections|Explicit upgrade gusts|Fixed deck hash|
|---|---:|---:|---:|---:|---|
|v16rt|14/20|20|0|0|070eaab13fa41a81edace3809266d7b8729af530bcd87fddf99db86494768c3c|
|v16rtw|13/20|20|5|0|070eaab13fa41a81edace3809266d7b8729af530bcd87fddf99db86494768c3c|
|v16rtwg|14/20|20|5|0|070eaab13fa41a81edace3809266d7b8729af530bcd87fddf99db86494768c3c|

|Rank|Original RT|v16rtw|v16rtwg|
|---:|---|:---:|:---:|
|6|WW|WW|WW|
|10|WW|WW|WW|
|13|LW|LW|LW|
|14|WW|WW|WW|
|18|WW|WW|WW|
|20|WL|LL|LL|
|21|WL|WL|WW|
|29|LW|LW|LW|
|30|WL|WL|WL|
|32|WL|WL|WL|

- v16rtw: no rescue(s); 20/1283121177/0 regression(s) relative to RT.
- v16rtwg: 21/3300858316/1 rescue(s); 20/1283121177/0 regression(s) relative to RT.

Developmental only, not qualified. No promotion.
