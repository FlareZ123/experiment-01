# Fresh Path/Gear combination comparison

Fresh eight-rank cohort (distinct seeds), all 48 terminal. V16RT 13/16, Gear and Path/Gear 11/16. Combination helped rank13 vs Gear but regressed rank6, did not fix rank18 or rank30. No promotion.

[Native run 47821893728](https://github.com/FlareZ123/experiment-01/actions/runs/47821893728), artifact 16061296953; research commit c4f63090ad734e248a086dc808a78b88aa887eeb; Twinleaf pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. All outcomes preserved as compact public/actor-safe summary, no hands or hidden zones. Both seats per cell. 

|Variant|Wins|Terminal|Attempted|Errors|Deck fingerprint|
|---|---:|---:|---:|---:|---|
|v16rt|13|16|16|0|070eaab13fa41a81edace3809266d7b8729af530bcd87fddf99db86494768c3c|
|v23g|11|16|16|0|dbb4a93fa7fd05485825238ab6da74151eb4bd9d5bb8864d86946711a5be23a2|
|v24pg|11|16|16|0|b4763ece29e6deb1e643ba8d76e2388fa500b50c0417e76556a31f98af2ee613|

|Rank|Opponent policy|v16rt|v23g|v24pg|
|---:|---|:---:|:---:|:---:|
|1|agent48-shadow-rider-engine|WW|WW|WW|
|3|agent48-source-stall|WW|WW|WW|
|6|agent48-thorns-v4|WW|WW|LW|
|10|agent48-regidrago-v6|WL|WL|WL|
|13|agent48-regidrago-v6|WW|WL|WW|
|18|agent48-regidrago-v6|WW|LL|LL|
|30|agent8-rank30-engine2|LL|LW|LW|
|31|generic native (weak baseline)|WW|WW|WW|

Paired changes (rank/seed/seat):
- v23g: 1 rescues (30/3368386558/1); 3 regressions (13/3771862990/1, 18/2543281975/0, 18/2543281975/1); 16 terminal pairs.
- v24pg: 1 rescues (30/3368386558/1); 3 regressions (6/2811815064/0, 18/2543281975/0, 18/2543281975/1); 16 terminal pairs.

No statistically qualified win rate. Do not pool repeated baseline cells as independent observations.
