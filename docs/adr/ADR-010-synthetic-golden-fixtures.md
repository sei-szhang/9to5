# ADR-010: Synthetic golden fixtures; real plans never in the repo

**Status:** Accepted · **Date:** 2026-12-14

## Context
Real floor plans are sensitive and may not be shared with external AI services or stored in the repository. The importer still needs realistic, automated tests.

## Decision
Golden tests use invented floor plans that reproduce the confirmed notation (doc 04), with machine-generated truth files. Real-plan failures are described in text by an approved internal AI and reproduced as new synthetic fixtures (doc 12).

## Consequences
- Tests are shareable, deterministic and safe to show in a demo.
- Risk that fixtures drift from reality; mitigated by the validation loop.
