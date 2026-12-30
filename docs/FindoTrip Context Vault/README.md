# FindoTrip Context Vault

Open this folder as an Obsidian vault. No community plugins are required.

- Start with [[00 - Context Wall]] or [[Context Wall.canvas]].
- For active code and delivery order, read [[33 - Web Architecture and Delivery]] and [[12 - Phase Ledger and Handoff]].
- For scope and evidence, use [[09 - Implementation Plan]], [[13 - Feature Traceability]] and [[11 - Validation and Acceptance]].
- For page behavior, see [[34 - Web Interface Guide]] and [[32 - Web Workflow Guide]].
- For acceptance results, see [[35 - Web Verification]].

The active web app lives in `frontend/`, with portable API code in `packages/api-client/`. The sibling Rust project is `findotrip-backend/`. Root Remix code, early architecture notes, inventories and numbered phase reports preserve the historical reference. They describe different points in time. Follow the current ledger when those reports disagree.

The original core inventories can be refreshed with `python3 "docs/FindoTrip Context Vault/Tools/rebuild-inventories.py"` from the web repository. Generated inventory is evidence of source presence only. Refreshing it does not verify frontend, repository indexes or runtime behavior.
