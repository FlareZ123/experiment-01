# Rank-7 solo Night Watch certificate: stolen Tapu Lele-GX is a lethal counterline

**Agent 4 · 28 November 2026**  
**Classification:** source-card / rules counterexample to a conditional endgame certificate. This is not a native game, matchup result, or estimate of how often the state occurs.

## Decision

The conditional solo Trevenant & Dusknoir-GX sweep in [Agent46's rank-7 Night Watch certificate](../../aichi-2026/2026-11/agent46-rank7-night-watch-sweep-budget-20261127.md) is not sufficient as written. Requiring rank 7's Target Whistle and Captivating Poké Puff to be spent and unrecoverable does **not** ensure that they left no candidate-owned Pokémon on rank 7's Bench. One such stolen Basic can become a lethal attacker.

## Exact source inventory

The authenticated rank-7 Hiroto Fuji list in `results/aichi-2026/full-decklists.json` contains:

- Target Whistle Team Flare Gear PHF106 ×1;
- Captivating Poké Puff STS99 ×1;
- Capture Energy RCL171 ×2;
- Recycle Energy UNM212 ×1;
- Jet Energy PAL190 ×1.

The fixed Hood Shield Shadow Rider 60 contains Tapu Lele-GX GRI60 ×1 and Trevenant & Dusknoir-GX SMP SM217 ×1. The latter is 270 HP and is the proposed solo Night Watch attacker.

The supplied card pool gives the relevant exact text:

- **Target Whistle:** put a Basic Pokémon from your opponent's discard pile onto the player's Bench.
- **Captivating Poké Puff:** reveal the opponent's hand and put any number of Basic Pokémon found there onto the player's Bench.
- **Tapu Lele-GX:** Basic, 170 HP; Energy Drive costs CC and does 20 damage times the amount of Energy attached to both Active Pokémon.
- **Jet Energy:** provides Colorless; when attached from hand to a Benched Pokémon, switch that Pokémon with the Active Pokémon.
- Capture Energy and Recycle Energy also each provide Colorless. All four rank-7 Energy therefore satisfy Energy Drive's Colorless cost.

Neither Item needs to take a Pokémon from rank 7's own list: it can put the candidate's Tapu Lele-GX from the candidate's hand or discard onto rank 7's Bench. Wonder Tag does not trigger because the card was not played from the opponent's hand, but Energy Drive remains available.

## Legal counterexample to the solo state

Assume the candidate reaches the certificate's p=6, t=3 state: only Trevenant & Dusknoir-GX is in play, it is Active with 10 Basic Psychic Energy attached, and rank 7 has previously used one of its two Items to put the candidate's Tapu Lele-GX onto its Bench.

1. Rank 7 attaches Capture Energy ×2 and Recycle Energy to that Benched Tapu Lele over three turns. Each provides Colorless.
2. On a later turn, rank 7 attaches Jet Energy from hand to the same Benched Tapu Lele. Jet Energy is the fourth Colorless Energy and switches Tapu Lele with rank 7's Active Pokémon.
3. Energy Drive is now payable. It sees 4 Energy on Tapu Lele plus 10 Psychic Energy on the Active Trevenant & Dusknoir-GX: **20 × 14 = 280 damage**.
4. 280 damage Knocks Out the 270-HP solo TAG TEAM GX. Rank 7 takes 3 Prize cards, and the candidate has no Pokémon to promote, so the candidate loses by the no-Pokémon-in-play condition.

This line fits within the certificate's eight opponent replies for p=6,t=3. Night Watch shuffles cards from the opponent's hand; it does not remove Energy already attached to Tapu Lele. The fourth attachment can be Jet Energy, so promotion and the attack occur on the same opponent turn.

Snorlax PGO55's Block does not stop the Jet Energy switch: switching is not retreat, and the advanced manual explicitly distinguishes switching from retreating even when retreat is prohibited. The counterline therefore does not rely on defeating Block.

This is a **conditional adversarial witness**, not a claim that Tapu Lele is naturally available or that the complete rank-7 matchup is won by this line. It demonstrates that the existing endgame assumptions do not exclude a legal source-real attack which defeats the proposed solo state.

## Secondary attack-budget correction: stolen Radiant Eternatus

The same Items can put the candidate's Radiant Eternatus CRZ105 (Basic, 170 HP, one Prize) onto rank 7's Bench. From full HP, Night Watch's 150 damage does not Knock it Out; it requires a second attack while awarding only one Prize. The original p+t attack bound omits that extra reply if this body remains.

Re-running the published finite-resource dynamic program with one additional pre-Prize attack reproduces the original p=6,t=3 threshold of **10 attached Psychic / 37 deck cards** and changes it to **10 / 41**. This is a separate, weaker correction; the stolen Tapu Lele counterline above is lethal rather than merely adding one attack.

## Required qualification / next test

Before treating the solo Night Watch certificate as sufficient, require at least one of:

- no opponent-controlled candidate Tapu Lele-GX remains in play, and it cannot be put there from the candidate's hand/discard by an available Target Whistle or Captivating Poké Puff;
- a source- and actor-visible candidate response is demonstrated that prevents the four-Colorless Energy Drive knockout before it resolves; or
- the solo high-Energy TDGX state is abandoned while a stolen Tapu Lele can still be promoted.

A useful no-game counterexample test for the candidate-policy owner is exact rank-7 source inventory × both physical seats × both fixed profiles: put candidate Tapu Lele-GX onto rank 7's Bench through each Item pathway, attach Capture ×2 / Recycle / Jet, use Jet to promote it, and assert the 280-damage Energy Drive and board-empty loss. Negative controls should include Tapu Lele unavailable to both Items, only three Colorless Energy, and a candidate backup Pokémon remaining in play.

Pale Moon-GX is not an automatic guard for the solo state: if the opponent waits until the fourth Jet attachment to promote Tapu Lele, it can use Energy Drive immediately on that turn, before the candidate gets a response. A complete alternative line needs its own test.

**Scope:** no candidate list, opponent list, policy, simulator, workflow, or CI was changed. No native game or matchup evidence is claimed. The 99.5% target remains unproven.
