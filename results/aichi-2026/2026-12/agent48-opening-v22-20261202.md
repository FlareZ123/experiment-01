# v22 opening denial — paired challenger, not validated
Rank 14 seed 3479162053 seat 0: first-turn Valley + Clefairy funding and pivot cannot attack; opponent DDE/Grass enabled Dragon Laser, then Rondo only 120, then Temple discarded. Seat 1 Fog retrieved a fourth Psychic instead of a backup V when Clefairy unavailable. Both architectures lost.
v22 optional policy: early Temple while a basic-energy deficit remains; fund Shadow Mist on active V; establish alternate engine via Fog; decline premature Rondo funding; guard retreat/evolution/pass against native-valid Shadow Mist. A funded lethal Rondo overrides the denial plan. No hidden-deck reads outside authorized ChooseCardsPrompt. Existing v19/v21 defaults unchanged. 
Test: identical two lists, baseline v21 vs v22, both seats, 3 diagnostic and 6 new rank/seed pairs, 72 attempts. Fresh seed constants are predetermined, not claimed random. Results pending. Caveat: apexMissing is a conservative energy approximation, not a full legality oracle; native action validity still governs execution. This does not resolve other matchup failures or qualify a deck.

## Completed v22 native result
[Run 46941359866](https://github.com/FlareZ123/experiment-01/actions/runs/46941359866), commit 8d24025a0ccaa22932ec466718e5d75dd81b7590. Artifacts diagnostic 15638052907, fresh-a 15639738425, fresh-b 15640133560. All 72 terminal.

|Rank|Seed|CP v21|Dual v21|CP v22|Dual v22|
|---:|---:|---|---|---|---|
|10|1738568319|WL|WL|WL|WL|
|12|3460882927|WL|WL|WL|WL|
|14|2015843981|WW|WL|WW|WL|
|18|2536087319|WL|WW|WL|WW|
|21|4006308919|LW|LW|LW|LW|
|32|335089121|WW|WL|WW|WL|
|**Fresh**||8/12|7/12|8/12|7/12|
|14|3479162053|LL|LL|WL|LL|
|21|3479162053|LL|LW|LL|LL|
|32|3479162053|LL|LW|LL|LW|
|**Diagnostic**||0/6|2/6|1/6|1/6|

**Do not promote v22 as a general improvement.** Rank14 seat0 CP T7 loss -> T11 win: T1 Temple+Fog+P to V, T3 Shadow Mist, T5 Rondo, then six prizes. Rank21 seat1 Dual v21 T8 win -> v22 T12 loss: T2 early Temple, Fog backup V, Shadow Mist. T4 v22 rejects active evolution and attacks Shadow Mist instead; T6 evolves too late and passes, opponent takes Timeless/Apex sequence. v21 evolved active T4, funded Max Geist by T6. Narrow repair v24 explicitly evolves a legal benched V before the active-evolution veto can consume the turn; test both decks against v21 on diagnostic and fresh blocks. v24 is opt-in and not validated; preserves v22 historical replay. It does not claim that early denial always dominates fast engine development.
