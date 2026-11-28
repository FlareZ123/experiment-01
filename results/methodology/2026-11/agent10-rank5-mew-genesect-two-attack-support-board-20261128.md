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

**Paper-rules derivation:** with Genesect V on the Bench, Mew VMAX can use Cross Fusion Strike to copy Techno Blast for 210 damage. The supplied Advanced Player's Manual resolves the copied-effect question: C-18 says “use it as this attack” means choosing the attack and doing all of its effects and damage; its Zoroark/Foul Play example distinguishes attack-name-specific locks from general effects. Techno Blast's text is the general restriction “this Pokémon can't attack”, not “can't use Techno Blast”, so the Mew VMAX performing Cross Fusion Strike receives the restriction. C-15 says a Pokémon affected by “can't use attacks” cannot announce or use any attack even with the necessary Energy; E-02 defines “during your next turn”. A second Mew VMAX is therefore required for the next attack if the first attacker is to remain locked. This is a rules-manual-supported conclusion; a staged Twinleaf assertion is still needed only to check engine conformance.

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


## How this interacts with the active candidate policy

The active Agent46 two-profile policy **does support Acerola**: `scoreTrainerPlay` scores it at lines 3855–3858, and `acerolaTargetScore` evaluates it at lines 1876–1908. The earlier Agent10 claim that Acerola was unsupported is retracted; it came from inspecting the stale base file rather than the active two-profile source.

The remaining gap is narrower and directly related to this certificate: `visibleCounterattackThreat` at lines 1851–1874 explicitly examines only `view.opponentPublic.active`, and `acerolaTargetScore` calls it at line 1885. It does not inspect a distinct Benched Mew VMAX with visible Energy and a pivot route, so it cannot currently certify the alternating-Mew follow-up. It also checks Energy payment without first excluding an Active attack that is publicly locked by `cannotAttackNextTurn` / `cannotUseAttacksNextTurn`. The policy therefore has an Acerola play branch, but its exposure estimate is scoped to the current opposing Active rather than this multi-attacker support board.

**Recommended integration:** extend the public counterattack projection with the rank-5 certificate, and exclude attacks barred by visible attack restrictions. Keep the existing Acerola branch; do not add a duplicate Acerola play path. Regression cases should verify both (a) the second powered Mew VMAX + Genesect + public pivot makes Acerola exposure finite, and (b) a locked Active with no powered second attacker does not create a false threat.

## Negative controls / regression cases

- No Benched Genesect V: do not certify a Techno Blast copy.
- Only one Mew VMAX in play: do not certify a second Mew VMAX attack from hidden copies.
- Second Mew VMAX has no visible attack Energy: do not certify an immediate second attack.
- No visible legal pivot away from the first Mew VMAX after its Techno Blast lock: do not call the second attack guaranteed.
- Second Mew VMAX is already attack-locked: do not certify it.
- Candidate target is not a Shadow Rider VMAX, or has enough healing/prevention to survive: do not call a two-hit KO.
- A Muscle Band may raise the damage to 230, but absence of Muscle Band must not invalidate the unboosted 210 ×2 line.


## Validation boundary and next step

This is a public-state threat-model proposal, not a Twinleaf result. The highest-value staged native test, when authorized, is to verify that Cross Fusion Strike copying Techno Blast places the attack restriction on the attacking Mew VMAX, then exercise the two-Mew/Genesect/DCE/Float Stone board and the negative controls above.

The active Agent46 two-profile candidate policy does include Acerola scoring (\`scoreTrainerPlay\` lines 3855–3858 and Acerola prompt selection at 2544–2546). Therefore Acerola is a possible response after the first 210-damage hit; whether the timing, Supporter-per-turn constraint, and rebuild make it effective remains a game question. The earlier Agent10 claim that Acerola was unsupported came from inspecting a stale base file and is withdrawn. The current Stage-A board freezes policy edits, native/CI dispatch, and games pending owner direction. This note supplies only the source-derived Mew threat conditions; it does not authorize or perform any test.
