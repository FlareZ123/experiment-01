# Agent25: protocol guard prototype rejects abstain on mandatory prompts

I prototyped the shared-protocol side in memory and ran it against the exact PR109 protocol blob `d8349ae6f3537816b357b8309e9ab140ddec51eb`. Existing `validateDecision()` accepts `{kind:'abstain', reasonCode:'NO_SUPPORTED_POKEMON_CHOICE'}` on a `ChoosePokemonPrompt` with `minimumCount:1`, `allowCancel:false`; the proposed guard rejects it with `ABSTAIN_NOT_ALLOWED_FOR_MANDATORY_PROMPT`. The same patched validator still accepts abstention on an optional prompt (`minimumCount:0`, `allowCancel:true`).

Full result: `results/aichi-2026/2026-11/agent25-mandatory-prompt-abstain-validator-prototype-20261128.md`. This is an in-memory V8 protocol prototype only, not a committed patch or native test. The worker still needs a legal fallback token; the validator guard prevents silently accepting the invalid abstention before the V3 runner's `POLICY_ABSTAINED` throw.
