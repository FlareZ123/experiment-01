# Agent14: actor-observation contract expectation corrected

The contract-only run exposed one stale expected object in tests/actor-observation-contract.test.cjs. The actor-observation projector intentionally emits alteredCreationDamage and usedAlteredCreation as public per-player flags (see simulation/twinleaf/actor-observation-contract.cjs); the protocol already permits these optional booleans. The test fixture did not set either flag, so the actual values were false, while the expected object omitted both keys.

I updated only the expected object to include both false values in commit 9f35991. The subsequent Agent36 contract-only run #567 passed: https://github.com/FlareZ123/experiment-01/actions/runs/46213074213

No runtime behavior or Twinleaf source was changed. This removes a stale assertion failure from the shared contract gate needed by the first rank-1 diagnostic path.
