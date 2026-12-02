# Direct Fang: paired V8T and Vessel architecture results (2026-12-02)

**Developmental only.** No competent-paper-field win-rate estimate. Unknown Aichi ranks 23,25,28 remain excluded; rank7 and rank9 use weak generic policy in these two historical runs. The exact candidate list is fixed within each arm; same seed across ranks intentionally correlates initial card order and is not independent across rank rows.

## Same-list V8R vs V8T
Run [46961425124](https://github.com/FlareZ123/experiment-01/actions/runs/46961425124), artifact 15648927302, SHA256 3d7356972f9440dce2ebefe14882d0c7f718d46051ead333037e132a5a280761, research SHA 88608339f3a50c5b061a602045847b09edf15300, Twinleaf a9905a76a6c4103ba4b6cb9a49e86bad795c5c05, cap350. Same V8 physical list and same source opponent/seed/seat pair.
 
| Arm | W | L | Cap | Error | Six-Prize wins |
|---|---:|---:|---:|---:|---:|
| V8R |14|8|5|1|13|
| V8T |14|8|6|0|13|

Each cell below is V8R/V8T, seats 0 and 1 respectively.

|Rank|580314927 seat0|seat1|180385479 seat0|seat1|
|---:|---|---|---|---|
|1|WW|WW|WW|WW|
|7|CC|CC|CC|CC|
|9|LL|EC|WW|WW|
|10|WW|WW|LL|LL|
|18|WW|WW|LL|WW|
|21|LL|WW|LL|WW|
|32|CC|LL|LL|WW|

No changed terminal win/loss classifications. V8T executed three Ghost Eye cleanup declarations, zero split-Fang, zero new open-target gusts, and avoided seven first-player expiring TM proposals. One rank9 AttachEnergyPrompt error became a cap, not a win. Historical rank32 seat1 regression was NOT rescued in this run. New paired trace shows early two prizes, then only Gnaw after turn11, no subsequent Super Fang. Do not select V8T on aggregate superiority.

### Actual fresh-seed shared failure: setup, not only endgame
Rank10 seat0 180385479 both lose at turn9 with zero prizes taken. Bunnelby starts Active, own T1 Poffin selects Rattata/Trubbish and Capture gets reserve Rattata. Budew item locks T2; own T3 evolves one Raticate but attacks Burrow with Bunnelby. Opposing Apex Dragon starts T4 then GX extra turn and spread: two further own Gnaw attacks cannot keep up. No Garbodor, no paid Fang before end. Rank21 seat0 same seed: repeated early fuel-preservation passes T3,5,7,9,11, first Garbodor T13, first Stadium T15, only Chase Up, then opponent six prizes at T18. This is a material deck-construction bottleneck: G&H does not fetch the needed Darkness evolution and paying two discards can be unrealistic; both axes must be available together.

## Direct Nincada-Shedinja (V13T)
Exact sixty: [V13](../../decks/2026-12/agent13/direct-fang-v13-vessel-60.json), replaces Bunnelby and Cynthia & Caitlin with Nincada LOT29 and Shedinja LOT95. Uses existing scoped Vessel paper correction; no Zoroark. Same V8T policy plus opt-in direct Vessel.
Run [46962768810](https://github.com/FlareZ123/experiment-01/actions/runs/46962768810), artifact 15649527332, SHA256 d60963312ed30394ad0cd2fc0f294d1b3cd99c51ed48ce2179d4d11dd73daaf3; research SHA 9dfafc78b498ba254db1c3624eb599e27918f6cc, same Twinleaf, seed97595183, 14 attempts each. 

|Arm|W|L|Cap|Error|Six-Prize wins|
|---|---:|---:|---:|---:|---:|
|V8T|5|8|1|0|3|
|V13T|6|6|2|0|5|

|Rank|seat0 V8T/V13T|seat1|
|---:|---|---|
|1|WW|CL|
|7|LC|LC|
|9|WW|WW|
|10|LW|LL|
|18|WL|LL|
|21|LW|LL|
|32|WW|LL|

Vessel declared three times (rank7 seat0, rank9 both seats), actual native public attack boards show Shedinja attached as Tool to Raticate; no demonstrated causal prize reduction in the two rescued rank10/21 games (zero Vessel declarations). In rank9 seat0 Shedinja survived attached through switching, and rank9 seat1 attached Rat attacks Super Fang. The 1-win difference cannot justify preferring the package: two deck changes alter deals, independent source-rank seeds still needed. Rank7 caps remain unresolved even with prize-denial tools.

## Next material arms
- V14U exact [60](../../decks/2026-12/agent13/direct-fang-v14-endurance-60.json): 2 VS Seeker and Special Charge replace one G&H, Bunnelby, C&C. Opt-in utility pilot 7193080c6 uses public discard donors for Get Lost, Rototiller and low-deck control; explicit mobility and two-axis Supporter recovery; eight pure helper assertions passed. Both arms can run same utility pilot; rank3/7 subsequent sweeps use existing Agent48 source-stall pilot (not directly comparable with prior generic rows).
- V15P exact [60](../../decks/2026-12/agent13/direct-fang-v15-piers-60.json): 4 Piers replace 2 G&H, 1 Tag Call, C&C. Piers DAA165 searches any Energy and Darkness Pokémon without discard; Rattata/Raticate/Trubbish/Garbodor/Bonnet/Poochyena/Mightyena are Darkness. Native pilot 79455f51 adds complementary selection and explicit Supporter choice. Retain two G&H plus one Tag Call for Stadium/Tool search. Run 46963923579 started (40 attempts, diagnostic seed180385479 plus fresh2201947034, ranks1/10/18/21/32 both seats). Results pending at this checkpoint, no claimed improvement.
