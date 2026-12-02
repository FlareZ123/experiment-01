# Catcher/Penny fixed 60 wins mobility-package screen; two mechanism-level losses (2026-12-02)

Run [46847468321](https://github.com/FlareZ123/experiment-01/actions/runs/46847468321), source commit bad6daba2496fbcfc1abd64447af97c7a4f20d29, native pin a9905a76a6c4103ba4b6cb9a49e86bad795c5c05. Read both seat summaries and the actual decision and public-board ledgers of the two Catcher/Penny losses. All 64 attempts reached a native terminal outcome. Candidate/physical seat and original source lists unchanged in each matched block; v14 Wall2 and v15 Wall2 were identical in all 16 outcomes, including terminal type and turn. The two-card challenger is [Catcher/Penny](agent48-wall2-catcher-penny-v1.json), not a final nomination.

| Original rank | Seed | Opponent pilot | Wall2 v15 | Catcher/Penny v15 | Catcher/Switch v15 |
|---:|---:|---|---|---|---|
|2|651506952|generic|WW|WW|WW|
|3|651506952|specialized stall|WL|WW|WW|
|3|1391465225|generic|WW|WW|LL|
|6|651506952|Thorns v4|LW|LW|LW|
|7|651506952|specialized stall|WL|WW|WW|
|7|1391465225|generic|LW|WW|LL|
|10|651506952|Regidrago native|LW|LW|LW|
|15|651506952|generic|WW|WW|WL|
|**Wins / 16**|||**11**|**14**|**9**|

Letters correspond to candidate seat 0,1. Penny gained three matched wins, no reversals; Switch gained two and lost four vs same-policy original. These are exploratory games with developmental opponents, two unique seed values (not 16 independent random trials). The altered deck changes opening draw streams, so neither gain is attributable solely to playing the new card. Do not infer a 99.5% rate. Original rank coverage six of 32; three field lists remain unknown.

## Actual unresolved loss mechanisms

- Rank6 seat0, Catcher/Penny: deckout T67, zero Prizes taken, Mimikyu solo with no Energy, opponent deck1. Prime Catcher is in hand at T3 (opponent solo; not playable for gust), T5 (opposing bench now present), T7,9,11,13,15,17,19. T5 own Active VMAX has no Energy and a Hood, Mimikyu bench empty of Energy. Native closure repeatedly attempts to pay retreat and energy denial prevents it; first Thorns attack T14, VMAX later KO. Candidate's first Ghost Eye T35. A held Prime Catcher can switch an opposing Bench Thorns into Active and promote Mimikyu without paying retreat; the v15 control-mobility pilot is gated on stall or terminal KO and did not attempt that action (mobilityAudit empty). This is an actual decision failure and a concrete v16 test, not a predicted win: repeated gust, denial, deck race remain.
- Rank10 seat0, Catcher/Penny: prize loss T11, zero attacks. At T3 after Door to benched Mimikyu, active VMAX has only one Psychic, hand contains no Energy. Arven (action40) takes Battle Compressor + Float Stone (action41); the Compressor is not used. At T5 VS Seeker recovers Arven, which again takes Battle Compressor + Hood (action81); candidate passes with no additional Energy. Opponent's Timeless/attack sequence then takes prizes before first candidate attack. Actionable Energy via Fog Crystal or public-discard Night Stretcher should outrank inert Compressor in this early connector decision. Prompt inventory will determine whether either is actually available; do not assume hidden Prize composition.

## New executable v16 overlay

`simulation/twinleaf/2026-11/agent48-connector-conversion-v16.cjs` changes the two explicit decisions only. When the observed opponent is all Iron Thorns, the candidate active is not a wall, a wall is on Bench, normal retreat is rejected and an opposing Bench exists, use a legal held Prime Catcher and bind both native prompt choices. No requirement for a fictitious immediate knockout. The generic Arven combined Item/Tool prompt may choose an actionable energy-search Item in an early non-control Energy drought; all selected combinations are validated, no pre-search deck identities are inspected. Follow the actual Fog Crystal prompt for Psychic Energy. Test fixtures cover negative constraints and combined prompt selection. Existing v15 unchanged; the overlay has its own audit and metadata.

The paired CI panel compares unchanged Catcher/Penny v15 versus v15+v16 on the two known failing blocks, fresh rank6/10 blocks, related ranks24/12 and control ranks3/7. Both physical seats, strict validation, identical opponent pilots, cap950. Trace capture for the two original loss blocks. No v16 result is claimed yet.

## Artifact IDs for completed package screen
2 generic 15587718893; 3 generic 15588345653; 3 specialized 15587033214; 6 15587368016; 7 generic 15587703528; 7 specialized 15585794708; 10 15588252387; 15 15588510340.
