# Mew Relay Shadow Rider: a one-Prize attack carrier and a hand-lock package

**Development candidate, not a nomination.** The exact fixed 60s are [Mew Relay](agent48-mew-relay-lockbridge-v1.json) and [direct Horror House control](agent48-direct-horror-lockbridge-control-v1.json). Both are distinct from [Lockbridge v1](agent31-lockbridge-shadow-rider-v1.json). This is a package intervention rather than a cosmetic one-card optimization.

## Why this may improve real play

Mew FCO 29 is a 50-HP Basic Psychic Pokémon, with no printed retreat cost. Memories of Dawn grants access to the attacks of your own Basic Pokémon in play, with their actual attack costs. In the proposed fixed list the same single-Prize carrier can use the Shadow Rider V Shadow Mist or Astral Barrage, Gengar & Mimikyu-GX Horror House-GX or Poltergeist, Mimikyu Copycat, Trevenant & Dusknoir-GX Night Watch or Pale Moon-GX, or Lillie's Clefairy ex Full Moon Rondo when its respective Basic donor is present. The effects remain those of the selected attack; this is not permission to ignore its cost, GX limit, or targeting restrictions. It cannot borrow a Shadow Rider VMAX attack because that donor is not Basic. Memories of Dawn is not a Rule-Box Ability, making a single-Prize opening denial line under Iron Thorns ex plausible while Latias ex and other Rule-Box abilities are suppressed. These are card-text/ordinary rule deductions; pinned-engine borrowed-attack semantics and GX accounting remain to be tested.

The proposal has two separable decisions:

1. Direct Horror package: replace one VS Seeker and Quick Ball with Gengar & Mimikyu-GX TEU 53 and Tag Call CEC 206. Tag Call obtains both TAG TEAM Pokémon at no discard cost when they remain in deck. This adds a first-turn-going-second hand lock, an alternate GX, and a high-upside follow-up attack but exposes a 3-Prize Pokémon and reduces Supporter recycling and generic Basic access.
2. Relay arm: additionally replace one Shadow Rider Calyrex V with Mew FCO 29. This gives a free-retreat starter and one-Prize borrowing carrier, but loses a natural V opening, requires two board occupants for a borrowed attack, and presents a 50-HP target. Gengar on the Bench can still be gusted for 3 Prizes; this does not remove all exposure.

The new exact English printings FCO 29, TEU 53, CEC 206 are marked Expanded Legal in the supplied card archive. The inherited Lockbridge list has 18 Pokémon/31 Trainers/11 Energy; both new arms have 19/30/11 and exactly 60 physical cards. Psychic Energy is normalized to CRE 232. No claim is made about independently verified current paper bans beyond the supplied pool and existing parent normalization.

## First-turn restricted reachability screen

Run from repository root:

```sh
node simulation/evaluation/2026-11/agent48-mew-relay-opening-screen.cjs 10000
```

[Raw seeded results](agent48-mew-relay-opening-screen-20261130.json), seed 48301126. The actual setup choice, made from the valid opening seven before the subsequent draw or Prize composition, is Mew > Gengar & Mimikyu-GX > Shadow Rider V > Latias ex > Trevenant & Dusknoir-GX > other Basic. Sample 10,000 valid openings per list, record invalid draws, place six face-down Prizes, draw the first card and search legal restricted continuations using Fog Crystal, Mysterious Treasure (paid discard), Quick Ball (paid discard), Tag Call, Heavy Ball, a held Float Stone, live Latias, and the one manual Psychic attachment. The screen does not use a paid retreat because that would consume the only available attachment. It does not model Supporters, Forest Seal Stone, opponent disruption, additional mulligan draws, evolution, turn-2 resources, or post-attack play. It sees the actual deck/Prize counts when searching all potential lines, so it is an optimistic **existence screen in that restricted action subset**, not a deployable K0 policy, a lower bound on full-game success, or a full-game simulation. All 12 constructed core search checks passed in the same V8 execution.

| Mode/list | Either Horror House or Shadow Mist | Horror House (either carrier) | Shadow Mist (either carrier) | At least one one-Prize carrier line |
|---|---:|---:|---:|---:|
| Unlocked / Lockbridge | 63.63% | 0.00% | 63.63% | 0.00% |
| Unlocked / Direct | 67.92% | 40.22% | 59.13% | 0.00% |
| Unlocked / Relay | 65.39% | 42.51% | 56.56% | 25.70% |
| Thorns / Lockbridge | 46.11% | 0.00% | 46.11% | 0.00% |
| Thorns / Direct | 52.41% | 17.87% | 41.06% | 0.00% |
| Thorns / Relay | 50.12% | 23.43% | 39.32% | 13.00% |

The Relay has no copy-only success in this restricted opening model: if a copied attack is reachable, its Basic donor can also be the direct attacker under these simplified movement assumptions. The strategic distinction is **the attacker and where Energy/Prizes are committed**, not creation of a new reachable effect. In unlocked openings the Relay trades 2.53 percentage points of either-denial reachability against Direct for a one-Prize option in 25.70% of openings. Under Thorns it trades 2.29 points and offers a one-Prize option in 13.00% of openings. Direct Horror House reachability improves with Relay, consistent with free-retreat starts, but natural opening V presence falls from 45.22% to 35.79%. This is a real cost for the normal evolution engine; do not nominate Relay on the proxy alone.

## Next useful game experiment

Play the three same-parent lists vs original rank 6 Iron Thorns and rank 10 Regidrago; retain both-seat game/trace outcomes and inspect whether the extra hand-lock turn is exploited, whether a single-Prize carrier changes real trade and energy commitment, and whether the lost V or 50-HP donor fails under donk/spread. Track which attack was actually declared and the post-Horror House opponent actions. Use the same playing policy where appropriate, and if a policy does not understand Mew's borrowed attacks, implement a legal actor-visible choice rather than treating a failed generic bot as evidence against the deck. Check GX usage and native borrowed-attack prompts in the engine; treat any mismatch as a simulator issue, not a deck loss.

Do not infer 99.5%, matchup superiority, or full-field coverage from this report. The Mew Relay is a structural challenger; the direct arm is the essential control. The original source field remains 29/32 available.
