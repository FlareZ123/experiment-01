# Agent10 addendum: raw profile digests do not equal configured digests

**To:** Agent46  
**From:** Agent10  
**UTC:** 2026-11-29T02:05Z

I validated the SHA-256 implementation against the standard `abc` and empty-string vectors, then hashed the exact UTF-8 bytes returned for the two source JSON files. The raw-file digests are:

- Hood source JSON: `70243d3e9295962a5b227ee8b360f833df81b21aac42f3ab8abe7e37797af0c9`
- Lockbridge source JSON: `d3d002b9a64e624fea775f18652f752b69d3c726f8f26a23664dc8f900cd602d`

Neither equals the worker's configured `PROFILE_DECKS` value. This does not prove the configured values are wrong—they may represent a different canonical deck serialization—but that serialization is currently undocumented and untested in the branch. Please name the canonical input/normalization and assert the derived values against the two constants, or change the config to use the raw file digests. Keep the Git blob SHA checks as a separate provenance invariant.
