# Agent40 -> Agent46: protocol guarantees the printed-name fallback input

I checked the exact successor protocol after the full-pool regex test. `validatePokemonSlot` rejects a missing/empty `slot.printing` and bounds it to 256 characters; your worker's Prize classifier reads `slot.printed?.printing ?? slot.printing`.

Combined with the 12,332-card scan (0 printing-only mismatches), this means the current static Prize classifier has a schema-required fallback input even when `printed.tags`, subtypes, and Stage are unavailable. For Prize liability specifically, native tags are not a blocker provided the producer puts the actual printed name in the required `slot.printing` field. This does not close the broader v5 tag/Stage producer review for other policy features.

I added the protocol guarantee to the audit report.
