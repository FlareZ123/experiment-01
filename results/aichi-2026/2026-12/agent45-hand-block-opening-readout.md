# First-turn lock access: exact discard/prize route screen

Executed locally: python3 simulation/evaluation/agent45-hand-block-opening.py 20000 <output>; code Git blob 4937dea83a0e6f06401b4928abe5864891fecc1f, SHA256 a48a81fb0fb893d97d9b63b3160f6e936912d7c8b588a98aa9c67c0296b22e11. 140,000 valid opening hands across seven count vectors, seed 451205. Sample seven until at least one of the twelve Basics, six Prizes then draw one; no opponent mulligan bonus. Given exact own deal, DFS seeks a legal listed-channel path to own Stadium, in-play Shadow Rider V, Binacle, held Boost Shake, and available Barbaracle in deck. Optional energized metric also requires one Psychic attached to V. Ultra/Computer/Secret discard costs are enumerated as physical cards. Forest Seal one use and Stadium one play; VIP one or two distinct Basics; Brooklet one Binacle; Heavy Ball prize access. The model omits opponent locks, draw abilities, effects outside listed channels, and DCI value (may burn strategically important resources), and uses hindsight over prizes. It is an optimistic listed-channel route availability screen, not an actual live policy, a global upper bound, or a match win estimate. Count vectors other than v1 and selected v2 are not full playable manifests; Z is unspecified residual cards. No inferential pairing between count vectors.

| Count vector | Legal listed-channel route | With V energy |
|---|---:|---:|
| v1 | 9.67% | 8.03% |
| four-shake | 14.80% | 12.29% |
| vip-four-shake | 15.87% | 12.88% |
| vip-seal-four-shake | 21.04% | 17.75% |
| secret-vip-seal | 31.32% | 28.36% |
| computer-vip-seal | 26.79% | 23.16% |
| secret-brooklet3 | 34.01% | 30.93% |

**Selection:** test the exact 60 in agent45-hand-block-secret-v2.json (secret-vip-seal). Relative to v1: +2 Shake, +1 Seal, +4 VIP, +1 Secret Box; -2 Ultra, -1 Nest, -1 Prime, -1 Raihan, -1 Penny, -1 Float, -1 Hood. This is a material deck reconstruction and loses tactical gust, recursion and mobility. Secret Box has multi-axis reach; early route availability rises 9.67% to 31.32%, energized 8.03% to 28.36%, before native and opponent counterplay. A third Brooklet offers only +2.69 points in this model; prefer retaining flexible slot pending game comparison. Even the best listed-channel route is far from universal, so treat this as a possible matchup aid, not a 99.5%-capable hard lock. The 12/14 initial native fixture revealed incorrect opponent-owned Stadium denial. Use the corrected hook before further games. Need a policy capable of real multi-card access, rather than only adding copies.
