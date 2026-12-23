# ADR-017: Buildings come from an AI-authored blueprint file

**Status:** Accepted · **Date:** 2026-12-17

## Context
Extracting buildings from floor plan screenshots (image pipeline, OCR, a correction wizard) needed constant tuning and still produced wrong rooms and doors on real plans. General AI assistants read floor plans well.

## Decision
The input is a documented JSON format, `9to5-blueprint`, with a validator that returns a problem list the author can paste back to the AI. The image importer, OCR and building editor were removed.

## Consequences
- Much less code and no OCR assets; errors are explicit and fixable.
- Authoring needs an AI (or patience) outside the app.
