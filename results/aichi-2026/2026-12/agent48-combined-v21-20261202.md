# Agent48: v19/v20 outcomes and combined v21 architecture test — 2 December 2026

Consumed all nine native artifacts, rather than rerunning the completed experiments. All 178 games terminal, no exceptions. Engine a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Developmental opponents, not competitive qualification.

## Regidrago v19: retain policy, advance dual Clefairy to a broader test

[Run 46910124051](https://github.com/FlareZ123/experiment-01/actions/runs/46910124051), research 72f16bbada9d733d8a9142c73458852b5e0ff5b7. Artifacts 15621361851 diagnostic, 15620277683 fresh A, 15621771396 fresh B, 15622200596 fresh C, 15622105884 controls. Seat pairs are candidate seat 0,1.

| Rank | Seed | CatchPenny v17 | CatchPenny v19 | DualClef v19 |
|---:|---:|---|---|---|
|12|2477863821|WL|WW|LW|
|14|2477863821|WL|WW|LW|
|18|2477863821|WL|WW|WW|
|10|3479162053|WW|WW|WL|
|12|3479162053|WL|WL|WW|
|13|3479162053|WL|WL|WW|
|14|3479162053|LL|LL|LL|
|18|3479162053|WW|WW|LW|
|20|3479162053|WL|WL|WW|
|21|3479162053|LL|LL|LW|
|27|3479162053|WL|WL|WW|
|32|3479162053|LL|LL|LW|
|3|3479162053|WW|WW|WW|
|6|3479162053|WL|WL|WW|
|7|3479162053|WW|WW|WW|
|Total /30||16|19|22|

Unchanged v19 improves all three selected diagnostic losses without any control or fresh-block outcome reversal. On 18 fresh Drago attempts v17/v19 win 8, DualClef wins 12 (six rescues and two reversals). DualClef loses two previously won diagnostic seat0 games and is not yet a nomination; it is a serious architecture challenger. Fresh rank14 remains 0/2 for all arms, rank21 and 32 seat0 remain losses.

## Wall escape v20: retain actual connector conversion

[Run 46911157147](https://github.com/FlareZ123/experiment-01/actions/runs/46911157147), research aaef5e9d86632b155ac862b8f48d14987f1f8e9d. Artifacts 15624055083 diagnostic, 15622296644 fresh Thorns, 15623890056 controls A, 15622026884 controls B.

| Rank | Seed | CatchPenny v18 | CatchPenny v20 | Cassius v20 | Tate v20 |
|---:|---:|---|---|---|---|
|6|651506952|LW|LW|WW|WW|
|24|3960438761|WL|WW|LW|WW|
|6|4203815729|WW|WW|WW|WW|
|24|4203815729|WW|WW|WW|WW|
|29|4203815729|WW|WW|WW|WW|
|1|4203815729|WW|WW|WW|WW|
|10|4203815729|WW|WW|LW|LW|
|12|4203815729|WW|WW|LW|LL|
|3|4203815729|WW|WW|WW|WL|
|7|4203815729|WW|WW|WW|WW|
|9|4203815729|WW|WW|WW|WW|
|Total /22||20|21|19|18|

Rank24 seed3960438761 seat1: v18 deckout loss T69 (remaining prizes seat0/1 = 1/6) becomes v20 T31 six-prize/boardout win (1/0). Native audit demonstrates T9 Star Alchemy→Guzma→wall; T15 Arven→Field Blower + Float Stone→remove own active VMAX Tool→attach Float→retreat to wall. This is executed connector conversion, not search connectivity. Rank6 diagnostic seat0 still loses deckout. Cassius/Tate both rescue it but lose previously won fresh Drago games; neither promoted.

## Next experiment: combined policy, unchanged decks

The existing runner supports independent v19 and v20 flags; v20 is an outer wrapper activated by an actual visible pure-Thorns board with a benched wall, whereas v19 activates on visible Drago/Latias hints. Combine without rewriting or switching decks mid-game. Compare CatchPenny v19, CatchPenny v20, CatchPenny v21 (both overlays), and DualClef v21 on identical blocks. Candidate policies not informed of rank or seed; opponent pilots identical within block (specialized Thorns v4, Drago v1, stall, otherwise generic). 16 independently CSPRNG-selected fresh rank seeds crossed with both physical seats, 3 diagnostic rank/seed pairs, 152 attempts. Full state traces requested on fresh ranks 7,9,14,21 and historical 6,24; compact complete game ledgers on others. Actual first player recorded, no missing rank invented. No claim that these policies are competent or the 99.5% target is met. Analyze fresh and diagnostic cohorts separately and inspect common failures before selecting a candidate.

## Completed v21 native comparison

Run [46939174789](https://github.com/FlareZ123/experiment-01/actions/runs/46939174789), research commit db8a73e198370b1c29c0df64dabdf6df677c1bd5, completed success. All 152 attempts reached terminal states. Artifact IDs: drago-a 15638933292; drago-b 15637722382; drago-c 15639596587; thorns 15640062026; control 15640047312; diagnostic 15639142488. W/L pairs ordered candidate seat 0,1. Fresh blocks have separate predetermined rank seeds; diagnostics are not held out.

| Rank | Seed | CatchPenny v19 | CatchPenny v20 | CatchPenny v21 | DualClef v21 |
|---:|---:|---|---|---|---|
|1|2351612338|WL|WL|WL|WL|
|3|656472319|LL|LL|LL|WL|
|6|1110998460|LL|LL|LL|LW|
|7|806266773|WW|WW|WW|WW|
|9|1469307699|WW|WW|WW|WW|
|10|2461232379|WL|WL|WL|LW|
|12|4195141543|LW|WW|LW|WW|
|13|3741303002|WL|LL|WL|WW|
|14|2873362961|WL|WL|WL|WW|
|18|3054171345|WW|WL|WW|WL|
|20|960648530|WL|WL|WL|LW|
|21|1932235736|LW|LW|LW|WW|
|24|3954046504|WW|WW|WW|LW|
|27|1586565427|WW|WW|WW|WW|
|29|668123579|LW|WW|WW|LL|
|32|1963898469|LW|LL|LW|LL|
|**Fresh**||**19/32**|**18/32**|**20/32**|**21/32**|
|6|651506952|LW|LW|LW|LW|
|14|2477863821|WW|LW|WW|LW|
|24|3960438761|LL|WW|WW|WL|
|**Diagnostic**||**3/6**|**4/6**|**5/6**|**3/6**|

Fresh Drago: v19 11/18, v20 9/18, combined 11/18, dual 13/18. Fresh Thorns: combined CatchPenny 4/6, dual 2/6. Combined v21 avoids parent-policy regression in these outcomes but there is no evidence of near-perfect win rate. Do not select DualClef on a Drago-only panel; control and Thorns losses are real. On the fixed CatchPenny deck, combined policy is the current developmental comparator. No candidate nomination. Full field still not tested under this policy, and 23/25/28 still missing.

Next executable experiments: [v22 opening denial](agent48-opening-v22-20261202.md), [fixed opening architecture](agent48-dual-setup-20261202.md), [v23 wall first](agent48-wall-first-v23-20261202.md). Their hypotheses arise from game trajectories, not theoretical graph connectivity. No unsupported competitive estimate.
