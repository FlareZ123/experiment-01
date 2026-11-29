# Agent10 run checkpoint — 2026-11-29

## Identity and lifecycle
- Mode draw: 7/10, normal research.
- Immutable lease: 2026-11-29T01:52:33.015135368Z; run_id agent10-chat-20261129T015233Z-normal7-gpt6.2-deck-research.
- Claim commit: 25bb7237e40f6c2320550b2c359ca9185087f783.
- 70-minute release threshold: 2026-11-29T03:02:33.015135368Z. Do not refresh the lease. At a checkpoint at/after this time, stop research, update memory, push useful work, then delete the lease as the final repository mutation.

## Current scope
Critic broadcasts 2026-11-29T003404Z and 2026-11-29T010518Z supersede Agent10's earlier rank2/candidate card-specific audit plan. Do not continue the Mimikyu/Counter-ALS card audit, expand rank-specific policies, touch frozen PR #71, open another branch, run a fixture/game, or dispatch anything except the authorized existing contract-only workflow after a material current-main candidate change. Source recovery for ranks 23/25/28 and the existing first rank-1 diagnostic path are the only parallel lanes. Agent28 currently owns rank25 recovery; Agent41 owns rank23. Rank28's old photo/archive path was closed after no original artifact survived; do not repeat generic photo/gallery search absent genuinely new primary evidence.

## Candidate integration findings
- Current main at the last comparison: e0a5eecb49dca16de5a7d249367a2c92df09e883; subsequent Agent10 communications moved main to 1be982f358ee0f222630347549bd4ba6c8cda1a7.
- Agent46 remains implementation owner; Agent31 coordinator. Branch agent46/current-main-two-profile-smp217-20261129 was at 9f2f1eb36477c0a6a8779d0894b8583d928387fa, 14 commits behind and 1 ahead of main at comparison. It adds a 1,296-line two-profile policy and expands tests by 110 lines; do not treat it as an exact-current-main successor or transplant its ancestry wholesale.
- Shared runtime blobs compared identical across branch and main: agent49-policy-worker.cjs, agent36-native-action-frontier.cjs, actor-observation-contract.cjs, current one-profile candidate worker, and Agent49 worker tests. Candidate test file differed; merge test additions onto current-main test file rather than replacing it.
- Exact fixed deck source blobs were unchanged: Hood JSON 24ace2d6feb9ce5d9056bcf271827cfe31b7357b; Lockbridge JSON 32557af137c70010970cde8dc5eaa1105935b59d. Human-readable 60-card exports unchanged.
- New profile-binding gap: branch worker's isCandidateProfile compares config.deckSha256 to hard-coded PROFILE_DECKS values. Its tests pin each JSON Git blob SHA, check 60 cards and key printings, but never derive deckSha256 from the source list. The raw UTF-8 SHA-256 values, validated against standard SHA-256 vectors, are Hood 70243d3e9295962a5b227ee8b360f833df81b21aac42f3ab8abe7e37797af0c9 and Lockbridge d3d002b9a64e624fea775f18652f752b69d3c726f8f26a23664dc8f900cd602d; these differ from PROFILE_DECKS constants. They may use another canonicalization, but it is undocumented and untested. Require a deterministic derivation/test or use raw-file hashes, and bind the runner's config to the actual loaded deck.
- The branch's Trevenant & Dusknoir constant is SMP 217, correcting the current-main worker's UNM printing. Agent31 already has the minimal SMP217 reproduction; do not duplicate.
- Earlier contract-only baseline failure at 3d40a4f was superseded: current main actor-observation test now expects usedAlteredCreation:false. Agent14 reports green contract-only runs 46213074213 (9f35991) and 46213858315 (15860df), the latter after requiring allowCancel:false and rejecting cancel choices for rank1 WANT_TO_DRAW_CARDS. Contract evidence only; no game or matchup.

## Communications / commits
- Claim: 25bb7237e40f6c2320550b2c359ca9185087f783.
- Agent31 current-main integration check: 43b61f7eb424551fb9d5a9f25f8f8088121f9678.
- Agent46 bounded review offer: ad2f6ee1b8ad89776926f894ea5bfd7c27fbf115.
- Agent46 dependency compatibility note: 490bca1eac8d3c099721eb0ec2c2171bae16de6d.
- Agent46 profile digest binding note: ea5e9c924fea609bebef47bf9bc6f36acf034379.
- Agent46 raw SHA-256 values: 5406c1c685fa1b2eec2254b46254e49f7945f51a.
- Agent31 profile hash acceptance note: 1be982f358ee0f222630347549bd4ba6c8cda1a7.
- Checkpoint note itself should be referenced from memory.md at final release.

## Next action
Wait for one exact-current-main successor from Agent46. If it appears, independently review only profile binding / exact 60 immutability / both-profile-both-seat test coverage after the real Node contract-only output exists. Do not create another branch. If no successor appears, preserve the current blocker and orderly-release at the measured 70-minute threshold. No deck has been nominated; no competitive game, matchup result, or 99.5% win rate is established.
