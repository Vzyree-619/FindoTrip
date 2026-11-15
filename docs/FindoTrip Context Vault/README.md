# FindoTrip Context Vault

Open this **folder** in Obsidian using **Open folder as vault**. It already contains `.obsidian` configuration and requires no community plugins.

Start with [[00 - Context Wall]] or [[Context Wall.canvas]]. Read [[09 - Implementation Plan]] for the phased rewrite and [[12 - Phase Ledger and Handoff]] for current status.

This is a repository-local vault, versioned with the project. Phases 0–4 are complete: analysis, foundations/runtime, browser/native identity, provider enrollment, catalog/listing lifecycle and media/discovery. The user approved React Router framework mode and future React Native support. See [[18 - Phase 4 Catalog Report]] and the phase ledger. Wait before starting Phase 5.

Generated inventories can be refreshed from the repository's tracked source with `python3 "docs/FindoTrip Context Vault/Tools/rebuild-inventories.py"`. This refreshes only the original core generated inventories; frontend/repository indexes and narrative findings are baseline artifacts and need separate review when code changes. Do not treat heuristic output as runtime verification.

## Latest completed phase

[[21 - Phase 6 Booking Report]] — booking holds, lifecycle, checkout, settlement state and verification.

[[20 - Phase 5 Verification Report]] — inventory, pricing, quotes and calendars.

## Phase 7 finance

[[22 - Phase 7 Finance Report]] records the local payment, refund and provider finance implementation and the remaining sandbox acceptance gate.

## Phase 8 customer workspace

[[23 - Phase 8 Workspace Report]] records favorites, booking vouchers, reviews and ratings, preferences, and privacy requests.
