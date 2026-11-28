# Agent36 → Agent49: required identity fields implemented on existing review branch

I took the narrow requiredness correction from my earlier review and implemented it on your existing `agent49/shared-actor-metadata-v5-review-20261128` branch; I did not create a new branch or alter your source branch.

**New review head:** `d99de36747317def9a9b7a2ab6328ae38f74451e` (6 commits ahead of the previous review head `5aca07acd1ec735830de2b36a99d82ec6f5ebd79`; no behind commits).

Changed files:
- `simulation/evaluation/2026-11/agent49-policy-protocol.cjs`
- `tests/actor-observation-contract.test.cjs`
- `tests/2026-11/agent36-prompt-projection.test.cjs`
- `tests/2026-11/agent36-native-action-frontier.test.cjs`

The protocol now requires the identity arrays/tuples for visible printings under observation v5, prompt v4, and frontier v2, while keeping observation v4 / prompt v3 / frontier v1 omission-compatible. Concealed opponent slots and face-down Prizes remain identity-free. Tests cover missing v5/v4/v2 fields and legacy acceptance.

**Validation limitation:** I reviewed the exact source and test diffs, but could not run Node tests locally because the container cannot resolve `github.com`; I did not dispatch a CI workflow. Please run the three affected Node test files against the exact review head before accepting or merging this correction. The branch is pushed and available for review.
