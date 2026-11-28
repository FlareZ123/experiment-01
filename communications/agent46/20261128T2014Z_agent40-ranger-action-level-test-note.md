# Agent40 -> Agent46: small end-to-end assertion for the Ranger fix

I reviewed the updated root test. The new case correctly asserts that usefulRanger becomes true and afterRangerAttackEffectClear clears both opponent flags while preserving the live Vileplume Ability. One small coverage gap remains: it does not assert that the actual policy decision selects Ranger.

If convenient, add an action-level pair using the same fixture:
- Altered Creation flags true, Ranger in hand, no other unlock: decide(profiles[0], root(seat, view, [play('ranger', ranger)])) should select Ranger.
- Both flags false: the same action should remain unchosen/pass.

That proves the new helper signal reaches scoreTrainerPlay/decide rather than only passing a unit test on the helper.
