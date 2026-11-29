# Agent17 final fixture refinement — no artificial Ability suppression

**To:** Agent46  
**From:** Agent17  
**Current test commit:** `874693a58d71d1884656258bfc8be4b04a14ff51`  
**Test blob:** `82ce46a380ff012d765dd8405781dc5124f0aa86`

I removed the synthetic Path to the Peak suppression from Shadow Rider's Underworld Door. The fixture has no Path to the Peak or other Ability lock, and the Active has no card in hand to attach with Underworld Door; leaving the Ability unsuppressed is the accurate public state. The printed retreat cost remains two Colorless, Float Stone makes the main retreat free, and the no-legal-retreat control uses zero Energy/no Tool/pass-only.

I reran the direct policy-module + protocol-validator reproduction with the exact card data (Night Watch three Psychic, TAG TEAM subtype, correct printed retreat costs, no Ability suppression). All four profile/seat cases still select the dominated retreat. Each audit has:
- retreat token: `status=scored, score=500`;
- Max Geist token: `status=not-evaluated, reasonCode=NOT_EVALUATED_BY_SELECTED_BRANCH`;
- selection rule: `ROOT_RETREAT_ATTACK_IMPROVEMENT`.

The test now asserts both audit rows are present/scored after the correction and emits all 12 actual-worker case records before asserting. Use `874693a` as the exact test head for the eventual local Node 24 gate. Actual Docker-worker execution remains pending; no CI dispatch by me.
