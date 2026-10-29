---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# Scope and Evidence

## User requirements recorded

- First inspect the existing Remix project and document its functionality in detail.
- Create a **new Obsidian context vault** specifically for FindoTrip.
- Plan a full rewrite with a separate Rust backend and a separate Remix frontend.
- The old application is not live. Legacy routes and implementation do not need to be preserved.
- Use existing features as requirements reference; replace/remove old code later.
- Produce a long implementation plan divided into multiple phases/tasks.
- Finish a phase, report it, and wait for the user to authorize the next phase.

## Method and confidence

Repository-wide text scanning covered tracked application source, schema, tests, configs, scripts, and documentation. Source indexing recorded local imports, named exports, detected guard calls, direct database operations, form/query fields, and action branch literals. Core workflow code was then manually inspected: auth/session variants, all three booking flows, payment return handlers, availability/pricing services, reviews, public/private chat, notifications/presence, upload paths, support, admin helpers, and deployment/test configuration.

This is a **static source analysis**, not an assertion that every line has been manually reviewed or every behavior has been exercised. Heuristic indexing can include dead code or miss computed calls, destructured request bodies, aliases, and fields behind helper functions. Routing cannot be established just by replacing dots in filenames. Runtime verification is now a Phase 2 task after the code-only foundation.

### Evidence labels used in this vault

- **Implemented in source:** concrete persistence or behavior exists; runtime success still unverified.
- **Partial:** useful code exists with missing validation, incomplete integration, or conflicting implementations.
- **Placeholder/simulated:** handler reports success or fabricates results without completing the external action.
- **Declared:** schema or documentation describes a capability without demonstrated complete implementation.
- **Proposed:** new rewrite behavior; not a statement about the legacy application.

## Coverage

The source baseline contains 1,046 tracked files. The scan read 540 text files with source/document/config extensions, including 466 application files and 149,952 application lines. Images, fonts, binaries, package archives, dependency internals, generated caches, and cookie files are not feature requirements and were not manually inspected. No `.env` secret values or test-account credentials are reproduced.

The 286 route files include flat and nested conventions, debug/test surfaces, and legacy variants. Of these, 250 contain named loader exports and 129 contain named action exports. A built Remix manifest is required to establish routability and conflicts. 117 files are under `app/components`.

## Baseline verification performed

| Check | Result |
|---|---|
| Git working tree before analysis | Clean |
| `npm run typecheck` | Cannot run: `tsc: command not found` |
| `npm run test:run` | Cannot run: `vitest: command not found` |
| Dependencies | `node_modules` absent at inspection |
| Rust tooling | `cargo` not found on shell PATH |
| Backend directory | Exists and is empty |
| Database/provider calls | Not executed |

No dependency installation, database reset, seed write, account mutation, external message, or payment was performed. Missing tools are environment constraints, not passing or failing application test results. Analysis documentation can be delivered independently.

## Existing documentation treatment

`README.md`, `FEATURES.md`, route guides, room/calendar/booking documents, appearance documents, `superAdmin.md`, deployment documents, and feature reports were indexed as intent/history. Code is stronger evidence than completion checkmarks in those documents. For example, the calendar document marks bulk features complete while relevant route handlers still include TODOs. The README's Node/Remix/Prisma badges and prerequisites disagree with `package.json`; package/config files define the inspected baseline.

## Revisit before coding

- Install/verify toolchains in Phase 2 and record exact versions.
- Resolve a clean frontend directory without nesting a second app inside active legacy routes.
- Confirm whether any demo data or uploaded assets are worth importing. Default: new fixtures, no mandatory MongoDB migration.
- Record any desired visual changes separately from backend parity.
- Provider credentials and real gateway availability are configuration dependencies; use explicit test adapters until provisioned.
