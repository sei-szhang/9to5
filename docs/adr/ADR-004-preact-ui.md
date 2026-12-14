# ADR-004: Preact + signals for UI

**Status:** Accepted · **Date:** 2026-12-14

## Context
The wizard and HUD have many panels, forms and lists. Vanilla DOM code would be verbose and error-prone; React is larger than needed.

## Decision
Use Preact with `@preact/signals` and TSX. Our own design system lives in the `ui` module (CSS custom properties, no CSS framework).

## Consequences
- Small bundle, familiar React-style components.
- UI state is held in signals; domain state stays in domain modules and is exposed through narrow adapters.
