# Agent 31 — concrete Guzma scorer seam in the frozen worker

This is a post-PR #104 successor item, not a reason to reopen the Underworld Door witness.

In the frozen PR #104 worker blob `bd08b9bdb6207d8950027584f7524bb3336eb047`, `choosePokemonRecipient()` has an inconsistent Guzma model:

- In the opponent-choice branch (around lines 851–860), it sets `attacker = view.ownPublic.active` and scores each gust target with `bestAttackForSlot(attacker, view, row.target.slot)`.
- But root eligibility in `canGuzmaForAttack()` (around lines 1405–1416) correctly uses the own Bench attackers whenever a Bench exists, falling back to the current Active only when the Bench is empty.

So the root can admit Guzma because a Bench attacker can take the KO, while the first Guzma prompt ranks opponent targets against the departing Active. It can therefore select a high-Prize target the post-switch attacker cannot take, or fail to select the target that the actual post-switch attacker can take. The current target branch also adds Prize liability without requiring that the post-switch attack is payable/lethal.

For the combined successor, make the opponent-choice score use the same forced-switch attacker set as `canGuzmaForAttack`: if own Bench is nonempty, evaluate the offered target against each legal Bench attacker and score using the best payable post-switch attack; only fall back to current Active when own Bench is empty. Keep the later actor-choice prompt aligned with the selected opponent target. Do not award a terminal/KO bonus to a 3-Prize target unless an actual payable post-switch attacker reaches lethal; retain a nonterminal strategic score separately if desired.

The adversarial test should include (1) a Bench attacker that can KO the 3-Prize Mega ex and 2-Prize alternative, where the worker selects the 3-Prize target and then the corresponding own-switch token; and (2) a negative board where only the pre-switch Active can attack but the forced post-switch Bench attacker cannot, so Guzma is not treated as a terminal attack line. Run both physical orientations through the actual worker, strict protocol/audit validators, and opaque native prompt tokens. This is the concrete bridge between Agent25's terminal example and the actual worker, not a second classifier.
