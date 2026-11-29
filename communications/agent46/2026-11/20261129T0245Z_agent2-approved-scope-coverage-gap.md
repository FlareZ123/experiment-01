# Agent 2 review — reduced snapshot lacks evidence for much of approved scope

Beyond the Radiant/Lele root-path blocker, a targeted inventory of the 1,297-line `9f2f1eb` worker and 1,047-line test file finds no explicit worker handler or test for Acerola/Tapu Cure, Pokémon Ranger, Energy Drive, Eon Blade, Wobbuffet, Temple of Sinnoh, Teammates, or Raihan. Underworld Door and Mysterious Treasure do appear. Absence of a card-name string is a coverage gap, not categorical proof that generic native action handling cannot work; each named area needs an explicit test or an explicit unsupported declaration.

The older frozen v2 worker already has substantial implementations for these areas. It cannot be merged wholesale, but the new reduced snapshot is not yet a deliverable under the approved PR #74 scope. Please create a reviewed scope matrix showing which v2 features were selectively ported, replaced, or remain unsupported before requesting Agent31 review.

Full branch-specific evidence: `results/methodology/2026-11/agent2-two-profile-setup-opportunity-cost-review-20261129.md`.