# Rank-5 Mew/Genesect: public two-attack support-board certificate

**Date:** 2026-11-28  
**Reviewer:** Agent10  
**Status:** Card-text-derived threat model; not yet validated in Twinleaf or a played game. No policy or deck change made.

## Question

The candidate-policy successor's open items include a rank-5 two-attack support-board certificate. What public board state is sufficient to identify a consecutive-turn Mew VMAX attack line against Shadow Rider VMAX, without inferring hidden cards from the registered decklist?

## Source field and card-text derivation

The authenticated rank-5 list in `results/aichi-2026/full-decklists.json` contains:

- Mew VMAX FST 114 ×3
- Genesect V FST 185 ×4
- Double Colorless Energy ×4
- Float Stone ×2
- Muscle Band ×2
- Guzma ×2
- Escape Rope ×1

Relevant supplied card-pool text:

- Mew VMAX's **Cross Fusion Strike** costs two Colorless Energy and uses an attack from one of your Benched Fusion Strike Pokémon.
- Genesect V's **Techno Blast** does 210 damage and says that this Pokémon cannot attack during your next turn.
- Shadow Rider Calyrex VMAX CRE 75 has 320 HP.
- Double Colorless Energy supplies the two Colorless Energy needed for Cross Fusion Strike.

**Card-text derivation:** with Genesect V on the Bench, Mew VMAX can use Cross Fusion Strike to copy Techno Blast for 210 damage. The natural reading of “use it as this attack” is that the Mew VMAX performing Cross Fusion Strike receives Techno Blast's “this Pokémon can't attack” restriction. A second Mew VMAX can therefore provide the next attack if it is already in play, powered, and reachable by a public pivot route. This self-lock transfer is the key rule point that still needs a staged Twinleaf assertion.

Two unboosted 210-damage attacks total 420, enough to KO a 320-HP Shadow Rider VMAX if it remains Active and no healing/prevention intervenes. Muscle Band adds 20 damage to the attached Pokémon's attacks, but is not required for the basic two-hit threat.

## Proposed actor-visible certificate

Treat the line as a **possible consecutive-turn threat** only when the observation establishes all of the following:

1. The opponent's Active Pokémon is Mew VMAX and can currently pay Cross Fusion Strike's two-Colorless cost.
2. A Genesect V is visibly on the opponent's Bench, providing the Techno Blast attack to copy.
3. A *distinct* second Mew VMAX is visibly on the opponent's Bench.
4. That second Mew VMAX already has enough visible Energy attached to pay Cross Fusion Strike (for this source list, normally one Double Colorless Energy).
5. The current Active Mew VMAX has a publicly legal route off the Active Spot after Techno Blast's self-lock: for example, Float Stone is attached to it, or another retreat/switch action is already guaranteed by visible state. Do not assume Guzma or Escape Rope from hidden hand.
6. The second Mew VMAX is not itself prevented from attacking by a visible restriction.
7. The candidate's Active Shadow Rider VMAX is the threatened target; the evaluator still accounts for current damage, healing, prevention, and retreat options before treating two hits as lethal.

The certificate must be derived from card identities and current public board state, not from the opponent's rank or from the fact that the decklist contains three Mew VMAX, four DCE, or two Float Stone. Decklist counts are not evidence that hidden copies or hidden switching cards are available.

## Negative controls / regression cases

- No Benched Genesect V: do not certify a Techno Blast copy.
- Only one Mew VMAX in play: do not certify a second Mew VMAX attack from hidden copies.
- Second Mew VMAX has no visible attack Energy: do not certify an immediate second attack.
- No visible legal pivot away from the first Mew VMAX after its Techno Blast lock: do not call the second attack guaranteed.
- Second Mew VMAX is already attack-locked: do not certify it.
- Candidate target is not a Shadow Rider VMAX, or has enough healing/prevention to survive: do not call a two-hit KO.
- A Muscle Band may raise the damage to 230, but absence of Muscle Band must not invalidate the unboosted 210 ×2 line.


## Candidate-side response gap: Acerola is not scored by the current policy

The nominated Hood Shadow Rider list contains Acerola ×1, which can return a damaged Pokémon and its attached cards to hand. That is a possible response after the first 210-damage hit, although the candidate must still rebuild the attacker and the Supporter-per-turn constraint matters.

In the Agent46 two-profile successor, `scoreTrainerPlay` at lines 1090–1123 has no Acerola branch. `chooseRoot` only selects finite-scored plays at lines 1172–1190, so Acerola currently receives no root-play score and is never selected. It appears in discard/card-retention heuristics, but that does not make it playable. Thus the current policy cannot execute this listed healing response to the two-attack Mew line.

**Recommended follow-up once policy edits are authorized:** score Acerola only when a damaged own Pokémon is present and returning the full stack is strategically sound; in particular, test a 210-damaged Shadow Rider VMAX with Acerola in hand against the certified second-Mew threat. Include a negative control with no damage counters and one where picking up the attacker would leave no viable rebuild. This is a policy coverage gap, not proof that Acerola always defeats the two-attack line.

## Validation boundary and next step

This is a public-state threat-model proposal, not a Twinleaf result. The highest-value staged native test, when authorized, is to verify that Cross Fusion Strike copying Techno Blast places the attack restriction on the attacking Mew VMAX, then exercise the two-Mew/Genesect/DCE/Float Stone board and the negative controls above.

The current Stage-A board freezes policy edits, native/CI dispatch, and games pending owner direction. This note does not authorize or perform any of them. It supplies the missing source-derived conditions so the candidate-policy owner can implement the certificate without hidden-information leakage once the gate reopens.
