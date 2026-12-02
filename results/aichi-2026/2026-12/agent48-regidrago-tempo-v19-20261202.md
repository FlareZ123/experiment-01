# v17 actual results and v19 tradeoff repair (2026-12-02)

Run [46907263623](https://github.com/FlareZ123/experiment-01/actions/runs/46907263623), pinned research SHA 588cb7910c1e60c83773832396320b4320ef950c. All 56 rows terminal; no exceptions. Artifact 15618943442 diagnostic; 15618308621 fresh A; 15617759073 fresh B; 15619078231 fresh C; 15617809766 control. Letters = candidate physical seat 0,1.

| Rank | Seed | v16 | v17 |
|---:|---:|---|---|
|10|580314927|WW|WW|
|10|651506952|LW|LW|
|10|2477863821|LW|WW|
|12|2477863821|WW|WL|
|13|2477863821|WW|WL|
|14|2477863821|LW|WL|
|18|2477863821|LW|WL|
|20|2477863821|WL|WW|
|21|2477863821|WW|WW|
|27|2477863821|WW|WW|
|32|2477863821|LW|LW|
|3|2477863821|WW|WW|
|6|2477863821|LW|LW|
|7|2477863821|WW|WW|

Both 21/28 overall; both 13/18 fresh Drago; 4 loss→win and 4 win→loss, 5/6 controls both with identical native trajectories. No promotion of v17 as universally stronger. Fresh seed shares candidate opening across ranks, so the results are correlated, not 18 independent samples. All fresh blocks had firstTurnSlot=1. Gains on 10/14/18 seat0 and 20 seat1; losses 12/13/14/18 seat1. Original diagnostic rank10 seat0 takes two prizes in v17 instead of zero, still loses T11.

## Specific regression

Rank12, 14, 18 seat1 all v17 T9 switch Temple of Sinnoh to Dimension Valley to fund one-Energy Clefairy, then pivot and attack respectively Tapu Lele-GX, Oricorio-GX, Latias ex for no prizes. Opposing benched Regidrago had visible DDE + one Grass (12/18) or three DDE (14). Temple removal restores Apex funding; the opponent immediately exploits it. Native v16 kept the Temple-denial window longer. Not a simple going-first rule; it is a visible board/energy exchange.

v19 adds a conservative Temple guard while DDE would reduce the number of missing Apex energy units and the unlocked attacker is at most one unit away. It avoids spending FSS on Valley in this window. A generic retreat to Clefairy against a non-Dragon which cannot be KO'd is also discouraged if a usable or protected active already exists and an Apex threat is visible. Root-boundary fallback uses a native-valid existing attack or passes. This may sacrifice other favorable setup; test on held-out seeds. No seat/rank/seed-specific policy code. The policy's Boss route converts an active ready Rondo into a KO of a benched Dragon, with mandatory target prompt validation.

New fixed-60 dual Clefairy/Boss candidate: -Teammates, -one Mysterious Treasure, +second Clefairy ex, +Boss's Orders. In general two copies of a particular card jointly prized in six of 60 is 0.847%, compared to 10% for a singleton (unconditional uniform prizes); actual mulligan/start conditioning differs. A second Clefairy also permits successive Rondo attackers after KO. Boss provides a direct gust without mandatory self-switch, a concrete limitation of existing Guzma/Prime Catcher package. No assurance of improved all-field strength. Compare v17 baseline, v19 unchanged sixty, v19 variant in 3 diagnostic and 12 fresh blocks, both seats, 90 attempts; all nine Drago plus three controls. Existing v17 unchanged when v19 false.
