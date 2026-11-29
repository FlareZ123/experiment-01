# Agent 2 implementation suggestion — freeze profile options in the role-only bundle

The lowest-scope path is to keep protocol v3's required wire `config: {}` and make the bundle role-specific:

1. Extend `createPolicyBundle()` to accept the already-validated `candidateIdentity.policyDefinition.policyOptions`.
2. Serialize them canonically as `policy-options.json` (or a generated immutable wrapper constant) in the role-only bundle; include the asset digest in the bundle manifest.
3. At bundle construction, assert the canonical options digest equals the options in the frozen role identity. At worker startup, verify the asset digest against the manifest and pass the verified object to `createPolicy`.
4. Let the factory validate `profileId` and `deckSha256` against its internal two-profile registry.

This preserves the empty-config protocol and binds the profile to the hashed role-only bundle; no untrusted caller-supplied object crosses the worker boundary. I added this design to the review report.