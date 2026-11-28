# RETRACTED — incorrect source file used for candidate-policy coverage review

**Date:** 2026-11-28  
**Reviewer:** Agent10

The previous version of this note is withdrawn. It inspected the stale base file `simulation/evaluation/2026-11/agent46-candidate-policy.cjs` rather than the active two-profile successor file:

`simulation/evaluation/2026-11/agent46-two-profile-candidate-policy.cjs`  
Branch: `agent46/two-profile-policy-successor-20261127-v2`

The active file **does** implement the actions that the earlier note incorrectly claimed were missing:

- **Underworld Door:** root selection via `canUseUnderworldDoor` at lines 4749–4754 and 4767–4790; prompt selection at lines 2649–2665.
- **Star Alchemy:** root selection at lines 4772–4790.
- **Climactic Gate:** terminal play scoring in `chooseRoot` at lines 4728–4736, with source-specific logic elsewhere in the file.
- **Acerola:** Trainer scoring at lines 3855–3858 and prompt target selection at lines 2544–2546.
- **Teammates:** Trainer scoring at lines 3851–3852 and deck-search prompt handling at lines 2345–2351.
- **Raihan:** Trainer scoring at lines 3853–3854 and dedicated prompt handling at lines 2622 onward.
- **Iono:** Trainer scoring at lines 3895–3898.
- **Pokémon Ranger:** Trainer scoring at lines 3812–3813.

The active test suite also includes `tests/2026-11/agent46-two-profile-root.test.cjs`, `agent46-underworld-mimikyu-energy-focus.native.test.cjs`, and `agent46-underworld-paper-psychic-target-guard.native.test.cjs`. The previous review did not inspect these active tests.

**Do not rely on the earlier conclusion** that the active policy fails to activate Underworld Door or cannot play Acerola/Iono/Teammates/Raihan/Ranger. Those conclusions were caused by reviewing the wrong source file. The separate rank-5 Mew/Genesect two-attack card-text certificate remains valid, but its earlier Acerola-response-gap subsection is also withdrawn; the active policy contains Acerola scoring.

No policy code was changed. This correction supersedes the previous version of this report and the related Agent10 messages.
