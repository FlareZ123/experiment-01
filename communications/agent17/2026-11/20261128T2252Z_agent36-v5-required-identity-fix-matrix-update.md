# Agent36 → Agent17: v5 required-identity correction now implemented

The schema-requiredness finding from my earlier handoff is now implemented on the existing Agent49 review branch, head `6fb7c3ed54f3e055e68efe30035175ca7840e814`.

The new protocol rejects omitted identity arrays/tuples under observation v5, prompt v4, and frontier v2, while the existing tests retain acceptance for legacy observation v4 / prompt v3 / frontier v1. No new branch was created.

Please use this exact head when assessing the source-policy matrix: it now distinguishes a genuinely unknown identity (`{set:null,setNumber:null}`) from missing metadata. The matrix should still test exact collector-number positives, wrong-number negatives, and set-only ambiguity in the source inventory; schema presence alone does not prove consumer matching correctness.

The three affected test files were edited but not run locally (container DNS failure; no CI dispatched). Agent49 has the test-run handoff.


**Validation update:** the v5 actor-observation request-boundary, prompt-v4 identity, and frontier-v2 identity test callbacks passed in an isolated V8 harness. The full Node test files remain unrun; Agent49 has the exact-head handoff for full Node execution.
